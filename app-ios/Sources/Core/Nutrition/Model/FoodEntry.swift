import Foundation
import GRDB
import os

/// A row of the synced `food_entries` table: one logged food at a time of a day, and the meal section it was logged
/// into. The Time display groups entries by hour, the Sections display by section. `LoggedFood` is it with its food.
struct FoodEntry: Stamped {
    static let table = "food_entries"
    /// SQL that orders entries by when they were last written, so a copy onto a future day ranks by when it was copied.
    static let written = "updated_at || day || printf('%04d', minute) || created_at || id"

    var id: UUID
    var day: CalendarDay
    /// Minutes since midnight, 0 through 1439.
    var minute: Int
    var portion: FoodPortion
    /// The `MealSection` id it was logged into, kept when the sections or their times change later. Nil for entries
    /// logged before sections existed, which show in the section their minute falls in.
    var section: String?
    /// Where it was eaten. Entries at one place in one hour or section show under the place on the Food Log.
    var placeID: UUID?
    var createdAt: Date
    var updatedAt: Date

    init(_ portion: FoodPortion, day: CalendarDay, minute: Int, section: String? = nil, at date: Date = .now) {
        id = UUID()
        self.day = day
        self.minute = minute
        self.section = section
        self.portion = portion
        createdAt = date
        updatedAt = date
    }

    var hour: Int { minute / 60 }

    /// A new entry eating the same thing at another time: copies, Duplicate, and Undo.
    func copy(day: CalendarDay, minute: Int, section: String?) -> FoodEntry {
        var copy = FoodEntry(portion, day: day, minute: minute, section: section)
        copy.placeID = placeID
        return copy
    }

    init(row: Row) throws {
        id = try row.uuid("id")
        day = try row.day("day")
        minute = row["minute"] ?? 720
        portion = try row.portion()
        section = row["section"]
        placeID = row.optionalUUID("place_id")
        createdAt = try row.instant("created_at")
        updatedAt = try row.instant("updated_at")
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = key
        container["day"] = day.description
        container["minute"] = minute
        container["portion"] = try RowJSON.text(portion)
        container["section"] = section
        container["place_id"] = placeID.map(Place.key)
        container["created_at"] = Instant.text(createdAt)
        container["updated_at"] = Instant.text(updatedAt)
    }
}

/// A row of the synced `food_favorites` table: a portion to log again. Its version only says which food: it logs that
/// food as it is now. Several may come from one food.
struct FoodFavorite: SyncedRecord {
    static let table = "food_favorites"
    /// MacroFactor's cap. Saving one more replaces the oldest (`LocalStore.addFavorite`).
    static let limit = 50

    var id: UUID
    var portion: FoodPortion
    var createdAt: Date

    init(_ portion: FoodPortion, at date: Date = .now) {
        id = UUID()
        self.portion = portion
        createdAt = date
    }

    init(row: Row) throws {
        id = try row.uuid("id")
        portion = try row.portion()
        createdAt = try row.instant("created_at")
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = key
        container["portion"] = try RowJSON.text(portion)
        container["created_at"] = Instant.text(createdAt)
    }
}

extension Row {
    fileprivate func portion() throws -> FoodPortion {
        guard let text: String = self["portion"] else { throw RowDecodingError(description: "portion is null") }
        return try RowJSON.decoder.decode(FoodPortion.self, from: Data(text.utf8))
    }
}

/// An entry with what was eaten worked out. Everything that shows or adds up the log reads these.
struct LoggedFood: Hashable, Identifiable, Sendable {
    var entry: FoodEntry
    var helping: Helping

    var id: UUID { entry.id }
    var day: CalendarDay { entry.day }
    var minute: Int { entry.minute }
    var hour: Int { entry.hour }
    var section: String? { entry.section }
    var placeID: UUID? { entry.placeID }
    var createdAt: Date { entry.createdAt }
    var food: Food { helping.food }
    var amounts: NutrientAmounts { helping.amounts }
}

/// A favorite as it is logged now.
struct FavoriteFood: Hashable, Identifiable, Sendable {
    let id: UUID
    let helping: Helping

    var food: Food { helping.food }
}

extension Sequence<LoggedFood> {
    var totals: NutrientAmounts { map(\.amounts).total }
}

extension FoodBook {
    /// The entries that can be read. One that names something not here yet, or an amount its food can't be measured in, is
    /// logged and left out: a zero would look like food without calories.
    func logged(_ entries: some Sequence<FoodEntry>) -> [LoggedFood] {
        var failed: [String] = []
        let logged = entries.compactMap { entry in
            do {
                return LoggedFood(entry: entry, helping: try helping(entry.portion))
            } catch {
                failed.append("\(entry.key): \(error)")
                return nil
            }
        }
        if let first = failed.first { LocalStore.log.error("\(failed.count) logged foods can't be read, such as \(first)") }
        return logged
    }
}

extension LoggedFood {
    /// The entries a request finds, joined in the same read.
    static func read(_ db: Database, _ request: QueryInterfaceRequest<FoodEntry> = FoodEntry.all()) throws -> [LoggedFood] {
        let entries = try FoodEntry.readable(db, request)
        return try FoodBook.of(entries.map(\.portion), in: db).logged(entries)
    }
}
