import Foundation
import GRDB

/// A place's menu items are the foods naming it; logging one eats it at the place (`log`).
extension LocalStore {
    func savePlace(_ place: Place) {
        write { db in
            var saved = place
            guard let existing = try Place.fetchOne(db, key: place.key) else { return try saved.insert(db) }
            saved.createdAt = existing.createdAt
            try saved.update(db, from: existing)
        }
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

    /// Eats the entries at `place`, or nowhere.
    func setPlace(_ place: UUID?, of ids: [UUID]) {
        write { db in
            for id in ids {
                guard let entry = try FoodEntry.fetchOne(db, key: FoodEntry.key(id)), entry.placeID != place else { continue }
                var changed = entry
                changed.placeID = place
                try changed.update(db, from: entry)
            }
        }
    }
}
