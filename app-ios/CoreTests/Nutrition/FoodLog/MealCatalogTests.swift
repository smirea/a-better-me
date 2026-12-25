import Foundation
import Testing
@testable import Core

/// Answers one name for every meal and records the foods it was asked about.
final class StubMealNameModel: MealNameModel, @unchecked Sendable {
    let isAvailable: Bool
    let answer: String
    private(set) var asked: [[String]] = []

    init(isAvailable: Bool = true, answer: String) {
        self.isAvailable = isAvailable
        self.answer = answer
    }

    func name(for foods: [String]) async throws -> String {
        asked.append(foods)
        return answer
    }
}

private let granola = food("Granola", id: "granola", yogurt.version.contents.nutrients, sizes: yogurt.food.sizes)
private let milk = food("Oat milk", id: "milk", yogurt.version.contents.nutrients, sizes: yogurt.food.sizes)

private func meal(_ foods: FoundFood...) -> MealComponents? {
    MealComponents(foods.map { LoggedFood($0, day: calendarDay("2026-10-26"), minute: 480) })
}

struct MealComponentsTests {
    @Test func aMealIsItsDistinctFoodsInAnyOrderAtAnyAmount() throws {
        let breakfast = try #require(meal(granola, yogurt, milk, yogurt))
        #expect(breakfast.keys == ["granola", "milk", "usda-171304"])
        #expect(breakfast.hash == "63e148afdf56fd5963fb803e94e94a5a")
        #expect(meal(milk, yogurt, granola) == breakfast)
    }

    @Test func twoFoodsMakeAMealAndQuickAddsDoNotCount() {
        #expect(meal(granola, granola) == nil)
        #expect(meal(granola, .quickAdd([.energy: 300])) == nil)
        #expect(meal(granola, yogurt, yogurt)?.keys == ["granola", "usda-171304"])
        #expect(meal(granola, yogurt, milk, .quickAdd([.energy: 300]))?.keys == ["granola", "milk", "usda-171304"])
    }
}

@MainActor
struct MealCatalogTests {
    let store: LocalStore
    let monday = calendarDay("2026-10-26")
    let tuesday = calendarDay("2026-10-27")

    init() throws {
        store = try LocalStore(unsyncedAt: FileManager.default.temporaryDirectory.appending(path: "meals-\(UUID().uuidString)/a.sqlite"))
    }

    func breakfast(on day: CalendarDay) async throws -> (MealComponents, [LoggedFood]) {
        let entries = try await store.logged(on: day)
        return (try #require(MealComponents(entries)), entries)
    }

    @Test func aNewMealIsNamedOnceStoredAndCreatedAsARecipeThatCountsLaterDays() async throws {
        store.log(granola, granola.portion(1), on: monday, minute: 8 * 60)
        store.log(yogurt, yogurt.portion(1), on: monday, minute: 8 * 60)
        store.log(milk, milk.portion(1), on: monday, minute: 8 * 60)
        let model = StubMealNameModel(answer: "Yogurt Granola Bowl.")
        let catalog = MealCatalog(model: model)
        catalog.start(store: store)
        let (meal, entries) = try await breakfast(on: monday)

        catalog.suggest(meal, from: entries)
        await catalog.idle()
        #expect(model.asked.map { $0.sorted() } == [["Granola, 1 container, 150 g", "Oat milk, 1 container, 150 g", "Yogurt, 1 container, 150 g"]])
        #expect(catalog.index.line(for: meal, fallback: "") == .suggested("Yogurt Granola Bowl"))
        let search = try await FoodSearch.load(store: store, catalog: try fixtureCatalog([]), branded: StubBranded())
        #expect(try search.local("Yogurt Granola Bowl").isEmpty)

        let relaunched = MealCatalog(model: model)
        relaunched.start(store: store)
        relaunched.suggest(meal, from: entries)
        await relaunched.idle()
        #expect(model.asked.count == 1)
        #expect(relaunched.index.line(for: meal, fallback: "") == .suggested("Yogurt Granola Bowl"))

        let recipe = try #require(FoodLog.mealRecipe("Yogurt Granola Bowl", from: entries))
        store.keep([recipe])
        await catalog.idle()
        #expect(catalog.index.line(for: meal, fallback: "") == .saved(.init(id: recipe.food.id, name: "Yogurt Granola Bowl"), count: 1))
        #expect(recipe.version.contents.per == FoodAmount(servings: 1))
        #expect(recipe.version.contents.grams == 450)

        store.log(milk, milk.portion(2), on: tuesday, minute: 9 * 60)
        store.log(granola, granola.portion(0.5), on: tuesday, minute: 9 * 60)
        store.log(yogurt, yogurt.portion(1), on: tuesday, minute: 9 * 60)
        await catalog.idle()
        #expect(try await breakfast(on: tuesday).0 == meal)
        #expect(catalog.index.line(for: meal, fallback: "") == .saved(.init(id: recipe.food.id, name: "Yogurt Granola Bowl"), count: 2))

        store.log(recipe, on: tuesday, minute: 19 * 60)
        await catalog.idle()
        #expect(catalog.index.line(for: meal, fallback: "") == .saved(.init(id: recipe.food.id, name: "Yogurt Granola Bowl"), count: 3))
    }

    @Test func aSavedMealIsWhatItsRecipeIsMadeOfWithoutExtrasAndUnderTheFoodsAMergeLeft() async throws {
        let oats = food("Oats", id: "oats", yogurt.version.contents.nutrients, sizes: yogurt.food.sizes)
        var bowl = recipe("Bowl", [granola.portion(), yogurt.portion(), milk.portion()])
        bowl.version.contents.components[2].optional = .extra
        store.keep([granola, yogurt, milk, oats, bowl])
        // The recipe still names granola's version, and the day logs the food granola turned out to be.
        try await store.write { try $0.execute(sql: "UPDATE foods SET merged_into = 'oats', archived = 1 WHERE id = 'granola'") }.value
        store.log(oats, on: monday, minute: 8 * 60)
        store.log(yogurt, on: monday, minute: 8 * 60)
        try await store.settled()
        let index = try store.readBlocking(MealIndex.read)
        let (meal, _) = try await breakfast(on: monday)
        #expect(index.line(for: meal, fallback: "") == .saved(.init(id: bowl.food.id, name: "Bowl"), count: 1))
    }

    @Test func createReplacesTheFoodsWithOneServingOfTheMealAndUndoTakesItAllBack() async throws {
        store.log(granola, granola.portion(1), on: monday, minute: 8 * 60)
        store.log(yogurt, yogurt.portion(2), on: monday, minute: 8 * 60)
        store.log(milk, milk.portion(1), on: monday, minute: 8 * 60)
        store.log(.quickAdd([.energy: 50]), on: monday, minute: 8 * 60 + 5)
        let catalog = MealCatalog(model: StubMealNameModel(answer: "Yogurt Granola Bowl"))
        catalog.start(store: store)
        let (meal, entries) = try await breakfast(on: monday)
        let state = FoodLogState()

        await state.createMeal("Yogurt Granola Bowl", from: entries, in: store).value
        await catalog.idle()
        let replaced = try await store.logged(on: monday)
        #expect(replaced.map(\.food.name) == ["Yogurt Granola Bowl", "Quick Add"])
        #expect(replaced.map(\.minute) == [8 * 60, 8 * 60 + 5])
        #expect(replaced.totals[.energy] == entries.totals[.energy])
        #expect(replaced[0].helping.amount == FoodAmount(servings: 1))
        let recipe = replaced[0]
        #expect(catalog.index.line(for: meal, fallback: "") == .saved(.init(id: recipe.food.id, name: "Yogurt Granola Bowl"), count: 1))
        let lines = try #require(try store.readBlocking(LoggedFood.tiles(on: monday).fetch)[replaced[0].id]).lines
        #expect(lines.first?.name == "Yogurt")
        #expect(Set(lines.dropFirst().map(\.name)) == ["Granola", "Oat milk"])

        state.toasts.undo()
        let restored = try await store.logged(on: monday)
        #expect(restored.map(\.food.name).sorted() == ["Granola", "Oat milk", "Quick Add", "Yogurt"])
        #expect(restored.totals[.energy] == entries.totals[.energy])
        #expect(!(try store.readBlocking(Food.library.fetch).contains { $0.food.kind == .recipe }))
    }

    @Test func aMealShownWhileItsRecipeIsDeletedIsNamedThen() async throws {
        let model = StubMealNameModel(answer: "Yogurt Granola Bowl")
        let catalog = MealCatalog(model: model)
        catalog.start(store: store)
        store.log(granola, granola.portion(1), on: monday, minute: 8 * 60)
        store.log(yogurt, yogurt.portion(1), on: monday, minute: 8 * 60)
        store.log(milk, milk.portion(1), on: monday, minute: 8 * 60)
        let (meal, entries) = try await breakfast(on: monday)
        let recipe = try #require(FoodLog.mealRecipe("Breakfast Bowl", from: entries))
        store.keep([recipe])
        await catalog.idle()

        catalog.suggest(meal, from: entries)
        await catalog.idle()
        #expect(model.asked.isEmpty)
        #expect(catalog.index.line(for: meal, fallback: "") == .saved(.init(id: recipe.food.id, name: "Breakfast Bowl"), count: 1))

        store.archive(recipe.food.id)
        await catalog.idle()
        #expect(model.asked.count == 1)
        #expect(catalog.index.line(for: meal, fallback: "") == .suggested("Yogurt Granola Bowl"))
    }
}
