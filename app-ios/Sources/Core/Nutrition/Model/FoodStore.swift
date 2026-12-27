import Foundation
import GRDB

/// What changes a food, and what brings one in. Foods, versions, and packages are never deleted: past entries name them
/// (`docs/decisions/food-data.md`).
extension LocalStore {
    /// Stores foods found in a database or on a label that are not here yet, as they came. One that is here stays as it
    /// is, and comes back if it was deleted or taken off its chain's menu. Only a package gets what its label adds.
    @discardableResult
    func keep(_ found: [FoundFood]) -> Task<Void, any Error> {
        write { db in for food in found { try Self.keep(food, in: db) } }
    }

    nonisolated static func keep(_ found: FoundFood, in db: Database, at date: Date = .now) throws {
        try keep(found.parts, in: db, at: date)
        if let place = found.place { try keep(place, in: db, at: date) }
        if let existing = try Food.fetchOne(db, key: found.food.id) {
            var back = existing
            back.isArchived = existing.isArchived && existing.mergedInto != nil
            // One stored before its chain was a place, or whose place was deleted, is on the menu again.
            back.placeID = existing.placeID ?? found.place?.id
            if back != existing { try back.update(db, from: existing) }
        } else {
            var food = found.food
            (food.createdAt, food.updatedAt) = (date, date)
            // The server has it as a part nobody ate by itself, or as deleted, and this phone hasn't heard of it yet.
            food.isArchived = food.isArchived && food.mergedInto != nil
            try food.insert(db)
        }
        // A food's version arrives with it, except for one stored before its version reached this phone.
        if try !FoodVersion.exists(db, key: found.version.id) {
            var version = found.version
            (version.createdAt, version.updatedAt) = (date, date)
            try version.insert(db)
        }
        guard var product = found.product else { return }
        guard let stored = try FoodProduct.fetchOne(db, key: product.id) else {
            (product.createdAt, product.updatedAt) = (date, date)
            return try product.insert(db)
        }
        // What its label says and nobody had read yet, which is never counted.
        guard stored.foodID == product.foodID else { return }
        var filled = stored
        if stored.label?.ingredients == nil, let label = product.label { filled.label = label }
        if !stored.isWeighed { filled = try weighing(filled, as: product, in: db) }
        if filled != stored { try filled.update(db, from: stored) }
    }

    /// Stores a food that a label agrees with, and gives the one that is here the ingredients, parts, and sizes it lacks. It
    /// keeps what it has, its numbers too. Nobody is asked, so where a logged day would move it has them from now on, or
    /// not at all. Resolves to the food as stored.
    @discardableResult
    func join(_ known: FoundFood) -> Task<FoundFood, any Error> {
        write { try Self.join(known, in: $0) }
    }

    private nonisolated static func join(_ known: FoundFood, in db: Database) throws -> FoundFood {
        try keep(known, in: db)
        let edit = FoodEdit(known.food.id, parts: known.parts) { food, version in
            guard version.id == known.version.id else { return }
            let there = Set(food.sizes.map(\.id))
            food.sizes += known.food.sizes.filter { !there.contains($0.id) }
            version.ingredients = version.ingredients ?? known.version.ingredients
            // A food that adds up what it is made of would count a part twice.
            guard version.contents.nutrients != nil else { return }
            let parts = Set(version.contents.components.map(\.id))
            version.contents.components += known.version.contents.components.filter { !parts.contains($0.id) }
        }
        let impact = try impact(of: edit, in: db)
        guard let scope = impact.unasked ?? impact.scopes.first(where: { $0 == .fromNowOn }), let saved = try save(edit, scope, in: db) else { return known }
        return FoundFood(saved.food, saved.version, product: known.product)
    }

    /// The package at the weight another reading of it gives, unless a logged day would move, which nobody was asked about.
    private nonisolated static func weighing(_ package: FoodProduct, as read: FoodProduct, in db: Database) throws -> FoodProduct {
        guard read.isWeighed, (package.grams, package.milliliters) != (read.grams, read.milliliters) else { return package }
        var weighed = package
        (weighed.grams, weighed.milliliters) = (read.grams, read.milliliters)
        let book = try FoodBook.all(db)
        var after = book
        after.add(foods: [], versions: [], products: [weighed])
        return try FoodEntry.readable(db).contains { book.moves($0.portion, in: after) != false } ? package : weighed
    }

    /// The foods parts are, which a food made with them names. One that was deleted stays deleted. One with other numbers
    /// than it had is at those from now on, or what names them would be brought back to the old ones (`carry`).
    private nonisolated static func keep(_ parts: [FoundPart], in db: Database, at date: Date) throws {
        for part in parts {
            let there = try Food.fetchOne(db, key: part.food.id)
            if there == nil {
                var food = part.food
                (food.createdAt, food.updatedAt) = (date, date)
                try food.insert(db)
            }
            guard try !FoodVersion.exists(db, key: part.version.id) else { continue }
            var version = part.version
            (version.createdAt, version.updatedAt) = (date, date)
            try version.insert(db)
            if let there, there.mergedInto == nil {
                var food = there
                food.versionID = version.id
                try food.update(db, from: there)
            }
        }
    }

    /// Saves a food the owner made. One that its photos say is there already (`found`), or with its package, its id, or its
    /// name, brand, and place, is that food, which has these numbers from now on; a recipe is always its own. A package of a
    /// food that isn't its alone becomes its own food when its numbers are others (`FoodBook.ownFood`), and else only adds
    /// what the food lacks, since a label says less than the food does. Resolves to the food as stored.
    @discardableResult
    func create(_ made: FoundFood, keeping found: FoundFood? = nil) -> Task<FoundFood, any Error> {
        write { try Self.create(made, keeping: found, in: $0) }
    }

    nonisolated static func create(_ typed: FoundFood, keeping found: FoundFood? = nil, in db: Database) throws -> FoundFood {
        let place = typed.food.placeID
        // It isn't any more once another barcode or name was typed, and a menu has a dish of its own.
        let found = found.flatMap { found in
            place == nil && found.product?.id == typed.product?.id && (typed.product != nil || typed.food.hasName(of: found.food)) ? found : nil
        }
        if let found { try keep(found, in: db) }
        let stored = try typed.product.flatMap { try FoodProduct.fetchOne(db, key: $0.id) }
        var there = try Food.current(found?.food.id ?? stored?.foodID ?? typed.food.id, in: db) ?? Food.current(typed.food.id, in: db)
        var own = typed
        if let other = there, try other.placeID != place && (place != nil || !agrees(other, with: typed, in: db)) {
            // The package stays with what a store sells, and leaves a dish that was made of it.
            (own, there) = (typed.asItsOwn, nil)
            if place != nil { own.product = nil }
        }
        there = try there ?? named(typed.food, in: db)
        var product = own.product
        product?.foodID = there?.id ?? own.food.id
        if let stored, var again = product {
            again.createdAt = stored.createdAt
            // It says how the numbers of the food it was put on aren't this package's.
            again.label = again.label ?? [found?.product, stored].lazy.compactMap { $0?.foodID == again.foodID ? $0?.label : nil }.first
            (again.grams, again.milliliters) = (stored.grams, stored.milliliters)
            product = try weighing(again, as: typed.product ?? again, in: db)
        }
        guard let known = there, let version = known.versionID.flatMap({ id in try? FoodVersion.fetchOne(db, key: id) }), version.foodID == known.id else {
            own.product = nil
            try keep(own, in: db)
            if let product { try put(product, in: db) }
            own.product = product
            return own
        }
        // First, since a food of its own is named as its package is.
        if let product { try put(product, in: db) }
        let book = try FoodBook.all(db)
        // A dish of a menu nobody named is no more this one's than a food with other packages.
        let isShared = product.map { book.isShared(known, $0) } ?? false || known.placeID != place
        let edit = FoodEdit(known.id, package: product?.id, parts: typed.parts) { food, version in
            // The first spoon or cup says what a milliliter of it weighs, for the past too, so another isn't put before it unasked.
            let sizes = typed.food.sizes.filter { size in
                isShared || FoodVolume(size.id).map { FoodBook.density(food.sizes, state: $0.state) == nil } ?? true
            }
            food.sizes = sizes + food.sizes.filter { old in !sizes.contains { $0.id == old.id } }
            food.icon = typed.food.icon ?? food.icon
            food.image = typed.food.image ?? food.image
            food.isArchived = false
            if version.contents != typed.version.contents { version.source = typed.version.source }
            version.contents = typed.version.contents
            version.ingredients = typed.version.ingredients ?? version.ingredients
        }
        if isShared, book.ownFood(of: edit) == nil {
            var seen = FoundFood(known, version, product: product, parts: typed.parts)
            if known.kind == .plain {
                // Its numbers are nobody's own, so the package keeps what its label lists.
                seen.parts = []
                if product?.label?.ingredients == nil, let ingredients = typed.version.ingredients, let nutrients = typed.version.contents.nutrients {
                    seen.product?.label = FoodProduct.Label(per: typed.version.contents.per, nutrients: nutrients, ingredients: ingredients)
                }
            } else {
                // What one of several packages holds is its own.
                seen.food.sizes = typed.food.sizes.filter { $0.id != FoodAmount.containerUnit && $0.id != "package" }
                (seen.version.ingredients, seen.version.contents.components) = (typed.version.ingredients, typed.version.contents.components)
            }
            return try join(seen, in: db)
        }
        let saved = try save(edit, .fromNowOn, in: db) ?? FoundFood(known, version)
        product?.foodID = saved.food.id
        return FoundFood(saved.food, saved.version, product: product)
    }

    /// Whether the numbers could be a label of the food's.
    private nonisolated static func agrees(_ food: Food, with label: FoundFood, in db: Database) throws -> Bool {
        try food.versionID.map { try FoodBook.all(db).agrees($0, with: label.version.contents) } ?? false
    }

    private nonisolated static func named(_ made: Food, in db: Database) throws -> Food? {
        guard made.kind != .recipe, made.kind != .quickAdd else { return nil }
        return try Food.readable(db, Food.filter(
            sql: "kind NOT IN ('recipe', 'quick_add') AND archived = 0 AND merged_into IS NULL AND place_id IS ? AND lower(name) = lower(?) AND lower(ifnull(brand, '')) = lower(?)",
            arguments: [made.placeID.map(Place.key), made.name, made.brand ?? ""]
        )).first
    }

    /// A food just stored, of the package it came in, one of its first size: what Create & Add adds. Read from the database
    /// for what its parts are made of, which `made` doesn't hold.
    func pick(_ made: FoundFood) async throws -> LoggerPick {
        let portion = FoodPortion(version: made.version.id, product: made.product?.id, amount: FoodAmount(servings: 1))
        return LoggerPick(try await read { try FoodBook.of([portion], in: $0).helping(of: made.food.id, product: portion.product) })
    }

    // MARK: Correcting

    /// What saving the edit would do to the days already logged, by itself and inside other foods.
    func impact(of edit: FoodEdit, keeping found: [FoundFood] = []) async throws -> FoodImpact {
        try await read { try Self.impact(of: edit, keeping: found, in: $0) }
    }

    private nonisolated static func impact(of edit: FoodEdit, keeping found: [FoundFood] = [], in db: Database) throws -> FoodImpact {
        try found.reduce(FoodBook.all(db)) { $0.keeping($1) }.impact(
            of: edit, on: FoodEntry.readable(db), again: FoodFavorite.readable(db).map(\.portion)
        )
    }

    /// Saves the edit: over what is there, or from now on, which brings the foods made with it along. `found` is what a
    /// database and then a photo say it is, stored first, each adding what the ones before left out. Resolves to the food
    /// as stored.
    @discardableResult
    func save(_ edit: FoodEdit, _ scope: FoodEdit.Scope, keeping found: [FoundFood] = []) -> Task<FoundFood?, any Error> {
        write { db in
            for one in found { try Self.keep(one, in: db) }
            return try Self.save(edit, scope, in: db)
        }
    }

    @discardableResult
    nonisolated static func save(_ edit: FoodEdit, _ scope: FoodEdit.Scope, in db: Database, at date: Date = .now) throws -> FoundFood? {
        var book = try FoodBook.all(db)
        if let own = book.ownFood(of: edit, at: date) {
            try keep(own, in: db, at: date)
            if let product = own.product { try put(product, in: db) }
            return own
        }
        try keep(edit.parts, in: db, at: date)
        book.add(try FoodBook.of(edit.parts.map { FoodPortion(version: $0.version.id, amount: $0.version.contents.per) }, in: db))
        guard let before = book.foods[edit.food], var (food, version) = book.applying(edit, scope, at: date) else { return nil }
        if let package = book.packed(by: edit) { try put(package, in: db) }
        let old = book.versions[version.id]
        if let old {
            if version != old { try version.update(db, from: old) }
        } else {
            try version.insert(db)
        }
        if food != before { try food.update(db, from: before) }
        book.add(foods: [food], versions: [version])
        // A fix can also free a recipe that could not follow its ingredient before.
        if food.versionID != before.versionID || food.sizes != before.sizes || version.contents != old?.contents { try carry(book, in: db, at: date) }
        return FoundFood(food, version)
    }

    /// Gives every food made of others its ingredients' current versions (`FoodBook.carried`), in the write that moved
    /// one, so it holds offline. The server does the same and finds nothing left.
    nonisolated static func carry(_ book: FoodBook, in db: Database, at date: Date = .now) throws {
        for version in book.carried(at: date).versions {
            if try !FoodVersion.exists(db, key: version.id) { try version.insert(db) }
            guard let old = book.foods[version.foodID] else { continue }
            var food = old
            food.versionID = version.id
            try food.update(db, from: old)
        }
    }

    /// Changes a quick add's name and numbers. Each is its own food, so one that a copy, a favorite, or a recipe also
    /// names stays as it is, and this entry gets a new one.
    func editQuickAdd(_ id: UUID, name: String, amounts: NutrientAmounts? = nil) {
        write { db in
            guard let entry = try FoodEntry.fetchOne(db, key: FoodEntry.key(id)), let version = try FoodVersion.fetchOne(db, key: entry.portion.version),
                  let food = try Food.fetchOne(db, key: version.foodID), food.kind == .quickAdd else { return }
            let name = Food.quickAddName(name)
            let nutrients = amounts ?? version.contents.nutrients
            guard name != food.name || nutrients != version.contents.nutrients else { return }
            let shared = try Bool.fetchOne(db, sql: """
                SELECT EXISTS (SELECT 1 FROM food_entries WHERE id <> :entry AND instr(portion, :version))
                    OR EXISTS (SELECT 1 FROM food_favorites WHERE instr(portion, :version))
                    OR EXISTS (SELECT 1 FROM food_versions WHERE instr(contents, :version))
                """, arguments: ["entry": entry.key, "version": version.id]) ?? false
            if shared {
                var made = FoundFood.quickAdd(nutrients ?? [:], name: name)
                made.food.icon = food.icon
                try Self.keep(made, in: db)
                var changed = entry
                changed.portion.version = made.version.id
                return try changed.update(db, from: entry)
            }
            var (renamed, corrected) = (food, version)
            renamed.name = name
            corrected.contents.nutrients = nutrients
            try renamed.update(db, from: food)
            try corrected.update(db, from: version)
        }
    }

    // MARK: Looks

    /// The owner's icon for a food, nil for Default (the app's choice, which lets the model pick again).
    func setIcon(_ icon: String?, of food: String) {
        edit(Food.self, id: food) { $0.icon = icon }
    }

    /// Gives a food without an icon the one `FoodIconInference` picked. One that got an icon meanwhile, the model's or the
    /// owner's, keeps it.
    func setInferredIcon(_ icon: String, of food: String) {
        modify(Food.self, id: food) { $0.icon = $0.icon ?? icon }
    }

    // MARK: Deleting

    /// Deletes a food as the owner sees it: it leaves the library, search, and Latest, and every day and recipe that has
    /// it stays as it is.
    @discardableResult
    func archive(_ food: String) -> RestorePoint {
        restorably { db, point in try point.modify(Food.self, id: food, in: db) { $0.isArchived = true } }
    }

    // MARK: Favorites

    /// Saves a favorite. At the limit it replaces the oldest, as MacroFactor replaces one when full. A screen that can
    /// take the favorite back passes its `id`.
    func addFavorite(_ portion: FoodPortion, keeping found: FoundFood? = nil, id: UUID = UUID()) {
        write { db in
            if let found { try Self.keep(found, in: db) }
            var favorite = FoodFavorite(portion)
            favorite.id = id
            let excess = try FoodFavorite.fetchCount(db) - FoodFavorite.limit + 1
            if excess > 0 { try FoodFavorite.order(Column("created_at")).limit(excess).deleteAll(db) }
            try favorite.insert(db)
        }
    }

    @discardableResult
    func deleteFavorite(_ id: UUID) -> RestorePoint {
        delete(FoodFavorite.self, id: id)
    }
}
