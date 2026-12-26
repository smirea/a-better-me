import Foundation
import Testing
@testable import Core

private let rambleCatalog: [(id: Int, name: String, prior: Double, nutrients: NutrientAmounts, sizes: [FoodSize])] = [
    (1, "Oats", 8, [.energy: 389], [FoodSize("cup", grams: 81)]),
    (2, "Blueberries", 8, [.energy: 57], [FoodSize("cup", grams: 148)]),
    (3, "Chia seeds", 8, [.energy: 486], []),
    (4, "Kefir", 8, [.energy: 41], [FoodSize("cup", grams: 243)]),
    (5, "Bread, sourdough", 8, [.energy: 265], [FoodSize("slice", grams: 29)]),
    (6, "Egg", 8, [.energy: 143], [FoodSize("medium", grams: 44), FoodSize("large", grams: 50)]),
    (7, "Milk", 8, [.energy: 50], [FoodSize("cup", grams: 237)]),
    (8, "Peanut butter", 8, [.energy: 588], [FoodSize("tbsp", grams: 16)]),
    (9, "Pizza, cheese", 8, [.energy: 266], [FoodSize("slice", grams: 107)]),
    (10, "Pizza, pepperoni", 0, [.energy: 298], [FoodSize("slice", grams: 111)]),
    (11, "Pizza, veggie", 0, [.energy: 235], [FoodSize("slice", grams: 120)]),
]

private let today = calendarDay("2026-10-28")

/// The resolver over a fresh log and the fixture catalog, at 14:00 on `today`.
@MainActor
struct RambleResolverTests {
    let store: LocalStore

    init() throws {
        store = try LocalStore(unsyncedAt: testDatabase())
    }

    func resolver(context: RambleContext = RambleContext()) async throws -> RambleResolver {
        try await store.write { _ in }.value
        let search = try await FoodSearch.load(store: store, catalog: try fixtureCatalog(rambleCatalog), branded: StubBranded())
        return RambleResolver(index: search.index, context: context, today: today, fallback: (today, 14 * 60))
    }

    func shown(_ row: RambleRow) -> RambleRow.Food? {
        if case let .food(food) = row.content { food } else { nil }
    }

    /// "Oats: 0.5 cup" for a food row.
    func describe(_ rows: [RambleRow]) -> [String] {
        rows.map { row in
            switch row.content {
            case let .food(food): "\(food.pick.helping.food.name): \(food.pick.helping.typed)"
            case let .copy(copy): "copy \(copy.meal.id): \(copy.kept.map(\.entry.food.name).joined(separator: ", "))"
            case .searching: "searching \(row.item.name)"
            case .unmatched: "unmatched \(row.item.name)"
            }
        }
    }

    @Test func withoutSearchANewFoodWaitsAndARenamedOneKeepsItsMatchAtTheNewAmount() async throws {
        let resolver = try await resolver()
        let first = try resolver.rows([RambleItem(name: "oats", amount: 1, unit: "cup"), RambleItem(name: "pear")], previous: [], choices: [:])
        let parsed = try resolver.rows([
            RambleItem(name: "rolled oats", amount: 0.5, unit: "cup"),
            RambleItem(name: "dates", amount: 3),
            RambleItem(name: "egg", amount: 2),
        ], previous: first, choices: [:], search: false)
        #expect(describe(parsed) == ["Oats: 0.5 cup", "searching dates", "searching egg"])
        let renamed = try resolver.rows([RambleItem(name: "pizza", amount: 2, unit: "slice")], previous: try resolver.rows(
            [RambleItem(name: "pizza veggie", amount: 1, unit: "slice")], previous: [], choices: [:]
        ), choices: [:])
        #expect(describe(renamed) == ["Pizza, veggie: 2 slice"])
        var online = resolver
        online.online = ["bok choy": try resolver.index.local("milk")]
        let found = try online.rows([RambleItem(name: "Bok choy", amount: 1, unit: "cup")], previous: [], choices: [:])
        #expect(describe(found) == ["Milk: 1 cup"])
        let unmatched = try resolver.rows([RambleItem(name: "bok choy", amount: 1, unit: "cup")], previous: [], choices: [:])
        let again = try resolver.rows([RambleItem(name: "bok choy", amount: 2, unit: "cup")], previous: unmatched, choices: [:], search: false)
        #expect(describe(again) == ["unmatched bok choy"])
    }

    @Test func aNameThatGrowsMidSentenceIsSearchedAgainAfterTheRowHeldItsOldMatch() async throws {
        let resolver = try await resolver()
        let partial = try resolver.rows([RambleItem(name: "pizza", amount: 1, unit: "slice")], previous: [], choices: [:])
        let held = try resolver.rows([RambleItem(name: "pizza pepperoni", amount: 1, unit: "slice")], previous: partial, choices: [:], search: false)
        #expect(describe(held) == ["Pizza, cheese: 1 slice"])
        let searched = try resolver.rows([RambleItem(name: "pizza pepperoni", amount: 1, unit: "slice")], previous: held, choices: [:])
        #expect(describe(searched) == ["Pizza, pepperoni: 1 slice"])
    }

    @Test func spokenAmountsTakeTheFoodsOwnUnits() async throws {
        let resolver = try await resolver()
        let rows = try resolver.rows([
            RambleItem(name: "oats", amount: 0.5, unit: "cup"),
            RambleItem(name: "blueberries", amount: 50, unit: "g"),
            RambleItem(name: "chia seeds", amount: 2, unit: "tbsp"),
            RambleItem(name: "kefir", amount: 200, unit: "mL"),
            RambleItem(name: "sourdough", amount: 2, unit: "slices"),
            RambleItem(name: "egg", amount: 2, unit: ""),
            RambleItem(name: "milk", amount: 250, unit: "mL"),
            RambleItem(name: "peanut butter", amount: 1, unit: "tbsp"),
            RambleItem(name: "oats", amount: 0.2, unit: "kg"),
            RambleItem(name: "egg", amount: 1, unit: "egg"),
            RambleItem(name: "blueberries"),
            RambleItem(name: "oats", amount: 2, unit: "tbsp"),
        ], previous: [], choices: [:])
        #expect(describe(rows) == [
            "Oats: 0.5 cup",
            "Blueberries: 50 g",
            // Only weighed, so water's density stands in: 2 tbsp is 30 mL, shown to the gram.
            "Chia seeds: 30 g",
            // A volume the food has no size for stays in the spoken unit, weighed from its cup.
            "Kefir: 200 mL",
            "Bread, sourdough: 2 slice",
            "Egg: 2 medium",
            "Milk: 250 mL",
            "Peanut butter: 1 tbsp",
            "Oats: 0.2 kg",
            "Egg: 1 medium",
            "Blueberries: 1 cup",
            "Oats: 2 tbsp",
        ])
        guard case let .food(oats) = rows[11].content else { Issue.record("Oats is not a food row"); return }
        #expect(abs((oats.pick.helping.grams ?? 0) - 10.125) < 0.01)
        #expect(rows.map(\.id) == (0..<12).map { RambleRow.ID($0) })
        #expect(rows.allSatisfy { $0.day == today && $0.minute == 14 * 60 })
    }

    /// What `amount` of `unit` of `name` comes to for a food per 100 g with these sizes.
    func heard(_ name: String, _ amount: Double, _ unit: String, _ sizes: [FoodSize], per: FoodAmount = FoodAmount(100, .g)) -> String {
        let current = food(name, per: per, [.energy: 50], sizes: sizes).helping()!
        let heard = RambleAmount.heard(RambleItem(name: name, amount: amount, unit: unit), in: current)
        guard SizeUnit(rawValue: heard.amount.unit)?.isVolume != false, let grams = heard.grams else { return heard.typed }
        return "\(heard.typed) (\(NumberText.plain(grams)) g)"
    }

    @Test func aCountOfTheFoodItselfTakesASizeNamedForItElseAWholeOne() {
        #expect(heard("apricots", 2, "", [FoodSize("cup, halves", grams: 155), FoodSize("apricot", grams: 35)]) == "2 apricot (70 g)")
        #expect(heard("shallots", 2, "", [FoodSize("tbsp chopped", grams: 10), FoodSize("medium", grams: 28)]) == "2 medium (56 g)")
        #expect(heard("rice", 2, "", [FoodSize("cup", grams: 158)]) == "2 cup (316 g)")
        // The model also names the food as its own unit ("2 eggs" of eggs); the cup's "(4.86 large eggs)" is no egg.
        #expect(heard("eggs", 2, "eggs", [FoodSize("large", grams: 50), FoodSize("cup (4.86 large eggs)", grams: 243)]) == "2 large (100 g)")
    }

    @Test func aPartNamedForWhatItCanBeIsTheOneEatenAndItsFullNameTakesItsPlace() throws {
        let pepperJack = food("Pepper Jack Cheese", [.energy: 300]), american = food("American Cheese", [.energy: 300]), bun = food("Bun", [.energy: 300])
        var burger = recipe("Burger", [pepperJack.portion(20, "g"), bun.portion(60, "g")])
        burger.version.contents.components[0].optional = .included
        burger.version.contents.components.append(FoodComponent(id: "american", american.portion(10, "g"), optional: .extra, instead: "line-0"))
        let whole = try book([pepperJack, american, bun, burger]).helping(burger.portion())
        func changes(_ name: String, _ part: Double) -> [FoodChange] {
            RambleAmount.heard(RambleItem(name: "burger", changes: [RambleItem.Change(name: name, part: part)]), in: whole).portion.changes
        }
        #expect(changes("cheese", 0) == [.part(id: "line-0", 0)])
        #expect(changes("cheese", 1) == [])
        #expect(changes("american cheese", 1) == [.part(id: "line-0", 0), .part(id: "american", 1)])
    }

    @Test func aPartsExactNameIsThatPartWhateverIsEatenInItsPlace() throws {
        let spicy = food("Spicy Grilled Filet", kind: .dish, brand: "Grill", [.energy: 100]), plain = food("Grilled Filet", kind: .dish, brand: "Grill", [.energy: 100])
        var salad = recipe("Salad", [spicy.portion(80, "g")])
        salad.version.contents.components[0].optional = .included
        salad.version.contents.components.append(FoodComponent(id: UUID().uuidString.lowercased(), plain.portion(80, "g"), optional: .extra, instead: "line-0"))
        let whole = try book([spicy, plain, salad]).helping(salad.portion())
        let heard = RambleAmount.heard(RambleItem(name: "salad", changes: [RambleItem.Change(name: "grilled filet", part: 1)]), in: whole)
        #expect(heard.lines.filter { $0.eaten != nil }.map(\.helping.food.name) == ["Grilled Filet"])
    }

    @Test func aPartLeftOutThatIsMixedInIsSaidToBeMissingThoughMoreOfItCouldBeAdded() throws {
        let blue = food("Blue Cheese", [.energy: 300]), greens = food("Greens", [.energy: 20])
        var salad = recipe("Salad", [greens.portion(80, "g")])
        salad.version.contents.components.append(FoodComponent(id: "blue", blue.portion(10, "g"), optional: .extra))
        func missing(_ ingredients: String) throws -> [String] {
            var salad = salad
            salad.version.ingredients = ingredients
            return RambleAmount.missing(RambleItem(name: "salad", changes: [RambleItem.Change(name: "cheese", part: 0)]), in: try book([blue, greens, salad]).helping(salad.portion()))
        }
        #expect(try missing("Lettuce, cheddar cheese (milk, salt)") == ["cheese"])
        #expect(try missing("Lettuce") == [])
    }

    @Test func aCountedContainerIsThePackage() throws {
        var tomatoes = food("Tomatoes", kind: .product, [.energy: 22])
        let can = RambleItem(name: "San Marzano tomatoes", amount: 1, unit: "can")
        let unsized = try #require(tomatoes.helping())
        #expect(RambleAmount.heard(can, in: unsized).typed == "100 g")
        #expect(!RambleAmount.sizes("can", of: unsized))

        tomatoes.product = FoodProduct(id: "00070796400179", of: tomatoes.food.id, name: "Tomatoes")
        tomatoes.product?.grams = 794
        let sized = try #require(tomatoes.helping())
        #expect(RambleAmount.heard(can, in: sized).grams == 794)
        #expect(RambleAmount.sizes("cans", of: sized) && !RambleAmount.sizes("g", of: sized))
    }

    @Test func aSpokenSpoonTakesTheFoodsOtherSpoonWithItsQualifier() {
        #expect(heard("oregano", 2, "tbsp", [FoodSize("tsp, leaves", grams: 1), FoodSize("tsp, ground", grams: 1.8)]) == "2 tbsp, leaves (6 g)")
    }

    @Test func waterStandsInWhereAFoodIsOnlyWeighedOrOnlyPoured() {
        #expect(heard("chia", 2, "tbsp", []) == "30 g")
        #expect(heard("milk", 200, "g", [], per: FoodAmount(100, .mL)) == "200 mL")
        // Counted, "ml" was 250 of the food's 100 mL.
        #expect(heard("milk", 250, "ml", [], per: FoodAmount(100, .mL)) == "250 mL")
    }

    @Test func aCanOfABrandedFoodPrefersAProductThatKnowsItsCan() async throws {
        func product(_ barcode: String, _ brand: String, grams: Double? = nil) -> FoundFood {
            var found = food("San marzano tomatoes", kind: .product, id: "gtin-\(barcode)", brand: brand, [.energy: 22], source: .openFoodFacts)
            found.product = FoodProduct(id: barcode, of: found.food.id, name: found.food.name)
            found.product?.grams = grams
            return found
        }
        let branded = StubBranded(hits: [product("00072368425184", "DeLallo"), product("00070796400179", "Cento", grams: 794), product("00800091000848", "")])
        try await store.write { _ in }.value
        let search = try await FoodSearch.load(store: store, catalog: try fixtureCatalog(rambleCatalog), branded: branded)
        var resolver = RambleResolver(index: search.index, context: RambleContext(), today: today, fallback: (today, 14 * 60))
        resolver.online = ["san marzano tomatoes": try await search.search("San Marzano tomatoes", branded: true).filter { $0.group == .branded }]
        let rows = try resolver.rows([
            RambleItem(name: "San Marzano tomatoes", amount: 1, unit: "can"),
            RambleItem(name: "San Marzano tomatoes", amount: 200, unit: "g", day: -1),
        ], previous: [], choices: [:])
        #expect(rows.compactMap { shown($0) }.map { "\($0.pick.helping.food.brand ?? ""): \($0.pick.helping.typed)" } == [
            "Cento: 1 container", "DeLallo: 200 g",
        ])
        // Heard mid-sentence as "San Marzano", the name grows into the unbranded product's own name; that is no pick.
        var partial = resolver
        partial.online = ["san marzano": resolver.online["san marzano tomatoes"]!]
        let first = try partial.rows([RambleItem(name: "San Marzano", amount: 1, unit: "can")], previous: [], choices: [:])
        let grown = try partial.rows([RambleItem(name: "San Marzano tomatoes", amount: 1, unit: "can")], previous: first, choices: [:])
        #expect(grown.compactMap { shown($0) }.map { "\($0.pick.helping.food.brand ?? ""): \($0.pick.helping.typed)" } == ["Cento: 1 container"])
    }

    @Test func theOwnersPickHoldsWhenALaterReadAddsARefToAnotherFood() async throws {
        let entry = LoggedFood(yogurt, day: today.adding(days: -1), minute: 8 * 60)
        let resolver = try await resolver(context: RambleContext(entries: [entry], today: today))
        let first = try resolver.rows([RambleItem(name: "pizza", amount: 1, unit: "slice")], previous: [], choices: [:])
        let veggie = try #require(shown(first[0])?.options.first { $0.helping.food.name == "Pizza, veggie" })
        let choices = [RambleRow.ID(0): RambleChoice(name: "pizza", option: veggie.key)]
        let picked = try resolver.rows([RambleItem(name: "pizza", amount: 1, unit: "slice")], previous: first, choices: choices)
        let reffed = try resolver.rows([RambleItem(name: "pizza", amount: 2, unit: "slice", ref: entry.entry.key)], previous: picked, choices: choices)
        #expect(describe(reffed) == ["Pizza, veggie: 2 slice"])
    }

    @Test func anEverydayNameTakesTheFoodItIsAnAliasOf() async throws {
        try await store.write { _ in }.value
        let search = try await FoodSearch.load(store: store, branded: StubBranded())
        let resolver = RambleResolver(index: search.index, context: RambleContext(), today: today, fallback: (today, 14 * 60))
        let names = ["raw egg", "toast", "radishes", "rotisserie chicken"]
        let rows = try resolver.rows(names.map { RambleItem(name: $0) }, previous: [], choices: [:])
        #expect(rows.map { shown($0)?.pick.helping.food.name } == ["Egg", "White bread", "Radish", "Rotisserie chicken breast, skinless"])
    }

    @Test func aFoodWithoutAnAmountIsAsLastEaten() async throws {
        let oats = try fixtureCatalog(rambleCatalog).foods([1])[1]!
        store.log(oats, oats.portion(0.75), on: today.adding(days: -2), minute: 480)
        let rows = try await resolver().rows([RambleItem(name: "oats"), RambleItem(name: "oats", amount: 2, unit: "")], previous: [], choices: [:])
        #expect(describe(rows) == ["Oats: 0.75 cup", "Oats: 2 cup"])
    }

    @Test func aSizeSaidWithTheFoodPicksTheSizeAndNotAnotherFood() async throws {
        let rows = try await resolver().rows([RambleItem(name: "large egg", amount: 2)], previous: [], choices: [:])
        #expect(describe(rows) == ["Egg: 2 large"])
    }

    /// The answer is `RambleItem` as `server/src/food/ramble.ts` sends it.
    @Test func aPartSaidToBeDifferentIsAndOneTheFoodLacksIsSaidOrLoggedBesideIt() async throws {
        let (vinegar, rice, dressing) = (food("Rice vinegar", [.energy: 20]), food("Rice, brown, cooked", [.energy: 100]), food("Sesame oil", [.energy: 400]))
        var salad = recipe("Greek salad", [vinegar.portion(10, "g"), rice.portion(100, "g"), dressing.portion(30, "g")])
        salad.version.contents.components[2].id = "dressing"
        for food in [vinegar, rice, dressing, salad] { store.log(food, on: today.adding(days: -1), minute: 720) }
        let outline = try JSONDecoder().decode(RambleOutline.self, from: Data(#"""
        {"items":[{"kind":"food","name":"greek salad","amount":{"quantity":2,"unit":"piece"},"changes":[{"name":"dressing","part":0},{"name":"brown rice","part":0.5},{"name":"hot sauce","part":0},{"name":"oats","part":1}],
        "ref":null,"scale":1,"copy":null,"except":[],"day":null,"meal":"","time":"","options":false,"said":"two greek salads without dressing"}]}
        """#.utf8))
        let rows = try await resolver().rows(outline.items, previous: [], choices: [:])
        let shown = try #require(shown(rows[0]))
        #expect(shown.pick.helping.amount == FoodAmount(servings: 2))
        #expect(shown.pick.helping.portion.changes == [.part(id: "dressing", 0), .part(id: salad.version.contents.components[1].id, 0.5)])
        #expect(shown.missing == ["hot sauce"])
        // Oats were eaten, so they count, at the salad's time, and stay the same row when another food comes before it.
        #expect(describe(Array(rows.dropFirst())) == describe(try await resolver().rows([RambleItem(name: "oats")], previous: [], choices: [:])))
        let lined = rows.lined(up: [RambleItem(name: "egg")] + outline.items)
        #expect(lined.map(\.id) == [.init(1), .init(1, change: 3)])
    }

    @Test func theOwnersLatestFoodHoldingEverySpokenWordBeatsGenericOnesUnlessABrandOrKindIsSaid() async throws {
        let generic = try fixtureCatalog(rambleCatalog).foods([1, 7])
        let oats = food("Organic Old-Fashioned Rolled Oats", kind: .product, brand: "365", [.energy: 375], sizes: [FoodSize("serving", grams: 40)], source: .openFoodFacts)
        let milk = food("Organic Nonfat Milk", kind: .product, brand: "365", per: FoodAmount(100, .mL), [.energy: 33], sizes: [FoodSize("glass", milliliters: 240)], source: .openFoodFacts)
        for day in 1...5 { for food in [generic[1]!, generic[7]!] { store.log(food, on: today.adding(days: -day), minute: 480) } }
        for food in [oats, milk] { store.log(food, on: today, minute: 484) }
        let resolver = try await resolver()
        let rows = try resolver.rows([
            RambleItem(name: "oats", amount: 40, unit: "g"),
            RambleItem(name: "rolled oats", amount: 40, unit: "g"),
            RambleItem(name: "nonfat milk", amount: 200, unit: "g"),
            RambleItem(name: "365 nonfat milk", amount: 200, unit: "g"),
            RambleItem(name: "steel cut oats", amount: 40, unit: "g"),
            RambleItem(name: "Fairlife nonfat milk", amount: 200, unit: "g"),
        ], previous: [], choices: [:])
        #expect(describe(rows) == [
            "Organic Old-Fashioned Rolled Oats: 40 g",
            "Organic Old-Fashioned Rolled Oats: 40 g",
            // Sold by volume, so water's density stands in for the spoken weight.
            "Organic Nonfat Milk: 200 mL",
            "Organic Nonfat Milk: 200 mL",
            "unmatched steel cut oats",
            "unmatched Fairlife nonfat milk",
        ])
        #expect(shown(rows[0])?.options.map(\.helping.food.name) == ["Organic Old-Fashioned Rolled Oats", "Oats"])

        let other = food("Nonfat Milk", kind: .product, brand: "Glenview Farms", [.energy: 34], source: .openFoodFacts)
        let fairlife = food("Ultra-Filtered Nonfat Milk", kind: .product, brand: "Fairlife", [.energy: 33], source: .openFoodFacts)
        let search = try await FoodSearch.load(store: store, catalog: try fixtureCatalog(rambleCatalog), branded: StubBranded(hits: [other, fairlife]))
        var online = resolver
        online.online = ["fairlife nonfat milk": try await search.search("Fairlife nonfat milk")]
        let found = try online.rows([RambleItem(name: "Fairlife nonfat milk", amount: 200, unit: "g")], previous: [], choices: [:])
        #expect(describe(found) == ["Ultra-Filtered Nonfat Milk: 200 g"])
    }

    @Test func aRefReusesTheLoggedEntryAndANewAmountRescalesIt() async throws {
        let pancake = food("Protein Pancake", [.energy: 200], sizes: [FoodSize("pancake", grams: 60)])
        let entry = LoggedFood(pancake, pancake.portion(3), day: today.adding(days: -1), minute: 9 * 60)
        let context = RambleContext(entries: [entry], today: today)
        let rows = try await resolver(context: context).rows([
            RambleItem(name: "pancakes", ref: entry.entry.key),
            RambleItem(name: "pancakes", amount: 2, unit: "", ref: entry.entry.key, meal: .breakfast),
            RambleItem(name: "pancakes", amount: 120, unit: "g", ref: entry.entry.key),
        ], previous: [], choices: [:])
        #expect(describe(rows) == ["Protein Pancake: 3 pancake", "Protein Pancake: 2 pancake", "Protein Pancake: 120 g"])
        #expect(rows[1].minute == 8 * 60)
    }

    @Test func aCopyLogsTheMealsEntriesExceptTheOnesLeftOutAtTheirPlacement() async throws {
        let banana = food("Banana", [.energy: 89], sizes: [FoodSize("medium", grams: 118)])
        let yesterday = today.adding(days: -1)
        let entries = [LoggedFood(yogurt, day: yesterday, minute: 8 * 60 + 5), LoggedFood(banana, banana.portion(2), day: yesterday, minute: 8 * 60 + 10)]
        let context = RambleContext(entries: entries, today: today)
        let meal = "\(yesterday)-breakfast"
        let resolver = try await resolver(context: context)
        let rows = try resolver.rows([
            RambleItem(kind: .copy, copy: meal, meal: .breakfast),
            RambleItem(kind: .copy, copy: meal, except: [entries[1].entry.key], day: -1, minute: 7 * 60),
            RambleItem(kind: .copy, copy: meal),
            RambleItem(kind: .copy, copy: "2026-01-01-lunch"),
        ], previous: [], choices: [:])
        #expect(describe(rows) == ["copy \(meal): Yogurt, Banana", "copy \(meal): Yogurt", "copy \(meal): Yogurt, Banana", "unmatched "])
        let planned = rows.map { $0.planned.map { "\($0.pick.helping.food.name) \($0.day) \($0.minute) \($0.pick.helping.amount.quantity)" } }
        #expect(planned == [
            ["Yogurt 2026-10-28 480 1.0", "Banana 2026-10-28 480 2.0"],
            ["Yogurt 2026-10-27 420 1.0"],
            // No time or meal: each food keeps its own minute.
            ["Yogurt 2026-10-28 485 1.0", "Banana 2026-10-28 490 2.0"],
            [],
        ])
    }

    /// Yesterday's dinner: steak, a potato, and broccoli, at 19:00.
    func dinner() -> (context: RambleContext, entries: [LoggedFood], meal: String) {
        let yesterday = today.adding(days: -1)
        func eaten(_ name: String, _ kcal: Double, _ size: String, _ minute: Int) -> LoggedFood {
            LoggedFood(food(name, [.energy: kcal, .protein: kcal / 20], sizes: [FoodSize(size, grams: 100)]), day: yesterday, minute: minute)
        }
        let entries = [
            eaten("Beef, top sirloin, steak", 400, "steak", 19 * 60), eaten("Potato, baked", 160, "medium", 19 * 60), eaten("Broccoli, cooked", 55, "cup", 19 * 60 + 5),
        ]
        return (RambleContext(entries: entries, today: today), entries, "\(yesterday)-dinner")
    }

    func lines(_ rows: [RambleRow]) -> [String] {
        rows.lines.map { line in
            let indent = line.row.parent == nil ? "" : "  "
            guard case let .food(food) = line.row.content else { return "\(indent)\(describe([line.row])[0])" }
            return "\(indent)\(food.pick.helping.food.name): \(food.pick.helping.typed)"
        }
    }

    @Test func aCopiedMealListsItsFoodsUnderItAndAChangeLandsOnThatFood() async throws {
        let (context, entries, meal) = dinner()
        let resolver = try await resolver(context: context)
        let copy = RambleItem(kind: .copy, copy: meal, meal: .lunch)
        let plain = try resolver.rows([copy], previous: [], choices: [:])
        #expect(lines(plain) == ["copy \(meal): Beef, top sirloin, steak, Potato, baked, Broccoli, cooked", "  Beef, top sirloin, steak: 1 steak", "  Potato, baked: 1 medium", "  Broccoli, cooked: 1 cup"])

        // "Only half the potatoes": the potato's line becomes the row that changes it, in its place.
        var halved = copy
        halved.except = [entries[1].entry.key]
        let potato = RambleItem(name: "potatoes", ref: entries[1].entry.key, scale: 0.5, meal: .lunch)
        let changed = try resolver.rows([halved, potato], previous: plain, choices: [:])
        #expect(lines(changed) == ["copy \(meal): Beef, top sirloin, steak, Broccoli, cooked", "  Beef, top sirloin, steak: 1 steak", "  Potato, baked: 0.5 medium", "  Broccoli, cooked: 1 cup"])
        #expect(plain.lines.map(\.id) == changed.lines.map(\.id))
        #expect(changed[1].changesCopiedFood)
        let logged = changed.flatMap(\.planned).map { "\($0.pick.helping.food.name) \($0.minute) \($0.pick.helping.amount.quantity)" }
        #expect(logged == ["Beef, top sirloin, steak 750 1.0", "Broccoli, cooked 750 1.0", "Potato, baked 750 0.5"])
        guard case let .copy(head) = changed[0].content else { Issue.record("not a copy"); return }
        #expect(Int((head.amounts[.energy] ?? 0).rounded()) == 400 + 80 + 55)

        // A ref the model forgot to leave out still stands in for its food, so the potato is never logged twice; "no
        // steak" drops the steak; a food said after it at the same meal joins the meal; one at another meal does not.
        let rest = try resolver.rows([
            RambleItem(kind: .copy, copy: meal, except: [entries[0].entry.key], meal: .lunch), potato,
            RambleItem(name: "egg", amount: 2, meal: .lunch), RambleItem(name: "potatoes", ref: entries[1].entry.key, meal: .dinner),
        ], previous: [], choices: [:])
        #expect(lines(rest) == ["copy \(meal): Broccoli, cooked", "  Potato, baked: 0.5 medium", "  Broccoli, cooked: 1 cup", "  Egg: 2 medium", "Potato, baked: 1 medium"])
    }

    @Test func aReplacementSharingAWordWithALeftOutFoodTakesItsPlace() async throws {
        let (context, entries, meal) = dinner()
        let rows = try await resolver(context: context).rows([
            RambleItem(kind: .copy, copy: meal, except: [entries[1].entry.key], meal: .lunch),
            RambleItem(name: "sweet potatoes", meal: .lunch),
        ], previous: [], choices: [:])
        let key = rows[0].key
        #expect(rows.lines.map(\.id) == ["\(key)", "\(key) \(entries[0].entry.key)", "\(key) \(entries[1].entry.key)", "\(key) \(entries[2].entry.key)"])
        #expect(rows.lines[2].row.item.name == "sweet potatoes")
        #expect(RambleResolver.related("sweet potatoes", "Potato, baked"))
    }

    @Test func theOwnersAmountAndRemovalOfAKeptFoodHoldOnTheCopy() async throws {
        let (context, entries, meal) = dinner()
        let resolver = try await resolver(context: context)
        let copy = RambleItem(kind: .copy, copy: meal, meal: .lunch)
        let choice = RambleChoice(name: copy.identity, kept: [entries[0].entry.key: .init(amount: FoodAmount(2, "steak"))], keptRemoved: [entries[2].entry.key])
        let rows = try resolver.rows([copy], previous: [], choices: [.init(0): choice])
        #expect(lines(rows) == ["copy \(meal): Beef, top sirloin, steak, Potato, baked", "  Beef, top sirloin, steak: 2 steak", "  Potato, baked: 1 medium"])
        let kept = rows.lines[1].row
        #expect(kept.kept == entries[0].entry.key && kept.id == rows[0].id && kept.item == copy && kept.key < 0)
    }

    @Test func aNameThatIsAnOptionOnScreenPicksItAndKeepsTheList() async throws {
        let resolver = try await resolver()
        let first = try resolver.rows([RambleItem(name: "pizza", amount: 2, unit: "slice")], previous: [], choices: [:])
        #expect(shown(first[0])?.options.map(\.helping.food.name) == ["Pizza, cheese", "Pizza, veggie", "Pizza, pepperoni"])
        #expect(shown(first[0])?.pick.helping.food.name == "Pizza, cheese")

        let asked = try resolver.rows([RambleItem(name: "pizza", amount: 2, unit: "slice", options: true)], previous: first, choices: [:])
        #expect(shown(asked[0])?.showsOptions == true)

        let picked = try resolver.rows([RambleItem(name: "Pizza, pepperoni", amount: 2, unit: "slice")], previous: asked, choices: [:])
        #expect(describe(picked) == ["Pizza, pepperoni: 2 slice"])
        #expect(shown(picked[0])?.options == shown(first[0])?.options)
        #expect(shown(picked[0])?.showsOptions == false)
    }

    @Test func theOwnersPickAndAmountHoldWhileTheRowKeepsItsName() async throws {
        let resolver = try await resolver()
        let first = try resolver.rows([RambleItem(name: "pizza", amount: 1, unit: "slice")], previous: [], choices: [:])
        let veggie = try #require(shown(first[0])?.options.first { $0.helping.food.name == "Pizza, veggie" })
        var choices = [RambleRow.ID(0): RambleChoice(name: "pizza", option: veggie.key)]
        let picked = try resolver.rows([RambleItem(name: "pizza", amount: 1, unit: "slice")], previous: first, choices: choices)
        #expect(describe(picked) == ["Pizza, veggie: 1 slice"])

        choices[.init(0)]?.eaten.amount = FoodAmount(3, "slice")
        let grown = try resolver.rows([RambleItem(name: "pizza", amount: 1, unit: "slice"), RambleItem(name: "kefir", amount: 1, unit: "cup")], previous: picked, choices: choices)
        #expect(describe(grown) == ["Pizza, veggie: 3 slice", "Kefir: 1 cup"])

        let renamed = try resolver.rows([RambleItem(name: "pepperoni pizza", amount: 1, unit: "slice")], previous: grown, choices: choices)
        #expect(describe(renamed) == ["Pizza, pepperoni: 1 slice"])

        let removed = try resolver.rows(
            [RambleItem(name: "pizza", amount: 1, unit: "slice"), RambleItem(name: "kefir", amount: 1, unit: "cup")],
            previous: grown, choices: [RambleRow.ID(0): RambleChoice(name: "pizza", removed: true)]
        )
        #expect(removed.map(\.id) == [.init(1)])

        // An amount set on the veggie pizza never moves to the food a fresh search puts first.
        let lost = [RambleRow.ID(0): RambleChoice(name: "pizza", option: "gone", eaten: .init(amount: FoodAmount(3, "slice")))]
        #expect(describe(try resolver.rows([RambleItem(name: "pizza", amount: 1, unit: "slice")], previous: [], choices: lost)) == describe(first))
    }

    @Test func rowsKeepTheirPositionAndPickAsTheRambleGrowsAndCorrects() async throws {
        let resolver = try await resolver()
        let first = try resolver.rows([RambleItem(name: "oats", amount: 1, unit: "cup")], previous: [], choices: [:])
        let grown = try resolver.rows([
            RambleItem(name: "oats", amount: 1, unit: "cup"), RambleItem(name: "blueberries", amount: 50, unit: "g"),
        ], previous: first, choices: [:])
        #expect(grown[0] == first[0])
        let corrected = try resolver.rows([
            RambleItem(name: "oats", amount: 0.5, unit: "cup"), RambleItem(name: "blueberries", amount: 50, unit: "g"),
        ], previous: grown, choices: [:])
        #expect(describe(corrected) == ["Oats: 0.5 cup", "Blueberries: 50 g"])
        #expect(corrected.map(\.id) == [.init(0), .init(1)])
        #expect(corrected[1] == grown[1])
    }

    @Test func aSaidDayMealOrTimePlacesTheRow() async throws {
        let rows = try await resolver().rows([
            RambleItem(name: "oats", meal: .breakfast),
            RambleItem(name: "oats", day: -1, meal: .dinner),
            RambleItem(name: "oats", meal: .lunch, minute: 13 * 60 + 15),
            RambleItem(name: "oats", meal: .snack),
            RambleItem(name: "nothing like it"),
        ], previous: [], choices: [:])
        #expect(rows.map { "\($0.day) \($0.minute ?? -1)" } == ["2026-10-28 480", "2026-10-27 1140", "2026-10-28 795", "2026-10-28 930", "2026-10-28 840"])
        #expect(describe([rows[4]]) == ["unmatched nothing like it"])
    }

    @Test func aFoodWithNothingSaidGoesToTheLoggersChosenHour() async throws {
        let base = try await resolver()
        let chosen = RambleResolver(index: base.index, context: base.context, today: today, fallback: (today.adding(days: -2), 9 * 60))
        let rows = try chosen.rows([
            RambleItem(name: "oats"),
            RambleItem(name: "oats", meal: .dinner),
            RambleItem(name: "oats", day: 0),
        ], previous: [], choices: [:])
        // A said meal keeps the logger's day; a said "today" overrides it.
        #expect(rows.map { "\($0.day) \($0.minute ?? -1)" } == ["2026-10-26 540", "2026-10-26 1140", "2026-10-28 540"])
    }

    @Test func aRemovedCopyDoesNotHideADifferentMealSaidInItsPlace() async throws {
        let yesterday = today.adding(days: -1)
        let entries = [LoggedFood(yogurt, day: yesterday, minute: 8 * 60), LoggedFood(yogurt, day: yesterday, minute: 12 * 60)]
        let resolver = try await resolver(context: RambleContext(entries: entries, today: today))
        let breakfast = RambleItem(kind: .copy, copy: "\(yesterday)-breakfast")
        let removed = [RambleRow.ID(0): RambleChoice(name: breakfast.identity, removed: true)]
        #expect(try resolver.rows([breakfast], previous: [], choices: removed).isEmpty)
        let lunch = try resolver.rows([RambleItem(kind: .copy, copy: "\(yesterday)-lunch")], previous: [], choices: removed)
        #expect(describe(lunch) == ["copy \(yesterday)-lunch: Yogurt"])
    }
}
