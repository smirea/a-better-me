import Foundation
import GRDB
import Testing
@testable import Core

/// Alter: a logged recipe keeps its name and recipe while its nutrition, tile, Explode, and copies follow the
/// alterations, against a real store.
@MainActor
struct AlterationTests {
    let monday = calendarDay("2025-03-03")
    let store: LocalStore
    let grams = Measure(name: "g", quantity: 100, servings: 1)
    let beef: FoodSnapshot
    let tomato: FoodSnapshot
    let basil: FoodSnapshot
    let recipe: Recipe

    init() throws {
        store = try LocalStore(unsyncedAt: FileManager.default.temporaryDirectory.appending(path: "alter-\(UUID().uuidString)/a.sqlite"))
        beef = FoodSnapshot(source: .usda, name: "Beef", nutrition: FoodNutrition(nutrients: [.energy: 200, .protein: 20], baseGrams: 100, measures: [grams]))
        tomato = FoodSnapshot(source: .usda, name: "Tomato", nutrition: FoodNutrition(nutrients: [.energy: 20], baseGrams: 100, measures: [grams]))
        basil = FoodSnapshot(source: .usda, name: "Basil", nutrition: FoodNutrition(nutrients: [.energy: 25], baseGrams: 100, measures: [grams]))
        var recipe = Recipe(name: "Pasta sauce", servings: 2)
        let measure = grams
        recipe.ingredients = [(beef, 400.0), (tomato, 200)].map { food, grams in RecipeIngredient(FoodPortion(food, serving: Serving(measure: measure, quantity: grams))) }
        recipe.cookedGrams = 600
        self.recipe = recipe
    }

    func portion(_ food: FoodSnapshot, _ grams: Double) -> FoodPortion {
        FoodPortion(food, serving: Serving(measure: self.grams, quantity: grams))
    }

    func logged(servings: Double = 1) -> FoodEntry {
        FoodEntry(FoodPortion(recipe.snapshot, serving: Serving(measure: recipe.nutrition.measures[0], quantity: servings)), day: monday, minute: 600)
    }

    /// Beef up from 200 g to 250 g a serving, the tomato out, basil in from the logger.
    func altered() -> [IngredientAlteration] {
        var draft = AlterDraft(.unaltered(recipe))
        draft.rows[0].ingredient.type("250")
        draft.remove(draft.rows[1].id)
        var list = draft.ingredientList
        list.add(LoggerPick(portion(basil, 20)))
        draft.setIngredients(list)
        return draft.alterations
    }

    func stored(_ id: UUID) async throws -> FoodEntry? {
        try await store.write { _ in }.value
        return try store.readBlocking { try FoodEntry.fetchOne($0, key: FoodEntry.key(id)) }
    }

    @Test func alteringKeepsTheRecipeAndEatsTheAlterations() async throws {
        let entry = logged(servings: 2)
        try await store.write { [entry] db in try entry.insert(db) }.value

        store.alter(entry.id, to: altered())
        let saved = try #require(try await stored(entry.id))
        #expect(saved.food.name == "Pasta sauce")
        #expect(saved.food.foodID == recipe.snapshot.foodID)
        #expect(saved.alterations?.map(\.change) == [.changed, .removed, .added])
        // 250 g of beef and 20 g of basil a serving, two servings eaten.
        let energy = try #require(saved.amounts[.energy])
        let protein = try #require(saved.amounts[.protein])
        #expect(abs(energy - 2 * (500 + 5)) < 1e-6)
        #expect(abs(protein - 100) < 1e-6)
        // 300 g a serving, plus 50 g of beef and 20 g of basil, less 100 g of tomato.
        #expect(saved.food.nutrition.baseGrams == 270)

        store.alter(entry.id, to: .unaltered(recipe))
        let reverted = try #require(try await stored(entry.id))
        #expect(reverted.alterations == nil)
        #expect(reverted.food.nutrition == recipe.snapshot.nutrition)
    }

    @Test func savingAnUnalteredRecipeWithoutAChangeWritesNothing() async throws {
        var entry = logged()
        entry.food.nutrition.nutrients = [.energy: 1]
        try await store.write { [entry] db in try entry.insert(db) }.value

        store.alter(entry.id, to: .unaltered(recipe))
        let saved = try #require(try await stored(entry.id))
        #expect(saved.food == entry.food)
        #expect(saved.alterations == nil)
    }

    @Test func anAlteredRecipeExplodesIntoWhatWasEatenWithoutItsRecipe() async throws {
        var entry = logged(servings: 0.5).altered(to: altered())
        entry.section = "lunch"
        try await store.write { [entry] db in try entry.insert(db) }.value

        #expect(try await store.explode(entry.id).value)
        try await store.write { _ in }.value
        let exploded = try store.readBlocking(FoodEntry.on(monday).fetch)
        #expect(exploded.map(\.food.name) == ["Beef", "Basil"])
        #expect(exploded.map(\.serving.quantity) == [125, 10])
        #expect(exploded.allSatisfy { $0.section == "lunch" && $0.alterations == nil })
    }

    @Test func aCopyOfAnAlteredRecipeStaysAltered() async throws {
        let entry = logged().altered(to: altered())
        try await store.write { [entry] db in try entry.insert(db) }.value

        _ = store.relocate([entry], .copy, to: .hour(monday.adding(days: 1), hour: 9))
        try await store.write { _ in }.value
        let copy = try #require(try store.readBlocking(FoodEntry.on(monday.adding(days: 1)).fetch).first)
        #expect(copy.id != entry.id)
        #expect(copy.alterations == entry.alterations)
        #expect(copy.amounts == entry.amounts)
    }

    @Test func aRemovedIngredientRestoresAndAnAddedOneGoes() {
        var draft = AlterDraft(.unaltered(recipe))
        draft.rows[0].ingredient.type("50")
        #expect(draft.alterations[0].change == .changed)
        draft.restore(draft.rows[0].id)
        #expect(!draft.alterations.isAltered)

        draft.remove(draft.rows[1].id)
        #expect(draft.rows.count == 2)
        #expect(draft.alterations[1].serving == nil)
        draft.restore(draft.rows[1].id)
        #expect(draft.alterations[1].change == .kept)

        // The logger's list drops what it no longer holds the way Remove does.
        var list = draft.ingredientList
        let added = list.add(LoggerPick(portion(basil, 5)))
        draft.setIngredients(list)
        #expect(draft.rows.count == 3)
        list.remove(added)
        list.remove(draft.rows[1].id)
        draft.setIngredients(list)
        #expect(draft.rows.count == 2)
        #expect(draft.rows[1].isRemoved)
        #expect(draft.ingredientList.items.map(\.id) == [draft.rows[0].id])
        draft.restore(draft.rows[1].id)

        draft.rows[0].ingredient.type("")
        #expect(!draft.isValid)
    }

    @Test func anAlteredTileListsEveryIngredientWithItsAlterationsFirst() {
        var draft = AlterDraft(.unaltered(recipe))
        draft.rows[1].ingredient.type("150")
        let tile = FoodLog.tileIngredients(draft.alterations, limit: 1)
        #expect(tile.isAltered)
        #expect(tile.lines.map(\.change) == [.changed])
        #expect(tile.more == 1)
        #expect(FoodLog.tileIngredients(draft.alterations).lines.map(\.change) == [.changed, .kept])
    }

    @Test func multiServingRecipesUseCompactTilesWhileSingleServingAndDeletedRecipesKeepDetailed() async throws {
        let names = ["Cumin", "Garlic", "Pepper", "Onion", "Tomato", "Beans", "Beef"]
        var batch = Recipe(name: "Chilli", servings: 6)
        batch.ingredients = names.enumerated().map { index, name in
            let food = FoodSnapshot(
                source: .usda, name: name,
                nutrition: FoodNutrition(nutrients: [.energy: Double((index + 1) * 10)], baseGrams: 100, measures: [grams])
            )
            return RecipeIngredient(FoodPortion(food, serving: Serving(measure: grams, quantity: 100)))
        }
        var single = Recipe(name: "Morning Bowl", servings: 1)
        single.ingredients = batch.ingredients

        store.saveRecipe(batch)
        store.saveRecipe(single)
        let batchEntry = FoodEntry(FoodPortion(batch.snapshot), day: monday, minute: 720)
        let singleEntry = FoodEntry(FoodPortion(single.snapshot), day: monday, minute: 480)
        var alteredDraft = AlterDraft(.unaltered(batch))
        alteredDraft.rows[0].ingredient.type("50")
        let alteredBatchEntry = FoodEntry(FoodPortion(batch.snapshot), day: monday, minute: 900).altered(to: alteredDraft.alterations)
        try await store.write { db in
            try batchEntry.insert(db)
            try singleEntry.insert(db)
            try alteredBatchEntry.insert(db)
        }.value

        let tiles = try store.readBlocking(FoodEntry.recipeIngredients(on: monday).fetch)
        let batchTile = try #require(tiles[batchEntry.id])
        #expect(batchTile.style == .compact)
        #expect(batchTile.lines.count == 7)
        #expect(batchTile.more == 0)
        #expect(batchTile.spoken == "Ingredients: Beef, Beans, Tomato, Onion, Pepper, 2 more")

        let singleTile = try #require(tiles[singleEntry.id])
        #expect(singleTile.style == .detailed)
        #expect(singleTile.lines.count == 5)
        #expect(singleTile.more == 2)

        let alteredTile = try #require(tiles[alteredBatchEntry.id])
        #expect(alteredTile.style == .compact)
        #expect(alteredTile.isAltered)
        #expect(alteredTile.lines.count == 7)
        #expect(alteredTile.lines.first?.change == .changed)
        #expect(alteredTile.spoken == "Altered ingredients: changed Cumin, Beef, Beans, Tomato, Onion, 2 more")

        // Once the recipe is deleted, an altered entry has no recipe.servings and falls back to the detailed list.
        _ = store.deleteRecipe(batch.id)
        try await store.write { _ in }.value
        let afterDelete = try store.readBlocking(FoodEntry.recipeIngredients(on: monday).fetch)
        #expect(afterDelete[batchEntry.id] == nil)
        let fallbackTile = try #require(afterDelete[alteredBatchEntry.id])
        #expect(fallbackTile.style == .detailed)
        #expect(fallbackTile.lines.count == 5)
        #expect(fallbackTile.more == 2)
    }

    @Test func theColumnHoldsWhatTheServerValidates() throws {
        let id = try #require(UUID(uuidString: "5D4F2C1A-0000-4000-8000-000000000001"))
        let line = IngredientAlteration(id: id, food: beef, original: Serving(measure: grams, quantity: 50), serving: nil)
        #expect(try RowJSON.text([line]) == """
        [{"food":{"name":"Beef","nutrition":{"baseGrams":100,"measures":[{"name":"g","quantity":100,"servings":1}],"nutrients":{"k":200,"p":20}},"source":"usda"},"id":"5D4F2C1A-0000-4000-8000-000000000001","original":{"measure":{"name":"g","quantity":100,"servings":1},"quantity":50}}]
        """)
    }

    /// An edited day's calories win over what is logged, so Alter's plate there is part of them, not on top of them.
    @Test func aPlateOnAnEditedDayIsPartOfItsEditedTotals() {
        var day = NutritionDay(id: monday)
        let entry = logged()
        #expect(NutritionDay.counted(day, [entry], plate: [.energy: 300]).logged[.energy] == entry.amounts[.energy])
        day.override = [.energy: 2000]
        let counted = NutritionDay.counted(day, [entry], plate: [.energy: 300, .protein: 20])
        #expect(counted.logged[.energy] == 1700)
        #expect(counted.plate?[.energy] == 300)
        #expect(counted.logged[.protein] == entry.amounts[.protein])
        #expect(counted.plate?[.protein] == 20)
        // A plate over the edited total is all of it, never more.
        let over = NutritionDay.counted(day, [entry], plate: [.energy: 2500])
        #expect(over.logged[.energy] == 0)
        #expect(over.plate?[.energy] == 2000)
    }

    @Test func alteringARecipeLoggedByWeightKeepsWhatWasEaten() throws {
        let weight = try #require(recipe.snapshot.nutrition.allMeasures.first { $0.name == "g" })
        let entry = FoodEntry(FoodPortion(recipe.snapshot, serving: Serving(measure: weight, quantity: 300)), day: monday, minute: 600)
        let altered = entry.altered(to: altered())
        #expect(abs(altered.serving.servings - entry.serving.servings) < 1e-9)
        #expect(recipe.snapshot.nutrition.measures.contains(altered.serving.measure))
        #expect(abs((altered.amounts[.energy] ?? 0) - 505) < 1e-6)
    }

    /// The bug reported on "Same breakfast as yesterday": the copy logged the altered nutrition under the recipe with no
    /// alterations, so the tile listed the recipe as made. The recipe is stored, so nothing may resolve it back either.
    @Test func rambleAndFavoritesLogAnAlteredRecipeAltered() async throws {
        store.saveRecipe(recipe)
        let entry = logged().altered(to: altered())
        let tuesday = monday.adding(days: 1)
        let search = try await FoodSearch.load(store: store, catalog: try fixtureCatalog([]), branded: StubBranded())
        let resolver = RambleResolver(index: search.index, context: RambleContext(entries: [entry], today: tuesday), today: tuesday, fallback: (tuesday, 12 * 60))
        let rows = try resolver.rows([
            RambleItem(kind: .copy, copy: "\(monday)-breakfast", meal: .breakfast),
            RambleItem(name: "pasta sauce", amount: 2, unit: "", ref: entry.key, meal: .dinner),
        ], previous: [], choices: [:])
        store.addFavorite(entry.portion, alterations: entry.alterations)
        try await store.write { _ in }.value
        let favorite = try #require(try await FoodSearch.load(store: store, catalog: try fixtureCatalog([]), branded: StubBranded()).local("pasta sauce").first { $0.group == .favorites })
        store.log(rows.flatMap(\.planned).map(\.entry) + [LoggerPick(favorite).entry(day: tuesday, minute: 15 * 60, section: nil)])
        try await store.write { _ in }.value

        let copies = try store.readBlocking(FoodEntry.on(tuesday).fetch)
        #expect(copies.count == 3)
        for copy in copies {
            #expect(copy.alterations == entry.alterations)
            #expect(copy.food == entry.food)
            #expect(abs((copy.amounts[.energy] ?? 0) - (entry.amounts[.energy] ?? 0) * copy.serving.servings / entry.serving.servings) < 1e-6)
        }
    }

    @Test func duplicatingAnAlteredRecipeKeepsItAltered() async throws {
        let entry = logged().altered(to: altered())
        store.log([entry.copy(day: monday.adding(days: 1), minute: 480, section: nil)])
        try await store.write { _ in }.value
        let copy = try #require(try store.readBlocking(FoodEntry.on(monday.adding(days: 1)).fetch).first)
        #expect(copy.alterations == entry.alterations)
        #expect(copy.section != nil)
    }
}
