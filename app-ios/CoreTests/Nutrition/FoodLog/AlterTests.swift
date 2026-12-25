import Foundation
import GRDB
import Testing
@testable import Core

/// Alter: a logged recipe keeps its name and recipe while its nutrition, tile, Explode, and copies follow what was
/// different about it, against a real store.
@MainActor
struct AlterTests {
    let monday = calendarDay("2025-03-03")
    let store: LocalStore
    let beef = food("Beef", [.energy: 200, .protein: 20])
    let tomato = food("Tomato", [.energy: 20])
    let basil = food("Basil", [.energy: 25])
    let sauce: FoundFood

    init() throws {
        store = try LocalStore(unsyncedAt: FileManager.default.temporaryDirectory.appending(path: "alter-\(UUID().uuidString)/a.sqlite"))
        sauce = recipe("Pasta sauce", servings: 2, grams: 600, [beef.portion(400, "g"), tomato.portion(200, "g")])
        store.keep([beef, tomato, basil, sauce])
    }

    func helping(_ amount: FoodAmount = FoodAmount(servings: 1)) -> Helping {
        try! book([beef, tomato, basil, sauce]).helping(of: sauce.food.id, amount)
    }

    /// Beef up from 200 g to 250 g a serving, the tomato out, basil in from the logger.
    func altered(_ servings: Double = 1) -> [FoodChange] {
        var draft = AlterDraft(helping(FoodAmount(servings: servings)))
        draft.rows[0].ingredient.type("\(250 * servings)")
        draft.remove(draft.rows[1].id)
        var list = draft.ingredientList
        list.add(LoggerPick(try! book([basil]).helping(basil.portion(20 * servings, "g"))))
        draft.setIngredients(list)
        return draft.changes
    }

    func log(_ servings: Double = 1, _ changes: [FoodChange] = [], minute: Int = 600, section: String? = nil) async throws -> LoggedFood {
        var portion = sauce.portion(servings)
        portion.changes = changes
        store.log(sauce, portion, on: monday, minute: minute, section: section)
        return try #require(try await store.logged(on: monday).first)
    }

    @Test func alteringKeepsTheRecipeAndEatsTheAlterations() async throws {
        let entry = try await log(2)
        store.alter(entry.id, to: altered(2))
        let saved = try #require(try await store.logged(on: monday).first)
        #expect(saved.food.id == sauce.food.id)
        #expect(saved.helping.lines.map(\.change) == [.changed, .removed, .added])
        // 250 g of beef and 20 g of basil a serving, two servings eaten.
        #expect(abs((saved.amounts[.energy] ?? 0) - 2 * (500 + 5)) < 1e-6)
        #expect(abs((saved.amounts[.protein] ?? 0) - 100) < 1e-6)

        store.alter(entry.id, to: AlterDraft(helping(FoodAmount(servings: 2))).changes)
        let reverted = try #require(try await store.logged(on: monday).first)
        #expect(reverted.entry.portion.changes.isEmpty)
        #expect(reverted.amounts == entry.amounts)
    }

    @Test func savingAlterWithoutAChangeWritesNothing() async throws {
        let entry = try await log(1, altered() + [])
        store.alter(entry.id, to: AlterDraft(entry.helping).changes)
        #expect(try await store.logged(on: monday).first?.entry == entry.entry)
    }

    @Test func anAlteredRecipeExplodesIntoWhatWasEatenWithoutItsRecipe() async throws {
        let entry = try await log(0.5, altered(0.5), section: "lunch")
        #expect(try await store.explode(entry.id).value)
        let exploded = try await store.logged(on: monday)
        #expect(exploded.map(\.food.name) == ["Beef", "Basil"])
        #expect(exploded.map(\.helping.amount.quantity) == [125, 10])
        #expect(exploded.allSatisfy { $0.section == "lunch" && $0.entry.portion.changes.isEmpty })
    }

    @Test func aRemovedIngredientRestoresAndAnAddedOneGoes() {
        var draft = AlterDraft(helping())
        draft.rows[0].ingredient.type("50")
        #expect(draft.changes == [.amount(id: "line-0", FoodAmount(50, .g))])
        draft.restore("line-0")
        #expect(draft.changes.isEmpty)

        draft.remove("line-1")
        #expect(draft.rows.count == 2)
        #expect(draft.changes == [.part(id: "line-1", 0)])
        draft.restore("line-1")
        #expect(draft.changes.isEmpty)

        // The logger's list drops what it no longer holds the way Remove does.
        var list = draft.ingredientList
        let added = list.add(LoggerPick(try! book([basil]).helping(basil.portion(5, "g"))))
        draft.setIngredients(list)
        #expect(draft.rows.count == 3)
        list.remove(added)
        list.remove("line-1")
        draft.setIngredients(list)
        #expect(draft.rows.count == 2)
        #expect(draft.rows[1].isRemoved)
        #expect(draft.ingredientList.items.map(\.id) == ["line-0"])
        draft.restore("line-1")

        draft.rows[0].ingredient.type("")
        #expect(!draft.isValid)
    }

    @Test func anAlteredTileListsEveryIngredientWithItsAlterationsFirst() throws {
        var draft = AlterDraft(helping())
        draft.rows[1].ingredient.type("150")
        let one = try #require(FoodLog.tileIngredients(helping().with(draft.changes)!, limit: 1))
        #expect(one.isAltered)
        #expect(one.lines.map(\.change) == [.changed, .kept])
        #expect(one.lines.map(\.name) == ["Tomato", "Beef"])
        #expect(one.lines.map(\.amount) == ["150 g", "200 g"])
    }

    @Test func multiServingRecipesUseCompactTilesWhileSingleServingOnesListAFew() throws {
        let foods = ["Cumin", "Garlic", "Pepper", "Onion", "Tomato", "Beans", "Beef"].enumerated().map { food($1, [.energy: Double($0 + 1) * 10]) }
        let lines = foods.map { $0.portion(100, "g") }
        func tile(_ made: FoundFood, _ changes: [FoodChange] = []) throws -> TileIngredients {
            var portion = made.portion()
            portion.changes = changes
            return try #require(FoodLog.tileIngredients(book(foods + [made]).helping(portion)))
        }
        let batch = try tile(recipe("Chilli", servings: 6, lines))
        #expect(batch.style == .compact)
        #expect(batch.lines.count == 7)
        #expect(batch.more == 0)
        #expect(batch.spoken == "Ingredients: Beef, Beans, Tomato, Onion, Pepper, 2 more")

        let single = try tile(recipe("Morning Bowl", servings: 1, lines))
        #expect(single.style == .detailed)
        #expect(single.lines.count == 5)
        #expect(single.more == 2)

        let altered = try tile(recipe("Chilli", servings: 6, lines), [.amount(id: "line-0", FoodAmount(50, .g))])
        #expect(altered.isAltered)
        #expect(altered.lines.count == 7)
        #expect(altered.spoken == "Altered ingredients: changed Cumin, Beef, Beans, Tomato, Onion, 2 more")
    }

    /// The picker's foods come from the search, whose book the entry's knows nothing of.
    @Test func aFoodAddedFromTheSearchCountsAtOnceAndOneEatenWithChangesComesAsItsFoods() throws {
        var draft = AlterDraft(helping())
        var list = draft.ingredientList
        list.add(LoggerPick(try book([basil]).helping(basil.portion(20, "g"))))
        draft.setIngredients(list)
        #expect(draft.isValid)
        #expect(draft.altered.amounts[.energy] == 425.0)

        let salad = recipe("Salad", [tomato.portion(100, "g"), beef.portion(50, "g")])
        var usual = salad.portion()
        usual.changes = [.part(id: "line-1", 0), .amount(id: "more", FoodAmount(40, .g), version: basil.version.id)]
        list = draft.ingredientList
        list.add(LoggerPick(try book([tomato, beef, basil, salad]).helping(usual)))
        draft.setIngredients(list)
        #expect(draft.rows.suffix(2).map(\.ingredient.helping.food.name) == ["Tomato", "Basil"])
        #expect(draft.altered.amounts[.energy] == 455.0)

        // One with numbers of its own keeps what was added to it: 170 g of beef and 30 g of basil on a plate of 200 g.
        var plate = beef.portion(200, "g")
        plate.changes = [.amount(id: "more", FoodAmount(30, .g), version: basil.version.id)]
        list = draft.ingredientList
        list.add(LoggerPick(try book([beef, basil]).helping(plate)))
        draft.setIngredients(list)
        #expect(draft.rows.suffix(2).map(\.ingredient.helping.food.name) == ["Beef", "Basil"])
        #expect(draft.altered.amounts[.energy]?.rounded() == (455 + 340 + 7.5).rounded())
    }

    /// Its own ingredients held none of the plate: the server refuses an entry of 0 g.
    @Test func aPlateThatWasAllWhatWasAddedExplodesIntoThatAlone() async throws {
        var portion = sauce.portion(100, "g")
        portion.changes = [.amount(id: "more", FoodAmount(100, .g), version: basil.version.id)]
        store.log(sauce, portion, on: monday, minute: 600)
        let entry = try #require(try await store.logged(on: monday).first)
        #expect(entry.helping.lines.map(\.change) == [.removed, .removed, .added])
        #expect(try await store.explode(entry.id).value)
        #expect(try await store.logged(on: monday).map(\.food.name) == ["Basil"])
    }

    @Test func aDaySaysHowManyOfItsFoodsCannotBeRead() async throws {
        _ = try await log()
        store.log([FoodEntry(FoodPortion(version: "not-here-yet", amount: FoodAmount(servings: 1)), day: monday, minute: 700)])
        try await store.settled()
        let day = try store.readBlocking(LoggedDay.on(monday).fetch)
        #expect(day.entries.count == 1)
        #expect(day.unread == 1)
    }

    /// An edited day's calories win over what is logged, so Alter's plate there is part of them, not on top of them.
    @Test func aPlateOnAnEditedDayIsPartOfItsEditedTotals() {
        var day = NutritionDay(id: monday)
        let entry = LoggedFood(sauce, day: monday, minute: 600, made: [beef, tomato])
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

    /// The bug reported on "Same breakfast as yesterday": the copy logged the altered nutrition with no alterations.
    @Test func copiesRambleAndFavoritesLogAnAlteredRecipeAltered() async throws {
        let entry = try await log(1, altered())
        let tuesday = monday.adding(days: 1)
        let context = RambleContext(entries: [entry], today: tuesday)
        store.addFavorite(entry.entry.portion)
        try await store.settled()
        let search = try await FoodSearch.load(store: store, catalog: try fixtureCatalog([]), branded: StubBranded())
        let resolver = RambleResolver(index: search.index, context: context, today: tuesday, fallback: (tuesday, 12 * 60))
        let rows = try resolver.rows([
            RambleItem(kind: .copy, copy: "\(monday)-breakfast", meal: .breakfast),
            RambleItem(name: "pasta sauce", amount: 2, unit: "", ref: entry.entry.key, meal: .dinner),
        ], previous: [], choices: [:])
        let favorite = try #require(try store.readBlocking(FavoriteFood.all.fetch).first).helping
        store.log(rows.flatMap(\.planned).map(\.entry) + [LoggerPick(favorite).entry(day: tuesday, minute: 15 * 60, section: nil)])
        _ = store.relocate([entry], .copy, to: .hour(tuesday, hour: 9))

        let copies = try await store.logged(on: tuesday)
        #expect(copies.count == 4)
        for copy in copies {
            #expect(copy.helping.lines.map(\.change) == [.changed, .removed, .added])
            #expect(abs((copy.amounts[.energy] ?? 0) - (entry.amounts[.energy] ?? 0) * copy.helping.amount.quantity) < 1e-6)
        }
    }
}
