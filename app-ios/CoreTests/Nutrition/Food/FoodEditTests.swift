import Foundation
import GRDB
import Testing
@testable import Core

/// Correcting a food against a real store: which days, recipes, and favorites follow, and what is offered after.
@MainActor
struct FoodEditTests {
    let store: LocalStore
    let catalog: USDACatalog
    let today = CalendarDay.today
    let yesterday = CalendarDay.today.adding(days: -1)
    let kefir = food(
        "Organic Kefir", kind: .product, id: "gtin-00017077001328", brand: "Lifeway", per: FoodAmount(240, .mL), [.energy: 110, .protein: 11],
        sizes: [FoodSize("bottle", milliliters: 240)], source: .openFoodFacts
    )

    init() throws {
        store = try LocalStore(unsyncedAt: FileManager.default.temporaryDirectory.appending(path: "food-edit-\(UUID().uuidString)/a.sqlite"))
        catalog = try fixtureCatalog([(173944, "Bananas, raw", 8, [.energy: 89], [FoodSize("medium", grams: 118)])])
    }

    func search(_ branded: StubBranded = StubBranded()) async throws -> FoodSearch {
        try await store.settled()
        return try await FoodSearch.load(store: store, catalog: catalog, branded: branded)
    }

    /// The label's new numbers for the same bottle.
    func relabeled(_ energy: String = "120") throws -> FoodEdit {
        var draft = FoodDraft(try #require(kefir.helping()))
        draft.nutrients[.energy] = energy
        return try #require(draft.valid).edit(of: kefir.food.id)
    }

    @Test func aFixMovesEveryDayThatAteTheFoodAndFromNowOnMovesNone() async throws {
        store.log(kefir, on: yesterday, minute: 480)
        try await store.settled()
        let edit = try relabeled()
        #expect(try await store.impact(of: edit) == FoodImpact(days: 1))

        try await store.save(edit, .fromNowOn).value
        store.log(kefir, FoodPortion(version: try #require(try store.readBlocking { try Food.fetchOne($0, key: kefir.food.id) }?.versionID), amount: FoodAmount(1, "bottle")), on: today, minute: 480)
        #expect(try await store.logged(on: yesterday).totals[.energy] == 110)
        #expect(try await store.logged(on: today).totals[.energy] == 120)

        // Now a fix of the new label moves only the day that ate it.
        let again = try relabeled("125")
        #expect(try await store.impact(of: again).days == 1)
        try await store.save(again, .fix).value
        #expect(try await store.logged(on: yesterday).totals[.energy] == 110)
        #expect(try await store.logged(on: today).totals[.energy] == 125)
    }

    @Test func aDayIsCountedWhenTheFoodWasEatenInsideAnother() async throws {
        let smoothie = recipe("Smoothie", [kefir.portion(), yogurt.portion()])
        let bowl = recipe("Smoothie bowl", [smoothie.portion()])
        store.keep([kefir, yogurt, smoothie])
        store.log(bowl, on: yesterday, minute: 480)
        store.log(smoothie, on: today, minute: 480)
        store.log(kefir, on: today, minute: 900)
        store.log(yogurt, on: today.adding(days: -2), minute: 480)
        try await store.settled()

        #expect(try await store.impact(of: try relabeled()).days == 2)
        var renamed = FoodDraft(try #require(kefir.helping()))
        renamed.name = "Kefir"
        #expect(try await store.impact(of: try #require(renamed.valid).edit(of: kefir.food.id)).unasked == .fix)

        try await store.save(try relabeled(), .fromNowOn).value
        #expect(try await store.logged(on: yesterday).totals[.energy] == 290)
        // The recipes made with it follow from now on, however deep.
        #expect(try store.readBlocking(Food.one(bowl.food.id).fetch)?.amounts[.energy] == 300)
        #expect(try store.readBlocking(Food.one(smoothie.food.id).fetch)?.amounts[.energy] == 300)
    }

    @Test func aSizeThatWeighsSomethingElseFromNowOnLeavesPastAmountsAsTheyWere() async throws {
        let whey = food("Whey", kind: .product, [.energy: 400], sizes: [FoodSize("scoop", grams: 30)])
        store.log(whey, whey.portion(2), on: yesterday, minute: 480)
        var draft = FoodDraft(try #require(whey.helping()))
        draft.sizes[0].weight = "35"
        try await store.save(try #require(draft.valid).edit(of: whey.food.id), .fromNowOn).value

        #expect(try await store.logged(on: yesterday).map { $0.helping.grams } == [60])
        let latest = try #require(try await search().local("").first?.helping)
        #expect(latest.typed == "2 scoop")
        #expect(latest.grams == 70)
        #expect(latest.units().sizes.map(\.name) == ["scoop"])
    }

    @Test func searchScansPicksAndFavoritesOfferTheCorrectedFoodAtTheSameAmount() async throws {
        var package = kefir
        package.product = FoodProduct(id: "00017077001328", of: kefir.food.id, name: "Kefir")
        store.log(package, kefir.portion(2), on: today, minute: 480)
        store.addFavorite(kefir.portion(3))
        try await store.save(try relabeled(), .fromNowOn).value

        let search = try await search(StubBranded(products: ["00017077001328": FoodAnswer(package)], hits: [kefir]))
        for results in [try search.local(""), try search.local("kefir"), try await search.search("kefir"), search.picks(.hour(8))] {
            #expect(results.map(\.key) == [kefir.food.id])
            #expect(results.first?.helping.amounts[.energy] == 240)
            #expect(results.first?.found == nil)
        }
        #expect(try await search.lookup("0017077001328").pick?.helping.amounts[.energy] == 240)
        #expect(try store.readBlocking(FavoriteFood.all.fetch).map { $0.helping.amounts[.energy] } == [360])
    }

    @Test func aCorrectedUSDAFoodStandsInForItsCommonResult() async throws {
        let banana = try #require(try catalog.foods([173944])[173944])
        store.keep([banana])
        try await store.save(FoodEdit(banana.food.id) { $1.contents.nutrients = [.energy: 105]; $1.source = .owner }, .fromNowOn).value
        let results = try await search().local("banana")
        #expect(results.map { "\($0.group) \($0.key)" } == ["custom usda-173944"])
        #expect(results.first?.helping.amounts[.energy] == 105 * 1.18)

        store.archive(banana.food.id)
        let back = try #require(try await search().local("banana").first)
        store.log([LoggerPick(back).entry(day: today, minute: 600, section: nil)], keeping: [back.found].compactMap(\.self))
        #expect(try await store.logged(on: today).totals[.energy] == 105 * 1.18)
    }

    @Test func aFoodCreatedTwiceIsOneFoodWithTheNewNumbersFromNowOn() async throws {
        let bar = food("Protein bar", kind: .product, brand: "Barebells", per: FoodAmount(servings: 1), [.energy: 200])
        store.log(bar, on: yesterday, minute: 600)
        let again = food("protein bar", kind: .product, brand: "barebells", per: FoodAmount(servings: 1), [.energy: 210])
        let saved = try await store.create(again).value
        #expect(saved.food.id == bar.food.id)
        #expect(try store.readBlocking(Food.library.fetch).map { $0.amounts[.energy] } == [210])
        #expect(try await store.logged(on: yesterday).totals[.energy] == 200)
    }

    @Test func aDeletedFoodStaysInTheLogAndScanningItBringsItBack() async throws {
        var package = kefir
        package.product = FoodProduct(id: "00017077001328", of: kefir.food.id, name: "Kefir")
        store.log(package, on: today, minute: 480)
        store.archive(kefir.food.id)
        #expect(try await store.logged(on: today).totals[.energy] == 110)
        let search = try await search()
        #expect(try search.local("kefir").isEmpty)
        #expect(try search.local("").isEmpty)

        let scanned = try #require(try await search.lookup("0017077001328").pick)
        store.log([scanned.entry(day: today, minute: 900, section: nil)], keeping: [scanned.found].compactMap(\.self))
        #expect(try await self.search().local("kefir").map(\.key) == [kefir.food.id])
    }
}
