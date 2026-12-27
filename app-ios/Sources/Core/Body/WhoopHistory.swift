import Foundation
import GRDB

/// Everything WHOOP measures that has a history to chart: its scores, and any key statistic its home screen lists.
enum WhoopMetric: Hashable, Sendable {
    case strain, recovery, sleepPerformance, sleepDuration, respiratoryRate
    case keyStat(WhoopKeyStat.ID, title: String)
}

/// One day's value of every WHOOP metric.
struct WhoopHistoryDay: Equatable, Sendable {
    var day: CalendarDay
    var strain: Double?
    var recovery: Double?
    var sleepPerformance: Double?
    var sleepHours: Double?
    var respiratoryRate: Double?
    var restingHeartRate: Double?
    var hrv: Double?
    var keyStats: [WhoopKeyStat.ID: WhoopKeyStat.Reading]

    /// Names its columns, since a row's minute-by-minute series are most of its size.
    static let all = DatabaseQuery<[WhoopHistoryDay]>([]) { db in
        try Row.fetchAll(db, sql: """
            SELECT id, strain, recovery_score, sleep_score, sleep_seconds, respiratory_rate, resting_heart_rate, hrv_ms, key_stats FROM whoop_days ORDER BY id
            """).compactMap { row in
            guard let day = CalendarDay(row["id"] as String) else { return nil }
            let seconds: Double? = row["sleep_seconds"]
            return WhoopHistoryDay(
                day: day, strain: row["strain"], recovery: row["recovery_score"], sleepPerformance: row["sleep_score"],
                sleepHours: seconds.map { $0 / 3600 }, respiratoryRate: row["respiratory_rate"],
                restingHeartRate: row["resting_heart_rate"], hrv: row["hrv_ms"],
                keyStats: Dictionary((WhoopDay.keyStats(row) ?? []).compactMap { stat in stat.reading.map { (stat.id, $0) } }, uniquingKeysWith: { $1 })
            )
        }
    }

    func value(_ metric: WhoopMetric) -> Double? {
        switch metric {
        case .strain: strain
        case .recovery: recovery
        case .sleepPerformance: sleepPerformance
        case .sleepDuration: sleepHours
        case .respiratoryRate: respiratoryRate
        // Every day has these two, whether or not WHOOP's home screen lists them.
        case .keyStat("RHR", _): restingHeartRate ?? keyStats["RHR"]?.value
        case .keyStat("HRV", _): hrv ?? keyStats["HRV"]?.value
        case let .keyStat(id, _): keyStats[id]?.value
        }
    }
}

extension WhoopKeyStat {
    /// A statistic as a number to chart. The server keeps it as WHOOP displays it.
    struct Reading: Equatable, Sendable {
        enum Unit { case number, percent, hours }

        var value: Double
        var unit: Unit
    }

    /// "8,420" is 8420, "45%" is 45 percent, and "7:45" is 7.75 hours. Nil for WHOOP's dashes.
    var reading: Reading? {
        let text = value.replacing(",", with: "").trimmingCharacters(in: .whitespaces)
        let parts = text.split(separator: ":")
        if parts.count == 2, let hours = Double(parts[0]), let minutes = Double(parts[1]) {
            return Reading(value: hours + minutes / 60, unit: .hours)
        }
        if text.hasSuffix("%") { return Double(text.dropLast()).map { Reading(value: $0, unit: .percent) } }
        return Double(text).map { Reading(value: $0, unit: .number) }
    }

    /// WHOOP writes its titles in capitals and lets the owner pick the statistics, so one not named here is only recased.
    var displayTitle: String {
        switch key {
        case "RESTORATIVE_SLEEP_PERCENT": "Restorative Sleep"
        case "REM_SLEEP_DURATION": "Restorative Sleep (hrs)"
        case "VO2_MAX": "VO₂ Max"
        case "STEPS": "Steps"
        default: title.capitalized
        }
    }

    var metric: WhoopMetric { .keyStat(id, title: displayTitle) }
}
