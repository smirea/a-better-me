import Foundation
import GRDB

/// A device-local outbox. Only explicit actions here write to Health. Restoring a server snapshot, unlinking
/// a ping or removing it from the drawer must never rewrite the user's Health archive.
struct SymptomWrite: FetchableRecord, Equatable, Sendable {
    let key: String
    let symptom: Symptom
    let version: Int64
    let value: Int?
    let date: Date

    static func prepare(_ db: Database) throws {
        try db.execute(sql: """
            CREATE TABLE IF NOT EXISTS _pending_symptoms (
                id TEXT PRIMARY KEY, symptom TEXT NOT NULL, version INTEGER NOT NULL, value INTEGER, logged_at TEXT NOT NULL
            )
            """)
        try db.execute(sql: "CREATE TABLE IF NOT EXISTS _symptom_anchor (id INTEGER PRIMARY KEY, data BLOB NOT NULL)")
    }

    init(row: Row) throws {
        key = row["id"]
        guard let type = Symptom(rawValue: row["symptom"]) else { throw RowDecodingError(description: "Unknown pending symptom") }
        symptom = type
        version = row["version"]
        value = row["value"]
        date = try row.instant("logged_at")
    }

    static func queue(_ log: PingLog, delete: Bool = false, in db: Database) throws {
        guard let symptom = log.symptom, !log.isImported else { return }
        try db.execute(sql: """
            INSERT INTO _pending_symptoms (id, symptom, version, value, logged_at) VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET version = MAX(version + 1, excluded.version),
                value = excluded.value, logged_at = excluded.logged_at
            """, arguments: [log.key, symptom.rawValue, Int64(Date.now.timeIntervalSince1970 * 1_000_000),
                             delete ? nil : log.value, Instant.text(log.loggedAt)])
    }

    static func pending(_ db: Database) throws -> [Self] {
        try fetchAll(db, sql: "SELECT * FROM _pending_symptoms ORDER BY version")
    }

    func finish(in db: Database) throws {
        // An edit or Undo can arrive while HealthKit is saving this version.
        try db.execute(sql: "DELETE FROM _pending_symptoms WHERE id = ? AND version = ?", arguments: [key, version])
    }
}

extension LocalStore {
    func editPingLog(_ id: UUID, _ change: @escaping @Sendable (inout PingLog) -> Void) {
        write { db in
            guard let old = try PingLog.fetchOne(db, key: PingLog.key(id)),
                  let ping = try Ping.fetchOne(db, key: Ping.key(old.pingID)) else { return }
            var log = old
            change(&log)
            guard log != old else { return }
            if log.symptom == nil { log.symptom = ping.symptom }
            try log.updateChanges(db, from: old)
            if log.symptom == ping.symptom { try SymptomWrite.queue(log, in: db) }
        }
    }

    func deletePingLog(_ log: PingLog, toasts: Toasts, onUndo: (@MainActor () -> Void)? = nil) {
        guard !log.isImported else { return }
        let point = restorably { db, point in
            guard let current = try PingLog.fetchOne(db, key: log.key) else { return }
            if try Ping.fetchOne(db, key: Ping.key(current.pingID))?.symptom == current.symptom {
                try SymptomWrite.queue(current, delete: true, in: db)
            }
            try point.delete(PingLog.self, id: current.id, in: db)
        }
        toasts.show("Deleted log") { [self] in
            write { db in
                try point.restore(in: db)
                guard let restored = try PingLog.fetchOne(db, key: log.key),
                      try Ping.fetchOne(db, key: Ping.key(restored.pingID))?.symptom == restored.symptom else { return }
                try SymptomWrite.queue(restored, in: db)
            }
            onUndo?()
        }
    }
}
