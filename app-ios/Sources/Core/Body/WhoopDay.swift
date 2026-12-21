import Foundation
import GRDB

/// A `[epochSec, value]` pair stored inside WHOOP intraday JSON columns.
struct WhoopSeriesPoint: Hashable, Sendable, Codable {
    var epochSec: Double
    var value: Double

    var date: Date { Date(timeIntervalSince1970: epochSec) }

    init(epochSec: Double, value: Double) {
        self.epochSec = epochSec
        self.value = value
    }

    init(from decoder: any Decoder) throws {
        var container = try decoder.unkeyedContainer()
        epochSec = try container.decode(Double.self)
        value = try container.decode(Double.self)
    }

    func encode(to encoder: any Encoder) throws {
        var container = encoder.unkeyedContainer()
        try container.encode(epochSec)
        try container.encode(value)
    }
}

struct WhoopContributor: Hashable, Sendable, Codable {
    var value: String?
    var baseline: String?
    var trend: String?
}

struct WhoopContributors: Hashable, Sendable, Codable {
    var hrZones1To3: WhoopContributor?
    var hrZones4To5: WhoopContributor?
    var strengthTime: WhoopContributor?
    var steps: WhoopContributor?
}

/// A row of the synced `whoop_days` table: one WHOOP cycle / calendar day (`YYYY-MM-DD`) with native strain (0–21),
/// recovery (0–100%), sleep stages, Stress Monitor curve (0.0–3.0), and 1-minute heart rate.
struct WhoopDay: SyncedRecord {
    static let table = "whoop_days"

    var id: String
    var cycleId: Int?
    var startedAt: Date?
    var endedAt: Date?
    var dataState: String?
    var timezoneOffset: String?
    var strain: Double?
    var rawDayStrain: Double?
    var strainTarget: Double?
    var strainTargetLow: Double?
    var strainTargetHigh: Double?
    var kilojoules: Double?
    var avgHeartRate: Int?
    var maxHeartRate: Int?
    var recoveryScore: Int?
    var restingHeartRate: Int?
    var hrvMs: Double?
    var spo2Avg: Double?
    var skinTempC: Double?
    var respiratoryRate: Double?
    var sleepScore: Int?
    var sleepStartAt: Date?
    var sleepEndAt: Date?
    var sleepSeconds: Int?
    var deepSeconds: Int?
    var lightSeconds: Int?
    var remSeconds: Int?
    var awakeSeconds: Int?
    var sleepEfficiency: Double?
    var sleepConsistency: Int?
    var sleepNeedSeconds: Int?
    var sleepDebtSeconds: Int?
    var steps: Int?
    var contributors: WhoopContributors?
    var syncedAt: Date
    var settled: Bool
    var stressSeries: [WhoopSeriesPoint]
    var heartRateSeries: [WhoopSeriesPoint]

    init(
        id: String,
        cycleId: Int? = nil,
        startedAt: Date? = nil,
        endedAt: Date? = nil,
        dataState: String? = nil,
        timezoneOffset: String? = nil,
        strain: Double? = nil,
        rawDayStrain: Double? = nil,
        strainTarget: Double? = nil,
        strainTargetLow: Double? = nil,
        strainTargetHigh: Double? = nil,
        kilojoules: Double? = nil,
        avgHeartRate: Int? = nil,
        maxHeartRate: Int? = nil,
        recoveryScore: Int? = nil,
        restingHeartRate: Int? = nil,
        hrvMs: Double? = nil,
        spo2Avg: Double? = nil,
        skinTempC: Double? = nil,
        respiratoryRate: Double? = nil,
        sleepScore: Int? = nil,
        sleepStartAt: Date? = nil,
        sleepEndAt: Date? = nil,
        sleepSeconds: Int? = nil,
        deepSeconds: Int? = nil,
        lightSeconds: Int? = nil,
        remSeconds: Int? = nil,
        awakeSeconds: Int? = nil,
        sleepEfficiency: Double? = nil,
        sleepConsistency: Int? = nil,
        sleepNeedSeconds: Int? = nil,
        sleepDebtSeconds: Int? = nil,
        steps: Int? = nil,
        contributors: WhoopContributors? = nil,
        syncedAt: Date = .now,
        settled: Bool = false,
        stressSeries: [WhoopSeriesPoint] = [],
        heartRateSeries: [WhoopSeriesPoint] = []
    ) {
        self.id = id
        self.cycleId = cycleId
        self.startedAt = startedAt?.storedInstant
        self.endedAt = endedAt?.storedInstant
        self.dataState = dataState
        self.timezoneOffset = timezoneOffset
        self.strain = strain
        self.rawDayStrain = rawDayStrain
        self.strainTarget = strainTarget
        self.strainTargetLow = strainTargetLow
        self.strainTargetHigh = strainTargetHigh
        self.kilojoules = kilojoules
        self.avgHeartRate = avgHeartRate
        self.maxHeartRate = maxHeartRate
        self.recoveryScore = recoveryScore
        self.restingHeartRate = restingHeartRate
        self.hrvMs = hrvMs
        self.spo2Avg = spo2Avg
        self.skinTempC = skinTempC
        self.respiratoryRate = respiratoryRate
        self.sleepScore = sleepScore
        self.sleepStartAt = sleepStartAt?.storedInstant
        self.sleepEndAt = sleepEndAt?.storedInstant
        self.sleepSeconds = sleepSeconds
        self.deepSeconds = deepSeconds
        self.lightSeconds = lightSeconds
        self.remSeconds = remSeconds
        self.awakeSeconds = awakeSeconds
        self.sleepEfficiency = sleepEfficiency
        self.sleepConsistency = sleepConsistency
        self.sleepNeedSeconds = sleepNeedSeconds
        self.sleepDebtSeconds = sleepDebtSeconds
        self.steps = steps
        self.contributors = contributors
        self.syncedAt = syncedAt.storedInstant
        self.settled = settled
        self.stressSeries = stressSeries
        self.heartRateSeries = heartRateSeries
    }

    init(row: Row) throws {
        id = row["id"]
        cycleId = row["cycle_id"]
        startedAt = try row.instant("started_at", optional: true)
        endedAt = try row.instant("ended_at", optional: true)
        dataState = row["data_state"]
        timezoneOffset = row["timezone_offset"]
        strain = row["strain"]
        rawDayStrain = row["raw_day_strain"]
        strainTarget = row["strain_target"]
        strainTargetLow = row["strain_target_low"]
        strainTargetHigh = row["strain_target_high"]
        kilojoules = row["kilojoules"]
        avgHeartRate = row["avg_heart_rate"]
        maxHeartRate = row["max_heart_rate"]
        recoveryScore = row["recovery_score"]
        restingHeartRate = row["resting_heart_rate"]
        hrvMs = row["hrv_ms"]
        spo2Avg = row["spo2_avg"]
        skinTempC = row["skin_temp_c"]
        respiratoryRate = row["respiratory_rate"]
        sleepScore = row["sleep_score"]
        sleepStartAt = try row.instant("sleep_start_at", optional: true)
        sleepEndAt = try row.instant("sleep_end_at", optional: true)
        sleepSeconds = row["sleep_seconds"]
        deepSeconds = row["deep_seconds"]
        lightSeconds = row["light_seconds"]
        remSeconds = row["rem_seconds"]
        awakeSeconds = row["awake_seconds"]
        sleepEfficiency = row["sleep_efficiency"]
        sleepConsistency = row["sleep_consistency"]
        sleepNeedSeconds = row["sleep_need_seconds"]
        sleepDebtSeconds = row["sleep_debt_seconds"]
        steps = row["steps"]
        if let contributorsText: String = row["contributors"] {
            contributors = try? RowJSON.decoder.decode(WhoopContributors.self, from: Data(contributorsText.utf8))
        } else {
            contributors = nil
        }
        syncedAt = try row.instant("synced_at")
        settled = row["settled"] ?? false
        stressSeries = try row.json("stress_series")
        heartRateSeries = try row.json("heart_rate_series")
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = id
        container["cycle_id"] = cycleId
        container["started_at"] = startedAt.map(Instant.text)
        container["ended_at"] = endedAt.map(Instant.text)
        container["data_state"] = dataState
        container["timezone_offset"] = timezoneOffset
        container["strain"] = strain
        container["raw_day_strain"] = rawDayStrain
        container["strain_target"] = strainTarget
        container["strain_target_low"] = strainTargetLow
        container["strain_target_high"] = strainTargetHigh
        container["kilojoules"] = kilojoules
        container["avg_heart_rate"] = avgHeartRate
        container["max_heart_rate"] = maxHeartRate
        container["recovery_score"] = recoveryScore
        container["resting_heart_rate"] = restingHeartRate
        container["hrv_ms"] = hrvMs
        container["spo2_avg"] = spo2Avg
        container["skin_temp_c"] = skinTempC
        container["respiratory_rate"] = respiratoryRate
        container["sleep_score"] = sleepScore
        container["sleep_start_at"] = sleepStartAt.map(Instant.text)
        container["sleep_end_at"] = sleepEndAt.map(Instant.text)
        container["sleep_seconds"] = sleepSeconds
        container["deep_seconds"] = deepSeconds
        container["light_seconds"] = lightSeconds
        container["rem_seconds"] = remSeconds
        container["awake_seconds"] = awakeSeconds
        container["sleep_efficiency"] = sleepEfficiency
        container["sleep_consistency"] = sleepConsistency
        container["sleep_need_seconds"] = sleepNeedSeconds
        container["sleep_debt_seconds"] = sleepDebtSeconds
        container["steps"] = steps
        container["contributors"] = try contributors.map(RowJSON.text)
        container["synced_at"] = Instant.text(syncedAt)
        container["settled"] = settled
        container["stress_series"] = try RowJSON.text(stressSeries)
        container["heart_rate_series"] = try RowJSON.text(heartRateSeries)
    }

    static func strain(on day: CalendarDay) -> DatabaseQuery<Double?> {
        DatabaseQuery(nil) { db in
            try Double.fetchOne(db, sql: "SELECT strain FROM whoop_days WHERE id = ?", arguments: [day.description])
        }
    }
}

/// A row of the synced `whoop_activities` table: one recorded WHOOP workout with its 6-second heart rate stream.
struct WhoopActivity: SyncedRecord {
    static let table = "whoop_activities"

    var id: String
    var cycleId: Int?
    var day: String
    var name: String
    var activityType: String
    var sportId: Int?
    var startedAt: Date
    var endedAt: Date
    var durationSeconds: Double
    var strain: Double?
    var rawIntensityScore: Double?
    var cumulativeWorkoutIntensity: Double?
    var calories: Double?
    var kilojoules: Double?
    var averageHeartRate: Double?
    var maxHeartRate: Double?
    var zoneDurations: [String: Double]?
    var heartRateSeries: [WhoopSeriesPoint]

    init(
        id: String,
        cycleId: Int? = nil,
        day: String,
        name: String,
        activityType: String,
        sportId: Int? = nil,
        startedAt: Date,
        endedAt: Date,
        durationSeconds: Double,
        strain: Double? = nil,
        rawIntensityScore: Double? = nil,
        cumulativeWorkoutIntensity: Double? = nil,
        calories: Double? = nil,
        kilojoules: Double? = nil,
        averageHeartRate: Double? = nil,
        maxHeartRate: Double? = nil,
        zoneDurations: [String: Double]? = nil,
        heartRateSeries: [WhoopSeriesPoint] = []
    ) {
        self.id = id
        self.cycleId = cycleId
        self.day = day
        self.name = name
        self.activityType = activityType
        self.sportId = sportId
        self.startedAt = startedAt.storedInstant
        self.endedAt = endedAt.storedInstant
        self.durationSeconds = durationSeconds
        self.strain = strain
        self.rawIntensityScore = rawIntensityScore
        self.cumulativeWorkoutIntensity = cumulativeWorkoutIntensity
        self.calories = calories
        self.kilojoules = kilojoules
        self.averageHeartRate = averageHeartRate
        self.maxHeartRate = maxHeartRate
        self.zoneDurations = zoneDurations
        self.heartRateSeries = heartRateSeries
    }

    init(row: Row) throws {
        id = row["id"]
        cycleId = row["cycle_id"]
        day = row["day"]
        name = row["name"]
        activityType = row["activity_type"]
        sportId = row["sport_id"]
        startedAt = try row.instant("started_at")
        endedAt = try row.instant("ended_at")
        durationSeconds = row["duration_seconds"]
        strain = row["strain"]
        rawIntensityScore = row["raw_intensity_score"]
        cumulativeWorkoutIntensity = row["cumulative_workout_intensity"]
        calories = row["calories"]
        kilojoules = row["kilojoules"]
        averageHeartRate = row["average_heart_rate"]
        maxHeartRate = row["max_heart_rate"]
        if let zonesText: String = row["zone_durations"] {
            zoneDurations = try? RowJSON.decoder.decode([String: Double].self, from: Data(zonesText.utf8))
        } else {
            zoneDurations = nil
        }
        heartRateSeries = try row.json("heart_rate_series")
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = id
        container["cycle_id"] = cycleId
        container["day"] = day
        container["name"] = name
        container["activity_type"] = activityType
        container["sport_id"] = sportId
        container["started_at"] = Instant.text(startedAt)
        container["ended_at"] = Instant.text(endedAt)
        container["duration_seconds"] = durationSeconds
        container["strain"] = strain
        container["raw_intensity_score"] = rawIntensityScore
        container["cumulative_workout_intensity"] = cumulativeWorkoutIntensity
        container["calories"] = calories
        container["kilojoules"] = kilojoules
        container["average_heart_rate"] = averageHeartRate
        container["max_heart_rate"] = maxHeartRate
        container["zone_durations"] = try zoneDurations.map(RowJSON.text)
        container["heart_rate_series"] = try RowJSON.text(heartRateSeries)
    }
}

/// Snapshot of one day's Strain & Stress chart and detail view. Consumers should observe `query(for:)`
/// asynchronously (`ValueObservation.values(in:)`) on pushed screens so decoding stays off the main thread.
struct StrainDaySnapshot: Equatable, Sendable {
    struct ActivityBand: Identifiable, Hashable, Sendable {
        enum Kind: Hashable, Sendable {
            case sleep, workout, walk, run, cardio, other
        }

        var id: String
        var title: String
        var kind: Kind
        var start: Date
        var end: Date
        var detail: String
        var strain: Double?

        var symbol: String {
            switch kind {
            case .sleep: "moon.fill"
            case .workout: "dumbbell.fill"
            case .walk: "figure.walk"
            case .run: "figure.run"
            case .cardio: "figure.highintensity.intervaltraining"
            case .other: "flame.fill"
            }
        }
    }

    struct PingMark: Identifiable, Hashable, Sendable {
        var id: UUID
        var at: Date
        var name: String
        var icon: String
        var color: PingColor
        var valueText: String?
        var note: String
    }

    var day: CalendarDay
    var whoop: WhoopDay?
    var activities: [ActivityBand] = []
    var pings: [PingMark] = []
    var windowStart: Date
    var windowEnd: Date
    var lowMinutes: Int = 0
    var mediumMinutes: Int = 0
    var highMinutes: Int = 0

    var latestStress: Double? { whoop?.stressSeries.last?.value }

    var stressLevelLabel: String? {
        guard let latestStress else { return nil }
        if latestStress < 1.0 { return "Low" }
        if latestStress < 2.0 { return "Medium" }
        return "High"
    }

    static func empty(for day: CalendarDay, calendar: Calendar = .current) -> StrainDaySnapshot {
        let start = day.date(in: calendar)
        return StrainDaySnapshot(day: day, whoop: nil, windowStart: start, windowEnd: start.addingTimeInterval(86_400))
    }

    static func query(for day: CalendarDay, calendar: Calendar = .current) -> DatabaseQuery<StrainDaySnapshot> {
        DatabaseQuery(.empty(for: day, calendar: calendar)) { db in
            let dayStart = day.date(in: calendar)
            let dayEnd = day.adding(days: 1).date(in: calendar)
            let whoop = try WhoopDay.fetchOne(db, key: day.description)

            let startText = Instant.text(dayStart)
            let endText = Instant.text(dayEnd)
            let whoopActs = try WhoopActivity
                .filter(Column("day") == day.description)
                .order(Column("started_at").asc)
                .fetchAll(db)
            let healthActs = try HealthActivity
                .filter(Column("started_at") >= startText && Column("started_at") < endText)
                .fetchAll(db)
            let workouts = try WorkoutSession
                .filter(Column("started_at") >= startText && Column("started_at") < endText)
                .fetchAll(db)

            var bands: [ActivityBand] = []

            if let sStart = whoop?.sleepStartAt, let sEnd = whoop?.sleepEndAt, sEnd > sStart {
                let mins = Int(sEnd.timeIntervalSince(sStart) / 60)
                bands.append(ActivityBand(
                    id: "sleep-\(day.description)",
                    title: "Sleep",
                    kind: .sleep,
                    start: max(sStart, dayStart.addingTimeInterval(-3 * 3600)),
                    end: sEnd,
                    detail: "\(mins / 60)h \(mins % 60)m" + (whoop?.sleepScore.map { " · \($0)%" } ?? ""),
                    strain: nil
                ))
            }

            func overlapsExisting(_ start: Date, _ end: Date) -> Bool {
                bands.contains { band in
                    band.kind != .sleep && min(band.end, end).timeIntervalSince(max(band.start, start)) > 60
                }
            }

            for session in workouts {
                let end = session.endedAt ?? max(session.startedAt.addingTimeInterval(1800), .now)
                let mins = max(1, Int(end.timeIntervalSince(session.startedAt) / 60))
                bands.append(ActivityBand(
                    id: "workout-\(session.key)",
                    title: session.name,
                    kind: .workout,
                    start: session.startedAt,
                    end: end,
                    detail: "\(mins)m",
                    strain: nil
                ))
            }

            for act in whoopActs {
                if overlapsExisting(act.startedAt, act.endedAt) { continue }
                let mins = max(1, Int(act.durationSeconds / 60))
                var parts = ["\(mins)m"]
                if let strain = act.strain { parts.append("\(strain.formatted(.number.precision(.fractionLength(1)))) strain") }
                if let kcal = act.calories { parts.append("\(Int(kcal.rounded())) kcal") }
                if let hr = act.averageHeartRate { parts.append("\(Int(hr.rounded())) bpm") }
                bands.append(ActivityBand(
                    id: "whoop-\(act.id)",
                    title: act.name,
                    kind: Self.classify(act.activityType),
                    start: act.startedAt,
                    end: act.endedAt,
                    detail: parts.joined(separator: " · "),
                    strain: act.strain
                ))
            }

            for act in healthActs {
                if overlapsExisting(act.startedAt, act.endedAt) { continue }
                let mins = max(1, Int(act.endedAt.timeIntervalSince(act.startedAt) / 60))
                var parts = ["\(mins)m"]
                if let kcal = act.activeKcal { parts.append("\(Int(kcal.rounded())) kcal") }
                if let hr = act.averageHeartRate { parts.append("\(Int(hr.rounded())) bpm") }
                bands.append(ActivityBand(
                    id: "health-\(act.key)",
                    title: act.title,
                    kind: Self.classify(act.activityType),
                    start: act.startedAt,
                    end: act.endedAt,
                    detail: parts.joined(separator: " · "),
                    strain: nil
                ))
            }

            bands.sort { $0.start < $1.start }

            let logs = try PingLog.on(day, in: db, calendar: calendar)
            let pingsByID = Dictionary(uniqueKeysWithValues: try Ping.fetchAll(db).map { ($0.id, $0) })
            let pingMarks: [PingMark] = logs.compactMap { log in
                guard log.isPositive, let ping = pingsByID[log.pingID] else { return nil }
                let valueText: String? = switch ping.kind {
                case .boolean: log.value > 1 ? log.answer(for: ping) : nil
                case let .range(steps):
                    (log.value >= 1 && log.value <= steps.count && !steps[log.value - 1].isEmpty)
                        ? "\(log.value) (\(steps[log.value - 1]))"
                        : "\(log.value)/\(steps.count)"
                }
                return PingMark(
                    id: log.id,
                    at: log.loggedAt,
                    name: ping.name,
                    icon: ping.icon,
                    color: ping.color ?? .fallback,
                    valueText: valueText,
                    note: log.note
                )
            }.sorted { $0.at < $1.at }

            let points = whoop?.stressSeries ?? []
            var low = 0, med = 0, high = 0
            for i in points.indices {
                let stepMin: Int
                if i + 1 < points.count {
                    stepMin = min(10, max(1, Int((points[i + 1].epochSec - points[i].epochSec) / 60)))
                } else {
                    stepMin = 3
                }
                let v = points[i].value
                if v < 1.0 { low += stepMin }
                else if v < 2.0 { med += stepMin }
                else { high += stepMin }
            }

            let earliestCycle = [
                dayStart,
                whoop?.startedAt,
                bands.first(where: { $0.kind == .sleep })?.start,
                points.first?.date,
            ].compactMap(\.self).min() ?? dayStart
            let windowStart = max(dayStart.addingTimeInterval(-3 * 3600), earliestCycle)
            let isToday = day == CalendarDay(.now, in: calendar)
            let lastData = points.last?.date ?? dayStart.addingTimeInterval(3600)
            let windowEnd = isToday ? max(Date.now, lastData) : max(dayEnd, whoop?.endedAt ?? dayEnd)

            return StrainDaySnapshot(
                day: day,
                whoop: whoop,
                activities: bands,
                pings: pingMarks,
                windowStart: windowStart,
                windowEnd: max(windowStart.addingTimeInterval(3600), windowEnd),
                lowMinutes: low,
                mediumMinutes: med,
                highMinutes: high
            )
        }
    }

    private static func classify(_ rawType: String) -> ActivityBand.Kind {
        let lower = rawType.lowercased()
        if lower.contains("walk") || lower.contains("hik") { return .walk }
        if lower.contains("run") { return .run }
        if lower.contains("strength") || lower.contains("weight") || lower.contains("training") { return .workout }
        if lower.contains("cycl") || lower.contains("swim") || lower.contains("cardio") || lower.contains("row") { return .cardio }
        return .other
    }

    func selection(
        atX x: Double,
        plotWidth: Double,
        pingHitRadius: Double = 10,
        activityHitRadius: Double = 6
    ) -> StrainChartSelection {
        let start = windowStart.timeIntervalSince1970
        let end = max(start + 3600, windowEnd.timeIntervalSince1970)
        let span = end - start
        let width = max(1, plotWidth)
        let clampedX = min(width, max(0, x))
        let frac = clampedX / width
        let targetEpoch = start + frac * span
        let targetDate = Date(timeIntervalSince1970: targetEpoch)
        let pxPerSec = width / span
        let activityRadiusSec = activityHitRadius / pxPerSec

        let maxGap: TimeInterval = 15 * 60
        let stress = whoop?.stressSeries
            .min { abs($0.epochSec - targetEpoch) < abs($1.epochSec - targetEpoch) }
            .flatMap { abs($0.epochSec - targetEpoch) <= maxGap ? $0 : nil }
        let heartRate = whoop?.heartRateSeries
            .min { abs($0.epochSec - targetEpoch) < abs($1.epochSec - targetEpoch) }
            .flatMap { abs($0.epochSec - targetEpoch) <= maxGap ? $0 : nil }

        let matchingActivities = activities.filter { band in
            let bandStart = band.start.timeIntervalSince1970
            let bandEnd = band.end.timeIntervalSince1970
            return targetEpoch >= bandStart - activityRadiusSec && targetEpoch <= bandEnd + activityRadiusSec
        }

        let matchingPings = pings.filter { ping in
            let pingX = min(1, max(0, (ping.at.timeIntervalSince1970 - start) / span)) * width
            return abs(pingX - clampedX) <= pingHitRadius
        }

        return StrainChartSelection(
            date: targetDate,
            stress: stress,
            heartRate: heartRate,
            activities: matchingActivities,
            pings: matchingPings
        )
    }
}

struct StrainChartSelection: Equatable, Sendable {
    var date: Date
    var stress: WhoopSeriesPoint?
    var heartRate: WhoopSeriesPoint?
    var activities: [StrainDaySnapshot.ActivityBand]
    var pings: [StrainDaySnapshot.PingMark]
}
