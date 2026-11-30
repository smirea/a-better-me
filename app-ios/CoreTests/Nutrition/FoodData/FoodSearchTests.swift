import Foundation
import GRDB
import Testing
@testable import Core

private let per100g = #"{"nutrients":{"k":100},"baseGrams":100,"measures":[{"name":"g","quantity":100,"servings":1}]}"#
private let bananaNutrition = #"{"nutrients":{"k":89,"p":1.09,"f":0.33,"c":22.84,"291":2.6},"baseGrams":100,"measures":[{"name":"medium (7\" to 7-7/8\" long)","quantity":1,"servings":1.18},{"name":"cup, sliced","quantity":1,"servings":1.5}]}"#

private let catalogRows: [(id: Int, name: String, prior: Double, nutrition: String)] = [
    (167629, "Melon, banana (Navajo)", 0, per100g),
    (168185, "Pepper, banana, raw", 0, per100g),
    (169078, "Bananas, dehydrated, or banana powder", 0, per100g),
    (173944, "Bananas, raw", 8, bananaNutrition),
    (172183, "Egg, white, raw, fresh", 5, per100g),
    (171287, "Egg, whole, raw, fresh", 8, per100g),
    (169228, "Eggplant, raw", 0, per100g),
    (171477, "Chicken, broilers or fryers, breast, meat only, cooked, roasted", 8, per100g),
    (171078, "Chicken, broilers or fryers, breast, meat only, cooked, fried", 0, per100g),
    (174608, "Chicken breast tenders, breaded, cooked, microwaved", 0, per100g),
    (175139, "Fish, salmon, Atlantic, farmed, cooked, dry heat", 8, per100g),
    (173687, "Salmon, sockeye, canned, total can contents", 0, per100g),
    (171319, "Spices, chili powder", 0, per100g),
    (171317, "Spices, basil, dried", 0, per100g),
]

/// An Open Food Facts jar as labels give it: 0 kcal, scaled up from a fraction of a gram.
private func jar(_ barcode: String, _ name: String, brand: String? = nil, serving grams: Double? = 0.7, energy: Double? = 0) -> Food {
    let serving = grams.map { [Measure(name: "serving", quantity: 1, servings: $0 / 100)] } ?? []
    return Food(
        .openFoodFacts(barcode: barcode), name: name, brand: brand,
        nutrition: FoodNutrition(nutrients: energy.map { [.energy: $0] } ?? [:], baseGrams: 100, measures: serving + [Measure(name: "g", quantity: 100, servings: 1)])
    )
}

private let chobani = Food(
    .openFoodFacts(barcode: "0894700010137"), name: "Nonfat Greek Yogurt", brand: "Chobani",
    nutrition: FoodNutrition(
        nutrients: [.energy: 52.9, .protein: 9.41], baseGrams: 100,
        measures: [Measure(name: "serving", quantity: 1, servings: 1.7), Measure(name: "g", quantity: 100, servings: 1)]
    )
)

@MainActor
struct FoodSearchTests {
    let store: LocalStore
    let catalog: USDACatalog
    let monday = calendarDay("2026-10-26")

    init() throws {
        store = try LocalStore(unsyncedAt: FileManager.default.temporaryDirectory.appending(path: "food-search-\(UUID().uuidString)/a.sqlite"))
        catalog = try fixtureCatalog(catalogRows)
    }

    func search(_ branded: StubBranded = StubBranded()) async throws -> FoodSearch {
        try await store.write { _ in }.value
        return try await FoodSearch.load(store: store, catalog: catalog, branded: branded)
    }

    func names(_ results: [FoodSearchResult]) -> [String] {
        results.map { "\($0.group) \($0.portion.food.name)" }
    }

    @Test func plainFoodsRankFirst() async throws {
        let search = try await search()
        #expect(names(try search.local("banana")) == [
            "common Bananas, raw", "common Bananas, dehydrated, or banana powder", "common Pepper, banana, raw", "common Melon, banana (Navajo)",
        ])
        #expect(names(try search.local("egg")) == ["common Egg, whole, raw, fresh", "common Egg, white, raw, fresh", "common Eggplant, raw"])
        #expect(names(try search.local("chicken breast")).first == "common Chicken, broilers or fryers, breast, meat only, cooked, roasted")
        #expect(names(try search.local("salmon")).first == "common Fish, salmon, Atlantic, farmed, cooked, dry heat")
        #expect(names(try search.local("bananas raw")) == ["common Bananas, raw", "common Pepper, banana, raw"])
        #expect(names(try search.local("ban")).first == "common Bananas, raw")
        #expect(try search.local("kiwi").isEmpty)
    }

    @Test func aCommonResultIsTheCachedFoodAtItsDefaultServing() async throws {
        let banana = try #require(try await search().local("banana").first)
        #expect(banana.food?.id == "usda-173944")
        #expect(banana.food?.source == .usda)
        #expect(banana.portion.serving.measure.name == "medium (7\" to 7-7/8\" long)")
        #expect(banana.portion.amounts[.energy] == 89 * 1.18)
        #expect(banana.portion.amounts.amount(of: .netCarbs) == 22.84 * 1.18 - 2.6 * 1.18)
        let ounce = try #require(banana.portion.food.nutrition.allMeasures.first { $0.name == "oz" })
        #expect(FoodPortion(banana.portion.food, serving: Serving(measure: ounce, quantity: 4)).amounts[.energy] == 89 * (28.349523125 / 100 * 4))
    }

    @Test func historyComesFirstAtItsLastServingAndHidesTheSameFoodBelow() async throws {
        let banana = try #require(try catalog.foods([173944])[173944])
        let cup = banana.nutrition.measures[1]
        store.log([FoodPortion(banana.snapshot)], on: calendarDay("2026-10-20"), minute: 480)
        store.log([FoodPortion(banana.snapshot, serving: Serving(measure: cup, quantity: 2))], on: monday, minute: 480)
        store.log([FoodPortion(.quickAdd([.energy: 300], name: "Banana split"))], on: monday, minute: 900)
        let bread = Food(name: "Banana bread", nutrition: FoodNutrition(nutrients: [.energy: 300], measures: [Measure(name: "slice", quantity: 1, servings: 1)]))
        store.saveFood(bread)
        store.log([FoodPortion(yogurt)], on: monday, minute: 420)
        let search = try await search()

        let results = try search.local("banana")
        #expect(names(results) == [
            "history Bananas, raw", "custom Banana bread", "common Bananas, dehydrated, or banana powder", "common Pepper, banana, raw",
            "common Melon, banana (Navajo)",
        ])
        #expect(results[0].portion.serving == Serving(measure: cup, quantity: 2))
        #expect(results[0].food == nil)
    }

    @Test func historyRanksTheFoodsLoggedOnMoreRecentDaysFirstWithWholeWordsLeading() async throws {
        let today = CalendarDay.today
        let measures = [Measure(name: "g", quantity: 100, servings: 1)]
        func food(_ name: String, brand: String? = nil) -> FoodSnapshot {
            let food = Food(name: name, brand: brand, nutrition: FoodNutrition(nutrients: [.energy: 50], baseGrams: 100, measures: measures))
            store.saveFood(food)
            return food.snapshot
        }
        let generic = food("Milk, fluid, nonfat")
        let brand = food("Organic Nonfat Milk", brand: "365 Whole Foods Market")
        let chocolate = food("Milk, chocolate")
        let eggs = try #require(try catalog.foods([171287])[171287]).snapshot
        let eggplant = try #require(try catalog.foods([169228])[169228]).snapshot
        for back in 1...3 {
            store.log([FoodPortion(brand), FoodPortion(eggplant)], on: today.adding(days: -back), minute: 480)
        }
        for back in 100...104 {
            store.log([FoodPortion(chocolate)], on: today.adding(days: -back), minute: 480)
        }
        store.log([FoodPortion(generic), FoodPortion(eggs)], on: today, minute: 480)
        let search = try await search()

        #expect(names(try search.local("milk")) == ["history Organic Nonfat Milk", "history Milk, fluid, nonfat", "history Milk, chocolate"])
        #expect(names(try search.local("egg")) == ["history Egg, whole, raw, fresh", "history Eggplant, raw", "common Egg, white, raw, fresh"])
    }

    @Test func latestListsFoodsByWhenTheyWereLoggedAtTheirLastServing() async throws {
        let banana = try #require(try catalog.foods([173944])[173944]).snapshot
        let cup = banana.nutrition.measures[1]
        let container = yogurt.nutrition.measures[0]
        let morning = Date(timeIntervalSince1970: 1_700_000_000)
        let copied = FoodEntry(FoodPortion(yogurt, serving: Serving(measure: container, quantity: 2)), day: monday.adding(days: 3), minute: 420, at: morning.addingTimeInterval(60))
        try await store.write { db in
            try FoodEntry(FoodPortion(yogurt), day: monday, minute: 420, at: morning).insert(db)
            try copied.insert(db)
            try FoodEntry(FoodPortion(banana, serving: Serving(measure: cup, quantity: 2)), day: monday, minute: 480, at: morning.addingTimeInterval(120)).insert(db)
            try FoodEntry(FoodPortion(banana), day: monday.adding(days: -1), minute: 900, at: morning.addingTimeInterval(180)).insert(db)
        }.value
        let latest = try await search().local("")
        #expect(names(latest) == ["history Bananas, raw", "history Yogurt"])
        #expect(latest.map { NutritionFormat.serving($0.portion.serving) } == ["1 medium (7\" to 7-7/8\" long)", "2 container"])

        store.edit(FoodEntry.self, id: copied.id) { $0.serving = Serving(measure: container, quantity: 3) }
        let edited = try await search().local("")
        #expect(names(edited) == ["history Yogurt", "history Bananas, raw"])
        #expect(edited[0].portion.serving.quantity == 3)
    }

    @Test func aFoodRemovedFromHistoryStaysOutUntilItIsLoggedAgain() async throws {
        let banana = try #require(try catalog.foods([173944])[173944]).snapshot
        let morning = Date(timeIntervalSince1970: 1_700_000_000)
        try await store.write { db in
            try FoodEntry(FoodPortion(yogurt), day: monday, minute: 420, at: morning).insert(db)
            try FoodEntry(FoodPortion(banana), day: monday, minute: 480, at: morning.addingTimeInterval(60)).insert(db)
        }.value
        store.updateSettings { $0.nutrition.hiddenHistory[FoodSearchResult.key(banana)] = morning.addingTimeInterval(120) }
        #expect(names(try await search().local("")) == ["history Yogurt"])
        #expect(names(try await search().local("banana")).first == "common Bananas, raw")

        try await store.write { db in
            try FoodEntry(FoodPortion(banana), day: monday, minute: 900, at: morning.addingTimeInterval(180)).insert(db)
        }.value
        #expect(names(try await search().local("")) == ["history Bananas, raw", "history Yogurt"])
    }

    @Test func favoritesRecipesAndCustomFoodsMatchTheirNamesAndBrands() async throws {
        var recipe = Recipe(name: "Overnight oats", servings: 2)
        recipe.ingredients = [RecipeIngredient(FoodPortion(yogurt))]
        store.saveRecipe(recipe)
        store.addFavorite(FoodPortion(yogurt, serving: Serving(measure: yogurt.nutrition.measures[0], quantity: 2)))
        store.saveFood(Food(name: "Protein bar", brand: "Barebells", nutrition: FoodNutrition(nutrients: [.energy: 200], measures: [Measure(name: "bar", quantity: 1, servings: 1)])))
        let search = try await search()

        #expect(names(try search.local("oats")) == ["recipes Overnight oats"])
        #expect(try search.local("yogurt").map(\.group) == [.favorites])
        #expect(try search.local("yogurt")[0].portion.serving.quantity == 2)
        #expect(names(try search.local("barebells")) == ["custom Protein bar"])
    }

    @Test func brandedResultsJoinOnlineAndOfflineSearchKeepsLocalResultsWithoutAnError() async throws {
        store.saveFood(chobani)
        let other = Food(.openFoodFacts(barcode: "5000000000017"), name: "Greek Yogurt Honey", brand: "Fage", nutrition: chobani.nutrition)
        let online = try await search(StubBranded(hits: [chobani, other]))
        #expect(names(try await online.search("greek yogurt")) == ["branded Nonfat Greek Yogurt", "branded Greek Yogurt Honey"])
        let fetched = try #require(try await online.search("greek yogurt").last)
        #expect(fetched.food?.id == "off-5000000000017")
        #expect(fetched.portion.serving.measure.name == "serving")

        let offline = try await search(StubBranded(offline: true))
        #expect(names(try await offline.search("greek yogurt")) == ["branded Nonfat Greek Yogurt"])
        #expect(names(try await offline.search("greek yogurt", branded: false)) == ["branded Nonfat Greek Yogurt"])
    }

    @Test func aBarcodeLooksUpOnceAndIsCachedForOffline() async throws {
        let online = try await search(StubBranded(products: [chobani.barcode!: chobani]))
        #expect(try await online.lookup(barcode: "0000000000000") == nil)
        let found = try #require(try await online.lookup(barcode: chobani.barcode!))
        #expect(found.id == "off-0894700010137")
        try await store.write { _ in }.value
        #expect(try store.readBlocking { try Food.fetchOne($0, key: "off-0894700010137") }?.nutrition == chobani.nutrition)

        let offline = try await search(StubBranded(offline: true))
        #expect(try await offline.lookup(barcode: chobani.barcode!)?.name == "Nonfat Greek Yogurt")
        await #expect(throws: URLError.self) { try await offline.lookup(barcode: "4000000000006") }
    }

    @Test func brandedJarsOfACommonSpiceAreItsOneUSDARowInCommon() async throws {
        let search = try await search(StubBranded(hits: [
            jar("1", "Chili powder"), jar("2", "Organic Chili Powder", brand: "Simply Organic"), jar("3", "McCormick Chili Powder", brand: "McCormick"),
            jar("4", "Basil Leaves", serving: 0.5), jar("5", "Basil", serving: 5), jar("6", "Sea Salt", brand: "Kettle", serving: 28),
            jar("8", "Sea Salt", serving: nil, energy: 535),
            jar("7", "Ancho Chili Powder"),
        ]))
        #expect(names(try await search.search("chili powder")) == [
            "common Spices, chili powder", "common Spices, basil, dried", "branded Basil", "branded Sea Salt", "branded Sea Salt", "branded Ancho Chili Powder",
        ])
    }

    @Test func aScannedSpiceJarIsItsUSDARowEvenWithoutNutrition() async throws {
        let search = try await search(StubBranded(products: [
            "0066200001865": jar("0066200001865", "Chili Powder", brand: "Club House", serving: nil, energy: nil),
            "0000000000017": jar("0000000000017", "Mystery Snack", serving: nil, energy: nil),
        ]))
        #expect(try await search.lookup(barcode: "0066200001865")?.id == "usda-171319")
        #expect(try await search.lookup(barcode: "0000000000017") == nil)
    }

    @Test func cachingALoggedResultSavesItsFood() async throws {
        let search = try await search()
        let banana = try #require(try search.local("banana").first)
        search.cache(banana)
        store.log([banana.portion], on: monday, minute: 600)
        try await store.write { _ in }.value
        try await search.refresh()
        #expect(try store.readBlocking { try Food.fetchOne($0, key: "usda-173944") }?.name == "Bananas, raw")
        #expect(names(try search.local("banana")).first == "history Bananas, raw")
    }

    @Test func aPhotoNameMatchesItsExactDescriptionOrOnlyWordsThatCount() async throws {
        let search = try await search()
        #expect(try search.index.match("Chicken, broilers or fryers, breast, meat only, cooked, fried")?.portion.food.name == "Chicken, broilers or fryers, breast, meat only, cooked, fried")
        #expect(try search.index.match("skinless chicken breast cooked")?.portion.food.name == "Chicken, broilers or fryers, breast, meat only, cooked, roasted")
        #expect(try search.index.match("grilled salmon")?.portion.food.name == "Fish, salmon, Atlantic, farmed, cooked, dry heat")
        #expect(try search.index.match("rice cooked") == nil)
        #expect(try search.index.match("Egg, white, dried, chicken")?.portion.food.name == "Egg, white, raw, fresh")
    }
}
