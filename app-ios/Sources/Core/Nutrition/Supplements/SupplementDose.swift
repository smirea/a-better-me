import Foundation
import GRDB

/// A row of the synced `supplement_doses` table: what happened to one supplement on one day, keyed by both, so two
/// devices marking the same dose converge on one row. A day without one is whatever the plan says.
struct SupplementDose: Stamped {
    static let table = "supplement_doses"

    enum Status: String, Codable, Sendable {
        case taken, skipped
        /// Not taken yet, at a dose other than the plan's: "just this time".
        case planned
    }

    var supplementID: UUID
    var day: CalendarDay
    var status: Status
    /// Servings, kept as written, so a later dose change never rewrites a day already logged.
    var amount: Double
    /// Per-member edits or removals for a group supplement on this day; nil when taken as the group defines it.
    var alterations: [SupplementAlteration]?
    var createdAt = Date.now
    var updatedAt = Date.now

    var id: String { Self.id(supplementID, on: day) }

    static func id(_ supplement: UUID, on day: CalendarDay) -> String { "\(Supplement.key(supplement))/\(day)" }

    init(supplementID: UUID, day: CalendarDay, status: Status, amount: Double, alterations: [SupplementAlteration]? = nil) {
        self.supplementID = supplementID
        self.day = day
        self.status = status
        self.amount = amount
        self.alterations = alterations
    }

    init(row: Row) throws {
        supplementID = try row.uuid("supplement_id")
        day = try row.day("day")
        let status: String = row["status"]
        guard let parsed = Status(rawValue: status) else { throw RowDecodingError(description: "Unknown dose status: \(status)") }
        self.status = parsed
        amount = row["amount"]
        alterations = row["alterations"] != nil ? try row.json("alterations") : nil
        createdAt = try row.instant("created_at")
        updatedAt = try row.instant("updated_at")
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = id
        container["supplement_id"] = Supplement.key(supplementID)
        container["day"] = day.description
        container["status"] = status.rawValue
        container["amount"] = amount
        container["alterations"] = try alterations.map(RowJSON.text)
        container["created_at"] = Instant.text(createdAt)
        container["updated_at"] = Instant.text(updatedAt)
    }

    /// Taken or skipped: the dose of that day is settled, and every few days counts on from it.
    var settles: Bool { status != .planned }
}
