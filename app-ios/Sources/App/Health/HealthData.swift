import Foundation
import GRDB
import HealthKit
import os

/// The weigh-ins and daily activity totals every screen reads, from the database. Apple Health is copied into it on
/// each launch and each return to the app (`HealthMirror`), so a launch shows the last copy in its first frame and the
/// server holds what the phone shows; see docs/decisions/workouts.md.
@MainActor @Observable
final class HealthData {
    private(set) var weighIns: [WeighIn] = []
    private(set) var steps: [DatedValue] = []
    private(set) var flights: [DatedValue] = []
    /// Walking and running distance per day, in meters.
    private(set) var distance: [DatedValue] = []
    /// Bumps whenever `weighIns`, `steps`, `flights`, or `distance` changes; dashboard values derived from them key on it.
    private(set) var revision = 0

    @ObservationIgnored private var readings = BodyReadings()

    /// Whether Health answered once this launch, available or not, and its copy was written. The steps widget keeps its
    /// last file until then.
    private(set) var hasRead = false

    /// Flips when HealthKit says it should ask, which makes `healthDataAccessRequest` present its sheet.
    private(set) var requestTrigger = false

    @ObservationIgnored let store = HealthStore.shared
    @ObservationIgnored private let localStore: LocalStore
    @ObservationIgnored private var refreshTask: Task<Bool, Never>?
    @ObservationIgnored private var symptomRead: Task<Void, Never>?
    @ObservationIgnored private var symptomWrite: Task<Void, Never>?
    @ObservationIgnored private var observation: AnyDatabaseCancellable?

    init(store localStore: LocalStore) {
        self.localStore = localStore
        observation = ValueObservation.trackingConstantRegion { try BodyReadings.fetch($0, calendar: .current) }
            .removeDuplicates()
            .start(
                in: localStore.database.pool,
                scheduling: .immediate,
                onError: { LocalStore.log.error("Body readings observation failed: \(String(describing: $0))") },
                onChange: { [weak self] in self?.update($0) }
            )
    }
    static let readTypes: Set<HKObjectType> = [bodyMass, stepCount, flightsClimbed, distanceWalkingRunning]
    #if DEBUG
    static let shareTypes: Set<HKSampleType> = HealthSeed.isRequested ? [bodyMass, stepCount, flightsClimbed, distanceWalkingRunning, HealthSessions.sleepType, HealthSessions.glucoseType] : []
    #else
    static let shareTypes: Set<HKSampleType> = []
    #endif
    private static let bodyMass = HKQuantityType(.bodyMass)
    private static let stepCount = HKQuantityType(.stepCount)
    private static let flightsClimbed = HKQuantityType(.flightsClimbed)
    private static let distanceWalkingRunning = HKQuantityType(.distanceWalkingRunning)
    private static let log = Logger(subsystem: "com.stefan.a-better-me", category: "health")
    private static let activity: [(kind: BodyMetricKind, type: HKQuantityType, unit: HKUnit)] = [
        (.steps, stepCount, .count()), (.flightsClimbed, flightsClimbed, .count()), (.walkingDistance, distanceWalkingRunning, .meter()),
    ]

    /// Set once Health answered with a kind's whole history of daily totals; later reads of it go two years back. Per
    /// kind, because Health grants each type on its own and a denied one answers with nothing.
    private static func historyCopiedKey(_ kind: BodyMetricKind) -> String { historyCopiedKey(kind.rawValue) }
    private static func historyCopiedKey(_ name: String) -> String { "healthHistoryCopied.\(name)" }

    /// Once workouts or sleep were copied whole, later reads go this far back: another app rewrites a night or a
    /// session within days, not months.
    private static let sessionsReach = 30

    /// Loads, or flips `requestTrigger` when any type the app uses is still undecided, and returns whether it asked.
    @discardableResult
    func refresh() async -> Bool {
        guard HealthStore.isAvailable else {
            hasRead = true
            return false
        }
        // Both launch and activation need the actual result to decide who asks for the remaining permissions.
        if let refreshTask { return await refreshTask.value }
        let task = Task { await refreshOnce() }
        refreshTask = task
        return await task.value
    }

    private func refreshOnce() async -> Bool {
        do {
            if try await store.statusForAuthorizationRequest(toShare: AppPermissions.healthShare, read: AppPermissions.healthRead) == .shouldRequest {
                requestTrigger.toggle()
                return true
            }
            await load()
        } catch {
            Self.log.error("HealthKit authorization status failed: \(String(describing: error))")
        }
        refreshTask = nil
        return false
    }

    func load() async {
        defer { refreshTask = nil }
        symptomRead?.cancel()
        symptomWrite?.cancel()
        symptomRead = Task { [localStore] in await SymptomHealth.read(into: localStore) }
        symptomWrite = Task { [localStore] in await SymptomHealth.write(from: localStore) }
        #if DEBUG
        do {
            try await HealthSeed.writeIfRequested(store)
        } catch {
            Self.log.error("Seeding HealthKit failed: \(String(describing: error))")
        }
        #endif
        do {
            let calendar = Calendar.current
            let today = calendar.startOfDay(for: .now)
            // A day older than two years no longer changes in Health, so only a kind's first copy reads further back.
            let recent = calendar.date(byAdding: .day, value: 1, to: calendar.date(byAdding: .year, value: -2, to: today)!)!
            let whole = calendar.date(from: DateComponents(year: 2010))!
            let sessionsRecent = calendar.date(byAdding: .day, value: -Self.sessionsReach, to: today)!
            let workoutsFrom = UserDefaults.standard.bool(forKey: Self.historyCopiedKey("workoutsWithHeartRate")) ? sessionsRecent : whole
            let sleepFrom = UserDefaults.standard.bool(forKey: Self.historyCopiedKey("sleep")) ? sessionsRecent : whole
            let glucoseFrom = UserDefaults.standard.bool(forKey: Self.historyCopiedKey("bloodGlucose")) ? sessionsRecent : whole
            async let weights = readWeights()
            async let workouts = HealthSessions.workouts(from: workoutsFrom, in: store)
            async let sleep = HealthSessions.sleep(from: sleepFrom.addingTimeInterval(-86400), in: store)
            async let glucose = HealthSessions.glucose(from: glucoseFrom.addingTimeInterval(-86400), in: store)
            async let phoneSteps = PhonePedometer.steps(from: today, to: .now)
            let days = try await withThrowingTaskGroup(of: (BodyMetricKind, HealthRead.Days).self) { group in
                for (kind, type, unit) in Self.activity {
                    let from = UserDefaults.standard.bool(forKey: Self.historyCopiedKey(kind)) ? recent : whole
                    group.addTask { [store] in
                        (kind, HealthRead.Days(totals: try await store.dailySums(of: type, unit: unit, from: from, through: .now, calendar: calendar), from: from))
                    }
                }
                var days: [BodyMetricKind: HealthRead.Days] = [:]
                for try await (kind, read) in group { days[kind] = read }
                return days
            }
            let read = HealthRead(
                weights: try await weights, days: days, phoneStepsToday: await phoneSteps.map { DatedValue(date: today, value: $0) },
                workouts: HealthRead.Window(samples: try await workouts, from: workoutsFrom),
                sleep: HealthRead.Window(samples: try await sleep, from: sleepFrom),
                glucose: HealthRead.Window(samples: try await glucose, from: glucoseFrom)
            )
            try await localStore.write { try HealthMirror.apply(read, to: $0, calendar: calendar) }.value
            for (kind, read) in days where !read.totals.isEmpty { UserDefaults.standard.set(true, forKey: Self.historyCopiedKey(kind)) }
            if read.workouts?.samples.isEmpty == false { UserDefaults.standard.set(true, forKey: Self.historyCopiedKey("workoutsWithHeartRate")) }
            if read.sleep?.samples.isEmpty == false { UserDefaults.standard.set(true, forKey: Self.historyCopiedKey("sleep")) }
            if read.glucose?.samples.isEmpty == false { UserDefaults.standard.set(true, forKey: Self.historyCopiedKey("bloodGlucose")) }
            hasRead = true
        } catch {
            Self.log.error("Copying HealthKit failed: \(String(describing: error))")
        }
    }

    /// Refresh just today while Steps is on screen. The regular Health copy still owns persistence.
    func followSteps() async {
        guard HealthStore.isAvailable else { return }
        while !Task.isCancelled {
            let now = Date.now
            let calendar = Calendar.current
            let today = calendar.startOfDay(for: now)
            async let phone = PhonePedometer.steps(from: today, to: now)
            let daily = try? await store.dailySums(of: Self.stepCount, unit: .count(), from: today, through: now, calendar: calendar)
            let latest = max(await phone ?? 0, daily?.first?.value ?? 0)
            guard !Task.isCancelled else { return }
            if latest > 0, latest > (steps.last(where: { $0.date == today })?.value ?? 0) {
                steps = PhonePedometer.merge(latest, into: steps, today: today)
                revision += 1
            }
            do { try await Task.sleep(for: .seconds(5)) } catch { return }
        }
    }

    private func update(_ readings: BodyReadings) {
        guard readings != self.readings else { return }
        if readings.weighIns != self.readings.weighIns { weighIns = readings.weighIns }
        if readings.steps != self.readings.steps { steps = readings.steps }
        if readings.flights != self.readings.flights { flights = readings.flights }
        if readings.distance != self.readings.distance { distance = readings.distance }
        self.readings = readings
        revision += 1
    }

    private func readWeights() async throws -> [HealthWeight] {
        let query = HKSampleQueryDescriptor(predicates: [.quantitySample(type: Self.bodyMass)], sortDescriptors: [SortDescriptor(\.startDate)])
        return try await query.result(for: store).map {
            HealthWeight(id: $0.uuid, date: $0.startDate, kg: $0.quantity.doubleValue(for: .gramUnit(with: .kilo)))
        }
    }
}
