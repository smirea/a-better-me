import Foundation
import GRDB

/// A place's menu items are the foods naming it; logging one eats it at the place (`log`).
extension LocalStore {
    func savePlace(_ place: Place) {
        write { db in
            var saved = place
            guard let existing = try Place.fetchOne(db, key: place.key) else {
                // A chain comes without dates.
                (saved.createdAt, saved.updatedAt) = (.now, .now)
                return try saved.insert(db)
            }
            saved.createdAt = existing.createdAt
            try saved.update(db, from: existing)
        }
    }

    func keep(_ place: Place) {
        write { try Self.keep(place, in: $0) }
    }

    /// Stores a chain as the owner's, unless it is there already, as they have it.
    nonisolated static func keep(_ place: Place, in db: Database, at date: Date = .now) throws {
        guard try !Place.exists(db, key: place.key) else { return }
        var place = place
        (place.createdAt, place.updatedAt) = (date, date)
        try place.insert(db)
    }

    /// Deletes a place: its menu items go back to the library and its entries keep their food but no place. Undo puts
    /// all of it back.
    func deletePlace(_ id: UUID) -> RestorePoint {
        restorably { db, point in
            let key = Place.key(id)
            for food in try String.fetchAll(db, sql: "SELECT id FROM foods WHERE place_id = ?", arguments: [key]) {
                try point.modify(Food.self, id: food, in: db) { $0.placeID = nil }
            }
            for entry in try FoodEntry.readable(db, FoodEntry.filter(Column("place_id") == key)) {
                try point.modify(FoodEntry.self, id: entry.id, in: db) { $0.placeID = nil }
            }
            try point.delete(Place.self, id: id, in: db)
        }
    }
}
