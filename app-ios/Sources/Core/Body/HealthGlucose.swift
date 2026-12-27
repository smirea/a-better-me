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

    /// Overlapping samples from a secondary source within this window of a higher-priority source's reading are
    /// suppressed so switching sensors (e.g. Lingo -> Stelo) or logging fingersticks never zigzags or double-counts.
    static let crossSourceOverlapWindow: TimeInterval = 5 * 60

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

    /// Groups raw Apple Health samples into one `HealthGlucoseDay` per local calendar day. When multiple sources write
    /// overlapping readings on the same day (e.g. wearing Lingo and Stelo together, or a fingerstick beside a CGM),
    /// sources are ordered by `HealthSource.rank` then sample count; readings from a lower-priority source within 5
    /// minutes of a kept reading from another source are dropped so the curve and stats never double-count.
    static func grouped(_ samples: [HealthGlucoseSample], calendar: Calendar) -> [HealthGlucoseDay] {
        let valid = samples.filter { $0.mgDl > 0 && $0.mgDl.isFinite }
        let byDay = Dictionary(grouping: valid) { CalendarDay($0.date, in: calendar) }
        return byDay.keys.sorted().compactMap { day in
            let daySamples = byDay[day]!
            var countByBundle: [String: Int] = [:]
            for sample in daySamples { countByBundle[sample.source.bundle, default: 0] += 1 }

            let orderedSources = Dictionary(grouping: daySamples, by: \.source).keys.sorted { lhs, rhs in
                if lhs.rank != rhs.rank { return lhs.rank < rhs.rank }
                let lc = countByBundle[lhs.bundle] ?? 0
                let rc = countByBundle[rhs.bundle] ?? 0
                if lc != rc { return lc > rc }
                return lhs.bundle < rhs.bundle
            }

            let samplesBySource = Dictionary(grouping: daySamples, by: \.source)
            var kept: [(sec: Double, mgDl: Double, source: HealthSource)] = []
            var keptEpochsBySource: [String: [Double]] = [:]

            for source in orderedSources {
                let sourceSamples = (samplesBySource[source] ?? []).sorted {
                    ($0.date, $0.id.uuidString) < ($1.date, $1.id.uuidString)
                }
                // Collapse identical rounded seconds within the same source.
                var deduped: [(sec: Double, mgDl: Double)] = []
                for sample in sourceSamples {
                    let sec = sample.date.timeIntervalSince1970.rounded()
                    let value = (sample.mgDl * 10).rounded() / 10
                    if deduped.last?.sec == sec { continue }
                    deduped.append((sec, value))
                }
                let otherEpochs = keptEpochsBySource
                    .filter { $0.key != source.bundle }
                    .values
                    .flatMap { $0 }
                    .sorted()
                var acceptedForSource: [Double] = []
                var otherIdx = 0
                for item in deduped {
                    while otherIdx < otherEpochs.count, otherEpochs[otherIdx] < item.sec - crossSourceOverlapWindow {
                        otherIdx += 1
                    }
                    if otherIdx < otherEpochs.count, otherEpochs[otherIdx] <= item.sec + crossSourceOverlapWindow {
                        continue
                    }
                    kept.append((item.sec, item.mgDl, source))
                    acceptedForSource.append(item.sec)
                }
                if !acceptedForSource.isEmpty {
                    keptEpochsBySource[source.bundle, default: []].append(contentsOf: acceptedForSource)
                }
            }

            kept.sort { $0.sec < $1.sec }
            guard !kept.isEmpty else { return nil }

            var sourceCounts: [String: Int] = [:]
            for item in kept { sourceCounts[item.source.name, default: 0] += 1 }
            let sources = sourceCounts.keys.sorted { lhs, rhs in
                let lc = sourceCounts[lhs] ?? 0
                let rc = sourceCounts[rhs] ?? 0
                return lc != rc ? lc > rc : lhs < rhs
            }
            let points = kept.map { GlucosePoint(epochSec: $0.sec, mgDl: $0.mgDl) }
            return Self.make(id: day.description, readings: points, sources: sources)
        }
    }

    /// Merges newly read boundary-day readings into an existing row without dropping older readings that predated the
    /// read window (prevents data loss when a time-zone change shifts readings across the 30-day cutoff).
    static func merging(_ existing: HealthGlucoseDay, with incoming: HealthGlucoseDay) -> HealthGlucoseDay {
        var bySec: [Double: Double] = Dictionary(uniqueKeysWithValues: existing.readings.map { ($0.epochSec, $0.mgDl) })
        for pt in incoming.readings {
            if bySec[pt.epochSec] == nil { bySec[pt.epochSec] = pt.mgDl }
        }
        let merged = bySec.keys.sorted().map { GlucosePoint(epochSec: $0, mgDl: bySec[$0]!) }
        var sources = existing.sources
        for name in incoming.sources where !sources.contains(name) { sources.append(name) }
        return Self.make(id: existing.id, readings: merged, sources: sources)
    }

    private static func make(id: String, readings: [GlucosePoint], sources: [String]) -> HealthGlucoseDay {
        guard !readings.isEmpty else {
            return HealthGlucoseDay(id: id, sampleCount: 0, avgMgDl: nil, minMgDl: nil, maxMgDl: nil, sources: sources, readings: [])
        }
        let values = readings.map(\.mgDl)
        let avg = ((values.reduce(0, +) / Double(values.count)) * 10).rounded() / 10
        return HealthGlucoseDay(
            id: id,
            sampleCount: readings.count,
            avgMgDl: avg,
            minMgDl: values.min(),
            maxMgDl: values.max(),
            sources: sources,
            readings: readings
        )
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

/// Shared day-level sleep, workout/activity, ping marker builder, and tap hit-testing used by both Strain & Stress and
/// Blood Glucose.
enum DayImpactEvents {
    struct Result {
        var activities: [StrainDaySnapshot.ActivityBand]
        var pings: [StrainDaySnapshot.PingMark]
    }

    struct BaseSelection: Equatable, Sendable {
        var targetEpoch: Double
        var date: Date
        var activities: [StrainDaySnapshot.ActivityBand]
        var pings: [StrainDaySnapshot.PingMark]
    }

    static func select(
        atX x: Double,
        plotWidth: Double,
        windowStart: Date,
        windowEnd: Date,
        activities: [StrainDaySnapshot.ActivityBand],
        pings: [StrainDaySnapshot.PingMark],
        pingHitRadius: Double = 10,
        activityHitRadius: Double = 6
    ) -> BaseSelection {
        let start = windowStart.timeIntervalSince1970
        let end = max(start + 3600, windowEnd.timeIntervalSince1970)
        let span = end - start
        let width = max(1, plotWidth)
        let clampedX = min(width, max(0, x))
        let targetEpoch = start + (clampedX / width) * span
        let pxPerSec = width / span
        let activityRadiusSec = activityHitRadius / pxPerSec

        let matchingActivities = activities.filter { band in
            let bandStart = band.start.timeIntervalSince1970
            let bandEnd = band.end.timeIntervalSince1970
            return targetEpoch >= bandStart - activityRadiusSec && targetEpoch <= bandEnd + activityRadiusSec
        }
        let matchingPings = pings.filter { ping in
            let pingX = min(1, max(0, (ping.at.timeIntervalSince1970 - start) / span)) * width
            return abs(pingX - clampedX) <= pingHitRadius
        }
        return BaseSelection(
            targetEpoch: targetEpoch,
            date: Date(timeIntervalSince1970: targetEpoch),
            activities: matchingActivities,
            pings: matchingPings
        )
    }

    static func nearest<P>(in points: [P], epoch: (P) -> Double, to targetEpoch: Double, maxGap: TimeInterval) -> P? {
        points
            .min { abs(epoch($0) - targetEpoch) < abs(epoch($1) - targetEpoch) }
            .flatMap { abs(epoch($0) - targetEpoch) <= maxGap ? $0 : nil }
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

        // A tracker can detect just part of a longer session. Keep the longer recording intact,
        // including its own totals. For equal spans prefer WHOOP, which also has strain.
        let workoutBands = bands
        func matches(_ band: StrainDaySnapshot.ActivityBand, _ start: Date, _ end: Date) -> Bool {
            band.kind != .sleep && HealthActivity.sameSession((band.start, band.end), (start, end))
        }

        for act in whoopActs {
            if workoutBands.contains(where: { matches($0, act.startedAt, act.endedAt) }) { continue }
            let duration = act.endedAt.timeIntervalSince(act.startedAt)
            if healthActs.contains(where: { health in
                health.endedAt.timeIntervalSince(health.startedAt) > duration &&
                    HealthActivity.sameSession((act.startedAt, act.endedAt), (health.startedAt, health.endedAt))
            }) { continue }
            var parts = [act.durationSeconds.hoursAndMinutes]
            if let strain = act.strain { parts.append("\(strain.formatted(.number.precision(.fractionLength(1)))) strain") }
            if let kcal = act.calories { parts.append(NutritionFormat.amount(kcal, .kcal)) }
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

        let recordedBands = bands
        for act in healthActs {
            if recordedBands.contains(where: { matches($0, act.startedAt, act.endedAt) }) { continue }
            let duration = act.endedAt.timeIntervalSince(act.startedAt)
            var parts = [duration.hoursAndMinutes]
            if let kcal = act.activeKcal { parts.append(NutritionFormat.amount(kcal, .kcal)) }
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

    /// Consecutive food entries within this gap (minutes) merge into one meal event on the glucose chart so a 12:00
    /// lunch and 14:30 snack become distinct markers, and a 00:30 late snack stays separate from 19:00 dinner.
    static let mealClusterGapMinutes = 30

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

    /// Clusters food entries on `day` by actual eating time (`mealClusterGapMinutes`) rather than meal sections.
    static func clusterMeals(
        _ entries: [LoggedFood],
        on day: CalendarDay,
        sections: [MealSection],
        calendar: Calendar
    ) -> [MealMark] {
        let sorted = entries.sorted { ($0.minute, $0.entry.key) < ($1.minute, $1.entry.key) }
        guard !sorted.isEmpty else { return [] }

        var clusters: [[LoggedFood]] = []
        for entry in sorted {
            if let lastMinute = clusters.last?.last?.minute, entry.minute - lastMinute <= mealClusterGapMinutes {
                clusters[clusters.count - 1].append(entry)
            } else {
                clusters.append([entry])
            }
        }

        let firstSectionStart = sections.first?.start ?? 0
        var usedSectionNames: Set<String> = []
        return clusters.enumerated().map { index, cluster in
            let first = cluster[0]
            var calories = 0.0, carbs = 0.0, protein = 0.0, fat = 0.0, fiber = 0.0
            for entry in cluster {
                let a = entry.amounts
                calories += a[.energy] ?? 0
                carbs += a[.carbs] ?? 0
                protein += a[.protein] ?? 0
                fat += a[.fat] ?? 0
                fiber += a[.fiber] ?? 0
            }
            let title: String
            if first.minute < firstSectionStart {
                // Minutes before the first daytime section (e.g. 00:30) belong to late night, not evening Dinner.
                title = cluster.count == 1 ? first.food.name : "Late Snack"
            } else if !sections.isEmpty {
                let section = sections.section(at: first.minute)
                if usedSectionNames.insert(section.name).inserted {
                    title = section.name
                } else {
                    title = cluster.count == 1 ? first.food.name : section.name
                }
            } else {
                title = cluster.count == 1 ? first.food.name : "Meal"
            }
            return MealMark(
                id: "meal-\(first.minute)-\(index)",
                at: day.date(atMinute: first.minute, in: calendar),
                title: title,
                calories: calories,
                carbs: carbs,
                protein: protein,
                fat: fat,
                fiber: fiber,
                foodCount: cluster.count
            )
        }
    }

    static func query(for day: CalendarDay, calendar: Calendar = .current) -> DatabaseQuery<GlucoseDaySnapshot> {
        DatabaseQuery(.empty(for: day, calendar: calendar)) { db in
            let dayStart = day.date(in: calendar)
            let dayEnd = day.adding(days: 1).date(in: calendar)
            let whoop = try WhoopDay.fetchOne(db, key: day.description)
            let impact = try DayImpactEvents.fetch(on: day, dayStart: dayStart, dayEnd: dayEnd, whoop: whoop, in: db, calendar: calendar)

            let settings = try AppSettings.current.fetch(db)
            let foodEntries = try LoggedFood.on(day).fetch(db)
            let allMeals = clusterMeals(foodEntries, on: day, sections: settings.nutrition.mealSections, calendar: calendar)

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
            let windowEnd = max(windowStart.addingTimeInterval(3600), isToday ? max(Date.now, lastData) : dayEnd)

            // Exclude markers after `windowEnd` so pre-logged future meals never clamp onto today's right edge.
            let visibleMeals = allMeals.filter { $0.at >= windowStart && $0.at <= windowEnd }
            let visiblePings = impact.pings.filter { $0.at >= windowStart && $0.at <= windowEnd }
            let visibleActivities = impact.activities.filter { $0.end >= windowStart && $0.start <= windowEnd }

            return GlucoseDaySnapshot(
                day: day,
                readings: points,
                sources: dayRow?.sources ?? [],
                meals: visibleMeals,
                activities: visibleActivities,
                pings: visiblePings,
                windowStart: windowStart,
                windowEnd: windowEnd,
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
        let base = DayImpactEvents.select(
            atX: x,
            plotWidth: plotWidth,
            windowStart: windowStart,
            windowEnd: windowEnd,
            activities: activities,
            pings: pings,
            pingHitRadius: pingHitRadius,
            activityHitRadius: activityHitRadius
        )
        let start = windowStart.timeIntervalSince1970
        let span = max(3600, windowEnd.timeIntervalSince1970 - start)
        let width = max(1, plotWidth)
        let clampedX = min(width, max(0, x))

        let reading = DayImpactEvents.nearest(in: readings, epoch: \.epochSec, to: base.targetEpoch, maxGap: 20 * 60)
        let matchingMeals = meals.filter { meal in
            let mealX = min(1, max(0, (meal.at.timeIntervalSince1970 - start) / span)) * width
            return abs(mealX - clampedX) <= mealHitRadius
        }
        return GlucoseChartSelection(
            date: base.date,
            reading: reading,
            meals: matchingMeals,
            activities: base.activities,
            pings: base.pings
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
