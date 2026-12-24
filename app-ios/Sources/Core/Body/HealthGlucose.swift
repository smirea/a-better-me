import Foundation
import GRDB

/// One Apple Health blood glucose sample, as the phone reads it in mg/dL.
struct HealthGlucoseSample: Hashable, Sendable {
    var id: UUID
    var date: Date
    var mgDl: Double
    var source: HealthSource
}

/// A compact `[epochSec, mgDl]` pair stored inside `health_glucose_days.readings`.
struct GlucosePoint: Hashable, Sendable, Codable {
    var epochSec: Double
    var mgDl: Double

    var date: Date { Date(timeIntervalSince1970: epochSec) }

    init(epochSec: Double, mgDl: Double) {
        self.epochSec = epochSec
        self.mgDl = mgDl
    }

    init(from decoder: any Decoder) throws {
        var container = try decoder.unkeyedContainer()
        epochSec = try container.decode(Double.self)
        mgDl = try container.decode(Double.self)
    }

    func encode(to encoder: any Encoder) throws {
        var container = encoder.unkeyedContainer()
        try container.encode(epochSec)
        try container.encode(mgDl)
    }
}

/// Metabolic blood glucose bands in mg/dL (standard OTC CGM target range: 70–140 mg/dL).
enum GlucoseZone: Hashable, Sendable {
    case low, optimal, elevated, high

    static let lowThreshold: Double = 70
    static let optimalUpper: Double = 140
    static let elevatedUpper: Double = 180

    static func of(_ mgDl: Double) -> GlucoseZone {
        if mgDl < lowThreshold { return .low }
        if mgDl <= optimalUpper { return .optimal }
        if mgDl <= elevatedUpper { return .elevated }
        return .high
    }

    var label: String {
        switch self {
        case .low: "Low"
        case .optimal: "Optimal"
        case .elevated: "Elevated"
        case .high: "High"
        }
    }
}

/// One local calendar day (`YYYY-MM-DD`) of mirrored Apple Health blood glucose readings.
struct HealthGlucoseDay: SyncedRecord {
    static let table = "health_glucose_days"

    var id: String
    var sampleCount: Int
    var avgMgDl: Double?
    var minMgDl: Double?
    var maxMgDl: Double?
    var sources: [String]
    var readings: [GlucosePoint]

    struct DayRingSummary: Equatable, Sendable {
        var sampleCount: Int
        var avgMgDl: Double
    }

    init(
        id: String,
        sampleCount: Int = 0,
        avgMgDl: Double? = nil,
        minMgDl: Double? = nil,
        maxMgDl: Double? = nil,
        sources: [String] = [],
        readings: [GlucosePoint] = []
    ) {
        self.id = id
        self.sampleCount = sampleCount
        self.avgMgDl = avgMgDl
        self.minMgDl = minMgDl
        self.maxMgDl = maxMgDl
        self.sources = sources
        self.readings = readings
    }

    init(row: Row) throws {
        id = row["id"]
        sampleCount = row["sample_count"]
        avgMgDl = row["avg_mg_dl"]
        minMgDl = row["min_mg_dl"]
        maxMgDl = row["max_mg_dl"]
        sources = try row.json("sources")
        readings = try row.json("readings")
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = id
        container["sample_count"] = sampleCount
        container["avg_mg_dl"] = avgMgDl
        container["min_mg_dl"] = minMgDl
        container["max_mg_dl"] = maxMgDl
        container["sources"] = try RowJSON.text(sources)
        container["readings"] = try RowJSON.text(readings)
    }

    /// Groups raw Apple Health samples into one `HealthGlucoseDay` per local calendar day. Samples at the exact same
    /// rounded second collapse to the best-ranked source so re-reading or overlapping apps never duplicate points.
    static func grouped(_ samples: [HealthGlucoseSample], calendar: Calendar) -> [HealthGlucoseDay] {
        let valid = samples.filter { $0.mgDl > 0 && $0.mgDl.isFinite }
        let byDay = Dictionary(grouping: valid) { CalendarDay($0.date, in: calendar) }
        return byDay.keys.sorted().compactMap { day in
            let daySamples = byDay[day]!
            var bySecond: [Double: HealthGlucoseSample] = [:]
            var sourceCounts: [String: Int] = [:]
            for sample in daySamples {
                let sec = sample.date.timeIntervalSince1970.rounded()
                if let existing = bySecond[sec] {
                    if HealthSource.ranked(sample.source, existing.source)
                        || (sample.source == existing.source && sample.id.uuidString < existing.id.uuidString)
                    {
                        bySecond[sec] = sample
                    }
                } else {
                    bySecond[sec] = sample
                }
            }
            let kept = bySecond.values.sorted { $0.date < $1.date }
            guard !kept.isEmpty else { return nil }
            var points: [GlucosePoint] = []
            points.reserveCapacity(kept.count)
            var sum = 0.0
            var lo = Double.greatestFiniteMagnitude
            var hi = -Double.greatestFiniteMagnitude
            for sample in kept {
                let sec = sample.date.timeIntervalSince1970.rounded()
                let value = (sample.mgDl * 10).rounded() / 10
                points.append(GlucosePoint(epochSec: sec, mgDl: value))
                sum += value
                lo = min(lo, value)
                hi = max(hi, value)
                sourceCounts[sample.source.name, default: 0] += 1
            }
            let sources = sourceCounts.keys.sorted { lhs, rhs in
                let lc = sourceCounts[lhs] ?? 0
                let rc = sourceCounts[rhs] ?? 0
                return lc != rc ? lc > rc : lhs < rhs
            }
            let avg = ((sum / Double(points.count)) * 10).rounded() / 10
            return HealthGlucoseDay(
                id: day.description,
                sampleCount: points.count,
                avgMgDl: avg,
                minMgDl: lo,
                maxMgDl: hi,
                sources: sources,
                readings: points
            )
        }
    }

    static func dayRingSummary(on day: CalendarDay) -> DatabaseQuery<DayRingSummary?> {
        DatabaseQuery(nil) { db in
            guard let row = try Row.fetchOne(
                db, sql: "SELECT sample_count, avg_mg_dl FROM health_glucose_days WHERE id = ?", arguments: [day.description]
            ), let avg: Double = row["avg_mg_dl"] else { return nil }
            return DayRingSummary(sampleCount: row["sample_count"], avgMgDl: avg)
        }
    }
}

/// Shared day-level sleep, workout/activity, and ping marker builder used by both Strain & Stress and Blood Glucose.
enum DayImpactEvents {
    struct Result {
        var activities: [StrainDaySnapshot.ActivityBand]
        var pings: [StrainDaySnapshot.PingMark]
    }

    static func fetch(
        on day: CalendarDay,
        dayStart: Date,
        dayEnd: Date,
        whoop: WhoopDay?,
        in db: Database,
        calendar: Calendar
    ) throws -> Result {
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

        var bands: [StrainDaySnapshot.ActivityBand] = []

        if let sStart = whoop?.sleepStartAt, let sEnd = whoop?.sleepEndAt, sEnd > sStart {
            let mins = Int(sEnd.timeIntervalSince(sStart) / 60)
            bands.append(StrainDaySnapshot.ActivityBand(
                id: "sleep-\(day.description)",
                title: "Sleep",
                kind: .sleep,
                start: max(sStart, dayStart.addingTimeInterval(-3 * 3600)),
                end: sEnd,
                detail: "\(mins / 60)h \(mins % 60)m" + (whoop?.sleepScore.map { " · \($0)%" } ?? ""),
                strain: nil
            ))
        } else {
            // Fall back to Apple Health sleep when no WHOOP sleep covers this morning.
            let sleeps = try HealthSleep
                .filter(Column("ended_at") >= startText && Column("ended_at") < endText)
                .order(Column("ended_at").asc)
                .fetchAll(db)
            for sleep in sleeps where sleep.endedAt > sleep.startedAt {
                bands.append(StrainDaySnapshot.ActivityBand(
                    id: "health-sleep-\(sleep.key)",
                    title: "Sleep",
                    kind: .sleep,
                    start: max(sleep.startedAt, dayStart.addingTimeInterval(-3 * 3600)),
                    end: sleep.endedAt,
                    detail: sleep.asleepSeconds.hoursAndMinutes,
                    strain: nil
                ))
            }
        }

        func overlapsExisting(_ start: Date, _ end: Date) -> Bool {
            bands.contains { band in
                band.kind != .sleep && min(band.end, end).timeIntervalSince(max(band.start, start)) > 60
            }
        }

        for session in workouts {
            let end = session.endedAt ?? max(session.startedAt.addingTimeInterval(1800), .now)
            let mins = max(1, Int(end.timeIntervalSince(session.startedAt) / 60))
            bands.append(StrainDaySnapshot.ActivityBand(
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
            if let kcal = act.calories { parts.append("\(Int(kcal.rounded())) cal") }
            if let hr = act.averageHeartRate { parts.append("\(Int(hr.rounded())) bpm") }
            bands.append(StrainDaySnapshot.ActivityBand(
                id: "whoop-\(act.id)",
                title: act.name,
                kind: classify(act.activityType),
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
            if let kcal = act.activeKcal { parts.append("\(Int(kcal.rounded())) cal") }
            if let hr = act.averageHeartRate { parts.append("\(Int(hr.rounded())) bpm") }
            bands.append(StrainDaySnapshot.ActivityBand(
                id: "health-\(act.key)",
                title: act.title,
                kind: classify(act.activityType),
                start: act.startedAt,
                end: act.endedAt,
                detail: parts.joined(separator: " · "),
                strain: nil
            ))
        }

        bands.sort { $0.start < $1.start }

        let logs = try PingLog.on(day, in: db, calendar: calendar)
        let pingsByID = Dictionary(uniqueKeysWithValues: try Ping.fetchAll(db).map { ($0.id, $0) })
        let pingMarks: [StrainDaySnapshot.PingMark] = logs.compactMap { log in
            guard log.isPositive, let ping = pingsByID[log.pingID] else { return nil }
            let valueText: String? = switch ping.kind {
            case .boolean: log.value > 1 ? log.answer(for: ping) : nil
            case let .range(steps):
                (log.value >= 1 && log.value <= steps.count && !steps[log.value - 1].isEmpty)
                    ? "\(log.value) (\(steps[log.value - 1]))"
                    : "\(log.value)/\(steps.count)"
            }
            return StrainDaySnapshot.PingMark(
                id: log.id,
                at: log.loggedAt,
                name: ping.name,
                icon: ping.icon,
                color: ping.color ?? .fallback,
                valueText: valueText,
                note: log.note
            )
        }.sorted { $0.at < $1.at }

        return Result(activities: bands, pings: pingMarks)
    }

    static func classify(_ rawType: String) -> StrainDaySnapshot.ActivityBand.Kind {
        let lower = rawType.lowercased()
        if lower.contains("walk") || lower.contains("hik") { return .walk }
        if lower.contains("run") { return .run }
        if lower.contains("strength") || lower.contains("weight") || lower.contains("training") { return .workout }
        if lower.contains("cycl") || lower.contains("swim") || lower.contains("cardio") || lower.contains("row") { return .cardio }
        return .other
    }
}

/// Snapshot of one day's Blood Glucose chart, impact markers (meals, workouts/activities, sleep, pings), and daily
/// metabolic stats. Observe `query(for:)` asynchronously off the main thread.
struct GlucoseDaySnapshot: Equatable, Sendable {
    struct MealMark: Identifiable, Hashable, Sendable {
        var id: String
        var at: Date
        var title: String
        var calories: Double
        var carbs: Double
        var protein: Double
        var fat: Double
        var fiber: Double
        var foodCount: Int

        var macroSummary: String {
            var parts = ["\(Int(calories.rounded())) cal"]
            if carbs >= 0.5 { parts.append("\(Int(carbs.rounded()))g C") }
            if protein >= 0.5 { parts.append("\(Int(protein.rounded()))g P") }
            if fat >= 0.5 { parts.append("\(Int(fat.rounded()))g F") }
            return parts.joined(separator: " · ")
        }
    }

    var day: CalendarDay
    var readings: [GlucosePoint] = []
    var sources: [String] = []
    var meals: [MealMark] = []
    var activities: [StrainDaySnapshot.ActivityBand] = []
    var pings: [StrainDaySnapshot.PingMark] = []
    var windowStart: Date
    var windowEnd: Date
    var avgMgDl: Double?
    var minMgDl: Double?
    var maxMgDl: Double?
    var stdDevMgDl: Double?
    var lowCount: Int = 0
    var optimalCount: Int = 0
    var elevatedCount: Int = 0
    var highCount: Int = 0

    var latest: GlucosePoint? { readings.last }
    var latestZone: GlucoseZone? { latest.map { GlucoseZone.of($0.mgDl) } }

    var cvPercent: Double? {
        guard let avg = avgMgDl, let sd = stdDevMgDl, avg > 0 else { return nil }
        return (sd / avg) * 100
    }

    var totalCount: Int { lowCount + optimalCount + elevatedCount + highCount }

    var timeInRangePercent: Int? {
        guard totalCount > 0 else { return nil }
        return Int((Double(optimalCount) / Double(totalCount) * 100).rounded())
    }

    /// Clean Y-axis bounds that always show the 70–140 optimal band and expand in 20 mg/dL steps for spikes/lows.
    var yBounds: (min: Double, max: Double) {
        let lo = min(60.0, floor(((minMgDl ?? 70) - 10) / 20) * 20)
        let hi = max(180.0, ceil(((maxMgDl ?? 140) + 10) / 20) * 20)
        return (max(40, lo), min(400, hi))
    }

    static func empty(for day: CalendarDay, calendar: Calendar = .current) -> GlucoseDaySnapshot {
        let start = day.date(in: calendar)
        return GlucoseDaySnapshot(day: day, windowStart: start, windowEnd: start.addingTimeInterval(86_400))
    }

    static func query(for day: CalendarDay, calendar: Calendar = .current) -> DatabaseQuery<GlucoseDaySnapshot> {
        DatabaseQuery(.empty(for: day, calendar: calendar)) { db in
            let dayStart = day.date(in: calendar)
            let dayEnd = day.adding(days: 1).date(in: calendar)
            let whoop = try WhoopDay.fetchOne(db, key: day.description)
            let impact = try DayImpactEvents.fetch(on: day, dayStart: dayStart, dayEnd: dayEnd, whoop: whoop, in: db, calendar: calendar)

            let settings = try AppSettings.current.fetch(db)
            let foodEntries = try FoodEntry.filter(Column("day") == day.description).fetchAll(db)
            let mealMarks: [MealMark] = FoodLog.sections(foodEntries, sections: settings.nutrition.mealSections, hideEmpty: true).compactMap { group -> MealMark? in
                guard let first = group.rows.first else { return nil }
                let id: String
                let title: String
                switch group.slot {
                case let .section(section):
                    id = "meal-\(section.id)"
                    title = section.name
                case let .hour(hour):
                    id = "meal-hour-\(hour)"
                    title = group.rows.count == 1 ? first.entry.food.name : "Meal"
                }
                return MealMark(
                    id: id,
                    at: day.date(atMinute: first.entry.minute, in: calendar),
                    title: title,
                    calories: group.totals[.energy] ?? 0,
                    carbs: group.totals[.carbs] ?? 0,
                    protein: group.totals[.protein] ?? 0,
                    fat: group.totals[.fat] ?? 0,
                    fiber: group.totals[.fiber] ?? 0,
                    foodCount: group.rows.count
                )
            }.sorted { $0.at < $1.at }

            let isToday = day == CalendarDay(.now, in: calendar)
            let sleepStart = impact.activities.first(where: { $0.kind == .sleep })?.start
            let windowStart = max(dayStart.addingTimeInterval(-3 * 3600), min(dayStart, sleepStart ?? dayStart))

            // Read adjacent days by PK so overnight sleep and timezone transitions keep a continuous curve.
            let neighborIDs = [day.adding(days: -1).description, day.description, day.adding(days: 1).description]
            let rows = try HealthGlucoseDay.fetchAll(db, keys: neighborIDs)
            let dayRow = rows.first { $0.id == day.description }
            let rawPoints = rows.flatMap(\.readings)
            let rawWindowEnd = isToday ? max(Date.now, dayStart.addingTimeInterval(3600)) : dayEnd
            let minEpoch = windowStart.timeIntervalSince1970
            let maxEpoch = rawWindowEnd.timeIntervalSince1970

            var seen = Set<Double>()
            let points = rawPoints
                .filter { $0.epochSec >= minEpoch && $0.epochSec <= maxEpoch && seen.insert($0.epochSec).inserted }
                .sorted { $0.epochSec < $1.epochSec }

            // Daily summary stats cover only samples on `day` itself (not pre-midnight sleep tail from yesterday).
            let dayStartEpoch = dayStart.timeIntervalSince1970
            let dayEndEpoch = dayEnd.timeIntervalSince1970
            let dayPoints = points.filter { $0.epochSec >= dayStartEpoch && $0.epochSec < dayEndEpoch }

            var avg: Double?
            var lo: Double?
            var hi: Double?
            var sd: Double?
            var lowC = 0, optC = 0, elevC = 0, highC = 0
            if !dayPoints.isEmpty {
                var sum = 0.0
                var minVal = Double.greatestFiniteMagnitude
                var maxVal = -Double.greatestFiniteMagnitude
                for pt in dayPoints {
                    sum += pt.mgDl
                    minVal = min(minVal, pt.mgDl)
                    maxVal = max(maxVal, pt.mgDl)
                    switch GlucoseZone.of(pt.mgDl) {
                    case .low: lowC += 1
                    case .optimal: optC += 1
                    case .elevated: elevC += 1
                    case .high: highC += 1
                    }
                }
                let mean = sum / Double(dayPoints.count)
                avg = (mean * 10).rounded() / 10
                lo = minVal
                hi = maxVal
                if dayPoints.count >= 2 {
                    let variance = dayPoints.reduce(0.0) { $0 + ($1.mgDl - mean) * ($1.mgDl - mean) } / Double(dayPoints.count)
                    sd = (variance.squareRoot() * 10).rounded() / 10
                }
            }

            let lastData = points.last?.date ?? dayStart.addingTimeInterval(3600)
            let windowEnd = isToday ? max(Date.now, lastData) : dayEnd

            return GlucoseDaySnapshot(
                day: day,
                readings: points,
                sources: dayRow?.sources ?? [],
                meals: mealMarks,
                activities: impact.activities,
                pings: impact.pings,
                windowStart: windowStart,
                windowEnd: max(windowStart.addingTimeInterval(3600), windowEnd),
                avgMgDl: avg,
                minMgDl: lo,
                maxMgDl: hi,
                stdDevMgDl: sd,
                lowCount: lowC,
                optimalCount: optC,
                elevatedCount: elevC,
                highCount: highC
            )
        }
    }

    func selection(
        atX x: Double,
        plotWidth: Double,
        mealHitRadius: Double = 12,
        pingHitRadius: Double = 10,
        activityHitRadius: Double = 6
    ) -> GlucoseChartSelection {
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

        let maxGap: TimeInterval = 20 * 60
        let reading = readings
            .min { abs($0.epochSec - targetEpoch) < abs($1.epochSec - targetEpoch) }
            .flatMap { abs($0.epochSec - targetEpoch) <= maxGap ? $0 : nil }

        let matchingMeals = meals.filter { meal in
            let mealX = min(1, max(0, (meal.at.timeIntervalSince1970 - start) / span)) * width
            return abs(mealX - clampedX) <= mealHitRadius
        }

        let matchingActivities = activities.filter { band in
            let bandStart = band.start.timeIntervalSince1970
            let bandEnd = band.end.timeIntervalSince1970
            return targetEpoch >= bandStart - activityRadiusSec && targetEpoch <= bandEnd + activityRadiusSec
        }

        let matchingPings = pings.filter { ping in
            let pingX = min(1, max(0, (ping.at.timeIntervalSince1970 - start) / span)) * width
            return abs(pingX - clampedX) <= pingHitRadius
        }

        return GlucoseChartSelection(
            date: targetDate,
            reading: reading,
            meals: matchingMeals,
            activities: matchingActivities,
            pings: matchingPings
        )
    }
}

struct GlucoseChartSelection: Equatable, Sendable {
    var date: Date
    var reading: GlucosePoint?
    var meals: [GlucoseDaySnapshot.MealMark]
    var activities: [StrainDaySnapshot.ActivityBand]
    var pings: [StrainDaySnapshot.PingMark]
}
