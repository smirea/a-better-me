import Foundation
import GRDB

/// What logging a ping records: that it happened, or a step on a scale. The raw `kind` column holds the schema's
/// `PING_KINDS`, and a range's step labels are the `steps` column.
enum PingKind: Hashable, Sendable {
    case boolean
    /// One label per step in order, empty for a step without one, so the count is the number of steps.
    case range([String])

    static let stepLimits = 2...10

    var steps: [String] {
        switch self {
        case .boolean: []
        case let .range(steps): steps
        }
    }
}

/// A ping's swatch, stored by id (the schema's `PING_COLORS`). The app holds each one's color.
enum PingColor: String, CaseIterable, Sendable {
    case red, orange, yellow, lime, green, teal, sky, blue, violet, purple, pink, tan

    /// What a ping without a color draws in: the tint pings had before they had colors.
    static let fallback = PingColor.teal

    /// The swatch a new ping starts on: the first no ping draws in yet, or, once all twelve are taken, the one fewest
    /// draw in. A ping without a color draws in `fallback`, so it takes that swatch.
    static func unused(by pings: [Ping]) -> PingColor {
        let counts = Dictionary(pings.map { ($0.color ?? fallback, 1) }, uniquingKeysWith: +)
        return allCases.min { counts[$0, default: 0] < counts[$1, default: 0] } ?? fallback
    }
}

/// A row of the synced `pings` table: something the owner logs in a tap, such as a glass of water or a mood from 1 to 5.
struct Ping: Stamped {
    static let table = "pings"

    var id: UUID
    var name: String
    /// An SF Symbol name.
    var icon: String
    /// Nil for a ping made before pings had colors, and for a swatch this app doesn't know.
    var color: PingColor?
    var kind: PingKind
    var symptom: Symptom?
    var answers: PingAnswers { symptom?.answers ?? .presence }
    /// Orders the pings everywhere they list, lowest first.
    var position: Int
    var createdAt: Date
    var updatedAt: Date

    init(id: UUID = UUID(), name: String, icon: String, color: PingColor? = nil, kind: PingKind, position: Int = 0, at date: Date = .now) {
        self.id = id
        self.name = name
        self.icon = icon
        self.color = color
        self.kind = kind
        self.position = position
        createdAt = date
        updatedAt = date
    }

    init(row: Row) throws {
        id = try row.uuid("id")
        name = row["name"]
        icon = row["icon"]
        color = (row["color"] as String?).flatMap(PingColor.init(rawValue:))
        kind = (row["kind"] as String?) == "range" ? .range(try row.json("steps")) : .boolean
        symptom = (row["symptom"] as String?).flatMap(Symptom.init)
        position = row["position"]
        createdAt = try row.instant("created_at")
        updatedAt = try row.instant("updated_at")
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = key
        container["name"] = name
        container["icon"] = icon
        container["color"] = color?.rawValue
        switch kind {
        case .boolean: container["kind"] = "boolean"
        case .range: container["kind"] = "range"
        }
        container["steps"] = try RowJSON.text(kind.steps)
        container["symptom"] = symptom?.rawValue
        container["position"] = position
        container["created_at"] = Instant.text(createdAt)
        container["updated_at"] = Instant.text(updatedAt)
    }
}

/// A local answer, or a read-only projection of a linked Health sample.
struct PingLog: SyncedRecord {
    static let table = "ping_logs"

    var id: UUID
    var pingID: UUID
    var loggedAt: Date
    var value: Int
    var note: String
    /// Preserve what an answer meant even if the link later changes.
    var symptom: Symptom?
    var source: String?
    var endedAt: Date?
    var isImported: Bool { source != nil }
    var isPositive: Bool { value > 0 }

    func isCompatible(with ping: Ping) -> Bool {
        symptom == nil || symptom == ping.symptom
    }

    func answer(for ping: Ping) -> String {
        (symptom?.answers ?? ping.answers).label(value)
    }

    init(id: UUID = UUID(), pingID: UUID, value: Int = 1, note: String = "", at date: Date = .now) {
        self.id = id
        self.pingID = pingID
        self.value = value
        self.note = note
        loggedAt = date
    }

    init(row: Row) throws {
        id = try row.uuid("id")
        pingID = try row.uuid("ping_id")
        loggedAt = try row.instant("logged_at")
        value = row["value"]
        note = row["note"]
        symptom = (row["symptom"] as String?).flatMap(Symptom.init)
        if row.hasColumn("source") {
            source = row["source"]
            endedAt = try row.instant("ended_at", optional: true)
        }
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = key
        container["ping_id"] = Ping.key(pingID)
        container["logged_at"] = Instant.text(loggedAt)
        container["value"] = value
        container["note"] = note
        container["symptom"] = symptom?.rawValue
    }
}

extension Ping {
    static let all = DatabaseQuery([Ping]()) { try ordered($0) }

    static let count = DatabaseQuery(0) { try Ping.fetchCount($0) }

    static func ordered(_ db: Database) throws -> [Ping] {
        try Ping.fetchAll(db).sorted { ($0.position, $0.createdAt) < ($1.position, $1.createdAt) }
    }
}

extension PingLog {
    /// Joining here makes a link reversible without copying or deleting Health history. The app's own
    /// samples stay hidden behind the editable original, including during a pending deletion.
    /// If the entire ping was removed and added back, its Health archive is still available.
    static let readings = """
        SELECT id, ping_id, logged_at, value, note, symptom, NULL AS source, NULL AS ended_at FROM ping_logs
        UNION ALL
        SELECT h.id, p.id, h.started_at, h.value, '', h.symptom, h.source, h.ended_at
        FROM health_symptoms h JOIN pings p ON p.symptom = h.symptom
        WHERE h.log_id IS NULL OR (
            NOT EXISTS (SELECT 1 FROM ping_logs l WHERE l.id = h.log_id)
            AND NOT EXISTS (SELECT 1 FROM _pending_symptoms w WHERE w.id = h.log_id)
        )
        """

    static func since(_ date: Date, in db: Database) throws -> [PingLog] {
        try fetchAll(db, sql: "SELECT * FROM (\(readings)) WHERE logged_at >= ?", arguments: [Instant.text(date)])
    }

    static func on(_ day: CalendarDay, in db: Database, calendar: Calendar = .current) throws -> [PingLog] {
        try fetchAll(db, sql: "SELECT * FROM (\(readings)) WHERE logged_at >= ? AND logged_at < ?",
                     arguments: [Instant.text(day.date(in: calendar)), Instant.text(day.adding(days: 1).date(in: calendar))])
    }

    /// A negative answer still completes a check-in.
    static func pingsLogged(on day: CalendarDay) -> DatabaseQuery<Int> {
        DatabaseQuery(0) { db in
            try Int.fetchOne(db, sql: "SELECT COUNT(DISTINCT ping_id) FROM (\(readings)) WHERE logged_at >= ? AND logged_at < ?",
                             arguments: [Instant.text(day.date(in: .current)), Instant.text(day.adding(days: 1).date(in: .current))]) ?? 0
        }
    }

    /// When a ping picked on `day` is logged: now on today, and the clock's time of day on any other day, as the Food
    /// Log logs a food onto the day it shows. The time keeps its seconds, so two logs a moment apart keep their order.
    static func instant(on day: CalendarDay, now: Date = .now, calendar: Calendar = .current) -> Date {
        let today = CalendarDay(now, in: calendar)
        guard day != today else { return now }
        // Elapsed seconds since midnight can spill into tomorrow on a short daylight-saving day.
        let minute = day.date(atMinute: now.minuteOfDay(in: calendar), in: calendar)
        return minute + now.timeIntervalSince(calendar.dateInterval(of: .minute, for: now)!.start)
    }

    /// Both the drawer ring and its write use the same candidate from the selected day's logs.
    static func correction(for ping: Ping, at time: Date, among logs: [PingLog]) -> PingLog? {
        let recent = logs.lazy.filter {
            !$0.isImported && $0.pingID == ping.id && (0...600).contains(time.timeIntervalSince($0.loggedAt))
        }.max { $0.loggedAt < $1.loggedAt }
        guard let recent, recent.isCompatible(with: ping) else { return nil }
        return recent
    }

    /// Whether the ping was ever logged. A log's value means a step of the ping as it was, so the editor fixes the
    /// kind and the number of steps from the first log on. Nil is a ping not made yet.
    static func exists(for pingID: UUID?) -> DatabaseQuery<Bool> {
        DatabaseQuery(false) { db in
            guard let pingID else { return false }
            return try !PingLog.filter(Column("ping_id") == Ping.key(pingID)).isEmpty(db)
        }
    }

    /// Every log of one ping, newest first.
    static func history(_ pingID: UUID) -> DatabaseQuery<[PingLog]> {
        DatabaseQuery([]) { db in
            try fetchAll(db, sql: "SELECT * FROM (\(readings)) WHERE ping_id = ? ORDER BY logged_at DESC", arguments: [Ping.key(pingID)])
        }
    }
}

extension LocalStore {
    /// Inserts a new ping after the last one, or updates an existing one in place.
    func savePing(_ ping: Ping) {
        write { db in
            if let symptom = ping.symptom {
                guard ping.kind == .boolean, try Ping.filter(Column("symptom") == symptom.rawValue && Column("id") != ping.key).isEmpty(db) else { return }
            }
            var saved = ping
            saved.updatedAt = .now
            if let previous = try Ping.fetchOne(db, key: saved.key) {
                if previous.symptom != saved.symptom { try SymptomWrite.cancelSaves(for: saved.id, in: db) }
            } else {
                saved.position = (try Ping.fetchAll(db).map(\.position).max() ?? -1) + 1
            }
            try Self.put(saved, in: db)
        }
    }

    /// The ping and every log of it.
    @discardableResult
    func deletePing(_ id: UUID) -> RestorePoint {
        restorably { db, point in
            try SymptomWrite.cancelSaves(for: id, in: db)
            try point.delete(PingLog.self, where: "ping_id", is: Ping.key(id), in: db)
            try point.delete(Ping.self, id: id, in: db)
        }
    }

    /// Stores `order` as the pings' positions, writing only the rows that moved.
    func orderPings(_ order: [UUID]) {
        write { db in
            for (position, id) in order.enumerated() {
                guard let existing = try Ping.fetchOne(db, key: Ping.key(id)), existing.position != position else { continue }
                var moved = existing
                moved.position = position
                try moved.update(db, from: existing)
            }
        }
    }

    func logFromDrawer(_ log: PingLog) {
        write { db in
            guard let ping = try Ping.fetchOne(db, key: Ping.key(log.pingID)) else { return }
            // Resolve against committed local rows inside the serial write. The drawer observer can be
            // several taps behind, and its latest answer may be a read-only Health sample.
            let logs = try PingLog.on(CalendarDay(log.loggedAt), in: db)
            if let recent = PingLog.correction(for: ping, at: log.loggedAt, among: logs) {
                try Self.editPingLog(recent, ping: ping, in: db) { $0.value = log.value }
            } else {
                try Self.insertPingLog(log, ping: ping, in: db)
            }
        }
    }

    func logPings(_ logs: [PingLog]) {
        write { db in
            for log in logs where !log.isImported {
                guard let ping = try Ping.fetchOne(db, key: Ping.key(log.pingID)) else { continue }
                try Self.insertPingLog(log, ping: ping, in: db)
            }
        }
    }

    private nonisolated static func insertPingLog(_ entry: PingLog, ping: Ping, in db: Database) throws {
        var log = entry
        log.symptom = ping.symptom
        try log.insert(db)
        try SymptomWrite.queue(log, in: db)
    }
}
