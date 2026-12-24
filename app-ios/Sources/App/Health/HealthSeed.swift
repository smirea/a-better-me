import HealthKit

#if DEBUG
/// Launch with `-seedHealthSamples` (`scripts/run --health on` passes it) to write 60 days of body mass and of sleep and
/// 400 of steps, flights climbed, and walking distance (the owner's real step history spans more than a year) into the
/// simulator's Health store, so the Dashboard's HealthKit cards and the Pings timeline have data. Each
/// type is written once, when the store has none of it, so an install seeded before a type was added gets that type on
/// its next launch.
/// Debug builds ask for write access only for this.
enum HealthSeed {
    static let launchArgument = "-seedHealthSamples"

    static let isRequested = ProcessInfo.processInfo.arguments.contains(launchArgument)
    @MainActor private static var started = false

    /// Activation and the Health sheet's answer both load at launch, so only the first call writes.
    @MainActor
    static func writeIfRequested(_ store: HKHealthStore) async throws {
        guard isRequested, !started else { return }
        started = true
        let calendar = Calendar.current
        let today = calendar.startOfDay(for: .now)
        let days = (0..<400).map { (offset: $0, day: calendar.date(byAdding: .day, value: -$0, to: today)!) }
        func at(_ day: Date, hour: Double) -> Date { min(day.addingTimeInterval(hour * 3600), Date.now.addingTimeInterval(-60)) }
        func count(_ type: HKQuantityType, _ value: Double, _ date: Date) -> HKQuantitySample {
            HKQuantitySample(type: type, quantity: HKQuantity(unit: .count(), doubleValue: value), start: date, end: date)
        }

        var samples: [HKSample] = []
        let bodyMass = HKQuantityType(.bodyMass)
        if try await isEmpty(bodyMass, store) {
            for (offset, day) in days.prefix(60) where offset % 4 != 3 {
                let kg = 84 - Double(60 - offset) * 0.04 + sin(Double(offset) * 1.7) * 0.6
                samples.append(HKQuantitySample(type: bodyMass, quantity: HKQuantity(unit: .gramUnit(with: .kilo), doubleValue: (kg * 10).rounded() / 10), start: at(day, hour: 7), end: at(day, hour: 7)))
            }
        }
        // Yesterday and the two days before it meet the default goal, so the Steps screen shows a streak. A hike months
        // back is the kind of outlier a real history holds, whose count and distance are wider than a typical bar's.
        let hike = 150
        func steps(_ offset: Int) -> Double {
            offset == hike ? 40_800 : (1...3).contains(offset) ? 10_400 + Double(offset * 1_337) : 4000 + Double((offset * 2731) % 9000)
        }
        let stepCount = HKQuantityType(.stepCount)
        if try await isEmpty(stepCount, store) {
            for (offset, day) in days {
                // Match the morning walk in WhoopSeed, including a short count for tight bars.
                let walk = offset == 4 ? 120.0 : 2_800
                samples.append(count(stepCount, walk, at(day, hour: 10)))
                samples.append(count(stepCount, steps(offset) - walk, at(day, hour: 12)))
            }
        }
        let distance = HKQuantityType(.distanceWalkingRunning)
        if try await isEmpty(distance, store) {
            for (offset, day) in days {
                let meters = (steps(offset) * 0.74).rounded()
                samples.append(HKQuantitySample(type: distance, quantity: HKQuantity(unit: .meter(), doubleValue: meters), start: at(day, hour: 12), end: at(day, hour: 12)))
            }
        }
        let flightsClimbed = HKQuantityType(.flightsClimbed)
        if try await isEmpty(flightsClimbed, store) {
            for (offset, day) in days where offset == hike || (offset * 7) % 17 > 0 {
                samples.append(count(flightsClimbed, offset == hike ? 112 : Double((offset * 7) % 17), at(day, hour: 12)))
            }
        }
        if try await isEmpty(HealthSessions.sleepType, store) {
            // A night from the evening before each day, some begun after midnight: its stages back to back, with a stretch
            // awake in the middle.
            let stages: [(HKCategoryValueSleepAnalysis, hours: Double)] = [
                (.asleepCore, 1.5), (.asleepDeep, 1), (.awake, 0.25), (.asleepREM, 1.25), (.asleepCore, 3), (.asleepREM, 0.5),
            ]
            for (offset, day) in days.prefix(60) {
                var start = day.addingTimeInterval((-1 + Double((offset * 7) % 5) * 0.5) * 3600)
                for (stage, hours) in stages {
                    let end = start.addingTimeInterval(hours * 3600)
                    if end < .now { samples.append(HKCategorySample(type: HealthSessions.sleepType, value: stage.rawValue, start: start, end: end)) }
                    start = end
                }
            }
        }
        if try await isEmpty(Symptom.headache.type, store) {
            let start = today.addingTimeInterval(-86400 + 12 * 3600)
            samples.append(HKCategorySample(type: Symptom.headache.type, value: HKCategoryValueSeverity.moderate.rawValue,
                                            start: start, end: start.addingTimeInterval(3600)))
        }
        if try await isEmpty(HealthSessions.glucoseType, store) {
            let unit = HKUnit.gramUnit(with: .milli).unitDivided(by: .literUnit(with: .deci))
            for (offset, day) in days.prefix(7) {
                for point in GlucoseSeed.series(dayStart: day, offset: offset, now: .now) {
                    samples.append(HKQuantitySample(
                        type: HealthSessions.glucoseType,
                        quantity: HKQuantity(unit: unit, doubleValue: point.mgDl),
                        start: point.date,
                        end: point.date
                    ))
                }
            }
        }
        if !samples.isEmpty { try await store.save(samples) }
    }

    private static func isEmpty(_ type: HKSampleType, _ store: HKHealthStore) async throws -> Bool {
        try await HKSampleQueryDescriptor(predicates: [.sample(type: type)], sortDescriptors: [], limit: 1).result(for: store).isEmpty
    }
}
#endif
