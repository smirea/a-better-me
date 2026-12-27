import Foundation
import GRDB

/// What the Dashboard's WHOOP section draws beside the stress chart: the latest cycle's scores and statistics, and the
/// seven days ending with it.
struct WhoopDashboard: Equatable, Sendable {
    var latest: WhoopSnapshot
    var keyStats: [WhoopKeyStat]
    /// Oldest first; a day WHOOP has no row for is missing.
    var week: [WhoopSnapshot]

    /// Names its columns, since a row's minute-by-minute series are most of its size.
    static let query = DatabaseQuery<WhoopDashboard?>(nil) { db in
        let rows = try Row.fetchAll(db, sql: "SELECT \(WhoopSnapshot.columns), key_stats FROM whoop_days ORDER BY id DESC LIMIT 7")
        guard let first = rows.first else { return nil }
        let latest = WhoopSnapshot(row: first)
        let start = CalendarDay(latest.id)?.adding(days: -6).description ?? latest.id
        return WhoopDashboard(
            latest: latest,
            keyStats: WhoopDay.keyStats(first) ?? [],
            week: rows.map(WhoopSnapshot.init(row:)).filter { $0.id >= start }.reversed()
        )
    }
}

extension WhoopSnapshot {
    fileprivate static let columns = """
    id, synced_at, sleep_score, recovery_score, strain, strain_target, strain_target_low, strain_target_high, hrv_ms, kilojoules
    """

    init(row: Row) {
        self.init(
            id: row["id"], syncedAt: row["synced_at"], sleepScore: row["sleep_score"], recoveryScore: row["recovery_score"], strain: row["strain"],
            strainTarget: row["strain_target"], strainTargetLow: row["strain_target_low"], strainTargetHigh: row["strain_target_high"],
            hrvMs: row["hrv_ms"], kilojoules: row["kilojoules"]
        )
    }

    static func latest(_ db: Database) throws -> WhoopSnapshot? {
        try Row.fetchOne(db, sql: "SELECT \(columns) FROM whoop_days ORDER BY id DESC LIMIT 1").map(WhoopSnapshot.init(row:))
    }
}
