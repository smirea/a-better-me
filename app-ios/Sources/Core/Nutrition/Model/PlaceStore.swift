import Foundation
import GRDB

/// Places and linked entries. A place's menu items are custom foods and recipes naming it; logging one eats it at the
/// place and follows it, so correcting the item later corrects every visit it was eaten on.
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
            for food in try Food.filter(Column("place_id") == key).fetchAll(db) {
                try point.modify(Food.self, id: food.id, in: db) { $0.placeID = nil }
            }
            for recipe in try Recipe.filter(Column("place_id") == key).fetchAll(db) {
                try point.modify(Recipe.self, id: recipe.id, in: db) { $0.placeID = nil }
            }
            for entry in try FoodEntry.filter(Column("place_id") == key).fetchAll(db) {
                try point.modify(FoodEntry.self, id: entry.id, in: db) { $0.placeID = nil }
            }
            try point.delete(Place.self, id: id, in: db)
        }
    }

    /// Saves an edit of a recipe and rewrites the entries that follow it, in one write.
    func editRecipe(_ id: UUID, _ change: @escaping @Sendable (inout Recipe) -> Void) {
        write { db in
            guard let existing = try Recipe.fetchOne(db, key: Recipe.key(id)) else { return }
            var changed = existing
            change(&changed)
            try changed.update(db, from: existing)
            try Self.relink(changed.key, to: changed.snapshot, in: db)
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

    /// Links the entry to the custom food or recipe it was logged from, taking that item's current values, or unlinks
    /// it, keeping what it holds as a copy.
    func setLinked(_ linked: Bool, entry id: UUID) {
        write { db in
            guard let entry = try FoodEntry.fetchOne(db, key: FoodEntry.key(id)) else { return }
            var changed = entry
            if linked {
                guard let item = try Self.linkable(entry.food, in: db) else { return }
                changed.linkedID = item.key
                changed.food = try Self.withFoodIcon(item.snapshot, in: db)
                changed.serving = entry.serving.kept(in: item.snapshot.nutrition)
                changed.alterations = nil
            } else {
                changed.linkedID = nil
            }
            try changed.update(db, from: entry)
        }
    }

    /// The stored item a snapshot can follow: its recipe, or its custom food. A cached USDA or Open Food Facts food is
    /// refreshed from its database, never edited, so there is nothing to follow.
    nonisolated static func linkable(_ food: FoodSnapshot, in db: Database) throws -> LinkableItem? {
        guard let id = food.foodID else { return nil }
        switch food.source {
        case .recipe:
            return try Recipe.fetchOne(db, key: id).map { LinkableItem(key: $0.key, snapshot: $0.snapshot, placeID: $0.placeID) }
        case .custom:
            return try Food.fetchOne(db, key: id).map { LinkableItem(key: $0.id, snapshot: $0.snapshot, placeID: $0.placeID) }
        default:
            return nil
        }
    }

    /// A freshly logged entry of a place's menu item is eaten at the place and follows the item, as the item is now:
    /// a favorite or an old visit logged again may hold an older snapshot.
    nonisolated static func placed(_ entry: FoodEntry, in db: Database) throws -> FoodEntry {
        guard entry.alterations == nil, entry.linkedID == nil, let item = try linkable(entry.food, in: db), let place = item.placeID else { return entry }
        var placed = entry
        placed.linkedID = item.key
        placed.placeID = entry.placeID ?? place
        placed.food = try withFoodIcon(item.snapshot, in: db)
        placed.serving = entry.serving.kept(in: item.snapshot.nutrition)
        return placed
    }

    /// Rewrites every entry following `key` to `snapshot`, at the same serving where the item still has its measure.
    /// `updated_at` stays, as the other snapshot updates leave it, so Latest keeps its order; Health's digest reads a
    /// linked entry's nutrients instead.
    nonisolated static func relink(_ key: String, to snapshot: FoodSnapshot, in db: Database) throws {
        let food = try withFoodIcon(snapshot, in: db)
        for entry in try FoodEntry.filter(Column("linked_id") == key).fetchAll(db) {
            var changed = entry
            changed.food = food
            changed.serving = entry.serving.kept(in: food.nutrition)
            try changed.updateChanges(db, from: entry)
        }
    }
}

struct LinkableItem: Sendable {
    let key: String
    let snapshot: FoodSnapshot
    let placeID: UUID?
}
