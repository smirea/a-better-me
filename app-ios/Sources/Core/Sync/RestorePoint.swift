import Foundation
import GRDB
import Synchronization

/// What a delete took away, as it was stored, so Undo puts it back whole under the same ids: every row it removed with
/// all of its columns, the columns it rewrote on rows it kept (a program's days, the settings' sections), and the
/// picture files it dropped. The delete's write fills it and Undo's write, which `LocalStore` always runs later, reads
/// it, so Undo restores what the delete actually found rather than what a screen last showed.
///
/// Re-inserting a deleted id is safe to sync: the outbox coalesces the delete and the insert into one put, and a put
/// after a delete that already reached the server revives the row there and on every other device.
final class RestorePoint: Sendable {
    private struct Saved: Sendable {
        let table: String
        let id: String
        let columns: [String]
        let values: [DatabaseValue]
        /// Rewritten rather than removed: Undo sets these columns back and leaves the row's others alone.
        let rewritten: Bool
    }

    private let saved = Mutex<[Saved]>([])
    private let pictures = Mutex<[NewPicture]>([])

    /// Deletes the row with `id`, keeping it.
    func delete<R: SyncedRecord>(_: R.Type, id: R.ID, in db: Database) throws {
        try delete(from: R.table, where: "id = ?", [R.key(id)], in: db)
    }

    /// Deletes every row of `R` whose `column` is `value`, keeping them.
    func delete<R: SyncedRecord>(_: R.Type, where column: String, is value: some DatabaseValueConvertible & Sendable, in db: Database) throws {
        try delete(from: R.table, where: "\(column.quotedDatabaseIdentifier) = ?", [value], in: db)
    }

    /// Deletes the rows of `R` with these ids, keeping them.
    func delete<R: SyncedRecord>(_: R.Type, ids: [R.ID], in db: Database) throws {
        guard !ids.isEmpty else { return }
        let marks = Array(repeating: "?", count: ids.count).joined(separator: ", ")
        try delete(from: R.table, where: "id IN (\(marks))", StatementArguments(ids.map(R.key)), in: db)
    }

    private func delete(from table: String, where filter: String, _ arguments: StatementArguments, in db: Database) throws {
        let sql = "FROM \(table.quotedDatabaseIdentifier) WHERE \(filter)"
        let rows = try Row.fetchAll(db, sql: "SELECT * \(sql)", arguments: arguments)
        try db.execute(sql: "DELETE \(sql)", arguments: arguments)
        let kept = rows.map { row in
            Saved(table: table, id: row["id"], columns: Array(row.columnNames), values: Array(row.databaseValues), rewritten: false)
        }
        saved.withLock { $0 += kept }
    }

    /// Applies `change` to the row with `id`, keeping the columns it rewrote as they were. A missing row is left alone.
    func modify<R: SyncedRecord>(_: R.Type, id: R.ID, in db: Database, _ change: (inout R) throws -> Void) throws {
        guard let existing = try R.fetchOne(db, key: R.key(id)) else { return }
        let select = "SELECT * FROM \(R.table.quotedDatabaseIdentifier) WHERE id = ?"
        guard let before = try Row.fetchOne(db, sql: select, arguments: [R.key(id)]) else { return }
        var changed = existing
        try change(&changed)
        try changed.updateChanges(db, from: existing)
        guard let after = try Row.fetchOne(db, sql: select, arguments: [R.key(id)]) else { return }
        let columns = Array(before.columnNames.filter { before[$0] as DatabaseValue != after[$0] as DatabaseValue })
        guard !columns.isEmpty else { return }
        let kept = Saved(table: R.table, id: R.key(id), columns: columns, values: columns.map { before[$0] }, rewritten: true)
        saved.withLock { $0.append(kept) }
    }

    /// Drops the picture files, keeping the bytes this device holds so Undo can queue them again.
    func dropPictures(_ ids: [UUID]) {
        let kept = ids.compactMap { id in PictureFiles.shared.local(id).map { NewPicture(id: id, jpeg: $0) } }
        pictures.withLock { $0 += kept }
        for id in ids { PictureFiles.shared.remove(id) }
    }

    /// Writes everything back, the last change first. A removed row that came back meanwhile (a sync) is left as it is.
    func restore(in db: Database) throws {
        for picture in pictures.withLock({ $0 }) {
            try PictureFiles.shared.add(picture)
        }
        for row in saved.withLock({ $0 }).reversed() {
            let table = row.table.quotedDatabaseIdentifier
            if row.rewritten {
                let assignments = row.columns.map { "\($0.quotedDatabaseIdentifier) = ?" }.joined(separator: ", ")
                try db.execute(sql: "UPDATE \(table) SET \(assignments) WHERE id = ?", arguments: StatementArguments(row.values + [row.id.databaseValue]))
            } else {
                let columns = row.columns.map(\.quotedDatabaseIdentifier).joined(separator: ", ")
                let marks = Array(repeating: "?", count: row.columns.count).joined(separator: ", ")
                try db.execute(sql: "INSERT INTO \(table) (\(columns)) VALUES (\(marks)) ON CONFLICT (id) DO NOTHING", arguments: StatementArguments(row.values))
            }
        }
    }
}

extension LocalStore {
    /// Runs `body` with a fresh restore point in one write and returns the point, for the Undo of a delete.
    @discardableResult
    func restorably(_ body: @escaping @Sendable (Database, RestorePoint) throws -> Void) -> RestorePoint {
        let point = RestorePoint()
        write { try body($0, point) }
        return point
    }

    func restore(_ point: RestorePoint) {
        write { try point.restore(in: $0) }
    }
}
