import Foundation
import GRDB
import Testing
@testable import Core

private let per100g: NutrientAmounts = [.energy: 100]

private let catalogRows: [(id: Int, name: String, prior: Double, nutrients: NutrientAmounts, sizes: [FoodSize])] = [
    (167629, "Melon, banana (Navajo)", 0, per100g, []),
    (168185, "Pepper, banana, raw", 0, per100g, []),
    (169078, "Bananas, dehydrated, or banana powder", 0, per100g, []),
    (173944, "Bananas, raw", 8, [.energy: 89, .protein: 1.09, .fat: 0.33, .carbs: 22.84, .fiber: 2.6], [
        FoodSize("medium (7\" to 7-7/8\" long)", grams: 118), FoodSize("cup, sliced", grams: 150),
    ]),
    (172183, "Egg, white, raw, fresh", 5, per100g, []),
    (171287, "Egg, whole, raw, fresh", 8, per100g, []),
    (169228, "Eggplant, raw", 0, per100g, []),
    (171477, "Chicken, broilers or fryers, breast, meat only, cooked, roasted", 8, per100g, []),
    (171078, "Chicken, broilers or fryers, breast, meat only, cooked, fried", 0, per100g, []),
    (174608, "Chicken breast tenders, breaded, cooked, microwaved", 0, per100g, []),
    (175139, "Fish, salmon, Atlantic, farmed, cooked, dry heat", 8, per100g, []),
    (173687, "Salmon, sockeye, canned, total can contents", 0, per100g, []),
    (171319, "Spices, chili powder", 0, per100g, []),
    (171317, "Spices, basil, dried", 0, per100g, []),
]

private let chobani: FoundFood = {
    var found = food(
        "Nonfat Greek Yogurt", kind: .product, id: "gtin-00894700010137", brand: "Chobani", [.energy: 52.9, .protein: 9.41],
        sizes: [FoodSize("serving", grams: 170)], source: .openFoodFacts
    )
    found.product = FoodProduct(id: "00894700010137", of: found.food.id, name: "Nonfat Greek Yogurt")
    return found
}()

@MainActor
struct FoodSearchTests {
    let store: LocalStore
    let catalog: USDACatalog
    let monday = calendarDay("2026-10-26")

    init() throws {
        store = try LocalStore(unsyncedAt: testDatabase())
        catalog = try fixtureCatalog(catalogRows)
    }

    func search(_ branded: StubBranded = StubBranded()) async throws -> FoodSearch {
        try await store.write { _ in }.value
        return try await FoodSearch.load(store: store, catalog: catalog, branded: branded)
    }

    func names(_ results: [FoodSearchResult]) -> [String] {
        results.map { "\($0.group) \($0.helping.food.name)" }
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

    @Test func aCommonResultIsOneOfTheFoodsFirstSizeWithTheRowsToStore() async throws {
        let banana = try #require(try await search().local("banana").first)
        #expect(banana.found?.food.id == "usda-173944")
        #expect(banana.helping.unitName == "medium (7\" to 7-7/8\" long)")
        #expect(banana.helping.amounts[.energy] == 89 * 1.18)
        #expect(banana.helping.at(FoodAmount(4, .oz))?.amounts[.energy] == 89 * (28.349523125 * 4 / 100))
    }

    @Test func historyComesFirstAsLastEatenAndHidesTheSameFoodBelow() async throws {
        let banana = try #require(try catalog.foods([173944])[173944])
        let cup = banana.food.sizes[1].id
        store.log(banana, on: calendarDay("2026-10-20"), minute: 480)
        store.log(banana, banana.portion(2, cup), on: monday, minute: 480)
        store.log(.quickAdd([.energy: 300], name: "Banana split"), on: monday, minute: 900)
        store.create(food("Banana bread", [.energy: 300]))
        store.log(yogurt, on: monday, minute: 420)
        let search = try await search()

        let results = try search.local("banana")
        #expect(names(results) == [
            "history Bananas, raw", "custom Banana bread", "common Bananas, dehydrated, or banana powder", "common Pepper, banana, raw",
            "common Melon, banana (Navajo)",
        ])
        #expect(results[0].helping.amount == FoodAmount(2, cup))
        #expect(results[0].found == nil)
    }

    @Test func aFoodEatenBeforeComesFirstByAnyOfItsNames() async throws {
        store.log(try #require(try USDACatalog.bundled.foods([170005])[170005]), on: monday, minute: 480)
        store.create(food("Scallion pancake", [.energy: 300]))
        try await store.settled()
        let search = try await FoodSearch.load(store: store, branded: StubBranded())
        #expect(names(try search.local("scallion")) == ["history Green onion", "custom Scallion pancake"])
    }

    @Test func aFoodIsOfferedAgainExactlyAsLastEatenWithEverythingThatWasDifferent() async throws {
        let leaves = food("Leaves", [.energy: 20]), dressing = food("Dressing", [.energy: 400]), chicken = food("Chicken", [.energy: 165])
        let salad = recipe("Salad", [leaves.portion(100, "g"), dressing.portion(30, "g"), chicken.portion(100, "g")])
        store.keep([leaves, dressing, chicken])
        var eaten = salad.portion()
        eaten.changes = [.part(id: "line-1", 0), .amount(id: "line-2", FoodAmount(180, .g))]
        store.log(salad, eaten, on: .today, minute: 720)
        let search = try await search()
        for result in [try search.local("").first, try search.local("salad").first, search.picks(.hour(12)).first] {
            let helping = try #require(result?.helping)
            #expect(helping.portion.changes == eaten.changes)
            #expect(abs((helping.amounts[.energy] ?? 0) - (20 + 1.8 * 165)) < 1e-9)
        }
    }

    @Test func historyRanksTheFoodsLoggedOnMoreRecentDaysFirstWithWholeWordsLeading() async throws {
        let today = CalendarDay.today
        let generic = food("Milk, fluid, nonfat", [.energy: 50])
        let brand = food("Organic Nonfat Milk", kind: .product, brand: "365 Whole Foods Market", [.energy: 50])
        let chocolate = food("Milk, chocolate", [.energy: 50])
        let eggs = try #require(try catalog.foods([171287])[171287])
        let eggplant = try #require(try catalog.foods([169228])[169228])
        for back in 1...3 {
            for food in [brand, eggplant] { store.log(food, on: today.adding(days: -back), minute: 480) }
        }
        for back in 100...104 { store.log(chocolate, on: today.adding(days: -back), minute: 480) }
        for food in [generic, eggs] { store.log(food, on: today, minute: 480) }
        let search = try await search()

        #expect(names(try search.local("milk")) == ["history Organic Nonfat Milk", "history Milk, fluid, nonfat", "history Milk, chocolate"])
        #expect(names(try search.local("egg")) == ["history Egg, whole, raw, fresh", "history Eggplant, raw", "common Egg, white, raw, fresh"])
    }

    @Test func latestListsFoodsByWhenTheyWereLoggedAsLastEaten() async throws {
        let banana = try #require(try catalog.foods([173944])[173944])
        let cup = banana.food.sizes[1].id
        let morning = Date(timeIntervalSince1970: 1_700_000_000)
        let copied = FoodEntry(yogurt.portion(2), day: monday.adding(days: 3), minute: 420, at: morning.addingTimeInterval(60))
        store.keep([banana, yogurt])
        try await store.write { db in
            try FoodEntry(yogurt.portion(), day: monday, minute: 420, at: morning).insert(db)
            try copied.insert(db)
            try FoodEntry(banana.portion(2, cup), day: monday, minute: 480, at: morning.addingTimeInterval(120)).insert(db)
            try FoodEntry(banana.portion(), day: monday.adding(days: -1), minute: 900, at: morning.addingTimeInterval(180)).insert(db)
        }.value
        let latest = try await search().local("")
        #expect(names(latest) == ["history Bananas, raw", "history Yogurt"])
        #expect(latest.map { $0.helping.typed } == ["1 medium (7\" to 7-7/8\" long)", "2 container"])

        store.edit(FoodEntry.self, id: copied.id) { $0.portion.amount.quantity = 3 }
        let edited = try await search().local("")
        #expect(names(edited) == ["history Yogurt", "history Bananas, raw"])
        #expect(edited[0].helping.amount.quantity == 3)
    }

    @Test func aFoodRemovedFromHistoryStaysOutUntilItIsLoggedAgain() async throws {
        let banana = try #require(try catalog.foods([173944])[173944])
        let morning = Date(timeIntervalSince1970: 1_700_000_000)
        store.keep([banana, yogurt])
        try await store.write { db in
            try FoodEntry(yogurt.portion(), day: monday, minute: 420, at: morning).insert(db)
            try FoodEntry(banana.portion(), day: monday, minute: 480, at: morning.addingTimeInterval(60)).insert(db)
        }.value
        store.updateSettings { $0.nutrition.hiddenHistory[banana.food.id] = morning.addingTimeInterval(120) }
        #expect(names(try await search().local("")) == ["history Yogurt"])
        #expect(names(try await search().local("banana")).first == "common Bananas, raw")

        try await store.write { db in
            try FoodEntry(banana.portion(), day: monday, minute: 900, at: morning.addingTimeInterval(180)).insert(db)
        }.value
        #expect(names(try await search().local("")) == ["history Bananas, raw", "history Yogurt"])
    }

    @Test func favoritesRecipesAndCustomFoodsMatchTheirNamesAndBrands() async throws {
        store.keep([yogurt])
        store.create(recipe("Overnight oats", servings: 2, [yogurt.portion()]))
        store.addFavorite(yogurt.portion(2))
        store.create(food("Protein bar", kind: .product, brand: "Barebells", per: FoodAmount(servings: 1), [.energy: 200]))
        let search = try await search()

        #expect(names(try search.local("oats")) == ["recipes Overnight oats"])
        #expect(try search.local("yogurt").map(\.group) == [.favorites])
        #expect(try search.local("yogurt")[0].helping.amount.quantity == 2)
        #expect(names(try search.local("barebells")) == ["custom Protein bar"])
    }

    @Test func brandedResultsJoinOnlineAndOfflineSearchKeepsLocalResultsWithoutAnError() async throws {
        store.keep([chobani])
        let other = food("Greek Yogurt Honey", kind: .product, id: "gtin-05000000000017", brand: "Fage", [.energy: 97], sizes: [FoodSize("serving", grams: 170)], source: .openFoodFacts)
        let online = try await search(StubBranded(hits: [chobani, other]))
        #expect(names(try await online.search("greek yogurt")) == ["branded Nonfat Greek Yogurt", "branded Greek Yogurt Honey"])
        let fetched = try #require(try await online.search("greek yogurt").last)
        #expect(fetched.found == other)
        #expect(fetched.helping.amount == FoodAmount(1, "serving"))

        let offline = try await search(StubBranded(offline: true))
        #expect(names(try await offline.search("greek yogurt")) == ["branded Nonfat Greek Yogurt"])
        #expect(names(try await offline.search("greek yogurt", branded: false)) == ["branded Nonfat Greek Yogurt"])
    }

    @Test func theSamePlainFoodShowsItsPackageOnlyForAServerBrandMatch() async throws {
        var oats = food("Rolled oats, dry", id: "usda-173904", [.energy: 380], source: .usda)
        oats.product = FoodProduct(id: "00030000010402", of: oats.food.id, name: "Rolled Oats")
        oats.product?.brand = "Kirkland Signature"
        let search = try await search(StubBranded(hits: [oats], brandMatch: ["oats Costco": oats.food.id]))
        #expect(try await search.search("oats Costco").first?.name == "Rolled Oats By Kirkland Signature")
        #expect(try await search.search("Kirkland oats").first?.name == oats.food.name)
    }

    @Test func aNamedBrandShowsItsPackageOfTheSamePlainFood() async throws {
        let oats = food("Rolled oats, dry", id: "usda-173904", [.energy: 380], source: .usda)
        var quaker = oats
        quaker.product = FoodProduct(id: "00030000010402", of: oats.food.id, name: "Old Fashioned Oats")
        quaker.product?.brand = "Quaker"
        for saved in [false, true] {
            if saved { store.keep([oats]) }
            let online = try await search(StubBranded(hits: [quaker], brandMatch: ["quaker oats": quaker.food.id]))
            let result = try #require(try await online.search("quaker oats").first)
            #expect(result.key == oats.food.id)
            #expect(result.found?.product == quaker.product)
            #expect(result.name == "Old Fashioned Oats By Quaker")
            #expect(result.helping.name == oats.food.name)
        }

        let greek = food("Greek yogurt, nonfat", id: "usda-170894", [.energy: 59, .protein: 10], source: .usda)
        var heb = greek
        heb.product = FoodProduct(id: "00041220965793", of: greek.food.id, name: "Plain Nonfat Greek Yogurt")
        heb.product?.brand = "H-E-B"
        var savedWithoutBrand = greek
        savedWithoutBrand.product = FoodProduct(id: "00041220965793", of: greek.food.id, name: "Plain Nonfat Greek Yogurt")
        for seed in [[FoundFood](), [greek], [savedWithoutBrand]] {
            if !seed.isEmpty { store.keep(seed) }
            let online = try await search(StubBranded(hits: [heb], brandMatch: ["heb nonfat greek yogurt": heb.food.id, "H-E-B greek yogurt": heb.food.id]))
            for query in ["heb nonfat greek yogurt", "H-E-B greek yogurt"] {
                let result = try #require(try await online.search(query).first)
                #expect(result.key == greek.food.id)
                #expect(result.name == "Plain Nonfat Greek Yogurt By H-E-B")
                #expect(result.helping.name == greek.food.name)
            }
        }
    }

    /// One the owner made before the server heard of it is the server's too when its numbers are.
    @Test func brandedResultsOfOneNameAreAsManyAsTheirNumbers() async throws {
        func yogurt(_ id: String, _ nutrients: NutrientAmounts) -> FoundFood {
            food("Greek Yogurt", kind: .product, id: id, brand: "Maker", nutrients, sizes: [FoodSize("serving", grams: 170)], source: .openFoodFacts)
        }
        let hits = [yogurt("gtin-05000000000024", [.energy: 70, .protein: 12]), yogurt("gtin-05000000000031", [.energy: 70, .protein: 4])]
        func found() async throws -> [String] { try await search(StubBranded(hits: hits)).search("maker yogurt").map(\.key) }
        #expect(try await found() == hits.map(\.food.id))
        store.keep([yogurt("mine", [.energy: 70, .protein: 12]), yogurt("unsure", [.energy: 70])])
        #expect(try await found() == ["mine", "unsure", hits[1].food.id])
    }

    @Test func aBrandRequestPutsItsCurrentPackagesAheadOfLegacyUSDAEntries() async throws {
        let coke = food(
            "Coca-Cola Original Taste", kind: .product, id: "gtin-00000003345665", brand: "Coca-Cola",
            [.energy: 39], sizes: [FoodSize("can", milliliters: 355)], source: .openFoodFacts
        )
        let reeses = food(
            "Milk Chocolate Peanut Butter Cups", kind: .product, id: "gtin-00000003433401", brand: "Reese's",
            [.energy: 500], sizes: [FoodSize("package", grams: 42)], source: .openFoodFacts
        )
        let peanutButter = food(
            "Dark Chocolatey Dreams Peanut Butter", kind: .product, id: "gtin-00851087000069", brand: "Peanut Butter &",
            [.energy: 531], sizes: [FoodSize("serving", grams: 32)], source: .openFoodFacts
        )
        let search = try await FoodSearch.load(store: store, catalog: .bundled, branded: StubBranded(hits: [chobani], brandMatch: ["Chobani": chobani.food.id]))
        let named = try await search.search("Chobani")
        #expect(named.first?.key == chobani.food.id)
        #expect(named.contains { $0.group == .common })
        #expect(try await search.search("greek yogurt").first?.group == .common)

        let kraft = food(
            "Macaroni & Cheese", kind: .product, id: "gtin-00021000658831", brand: "Kraft",
            [.energy: 250], sizes: [FoodSize("serving", grams: 70)], source: .openFoodFacts
        )
        let maker = try await FoodSearch.load(store: store, catalog: .bundled, branded: StubBranded(hits: [kraft], brandMatch: ["kraft": kraft.food.id]))
        let packages = try await maker.search("kraft")
        #expect(packages.first?.key == kraft.food.id)
        #expect(packages.contains { $0.group == .common })

        let soda = try await FoodSearch.load(store: store, catalog: .bundled, branded: StubBranded(hits: [coke], brandMatch: ["coke": coke.food.id]))
        let cokeResults = try await soda.search("coke")
        #expect(cokeResults.first?.key == coke.food.id)
        #expect(cokeResults.contains { $0.group == .common && $0.key == "usda-174852" })
        #expect(try await soda.search("cola").first?.group == .common)

        // A later hit can match a brand even when the leading answer is the generic food.
        let cola = food("Cola", id: "usda-174852", [.energy: 39], source: .usda)
        let mixed = StubBranded(hits: [cola, coke], brandMatch: ["coke": coke.food.id])
        let generic = try await FoodSearch.load(store: store, catalog: .bundled, branded: mixed)
        #expect(try await generic.search("coke").first?.group == .common)

        let candy = try await FoodSearch.load(store: store, catalog: .bundled, branded: StubBranded(hits: [reeses], brandMatch: ["reeses peanut butter cups": reeses.food.id]))
        let reesesResults = try await candy.search("reeses peanut butter cups")
        #expect(reesesResults.first?.key == reeses.food.id)
        #expect(reesesResults.contains { $0.group == .common && $0.key == "usda-168763" })

        let spread = try await FoodSearch.load(store: store, catalog: .bundled, branded: StubBranded(hits: [peanutButter], brandMatch: ["peanut butter": peanutButter.food.id]))
        #expect(try await spread.search("peanut butter").first?.group == .common)

        // Owner's own foods still stay ahead of Branded and Common.
        let mine = food("House Coke", [.energy: 120])
        store.log(mine, on: monday, minute: 720)
        try await store.settled()
        let withHistory = try await FoodSearch.load(store: store, catalog: .bundled, branded: StubBranded(hits: [coke], brandMatch: ["coke": coke.food.id]))
        let owned = try await withHistory.search("coke")
        #expect(owned.prefix(3).map(\.group) == [.history, .branded, .common])
        #expect(owned.first?.key == mine.food.id)
    }

    @Test func initialsStayTogetherInTheBundledCatalogAndTheResultHighlight() async throws {
        let search = try await FoodSearch.load(store: store, catalog: .bundled, branded: StubBranded())
        let candy = try search.local("M&M's")
        #expect(!candy.isEmpty)
        #expect(candy.allSatisfy { $0.helping.food.name.contains("M&M") })
        #expect(try search.local("m&m").map(\.key) == candy.map(\.key))
        let name = "Candies, M&M’s Peanut"
        #expect(FoodText.matches(in: name, terms: FoodText.terms("m&ms")).map { String(name[$0]) } == ["M&M’s"])
        let heb = "Plain Nonfat Greek Yogurt By H-E-B"
        #expect(FoodText.matches(in: heb, terms: FoodText.terms("heb")).map { String(heb[$0]) } == ["H-E-B"])
        #expect(FoodText.terms("H E B") == FoodText.terms("heb"))
        #expect(FoodText.terms("A&W") == ["aw"])
        #expect(FoodText.terms("R & D") == ["rd"])
        let reeses = "Milk Chocolate Peanut Butter Cups By Reese's"
        #expect(FoodText.matches(in: reeses, terms: FoodText.terms("reeses")).map { String(reeses[$0]) } == ["Reese's"])
        #expect(FoodText.terms("Cookies & Cream") == FoodText.terms("Cookies Cream"))
    }

    @Test func aScannedPackageLoggedOnceScansOffline() async throws {
        let barcode = "0894700010137"
        let online = try await search(StubBranded(products: ["00894700010137": FoodAnswer(chobani)]))
        #expect(try await online.lookup("0000000000000") == .unknown(try #require(ScannedBarcode("0000000000000"))))
        let found = try #require(try await online.lookup(barcode).pick)
        #expect(found.found == chobani)
        store.log([found.entry(day: monday, minute: 480, section: nil)], keeping: [found.found].compactMap(\.self))
        #expect(try await store.logged(on: monday).map(\.helping.product?.id) == ["00894700010137"])

        let offline = try await search(StubBranded(offline: true))
        #expect(try await offline.lookup(barcode).pick?.helping.food.name == "Nonfat Greek Yogurt")
        let pasted = try #require(try offline.local("8947-0001-0137").first)
        #expect(pasted.helping.product?.id == "00894700010137")
        #expect(pasted.helping.amount == found.helping.amount)
        await #expect(throws: URLError.self) { try await offline.lookup("4000000000006") }
    }

    /// Two farms' eggs are one food: the second carton's scan logs the eggs that are here, as last eaten.
    @Test func aNewPackageOfAFoodThatIsHereScansAsThatFoodAsLastEaten() async throws {
        let eggs = food("Eggs", id: "eggs", [.energy: 143], sizes: [FoodSize("large", grams: 50)])
        store.log(eggs, eggs.portion(2), on: monday, minute: 480)
        var carton = eggs
        carton.product = FoodProduct(id: "00850000000014", of: eggs.food.id, name: "Pasture eggs")
        carton.product?.grams = 600
        let online = try await search(StubBranded(products: ["00850000000014": FoodAnswer(carton)]))
        let pick = try #require(try await online.lookup("850000000014").pick)
        let pasted = try await online.search("850000000014")
        #expect(pasted.first?.helping.product?.id == carton.product?.id)
        #expect(pasted.first?.helping.amount == FoodAmount(2, "large"))
        #expect(pick.helping.food.id == "eggs")
        #expect(pick.helping.amount == FoodAmount(2, "large"))
        #expect(pick.helping.packageText == "Pasture eggs, 1 container (600 g)")
        #expect(pick.helping.at(FoodAmount(1, "container"))?.grams == 600)
        store.log([pick.entry(day: monday, minute: 600, section: nil)], keeping: [pick.found].compactMap(\.self))
        #expect(try await store.logged(on: monday).map(\.food.id) == ["eggs", "eggs"])
        #expect(try store.readBlocking { try FoodProduct.fetchAll($0) }.filter { $0.foodID == "eggs" }.map(\.name) == ["Pasture eggs"])
    }

    /// Last eaten away from the place, with cream that has other numbers since.
    @Test func whatIsUsuallyEatenIsTheSameWhereverItIsOffered() async throws {
        let place = Place(name: "Café")
        store.savePlace(place)
        let cream = food("Cream", [.energy: 200])
        var latte = food("Latte", kind: .dish, per: FoodAmount(250, .mL), [.energy: 120], sizes: [FoodSize("mug", milliliters: 250)])
        latte.food.placeID = place.id
        latte.product = FoodProduct(id: "00850000000014", of: latte.food.id, name: "Latte")
        store.keep([cream])
        store.log(latte, on: .today, minute: 480)
        var creamy = latte.portion(2)
        creamy.changes = [.amount(id: "cream", FoodAmount(30, .g), version: cream.version.id)]
        store.log([FoodEntry(creamy, day: .today, minute: 490, at: .now.addingTimeInterval(1))])
        store.addFavorite(creamy)
        let next = try #require(try await store.save(FoodEdit(cream.food.id) { $1.contents.nutrients = [.energy: 300] }, .fromNowOn).value)

        var usual = creamy
        usual.changes = [.amount(id: "cream", FoodAmount(30, .g), version: next.version.id)]
        let search = try await search()
        #expect(try search.local("latte").map(\.helping.portion) == [usual])
        #expect(search.picks(.hour(8)).map(\.helping.portion) == [usual])
        #expect(try await search.lookup("850000000014").pick?.helping.portion == usual)
        #expect(try store.readBlocking(FavoriteFood.all.fetch).map(\.helping.portion) == [usual])
        #expect(try store.readBlocking(Place.page(place.id).fetch)?.menu.map(\.helping.portion) == [usual])
    }

    @Test func aCupStartsOnTheWholeCupAndATubOnAServing() async throws {
        var greek = food("Greek yogurt", id: "greek", [.energy: 59], sizes: [FoodSize("serving", grams: 170)])
        func package(_ id: String, _ grams: Double, serving: Double) -> FoodAnswer {
            greek.product = FoodProduct(id: id, of: "greek", name: "Yogurt")
            greek.product?.grams = grams
            greek.product?.label = .init(per: FoodAmount(serving, .g), nutrients: [.energy: 59])
            return FoodAnswer(greek)
        }
        let search = try await search(StubBranded(products: [
            "00850000000021": package("00850000000021", 150, serving: 150), "00850000000038": package("00850000000038", 907, serving: 170),
        ]))
        #expect(try await search.lookup("850000000021").pick?.helping.amount == FoodAmount(1, "container"))
        #expect(try await search.lookup("850000000038").pick?.helping.amount == FoodAmount(1, "serving"))
    }

    @Test func aPacketSmallerThanTheUsualServingStartsOnOnePacket() async throws {
        var ketchup = food("Ketchup", id: "ketchup", [.energy: 100], sizes: [FoodSize("tbsp", grams: 17)])
        func packet(_ id: String, grams: Double) -> FoodAnswer {
            ketchup.product = FoodProduct(id: id, of: "ketchup", name: "Ketchup")
            ketchup.product?.grams = grams
            return FoodAnswer(ketchup)
        }
        let search = try await search(StubBranded(products: [
            "00000087533132": packet("00000087533132", grams: 9), "00850000000038": packet("00850000000038", grams: 340),
        ]))
        let small = try #require(try await search.lookup("00000087533132").pick)
        let large = try #require(try await search.lookup("850000000038").pick)
        #expect(small.helping.grams == 9)
        #expect(large.helping.grams == 17)
    }

    @Test func aSmallDrinkStartsOnItsOwnVolumeUntilAnotherAmountHasBeenLogged() async throws {
        let code = "00007235000207"
        var drink = food("Chocolate Drink", kind: .product, per: FoodAmount(325, .mL), [.energy: 153], sizes: [FoodSize("serving", milliliters: 325)])
        drink.product = FoodProduct(id: code, of: drink.food.id, name: drink.food.name)
        drink.product?.milliliters = 192
        let online = try await search(StubBranded(products: [code: FoodAnswer(drink)]))
        #expect(try await online.lookup(code).pick?.helping.milliliters == 192)
        store.log(drink, FoodPortion(version: drink.version.id, product: code, amount: FoodAmount(2, "container")), on: monday, minute: 480)
        #expect(try await search().lookup(code).pick?.helping.milliliters == 384)
    }

    @Test func aTubScansAsTheWeightThatWasEatenOfASmallCup() async throws {
        func package(_ id: String, _ grams: Double) -> FoodProduct {
            var product = FoodProduct(id: id, of: yogurt.food.id, name: "Yogurt")
            product.grams = grams
            return product
        }
        var cup = yogurt
        cup.product = package("00850000000021", 150)
        store.log(cup, cup.portion(), on: monday, minute: 480)
        let search = try await search(StubBranded(products: [
            "00850000000038": FoodAnswer(FoundFood(yogurt.food, yogurt.version, product: package("00850000000038", 907))),
            "00850000000045": FoodAnswer(FoundFood(yogurt.food, yogurt.version, product: package("00850000000045", 150))),
        ]))
        #expect(try await search.lookup("850000000021").pick?.helping.grams == 150)
        #expect(try await search.lookup("850000000038").pick?.helping.amount == FoodAmount(150, .g))
        #expect(try await search.lookup("850000000045").pick?.helping.amount == FoodAmount(1, "container"))
    }

    /// Two foods that turned out to be one, and turned out to be each other when both devices said so.
    @Test func aPackageOfAMergedFoodScansAsTheFoodItIsAsLastEaten() async throws {
        var old = food("Skyr", id: "old", [.energy: 60])
        old.product = FoodProduct(id: "00850000000076", of: "old", name: "Skyr")
        store.log(old, old.portion(200, "g"), on: monday, minute: 480)
        let new = food("Skyr, plain", id: "new", [.energy: 63])
        store.keep([new])
        try await store.write { try $0.execute(sql: "UPDATE foods SET merged_into = 'new' WHERE id = 'old'") }.value
        let scanned = try #require(try await search().lookup("850000000076").pick)
        #expect(scanned.helping.food.id == "new")
        #expect(scanned.helping.amount == FoodAmount(200, .g))
        try await store.write { try $0.execute(sql: "UPDATE foods SET merged_into = 'old' WHERE id = 'new'") }.value
        #expect(try await search().lookup("850000000076").pick != nil)
    }

    @Test func aDeliLabelIsKnownTheNextTimeAtAnotherPrice() async throws {
        let label = try #require(ScannedBarcode("210843007991"))
        var draft = FoodDraft()
        draft.name = "Deli Turkey"
        draft.barcode = label.code
        draft.nutrients[.energy] = "100"
        store.keep([try #require(draft.valid?.newFood())])
        #expect(try await search().lookup("210843012346").pick?.helping.food.name == "Deli Turkey")
    }

    /// `00614207` says neither that it is a store's own nor whose.
    @Test func aStoresShortCodeScansOfflineAsThePackageSavedUnderItsStore() async throws {
        var chips = food("Corn chips", kind: .product, brand: "Trader Joe's", [.energy: 536])
        chips.product = FoodProduct(id: "trader-joes-614207", of: chips.food.id, name: "Corn chips")
        store.keep([chips])
        let offline = try await search(StubBranded(offline: true))
        #expect(try await offline.lookup("00614207").pick?.helping.food.id == chips.food.id)
        for query in ["00614207", "trader-joes-614207"] {
            #expect(try offline.local(query).map(\.helping.product?.id) == [chips.product?.id])
        }
        var milk = food("Milk", kind: .product, brand: "Wegmans", [.energy: 61])
        milk.product = FoodProduct(id: "wegmans-614207", of: milk.food.id, name: "Milk")
        store.keep([milk])
        let both = try await search(StubBranded(offline: true))
        #expect(try both.local("00614207").map(\.key) == [chips.food.id, milk.food.id])
        #expect(try both.local("wegmans-614207").map(\.key) == [milk.food.id])
    }

    @Test func aDeliLabelNobodySavedIsLookedUpByItsItemAlone() async throws {
        var turkey = food("Sliced turkey", kind: .product, brand: "H-E-B", [.energy: 100])
        turkey.product = FoodProduct(id: "heb-210843", of: turkey.food.id, name: "Sliced turkey")
        #expect(try await search(StubBranded(products: ["210843": FoodAnswer(turkey)])).lookup("210843007991").pick?.found == turkey)
    }

    /// Only the plain foods among the USDA's are the catalog's, which search lists by itself.
    @Test func aProductWithTheUSDAsNumbersIsListedLikeAnyOther() async throws {
        store.keep([food("Corn chips", kind: .product, id: "chips", brand: "Late July", [.energy: 500], source: .usda)])
        #expect(names(try await search().local("corn chips")) == ["branded Corn chips"])
        #expect(try store.readBlocking(Food.library.fetch).map(\.food.id) == ["chips"])
    }

    /// The server answers a kit with the foods its parts are; logging it has to keep them all, or it can't be read back.
    /// A weight is what was on the plate, so 100 g without dressing is more of the rest.
    @Test func aScannedKitIsLoggedWithoutAPartNobodyHadSaved() async throws {
        let answer = try JSONDecoder().decode(FoodAnswer.self, from: Data(#"""
        {"food":{"id":"gtin-00850000000052","kind":"product","name":"Chopped Kit","brand":"Farm","versionId":"gtin-00850000000052-v1","sizes":[{"id":"cup","name":"cup","grams":100}],"archived":false,"notes":"","saved":false},
         "version":{"id":"gtin-00850000000052-v1","foodId":"gtin-00850000000052","source":"open_food_facts","saved":false,"contents":{"per":{"quantity":100,"unit":"g"},"nutrients":{"k":150},
           "components":[{"id":"dressing","version":"usda-1-v1","amount":{"quantity":20,"unit":"g"},"optional":"included","estimated":true}]}},
         "product":{"id":"00850000000052","foodId":"gtin-00850000000052","name":"Chopped Kit","brand":"Farm","grams":300,"label":null,"saved":false},
         "parts":[{"id":"dressing","food":{"id":"usda-1","kind":"plain","name":"Dressing","versionId":"usda-1-v1","sizes":[],"archived":false,"notes":"","saved":false},
           "version":{"id":"usda-1-v1","foodId":"usda-1","source":"usda","contents":{"per":{"quantity":100,"unit":"g"},"nutrients":{"k":400}},"saved":false}}]}
        """#.utf8))
        let pick = try #require(try await search(StubBranded(products: ["00850000000052": answer])).lookup("850000000052").pick)
        let without = try #require(pick.helping.with(0, of: "dressing"))
        store.log([FoodEntry(without.portion, day: monday, minute: 720)], keeping: [pick.found].compactMap(\.self))
        #expect(try await store.logged(on: monday).map { $0.helping.amounts[.energy] } == [87.5])
        let again = try #require(try await search(StubBranded(offline: true)).lookup("850000000052").pick?.helping)
        #expect(again.amounts[.energy] == 87.5)
        #expect([pick.helping, again].map { FoodParts($0).rows(of: $0).map(\.isEstimated) } == [[true], [true]])
    }

    @Test func aPackageWhoseNumbersCantBeRightIsNoFoodYet() async throws {
        let walnuts = FoodAnswer(food("Walnuts", kind: .product, nil).food, problem: "Its numbers can't be right")
        #expect(try await search(StubBranded(products: ["00850000000069": walnuts])).lookup("850000000069") == .unknown(ScannedBarcode("850000000069")!, walnuts))
    }

    @Test func aPhotoNameMatchesItsExactDescriptionOrOnlyWordsThatCount() async throws {
        let search = try await search()
        #expect(try search.index.match("Chicken, broilers or fryers, breast, meat only, cooked, fried")?.helping.food.name == "Chicken, broilers or fryers, breast, meat only, cooked, fried")
        #expect(try search.index.match("skinless chicken breast cooked")?.helping.food.name == "Chicken, broilers or fryers, breast, meat only, cooked, roasted")
        #expect(try search.index.match("grilled salmon")?.helping.food.name == "Fish, salmon, Atlantic, farmed, cooked, dry heat")
        #expect(try search.index.match("rice cooked") == nil)
        let bundled = try await FoodSearch.load(store: store, branded: StubBranded()).index
        #expect(try bundled.match("Rice, white, long-grain, regular, cooked, enriched, with salt")?.helping.food.name == "White rice, cooked")
        // A description USDA lacks loses its last parts first, and its match is still the same kind of food.
        #expect(try bundled.match("Chicken, broiler or fryers, breast, skinless, boneless, meat only, cooked, stir-fried")?.helping.food.name.hasPrefix("Chicken breast") == true)
        #expect(try bundled.match("Oil, vegetable, unspecified")?.helping.food.name == "Vegetable oil")
        #expect(try bundled.match("Salad, garden, raw") == nil)
        #expect(try search.index.match("Egg, white, dried, chicken")?.helping.food.name == "Egg, white, raw, fresh")
    }
}
