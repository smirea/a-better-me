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
        let impact = try await store.impact(of: edit)
        #expect(impact.days == 1)
        #expect(impact.scopes == [.fromNowOn, .fix])
        #expect(impact.changes.sentence == "Calories 110 → 120 cal per bottle")

        _ = try await store.save(edit, .fromNowOn).value
        store.log(kefir, FoodPortion(version: try #require(try store.readBlocking { try Food.fetchOne($0, key: kefir.food.id) }?.versionID), amount: FoodAmount(1, "bottle")), on: today, minute: 480)
        #expect(try await store.logged(on: yesterday).totals[.energy] == 110)
        #expect(try await store.logged(on: today).totals[.energy] == 120)

        // Now a fix of the new label moves only the day that ate it.
        let again = try relabeled("125")
        #expect(try await store.impact(of: again).days == 1)
        _ = try await store.save(again, .fix).value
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

        _ = try await store.save(try relabeled(), .fromNowOn).value
        #expect(try await store.logged(on: yesterday).totals[.energy] == 290)
        // The recipes made with it follow from now on, however deep.
        #expect(try store.readBlocking(Food.one(bowl.food.id).fetch)?.amounts[.energy] == 300)
        #expect(try store.readBlocking(Food.one(smoothie.food.id).fetch)?.amounts[.energy] == 300)
    }

    /// Net carbs a food doesn't say follow from its carbs, so saying they are 0 moves every day that ate it, and so does a
    /// part that brings fiber.
    @Test func aFixThatOnlyMovesNetCarbsMovesTheDay() async throws {
        let bar = food("Bar", kind: .dish, per: FoodAmount(servings: 1), [.energy: 200, .carbs: 20])
        store.log(bar, on: yesterday, minute: 480)
        store.keep([yogurt])
        try await store.settled()
        let zero = try await store.impact(of: FoodEdit(bar.food.id) { $1.contents.nutrients?[.netCarbs] = 0 })
        #expect(zero.days == 1)
        #expect(zero.changes.sentence == "Net Carbs 20 → 0 g per serving")
        let fiber = FoodEdit(bar.food.id) { $1.contents.components = [FoodComponent(id: "yogurt", yogurt.portion(), optional: .included)] }
        #expect(try await store.impact(of: fiber).days == 1)
    }

    @Test func aSizeThatWeighsSomethingElseFromNowOnLeavesPastAmountsAsTheyWere() async throws {
        let whey = food("Whey", kind: .product, [.energy: 400], sizes: [FoodSize("scoop", grams: 30)])
        store.log(whey, whey.portion(2), on: yesterday, minute: 480)
        var draft = FoodDraft(try #require(whey.helping()))
        draft.sizes[0].weight = "35"
        _ = try await store.save(try #require(draft.valid).edit(of: whey.food.id), .fromNowOn).value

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
        _ = try await store.save(try relabeled(), .fromNowOn).value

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
        _ = try await store.save(FoodEdit(banana.food.id) { $1.contents.nutrients = [.energy: 105]; $1.source = .owner }, .fromNowOn).value
        let results = try await search().local("banana")
        #expect(results.map { "\($0.group) \($0.key)" } == ["custom usda-173944"])
        #expect(results.first?.helping.amounts[.energy] == 105 * 1.18)

        store.archive(banana.food.id)
        let back = try #require(try await search().local("banana").first)
        store.log([LoggerPick(back).entry(day: today, minute: 600, section: nil)], keeping: [back.found].compactMap(\.self))
        #expect(try await store.logged(on: today).totals[.energy] == 105 * 1.18)
    }

    @Test func aFoodCreatedTwiceIsOneFoodWithTheNewNumbersFromNowOn() async throws {
        var bar = food("Protein bar", kind: .product, brand: "Barebells", per: FoodAmount(servings: 1), [.energy: 200])
        bar.product = FoodProduct(id: "00850000000014", of: bar.food.id, name: "Bar")
        store.log(bar, on: yesterday, minute: 600)
        try await store.settled()
        let package = try #require(try store.readBlocking { try FoodProduct.fetchOne($0, key: "00850000000014") })
        var again = food("protein bar", kind: .product, brand: "barebells", per: FoodAmount(servings: 1), [.energy: 210])
        again.product = FoodProduct(id: package.id, of: again.food.id, name: "Bar", at: .now.addingTimeInterval(60))
        let saved = try await store.create(again).value
        #expect(saved.food.id == bar.food.id)
        // The server takes a row made again later for a copy of its own, and keeps its own.
        #expect(try store.readBlocking { try FoodProduct.fetchOne($0, key: package.id) }?.createdAt == package.createdAt)
        #expect(try store.readBlocking(Food.library.fetch).map { $0.amounts[.energy] } == [210])
        #expect(try await store.logged(on: yesterday).totals[.energy] == 200)
    }

    /// The merged row is one nobody sees, so what was typed would be gone.
    @Test func aFoodCreatedUnderAMergedFoodsBarcodeIsTheFoodItBecame() async throws {
        let plain = food("Kefir", kind: .product, [.energy: 60])
        var merged = kefir
        merged.food.mergedInto = plain.food.id
        merged.food.isArchived = true
        store.keep([plain, merged])
        try await store.settled()
        var again = kefir
        again.version.contents.nutrients = [.energy: 130]
        again.product = FoodProduct(id: "00017077001328", of: kefir.food.id, name: "Kefir")
        let saved = try await store.create(again).value
        #expect(saved.food.id == plain.food.id)
        #expect(saved.product?.foodID == plain.food.id)
        #expect(try store.readBlocking(Food.library.fetch).map(\.food.id) == [plain.food.id])
        #expect(try store.readBlocking { try Food.fetchOne($0, key: merged.food.id) }?.isArchived == true)
    }

    /// Typed under another name, which no food has.
    @Test func aPackageCreatedAgainWithOtherNumbersIsAFoodOfItsOwnAndItsOthersStay() async throws {
        let plain = food("Kefir", [.energy: 60, .protein: 3.8])
        func package(_ energy: Double) -> FoundFood {
            var made = food("Whole Milk Kefir", kind: .product, id: "gtin-00017077001335", brand: "Lifeway", [.energy: energy])
            made.product = FoodProduct(id: "00017077001335", of: made.food.id, name: made.food.name)
            made.product?.brand = made.food.brand
            return made
        }
        store.keep(["00017077001328", "00017077001335"].map { id in
            var package = plain
            package.product = FoodProduct(id: id, of: plain.food.id, name: "Kefir")
            return package
        })
        try await store.settled()
        let before = try #require(try store.readBlocking(Food.one(plain.food.id).fetch)?.version)
        #expect(try await store.create(package(60)).value.food.id == plain.food.id)
        // Its label says less than the food does.
        #expect(try store.readBlocking(Food.one(plain.food.id).fetch)?.version == before)

        let own = try await store.create(package(90)).value
        #expect(own.food.id != plain.food.id)
        #expect(own.food.displayName == package(90).food.displayName)
        #expect(own.version.contents.nutrients == [.energy: 90])
        let products = try store.readBlocking { try FoodProduct.fetchAll($0) }
        #expect(products.first { $0.id == "00017077001335" }?.foodID == own.food.id)
        #expect(products.first { $0.id == "00017077001328" }?.foodID == plain.food.id)
        #expect(try store.readBlocking(Food.one(plain.food.id).fetch)?.version == before)
    }

    @Test func aFoodCreatedFromALabelPhotoIsLoggedAsThePackageInThePhoto() async throws {
        var tub = food("Skyr", kind: .product, brand: "Siggi's", per: FoodAmount(170, .g), [.energy: 110], sizes: [FoodSize("container", grams: 680)], source: .label)
        tub.product = FoodProduct(id: "00898248001015", of: tub.food.id, name: "Skyr")
        let opened = FoodDraft()
        var draft = opened
        draft.icon = "yogurt"
        draft.merge(opened.reading(FoodAnswer(tub)), over: opened)
        let pick = try await store.pick(try await store.create(try #require(draft.valid).newFood()).value)
        #expect(pick.helping.product?.id == "00898248001015")
        #expect(pick.helping.at(FoodAmount(1, FoodAmount.containerUnit))?.grams == 680)
        #expect(try store.readBlocking { try FoodProduct.fetchAll($0) }.map(\.id) == ["00898248001015"])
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

    /// The two packages' food, with the numbers its label had.
    private func twoPackages() -> (food: FoundFood, scanned: String) {
        var package = kefir
        package.product = FoodProduct(id: "00017077001328", of: kefir.food.id, name: "Kefir")
        var other = kefir
        other.product = FoodProduct(id: "00017077001335", of: kefir.food.id, name: "Kefir, whole milk")
        store.keep([package, other])
        store.log(package, on: yesterday, minute: 480)
        return (package, "00017077001335")
    }

    @Test func editingAScannedPackageWithOtherNumbersMakesItAFoodOfItsOwn() async throws {
        let (package, scanned) = twoPackages()
        var draft = FoodDraft(try #require(kefir.helping()))
        draft.nutrients[.energy] = "160"
        let edit = try #require(draft.valid).edit(of: kefir.food.id, package: scanned)
        #expect(try await store.impact(of: edit).unasked == .fix)
        let own = try #require(try await store.save(edit, .fix).value)

        #expect(own.food.id != kefir.food.id)
        #expect(own.food.name == "Kefir, whole milk")
        let products = try store.readBlocking { try FoodProduct.fetchAll($0) }
        #expect(products.first { $0.id == scanned }?.foodID == own.food.id)
        #expect(products.first { $0.id == package.product?.id }?.foodID == kefir.food.id)
        #expect(try await store.logged(on: yesterday).totals[.energy] == 110)
    }

    private struct LabelCases: Decodable {
        struct Case: Decodable {
            let name: String
            let food: FoodContents
            let label: FoodContents
            let agrees: Bool
        }

        let sizes: [FoodSize]
        let cases: [Case]
    }

    /// Whether a package edited to a label's numbers stays the food it was.
    @Test func aLabelAgreesWithAFoodWhenItCouldBePrintedOfItAsOnTheServer() throws {
        let file = try sharedFood("label-cases.json", as: LabelCases.self)
        #expect(!file.cases.isEmpty)
        for one in file.cases {
            var food = Food(.product, name: "F")
            food.sizes = file.sizes
            let version = FoodVersion(of: food.id, one.food)
            #expect(FoodBook(foods: [food], versions: [version]).agrees(version.id, with: one.label) == one.agrees, "\(one.name)")
        }
    }

    @Test func aLabelThatAgreesAddsWhatIsMissingAndMovesNoLoggedDay() async throws {
        var package = kefir
        package.product = FoodProduct(id: "00017077001328", of: kefir.food.id, name: "Kefir")
        store.keep([package])
        store.log(package, on: yesterday, minute: 480)
        let honey = food("Honey", [.energy: 300])
        var label = package
        label.version.ingredients = "Milk, cultures"
        label.version.contents.components = [FoodComponent(id: "honey", honey.portion(10, "g"), optional: .included)]
        label.food.sizes = [FoodSize("bottle", milliliters: 500), FoodSize("cup", milliliters: 120)]
        label.product?.label = FoodProduct.Label(per: FoodAmount(240, .mL), nutrients: [.energy: 110], ingredients: "Milk, cultures")
        label.parts = [FoundPart(id: "honey", food: honey.food, version: honey.version)]
        try await store.join(label).value

        let stored = try #require(try store.readBlocking(Food.one(kefir.food.id).fetch))
        #expect(stored.version.id == kefir.version.id)
        #expect(stored.version.ingredients == "Milk, cultures")
        #expect(stored.version.contents.components.map(\.id) == ["honey"])
        #expect(stored.food.sizes.map(\.milliliters) == [240, 120])
        #expect(try store.readBlocking { try FoodProduct.fetchOne($0, key: "00017077001328") }?.label?.ingredients == "Milk, cultures")
        #expect(try await store.logged(on: yesterday).totals[.energy] == 110)

        // A photo of the same package later replaces none of it.
        label.version.ingredients = "Other"
        label.product?.label?.ingredients = "Other"
        try await store.join(label).value
        #expect(try store.readBlocking(Food.one(kefir.food.id).fetch) == stored)
    }

    /// Three tubs of a yogurt whose own container is 150 g, two of them eaten, and what a photo says they weigh.
    @Test func aPackageOnlyLearnsWhatItWeighsWhenNoLoggedDayMoves() async throws {
        let yogurt = food("Skyr", kind: .product, [.energy: 180], sizes: [FoodSize("container", grams: 150)])
        func tub(_ id: String, _ grams: Double? = nil) -> FoundFood {
            var tub = yogurt
            tub.product = FoodProduct(id: id, of: yogurt.food.id, name: "Skyr")
            tub.product?.grams = grams
            return tub
        }
        let (eaten, inside, other) = ("00017077001328", "00017077001335", "00017077001342")
        store.keep([tub(eaten), tub(inside), tub(other)])
        store.log(yogurt, FoodPortion(version: yogurt.version.id, product: eaten, amount: FoodAmount(1, "container")), on: yesterday, minute: 480)
        // Alter counts in containers of the recipe's own package, which the entry then doesn't name.
        let bowl = recipe("Bowl", [FoodPortion(version: yogurt.version.id, product: inside, amount: FoodAmount(100, .g))])
        var altered = bowl.portion()
        altered.changes = [.amount(id: "line-0", FoodAmount(1, "container"))]
        store.log(bowl, altered, on: today, minute: 480)
        for id in [eaten, inside, other] {
            try await store.join(tub(id, 300)).value
            _ = try await store.create(tub(id, 300)).value
        }
        #expect(try await store.logged(on: yesterday).totals[.energy] == 270)
        #expect(try await store.logged(on: today).totals[.energy] == 270)
        let weights = try store.readBlocking { try FoodProduct.order(Column("id")).fetchAll($0) }.map(\.grams)
        #expect(weights == [nil, nil, 300])
    }

    /// A second package, edited with a photo before it is logged: the scan knew its brand, and the photo its weight.
    @Test func whatAPhotoSaysOfAPackageJustScannedIsKeptWithIt() async throws {
        store.keep([kefir])
        var scanned = kefir
        scanned.product = FoodProduct(id: "00017077001335", of: kefir.food.id, name: "Kefir, 32 oz")
        scanned.product?.brand = "Lifeway"
        var seen = kefir
        seen.product = FoodProduct(id: "00017077001335", of: kefir.food.id, name: "Kefir")
        seen.product?.milliliters = 946
        let draft = FoodDraft(try #require(kefir.helping()))
        let edit = try #require(draft.valid).edit(of: kefir.food.id, package: "00017077001335")
        _ = try await store.save(edit, .fix, keeping: [scanned, seen]).value
        let stored = try #require(try store.readBlocking { try FoodProduct.fetchOne($0, key: "00017077001335") })
        #expect(stored.name == "Kefir, 32 oz")
        #expect(stored.brand == "Lifeway")
        #expect(stored.milliliters == 946)
    }

    @Test func aLabelAddsThePartsAFoodLacksBesideThoseItHas() async throws {
        let (dressing, croutons) = (food("Dressing", [.energy: 400]), food("Croutons", [.energy: 450]))
        var kit = food("Kit", kind: .product, [.energy: 150], source: .label)
        kit.version.contents.components = [FoodComponent(id: "dressing", dressing.portion(20, "g"), optional: .included)]
        kit.parts = [FoundPart(id: "dressing", food: dressing.food, version: dressing.version)]
        store.keep([kit])
        store.log(kit, FoodPortion(version: kit.version.id, amount: FoodAmount(200, .g)), on: yesterday, minute: 480)
        var label = kit
        label.version.contents.components += [FoodComponent(id: "croutons", croutons.portion(5, "g"), optional: .included)]
        label.parts += [FoundPart(id: "croutons", food: croutons.food, version: croutons.version)]
        try await store.join(label).value
        #expect(try store.readBlocking(Food.one(kit.food.id).fetch)?.version.contents.components.map(\.id) == ["dressing", "croutons"])
        #expect(try await store.logged(on: yesterday).totals[.energy] == 300)
    }

    /// An entry can have its own dressing beside the one a photo then finds in the food, under the same word.
    @Test func aPartALabelAddsIsThereFromNowOnWhereALoggedDayWouldMove() async throws {
        let dressing = food("Dressing", [.energy: 450])
        let kit = food("Kit", kind: .product, [.energy: 180], source: .label)
        var eaten = FoodPortion(version: kit.version.id, amount: FoodAmount(100, .g))
        eaten.changes = [.amount(id: "dressing", FoodAmount(20, .g), version: dressing.version.id)]
        store.keep([dressing])
        store.log(kit, eaten, on: yesterday, minute: 480)
        // 20 of the 100 g are its own.
        #expect(try await store.logged(on: yesterday).totals[.energy] == 144 + 90)
        var label = kit
        label.version.contents.components = [FoodComponent(id: "dressing", dressing.portion(20, "g"), optional: .included)]
        label.parts = [FoundPart(id: "dressing", food: dressing.food, version: dressing.version)]
        let stored = try await store.join(label).value
        #expect(stored.version.contents.components.map(\.id) == ["dressing"])
        #expect(try store.readBlocking(Food.one(kit.food.id).fetch)?.version.id == stored.version.id)
        #expect(try await store.logged(on: yesterday).totals[.energy] == 144 + 90)
    }

    /// A kit in two packages, whose packet a new label of one gives other numbers.
    @Test func aPacketWithOtherNumbersIsAtThemWithTheFoodThatNamesThem() async throws {
        let dressing = food("Dressing", kind: .product, [.energy: 450])
        var kit = food("Kit", kind: .product, [.energy: 180], source: .label)
        kit.version.contents.components = [FoodComponent(id: "dressing", dressing.portion(20, "g"), optional: .included)]
        kit.parts = [FoundPart(id: "dressing", food: dressing.food, version: dressing.version)]
        kit.product = FoodProduct(id: "00017077001328", of: kit.food.id, name: "Kit")
        store.keep([kit])
        try await store.settled()
        func relabeled(_ energy: Double, package: String? = nil) -> FoodEdit {
            let packet = FoodVersion(of: dressing.food.id, FoodContents(per: FoodAmount(100, .g), nutrients: [.energy: energy]))
            let line = FoodComponent(id: "dressing", FoodPortion(version: packet.id, amount: FoodAmount(20, .g)), optional: .included)
            return FoodEdit(kit.food.id, package: package, parts: [FoundPart(id: "dressing", food: dressing.food, version: packet)]) { _, version in
                version.contents.nutrients = [.energy: energy / 2]
                version.contents.components = [line]
            }
        }
        /// What 80 g of the kit without its dressing hold, which is 100 g of it with.
        func plain(_ food: String) throws -> Double? {
            try store.readBlocking(Food.one(food).fetch)?.at(FoodAmount(80, .g))?.with(0, of: "dressing")?.amounts[.energy]
        }
        _ = try await store.save(relabeled(300), .fromNowOn).value
        #expect(try plain(kit.food.id) == 150 - 60)

        var other = kit
        other.product = FoodProduct(id: "00017077001335", of: kit.food.id, name: "Kit, family size")
        store.keep([other])
        let own = try #require(try await store.save(relabeled(600, package: "00017077001335"), .fix).value)
        #expect(own.food.id != kit.food.id)
        #expect(try plain(own.food.id) == 300 - 120)
        #expect(try plain(kit.food.id) == 150 - 60)
    }

    /// The yogurt's own container is 170 g, and the package scanned says 340 g.
    @Test func correctingWhatAScannedPackageHoldsCorrectsThePackage() async throws {
        let yogurt = food("Skyr", kind: .product, [.energy: 100], sizes: [FoodSize("container", grams: 170)])
        func tub(_ id: String, _ grams: Double) -> FoundFood {
            var tub = yogurt
            tub.product = FoodProduct(id: id, of: yogurt.food.id, name: "Skyr")
            tub.product?.grams = grams
            return tub
        }
        let scanned = "00017077001328"
        func container(_ product: String?) throws -> Double? {
            try store.readBlocking { try FoodBook.all($0).helping(of: yogurt.food.id, FoodAmount(1, "container"), product: product).grams }
        }
        func edit(_ package: String? = "00017077001328", _ change: (inout FoodDraft) -> Void) throws -> FoodEdit {
            var draft = try FoodDraft(store.readBlocking { try FoodBook.all($0).helping(of: yogurt.food.id, product: package) }, package: package)
            change(&draft)
            return try #require(draft.valid).edit(of: yogurt.food.id, package: package)
        }
        store.keep([tub(scanned, 340)])
        store.log(yogurt, FoodPortion(version: yogurt.version.id, product: scanned, amount: FoodAmount(1, "container")), on: yesterday, minute: 480)
        try await store.settled()

        _ = try await store.save(try edit { $0.name = "Plain Skyr" }, .fix).value
        #expect(try [container(scanned), container(nil)] == [340, 170])

        let smaller = try edit { $0.sizes[0].weight = "300" }
        let impact = try await store.impact(of: smaller)
        #expect(impact.changes.sentence == "1 container 340 → 300 g")
        #expect(impact.days == 1)
        // A package has one weight, so past days can't keep the other.
        #expect(impact.scopes == [.fix])
        _ = try await store.save(smaller, .fix).value
        #expect(try [container(scanned), container(nil)] == [300, 300])
        #expect(try await store.logged(on: yesterday).totals[.energy] == 300)

        // From the library it is the same package, while the food has no other.
        _ = try await store.save(try edit(nil) { $0.sizes[0].weight = "290" }, .fix).value
        #expect(try [container(scanned), container(nil)] == [290, 290])

        // With another package of it, that is no news of the food.
        let other = "00017077001335"
        store.keep([tub(other, 907)])
        try await store.settled()
        _ = try await store.save(try edit { $0.sizes[0].weight = "310" }, .fix).value
        #expect(try [container(scanned), container(other), container(nil)] == [310, 907, 290])

        // Other numbers make it a food of its own, and what was logged of it is still in its containers, now and later.
        let split = try edit { ($0.sizes[0].weight, $0.nutrients[.energy]) = ("320", "150") }
        let moving = try await store.impact(of: split)
        #expect(moving.changes.sentence == "1 container 310 → 320 g")
        #expect(moving.days == 1)
        #expect(moving.scopes == [.fix])
        let own = try #require(try await store.save(split, .fix).value)
        #expect(own.food.id != yogurt.food.id)
        #expect(try await store.logged(on: yesterday).totals[.energy] == 320)
        var draft = try FoodDraft(store.readBlocking { try FoodBook.all($0).helping(of: own.food.id, product: scanned) }, package: scanned)
        draft.sizes[0].weight = "330"
        let later = try await store.impact(of: try #require(draft.valid).edit(of: own.food.id, package: scanned))
        #expect(later.days == 1)
        #expect(later.scopes == [.fix])
    }

    /// Recipes and logs name the plain food without any package.
    @Test func theOnlyPackageOfAPlainFoodIsAFoodOfItsOwnOnceItsNumbersAreOthers() async throws {
        let plain = food("Greek yogurt", [.energy: 60, .protein: 10])
        var package = plain
        package.product = FoodProduct(id: "00017077001335", of: plain.food.id, name: "Whole Milk Yogurt")
        package.product?.brand = "Fage"
        store.keep([package])
        try await store.settled()
        var draft = FoodDraft(try #require(plain.helping()))
        draft.nutrients[.energy] = "97"
        let edit = try #require(draft.valid).edit(of: plain.food.id, package: package.product?.id)
        let own = try #require(try await store.save(edit, .fix).value)
        #expect(own.food.displayName == "Whole Milk Yogurt By Fage")

        // Typed in Create Food, under the plain food's name and with a barcode nobody has scanned.
        var made = food("Greek yogurt", kind: .product, id: "gtin-00017077001342", [.energy: 130])
        made.product = FoodProduct(id: "00017077001342", of: made.food.id, name: "Greek yogurt")
        #expect(try await store.create(made).value.food.id != plain.food.id)
        #expect(try store.readBlocking(Food.one(plain.food.id).fetch)?.version.contents == plain.version.contents)
    }

    /// What the server answers for a new package of rolled oats, whose label then fills the form.
    private func oats() -> (plain: FoundFood, label: FoundFood) {
        let plain = food("Rolled Oats", id: "usda-173904", [.energy: 379, .protein: 13], source: .usda)
        var label = plain
        label.product = FoodProduct(id: "00030000010402", of: plain.food.id, name: "Old Fashioned Oats")
        label.product?.brand = "Quaker"
        label.product?.grams = 510
        label.product?.label = FoodProduct.Label(per: FoodAmount(40, .g), nutrients: [.energy: 150, .protein: 5])
        return (plain, label)
    }

    @Test func aFoodCreatedFromPhotosOfOneThereIsIsAPackageOfIt() async throws {
        let (plain, label) = oats()
        // As it is restored after a relaunch.
        var draft = try JSONDecoder().decode(FoodDraft.self, from: JSONEncoder().encode(FoodDraft().reading(FoodAnswer(label))))
        let saved = try await store.create(try #require(draft.valid).newFood(), keeping: draft.known).value
        #expect(saved.food.id == plain.food.id)
        #expect(saved.product?.name == "Old Fashioned Oats")
        #expect(try store.readBlocking { try Food.fetchAll($0) }.map(\.id) == [plain.food.id])
        #expect(try store.readBlocking { try FoodProduct.fetchAll($0) }.map(\.grams) == [510])
        #expect(try store.readBlocking(Food.one(plain.food.id).fetch)?.version.contents == plain.version.contents)
        #expect(try store.readBlocking(Food.one(plain.food.id).fetch)?.version.source == .usda)

        // Numbers corrected on the form that the food's can't be printed as are its own.
        draft.nutrients[.energy] = "190"
        let own = try await store.create(try #require(draft.valid).newFood(), keeping: draft.known).value
        #expect(own.food.displayName == "Old Fashioned Oats By Quaker")
        #expect(try store.readBlocking { try FoodProduct.fetchAll($0) }.map(\.foodID) == [own.food.id])
        #expect(try store.readBlocking(Food.one(plain.food.id).fetch)?.version.contents == plain.version.contents)
    }

    /// A photo without a barcode, whose form then says what the food does.
    @Test func aPlainFoodCreatedAsItIsStaysTheOneThereIs() async throws {
        let (plain, _) = oats()
        var draft = FoodDraft().reading(FoodAnswer(plain))
        #expect(try await store.create(try #require(draft.valid).newFood(), keeping: plain).value.food.id == plain.food.id)
        #expect(try store.readBlocking(Food.one(plain.food.id).fetch)?.version.id == plain.version.id)
        #expect(try store.readBlocking(Food.one(plain.food.id).fetch)?.version.source == .usda)

        draft.name = "My Oats"
        draft.nutrients[.energy] = "350"
        #expect(try await store.create(try #require(draft.valid).newFood(), keeping: plain).value.food.id != plain.food.id)
        #expect(try store.readBlocking(Food.one(plain.food.id).fetch)?.version.contents == plain.version.contents)
    }

    @Test func aMenuHasADishOfItsOwnWhoseverPackageItComesIn() async throws {
        let (plain, label) = oats()
        store.keep([label])
        let cafe = UUID()
        func served(at place: UUID, _ energy: String) async throws -> FoundFood {
            var draft = FoodDraft().reading(FoodAnswer(label))
            (draft.placeID, draft.nutrients[.energy]) = (place, energy)
            return try await store.create(try #require(draft.valid).newFood(), keeping: label).value
        }
        let dish = try await served(at: cafe, "150")
        #expect(dish.food.kind == .dish)
        #expect(dish.food.placeID == cafe)
        #expect(try store.readBlocking { try FoodProduct.fetchAll($0) }.map(\.foodID) == [plain.food.id])
        // Made again it is that dish, and another place has its own.
        #expect(try await served(at: cafe, "160").food.id == dish.food.id)
        #expect(try await served(at: UUID(), "150").food.id != dish.food.id)
        #expect(try store.readBlocking(Food.one(plain.food.id).fetch)?.version.contents == plain.version.contents)
    }

    @Test func aPackageFirstMetOnAMenuIsWhatAStoreSellsOnceThatIsCreatedAndTheDishStays() async throws {
        let (plain, label) = oats()
        var draft = FoodDraft().reading(FoodAnswer(label))
        (draft.name, draft.placeID, draft.nutrients[.energy]) = ("Cafe Porridge", UUID(), "280")
        let dish = try await store.create(try #require(draft.valid).newFood(), keeping: draft.known).value
        store.log(dish, FoodPortion(version: dish.version.id, product: dish.product?.id, amount: FoodAmount(1, "container")), on: yesterday, minute: 480)
        let eaten = try await store.logged(on: yesterday).totals[.energy]
        func package() throws -> String? { try store.readBlocking { try FoodProduct.fetchAll($0) }.first?.foodID }
        #expect(try package() == dish.food.id)

        // The same numbers typed again without the place are still the dish.
        draft.placeID = nil
        #expect(try await store.create(try #require(draft.valid).newFood()).value.food.id == dish.food.id)
        // Others are what a store sells: its own, also when the photos were the dish's, or the food they say it is.
        draft.nutrients[.energy] = "190"
        let own = try await store.create(try #require(draft.valid).newFood(), keeping: dish).value
        #expect(own.version.contents.nutrients?[.energy] == 190)
        #expect(own.food.placeID == nil)
        #expect(try package() == own.food.id)
        draft = FoodDraft().reading(FoodAnswer(label))
        #expect(try await store.create(try #require(draft.valid).newFood(), keeping: draft.known).value.food.id == plain.food.id)
        #expect(try package() == plain.food.id)
        #expect(try store.readBlocking(Food.one(dish.food.id).fetch)?.version.id == dish.version.id)
        #expect(try store.readBlocking(Food.one(dish.food.id).fetch)?.version.contents == dish.version.contents)
        #expect(try await store.logged(on: yesterday).totals[.energy] == eaten)
    }

    @Test func aSecondPackageCreatedAddsThePartsItsFoodLacks() async throws {
        let dressing = food("Dressing", [.energy: 400])
        var kit = food("Caesar Kit", kind: .product, brand: "Taylor", [.energy: 150], source: .label)
        kit.product = FoodProduct(id: "00017077001328", of: kit.food.id, name: "Caesar Kit")
        store.log(kit, on: yesterday, minute: 480)
        let eaten = try await store.logged(on: yesterday).totals[.energy]
        var label = kit
        label.product = FoodProduct(id: "00017077001335", of: kit.food.id, name: "Caesar Kit, family size")
        label.version.contents.components = [FoodComponent(id: "dressing", dressing.portion(20, "g"), optional: .included)]
        label.parts = [FoundPart(id: "dressing", food: dressing.food, version: dressing.version)]
        let draft = FoodDraft().reading(FoodAnswer(label))
        let saved = try await store.create(try #require(draft.valid).newFood(), keeping: label).value
        #expect(saved.food.id == kit.food.id)
        #expect(saved.version.contents.components.map(\.optional) == [.included])
        #expect(try store.readBlocking(Food.one(kit.food.id).fetch)?.version.contents == saved.version.contents)
        #expect(try await store.logged(on: yesterday).totals[.energy] == eaten)
    }

    @Test func aFoodCreatedAgainWithAnotherSpoonMovesNoLoggedCup() async throws {
        let oats = food("Granola", kind: .product, brand: "Purely", [.energy: 180], sizes: [FoodSize("cup", grams: 120)])
        store.log(oats, FoodPortion(version: oats.version.id, amount: FoodAmount(1, "cup")), on: yesterday, minute: 480)
        try await store.settled()
        let again = food("Granola", kind: .product, brand: "Purely", [.energy: 200], sizes: [FoodSize("tbsp", grams: 10), FoodSize("container", grams: 340)])
        let saved = try await store.create(again).value
        #expect(saved.food.id == oats.food.id)
        #expect(saved.food.sizes.map(\.id) == ["container", "cup"])
        #expect(try await store.logged(on: yesterday).totals[.energy] == 216)
    }

    /// The version a logged entry used, after the food got new numbers.
    @Test func anOlderVersionIsOnlyEverFixedAndNothingEatenSinceMoves() async throws {
        store.log(kefir, on: yesterday, minute: 480)
        let now = try #require(try await store.save(try relabeled(), .fromNowOn).value)
        store.log(kefir, FoodPortion(version: now.version.id, amount: FoodAmount(1, "bottle")), on: today, minute: 480)

        let eaten = try #require(try await store.logged(on: yesterday).first?.helping)
        #expect(eaten.isPast)
        var draft = FoodDraft(eaten)
        draft.nutrients[.energy] = "100"
        let edit = try #require(draft.valid).edit(of: kefir.food.id, version: eaten.version.id)
        let impact = try await store.impact(of: edit)
        #expect(impact.scopes == [.fix])
        #expect(impact.days == 1)
        _ = try await store.save(edit, .fromNowOn).value
        #expect(try await store.logged(on: yesterday).totals[.energy] == 100)
        #expect(try await store.logged(on: today).totals[.energy] == 120)
        #expect(try store.readBlocking(Food.library.fetch).map(\.version.id) == [now.version.id])
        // Nor do its sizes, which today's is counted in too.
        draft.sizes[0].weight = "300"
        #expect(eaten.book.applying(draft.valid!.edit(of: kefir.food.id, version: eaten.version.id), .fix)?.food.sizes == kefir.food.sizes)
    }

    @Test func theHistorySaysWhenEachVersionCountedAndWhatChanged() async throws {
        let beef = food("Ground beef", [.energy: 250])
        let turkey = food("Ground turkey", [.energy: 150])
        store.keep([beef, turkey])
        let chili = recipe("Chili", [beef.portion(200, "g"), yogurt.portion(40, "g")])
        store.keep([yogurt])
        store.log(chili, on: today.adding(days: -40), minute: 700)
        store.log(chili, on: today.adding(days: -3), minute: 700)
        try await store.settled()
        var draft = RecipeDraft(try #require(try store.readBlocking(Food.one(chili.food.id).fetch)))
        draft.ingredients[0].replace(with: try #require(turkey.helping()))
        draft.ingredients[1].type("50")
        let edit = try #require(draft.valid).edit(of: chili.food.id)
        #expect(try await store.impact(of: edit).changes.sentence == "Ground beef → Ground turkey, Yogurt 40 → 50 g")
        _ = try await store.save(edit, .fromNowOn).value

        let history = try store.readBlocking(Food.history(of: chili.food.id).fetch)
        #expect(history.map(\.changes) == [["Ground beef → Ground turkey", "Yogurt 40 → 50 g"], []])
        #expect(history.map { $0.days.hasPrefix("Since ") } == [true, false])
        #expect(try store.readBlocking(Food.versionCount(of: chili.food.id).fetch) == 2)
    }

    @Test func aVersionsHistoryIsPerTheSizeItHadThen() {
        for (grams, energy) in [(60.0, 130.0), (60, 240), (40, 130)] {
            var whey = food("Whey", per: FoodAmount(30, .g), [.energy: 120], sizes: [FoodSize("scoop", grams: 30), FoodSize(id: "scoop-2", "scoop", grams: grams)])
            whey.food.sizes[0].isHidden = true
            var now = whey.version
            now.id = "now"
            now.createdAt = whey.version.createdAt.addingTimeInterval(86_400)
            now.contents = FoodContents(per: FoodAmount(grams, .g), nutrients: [.energy: energy])
            whey.food.versionID = now.id
            #expect(FoodBook(foods: [whey.food], versions: [whey.version, now]).history(of: whey.food.id, eaten: []).first?.changes
                == ["1 scoop 30 → \(Int(grams)) g", "Calories 120 → \(Int(energy)) cal per scoop"].reversed())
        }
    }

    /// A merge can bring a version that began after the one the food is still at.
    @Test func theHistoryIsInOrderAndOnlyTheCurrentVersionGoesOn() {
        var oats = food("Oats", [.energy: 100])
        oats.version.createdAt = calendarDay("2026-10-01").date
        var merged = oats.version
        merged.id = "merged"
        merged.createdAt = calendarDay("2026-11-01").date
        merged.contents.nutrients = [.energy: 120]
        let eaten = [("2026-12-01", oats.version.id), ("2026-11-10", "merged")].map { day, version in
            FoodEntry(FoodPortion(version: version, amount: FoodAmount(50, .g)), day: calendarDay(day), minute: 480)
        }
        let history = FoodBook(foods: [oats.food], versions: [oats.version, merged]).history(of: oats.food.id, eaten: eaten, today: calendarDay("2026-12-25"))
        #expect(history.map(\.days) == ["Nov 1 to Nov 10", "Since Oct 1"])
        #expect(history.map(\.changes) == [["Calories 100 → 120 cal per 100 g"], []])
    }

    @Test func theLibraryLeadsWithWhatWasLastEatenAsItWasEaten() async throws {
        let old = food("Old", [.energy: 10], sizes: [FoodSize("cup", grams: 50)])
        let new = food("New", [.energy: 10])
        store.keep([new])
        store.log(old, old.portion(2), on: today.adding(days: -9), minute: 480)
        try await store.settled()
        try await Task.sleep(for: .milliseconds(2))
        store.log(kefir, on: yesterday, minute: 480)
        try await store.settled()
        #expect(try store.readBlocking(Food.library.fetch).map(\.typed) == ["1 bottle", "2 cup", try #require(new.helping()).typed])
    }

    @Test func aFixThatFreesARecipeBringsItAlongAndAnExtraCountsAsUsingIt() async throws {
        let milk = food("Milk", [.energy: 50])
        var latte = recipe("Latte", [milk.portion(100, "g")])
        store.keep([milk, latte])
        try await store.settled()
        // Counted in servings, the recipe's 100 g of it mean nothing.
        let servings = FoodEdit(milk.food.id) { $1.contents.per = FoodAmount(servings: 1) }
        #expect(try await store.impact(of: servings).scopes == [.fromNowOn])
        let stuck = try #require(try await store.save(servings, .fromNowOn).value)
        #expect(try store.readBlocking(Food.one(latte.food.id).fetch)?.amounts[.energy] == 50)
        _ = try await store.save(FoodEdit(milk.food.id) { $1.contents = FoodContents(per: FoodAmount(100, .g), nutrients: [.energy: 60]) }, .fix).value
        #expect(stuck.version.id != milk.version.id)
        #expect(try store.readBlocking(Food.one(latte.food.id).fetch)?.amounts[.energy] == 60)

        latte.version.contents.components[0].optional = .extra
        #expect(book([milk, latte]).impact(of: servings, on: []).scopes == [.fromNowOn])
    }

    /// Whatever the food and the edit, it is only offered when every amount logged goes on holding what it did, and a save
    /// that changes nothing writes nothing.
    @Test func fromNowOnMovesNoLoggedDay() throws {
        var state: UInt64 = 1
        /// The same numbers every run.
        func random(_ range: ClosedRange<Int>) -> Int {
            state = state &* 6_364_136_223_846_793_005 &+ 1_442_695_040_888_963_407
            return range.lowerBound + Int(state >> 33) % range.count
        }
        let units = ["tsp", "tbsp", "cup", "scoop", "bar"]
        var offered = 0
        for _ in 0..<300 {
            let sizes = units.filter { _ in random(0...1) == 0 }.map { unit in
                var size = FoodSize(unit, grams: Double(random(5...200)))
                size.isHidden = random(0...1) == 0
                return size
            }
            let per = [FoodAmount(100, .g), FoodAmount(Double(random(10...90)), .g), FoodAmount(servings: 1)][random(0...2)]
            let some = food("Some", id: "some", per: per, [.energy: Double(random(50...500))], sizes: random(0...1) == 0 ? sizes : sizes.reversed())
            let foods = book([some])
            let opened = FoodDraft(try #require(some.helping()))
            let same = try #require(foods.applying(opened.valid!.edit(of: "some"), .fromNowOn))
            #expect(same == (some.food, some.version))

            var draft = opened
            for _ in 0..<random(1...3) {
                switch (random(0...3), draft.sizes.indices.last.map { random(0...$0) }) {
                case (0, let index?): draft.sizes[index].weight = "\(random(5...200))"
                case (1, let index?): draft.removeSize(draft.sizes[index].id)
                case (2, _): draft.sizes.append(FoodDraft.SizeDraft(name: units[random(0...4)], weight: "\(random(5...200))"))
                default: draft.nutrients[.energy] = "\(random(50...500))"
                }
            }
            guard let edit = draft.valid?.edit(of: "some") else { continue }
            let eaten = (sizes.map(\.id) + ["g", "mL", FoodAmount.servingUnit]).map { some.portion(2, $0) }.filter { (try? foods.held($0)) != nil }
            guard foods.impact(of: edit, on: eaten.map { FoodEntry($0, day: .today, minute: 480, section: nil) }).scopes.contains(.fromNowOn) else { continue }
            offered += 1
            var after = foods
            let saved = try #require(foods.applying(edit, .fromNowOn))
            after.add(foods: [saved.food], versions: [saved.version])
            for portion in eaten { #expect(try after.held(portion).nutrients == foods.held(portion).nutrients) }
        }
        #expect(offered > 50)
    }
}
