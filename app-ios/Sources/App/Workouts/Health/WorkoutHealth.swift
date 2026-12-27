import Foundation
import HealthKit
import Observation

/// Records each workout in Apple Health on exactly one device. When the paired watch has the app, the watch runs the
/// `HKWorkoutSession` and mirrors it here; otherwise this phone runs its own. It follows the in-progress session through
/// `LiveWorkoutController.status`, so nothing in the session code knows Health exists.
@MainActor @Observable
final class WorkoutHealth {
    static let shared = WorkoutHealth()

    /// Who records the session being followed.
    enum Recorder {
        /// This phone's own session.
        case phone(WorkoutRecording)
        /// The watch records, and its session's mirror reached this phone.
        case mirror(WorkoutRecording)
        /// The watch records, but no mirror arrived; WatchConnectivity carries everything.
        case watch
    }

    @ObservationIgnored let healthStore = HealthStore.shared
    private(set) var recorder: Recorder?
    /// The session being recorded, and its live numbers for Workout Complete until the summary is saved.
    private(set) var sessionID: UUID?
    private(set) var stats: WorkoutRecording.Stats?

    /// The recording device's own sensor. The watch measures every few seconds and sends what changed.
    @ObservationIgnored private let recordedHeartRate = LiveHeartRate(lifetime: .seconds(30))
    /// WHOOP's heart rate while the strap streams it, else the recording device's.
    var heartRate: Double? { WhoopStrap.shared.heartRate.bpm ?? recordedHeartRate.bpm }

    @ObservationIgnored private var store: LocalStore?
    @ObservationIgnored private var catalog: ExerciseCatalog?
    @ObservationIgnored private var isPaused = false
    /// Sessions the watch started, which the watch records from their first second. Kept across launches, so a phone
    /// relaunched mid-workout doesn't start a second recording.
    @ObservationIgnored private var startedOnWatch = UserDefaults.standard.stringArray(forKey: startedOnWatchKey)?.compactMap(UUID.init) ?? []
    private static let startedOnWatchKey = "sessionsStartedOnWatch"

    /// How long the phone waits to hear that the watch records before recording on its own.
    private static let watchStartTimeout: Duration = .seconds(10)

    /// The watch runs this workout's session, so the watch app is alive on the wrist for the whole workout.
    var watchRecords: Bool {
        switch recorder {
        case .mirror, .watch: true
        case .phone, nil: false
        }
    }

    var mirror: WorkoutRecording? {
        if case .mirror(let recording) = recorder { recording } else { nil }
    }

    func start(store: LocalStore, catalog: ExerciseCatalog) {
        guard self.store == nil, HealthStore.isAvailable else { return }
        self.store = store
        self.catalog = catalog
        // Set at launch, since the system relaunches the app in the background to hand it a mirrored session.
        healthStore.workoutSessionMirroringStartHandler = { session in
            Task { @MainActor in WorkoutHealth.shared.adoptMirror(session) }
        }
        track()
    }

    private func track() {
        let status = withObservationTracking {
            LiveWorkoutController.shared.status.map { (id: $0.sessionID, paused: $0.pausedAt != nil) }
        } onChange: {
            Task { @MainActor in WorkoutHealth.shared.track() }
        }
        if status?.id != sessionID {
            if let sessionID { end(sessionID) }
            if let id = status?.id { begin(id) }
        }
        let paused = status?.paused ?? false
        if paused != isPaused {
            isPaused = paused
            // A watch reached only over WatchConnectivity follows the workout's pause itself.
            switch recorder {
            case .phone(let recording), .mirror(let recording): if paused { recording.pause() } else { recording.resume() }
            case .watch, nil: break
            }
        }
    }

    /// A workout started on the watch is recorded there; the phone only follows it, even when it hears of the
    /// workout before the watch's word that it records.
    func expectWatchRecording(_ id: UUID) {
        if !startedOnWatch.contains(id) {
            startedOnWatch = startedOnWatch.suffix(19) + [id]
            UserDefaults.standard.set(startedOnWatch.map(\.uuidString), forKey: Self.startedOnWatchKey)
        }
        if sessionID == id, recorder == nil { recorder = .watch }
    }

    private func begin(_ id: UUID) {
        sessionID = id
        if startedOnWatch.contains(id) { return adopt(.watch) }
        Task {
            do {
                try await WorkoutRecording.authorize(healthStore)
            } catch {
                WorkoutRecording.log.error("HealthKit authorization failed: \(String(describing: error))")
                return
            }
            // After a relaunch this phone's own session comes back here, unless the watch already said it records,
            // since its sensors measure more.
            let recovered = try? await WorkoutRecording.recover(in: healthStore)
            guard sessionID == id, recorder == nil else { return recovered?.discard() ?? () }
            if let recovered { return adopt(.phone(recovered)) }
            await WatchBridge.shared.activated()
            guard sessionID == id, recorder == nil else { return }
            if WatchBridge.shared.isWatchAppInstalled {
                do {
                    try await healthStore.startWatchApp(toHandle: WorkoutRecording.configuration)
                } catch {
                    WorkoutRecording.log.error("Starting the watch app failed: \(String(describing: error))")
                }
                let deadline = ContinuousClock.now + Self.watchStartTimeout
                while recorder == nil, sessionID == id, ContinuousClock.now < deadline {
                    try? await Task.sleep(for: .milliseconds(250))
                }
                guard sessionID == id, recorder == nil else { return }
            }
            do {
                let recording = try await WorkoutRecording.start(in: healthStore)
                guard sessionID == id, recorder == nil else { return recording.discard() }
                adopt(.phone(recording))
                if isPaused { recording.pause() }
            } catch {
                WorkoutRecording.log.error("Starting the phone's workout session failed: \(String(describing: error))")
            }
        }
    }

    /// The watch says it records. If the phone already gave up on it and records itself, the phone's copy goes so the
    /// workout lands in Health once: the watch measures heart rate, stays with the owner when the phone is left behind,
    /// and backdates its session to the workout's start when it takes over late. The phone used to keep its copy after
    /// the first minute and stop the watch's, which left the watch's stats page without heart rate for the whole workout.
    func watchStartedRecording() {
        switch recorder {
        case nil where sessionID != nil: recorder = .watch
        case .phone(let recording):
            recording.discard()
            recorder = .watch
        default: break
        }
    }

    func receiveWatchStats(_ stats: WorkoutRecording.Stats) {
        guard case .watch = recorder else { return }
        receive(stats)
    }

    private func adoptMirror(_ session: HKWorkoutSession) {
        let mirror = WorkoutRecording.mirror(session, in: healthStore)
        if case .phone(let own) = recorder { own.discard() }
        adopt(.mirror(mirror))
    }

    private func adopt(_ recorder: Recorder) {
        self.recorder = recorder
        switch recorder {
        case .phone(let recording), .mirror(let recording): observe(recording)
        case .watch: break
        }
    }

    private func observe(_ recording: WorkoutRecording) {
        recording.onStats = { [weak self] in self?.receive($0) }
        recording.onEnd = { [weak self, weak recording] in
            guard let self, let recording, self.mirror === recording else { return }
            // The mirror dropped mid-workout; the watch still records and answers over WatchConnectivity.
            self.recorder = .watch
        }
    }

    private func receive(_ stats: WorkoutRecording.Stats) {
        self.stats = stats
        if let bpm = stats.heartRate { recordedHeartRate.receive(bpm) }
    }

    /// The session left the in-progress query: Done ended it, or it was discarded and its row is gone.
    private func end(_ id: UUID) {
        let recorder = recorder
        recordedHeartRate.clear()
        sessionID = nil
        self.recorder = nil
        guard let recorder, let store, let catalog else { return }
        Task { await end(id, recorder: recorder, store: store, catalog: catalog) }
    }

    private func end(_ id: UUID, recorder: Recorder, store: LocalStore, catalog: ExerciseCatalog) async {
        let session: WorkoutSession?
        do {
            session = try await store.read { try WorkoutSession.fetchOne($0, key: WorkoutSession.key(id)) }
        } catch {
            WorkoutRecording.log.error("Reading the ended session failed, so its recording is discarded: \(String(describing: error))")
            session = nil
        }
        guard let session, let endedAt = session.endedAt else {
            stats = nil
            switch recorder {
            case .phone(let recording): recording.discard()
            case .mirror, .watch: WatchBridge.shared.deliver(.discardRecording(sessionID: id))
            }
            return
        }
        // The watch saves its own recording from the finished workout `WatchBridge` sends, and answers with `.recorded`.
        guard case .phone(let recording) = recorder else { return }
        let plan = HealthRecordingPlan.plan(sessionID: session.id, name: session.name, startedAt: session.startedAt, endedAt: endedAt, blocks: session.blocks, exerciseName: catalog.name)
        do {
            save(try await recording.finish(plan, source: .phone), for: id)
        } catch {
            WorkoutRecording.log.error("Saving the workout to Health failed: \(String(describing: error))")
        }
    }

    func save(_ summary: WorkoutHealthSummary, for id: UUID) {
        stats = nil
        store?.modify(WorkoutSession.self, id: id) { $0.health = summary }
    }
}
