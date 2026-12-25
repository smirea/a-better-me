import Foundation
import Testing
@testable import Core

struct FoodDraftTests {
    @Test func aServingWithAWeightIsForItsGramsAndIsOneOfTheFoodsSizes() throws {
        var draft = FoodDraft()
        draft.name = "  Greek Yogurt "
        draft.brand = " "
        draft.sizes[0].quantity = "2"
        draft.sizes[0].name = "container"
        draft.sizes[0].weight = "170"
        draft.nutrients = [.energy: "150", .protein: "15", .fat: "", .fiber: "0,5"]

        #expect(draft.issues.isEmpty)
        let valid = try #require(draft.valid)
        #expect(valid.name == "Greek Yogurt")
        #expect(valid.brand == nil)
        #expect(valid.per == FoodAmount(170, .g))
        #expect(valid.nutrients == [.energy: 150, .protein: 15, .fiber: 0.5])
        #expect(valid.sizes == [FoodSize("container", grams: 85)])
        #expect(valid.newFood().helping()?.amounts[.energy] == 75)
    }

    @Test func aFoodPouredByTheCupHasItsSizesInMilliliters() {
        var draft = FoodDraft()
        draft.name = "Juice"
        draft.sizes[0].name = "bottle"
        draft.sizes[0].weight = "2"
        draft.sizes[0].unit = .cup
        #expect(draft.valid?.per == FoodAmount(480, .mL))
        #expect(draft.valid?.sizes == [FoodSize("bottle", milliliters: 480)])

        draft.sizes[0].unit = .lb
        #expect(draft.valid?.sizes == [FoodSize("bottle", grams: 907.18474)])
    }

    @Test func kilojoulesAreStoredAsKilocalories() {
        var draft = FoodDraft()
        draft.name = "Bar"
        draft.energyUnit = .kj
        draft.nutrients = [.energy: "4184", .protein: "10"]
        #expect(draft.valid?.nutrients == [.energy: 1000, .protein: 10])
    }

    @Test func aSavedFoodReadsBackIntoTheSameFields() throws {
        var draft = FoodDraft()
        draft.name = "Bread"
        draft.brand = "Bakery"
        draft.icon = "bread"
        draft.basis = .hundredGrams
        draft.sizes = [FoodDraft.SizeDraft(name: "slice", weight: "30")]
        draft.nutrients = [.energy: "250", .protein: "8.5"]

        let read = FoodDraft(try #require(draft.valid?.newFood().helping()))
        #expect(read.basis == .hundredGrams)
        #expect(read.name == "Bread")
        #expect(read.brand == "Bakery")
        #expect(read.icon == "bread")
        #expect(read.sizes.map { [$0.name, $0.weight] } == [["slice", "30"]])
        #expect(read.nutrients == [.energy: "250", .protein: "8.5"])
    }

    /// Fields show three decimals, so a rename once rounded the numbers and read as a change to every logged day.
    @Test func savingAFoodWithOnlyANewNameLeavesItsNumbersExactlyAsTheyWere() throws {
        let kefir = food("Kefir", per: FoodAmount(240, .mL), [.energy: 100.0 / 3, .protein: 1.23456], sizes: [FoodSize("cup", milliliters: 240), FoodSize("spoon", milliliters: 15)])
        var draft = FoodDraft(try #require(kefir.helping()))
        draft.name = "Lowfat kefir"
        let edited = try #require(book([kefir]).applying(draft.valid!.edit(of: kefir.food.id), .fromNowOn))
        #expect(edited.food.name == "Lowfat kefir")
        #expect(edited.food.sizes == kefir.food.sizes)
        #expect(edited.version == kefir.version)
    }

    @Test func aDishKeepsAddingUpItsPartsUntilItsOwnNumbersAreTyped() throws {
        let salad = recipe("Salad", [yogurt.portion(100, "g")])
        let whole = book([yogurt, salad])
        var draft = FoodDraft(try whole.helping(of: salad.food.id))
        #expect(draft.nutrients.isEmpty)
        let untouched = try #require(whole.applying(draft.valid!.edit(of: salad.food.id), .fix))
        #expect(untouched.version.contents.nutrients == nil)
        draft.nutrients = [.energy: "130"]
        let typed = try #require(whole.applying(draft.valid!.edit(of: salad.food.id), .fix))
        let after = book([yogurt, FoundFood(typed.food, typed.version)])
        #expect(try after.helping(of: salad.food.id).amounts == [.energy: 130, .protein: 10, .fat: 4, .carbs: 12, .fiber: 2])
    }

    @Test func aSizeNeedsANameAndAWeightAndTheServingWithoutOneIsTheOnlySize() {
        var draft = FoodDraft()
        draft.name = "Bar"
        #expect(draft.valid?.per == FoodAmount(servings: 1))
        let row = FoodDraft.SizeDraft(name: "half")
        draft.sizes.append(row)
        #expect(draft.issues == [.sizeWeight(row.id): "Needs a weight or volume"])
        draft.sizes[1].weight = "20"
        #expect(draft.issues == [.sizeWeight(draft.sizes[0].id): "Needed for the other sizes"])
        draft.sizes[0].weight = "40"
        #expect(draft.valid?.sizes == [FoodSize("serving", grams: 40), FoodSize("half", grams: 20)])
    }

    /// The server refuses a `per` in anything but g, mL, and servings, and the food's entries go with it.
    @Test func numbersForAnyWeightOrVolumeAreStoredForGramsOrMilliliters() {
        for unit in SizeUnit.allCases {
            var draft = FoodDraft()
            draft.name = "Bar"
            draft.sizes[0] = FoodDraft.SizeDraft(name: "bar", weight: "2", unit: unit)
            #expect(draft.valid?.per == FoodAmount(2 * unit.size, unit.isVolume ? .mL : .g))
        }
    }

    @Test func aDishWhoseNumbersAreForTwoServingsKeepsThem() throws {
        var dish = food("Pie", kind: .dish, per: FoodAmount(servings: 2), [.energy: 600])
        dish.version.contents.grams = 400
        var draft = FoodDraft(try #require(dish.helping()))
        draft.brand = "Bakery"
        let saved = try #require(book([dish]).applying(draft.valid!.edit(of: dish.food.id), .fix))
        #expect(saved.version.contents == dish.version.contents)
        #expect(saved.food.sizes.isEmpty)
    }

    @Test func aSizeKeepsItsOwnMeasureAndTheSmallestCorrectionCounts() throws {
        let soup = food("Soup", [.energy: 50], sizes: [FoodSize("bowl", grams: 200), FoodSize("cup", milliliters: 240)])
        var draft = FoodDraft(try #require(soup.helping()))
        #expect(draft.issues.isEmpty)
        draft.sizes[0].weight = "201"
        let saved = try #require(book([soup]).applying(draft.valid!.edit(of: soup.food.id), .fix))
        #expect(saved.food.sizes == [FoodSize("bowl", grams: 201), FoodSize("cup", milliliters: 240)])
    }

    /// A version has nutrients, components, or both, or the server refuses it.
    @Test func aDishWithoutItsLastPartHasNumbersOfItsOwn() throws {
        var salad = recipe("Salad", [yogurt.portion(100, "g")])
        salad.version.contents.components[0].optional = .included
        var draft = FoodDraft(try book([yogurt, salad]).helping(of: salad.food.id))
        draft.parts = []
        let saved = try #require(book([yogurt, salad]).applying(draft.valid!.edit(of: salad.food.id), .fix))
        #expect(saved.version.contents.nutrients == [:])
    }

    /// The editor shows what it is about to save, whatever was done to the parts.
    @Test func blankNutrientsAreWhatTheDraftsPartsAddUpTo() throws {
        let (dressing, chicken) = (food("Dressing", [.energy: 300, .fat: 30]), food("Chicken", [.energy: 200, .protein: 30]))
        var salad = recipe("Salad", [yogurt.portion(100, "g"), dressing.portion(50, "g")])
        salad.version.contents.components[1].optional = .included
        let foods = book([yogurt, dressing, chicken, salad])
        let opened = try foods.helping(of: salad.food.id)
        var draft = FoodDraft(opened)
        func expectSaved(_ energy: Double) throws {
            let blanks = draft.blanks(of: opened)
            #expect(blanks[.energy] == energy)
            let saved = try #require(foods.applying(draft.valid!.edit(of: salad.food.id), .fix))
            let after = book([yogurt, dressing, chicken, FoundFood(saved.food, saved.version)])
            #expect(try after.whole(saved.version.id).filter { draft.nutrients[$0.key] == nil } == blanks)
        }
        let base = try #require(yogurt.helping(FoodAmount(100, .g))?.amounts[.energy])
        try expectSaved(base + 150)
        draft.parts[0].type("100")
        try expectSaved(base + 300)
        draft.parts.append(RecipeDraft.Ingredient(try foods.helping(chicken.portion(100, "g")), optional: .included))
        try expectSaved(base + 500)
        draft.parts[0].optional = .extra
        try expectSaved(base + 200)
        draft.nutrients[.protein] = "50"
        try expectSaved(base + 200)
    }

    /// Looking at the numbers another way changes nothing: they follow, and are kept for what they were kept for. A typed
    /// one was read off a label, so it stays.
    @Test func numbersNobodyTypedFollowWhatTheyAreShownFor() throws {
        let sauce = food("Chocolate Sauce", per: FoodAmount(100, .mL), [.energy: 300, .carbs: 200.0 / 3], sizes: [FoodSize("tbsp", milliliters: 15)])
        var draft = FoodDraft(try #require(sauce.helping()))
        func saved() throws -> (food: Food, version: FoodVersion) { try #require(book([sauce]).applying(draft.valid!.edit(of: sauce.food.id), .fix)) }
        // Nobody knows what 100 g of it is.
        #expect(draft.bases == [.serving, .hundredMilliliters])
        draft.follow { $0.basis = .serving }
        #expect(draft.nutrients == [.energy: "45", .carbs: "10"])
        #expect(try saved() == (sauce.food, sauce.version))
        draft.follow { $0.basis = .hundredMilliliters }
        #expect(draft.nutrients[.energy] == "300")

        draft.follow { $0.basis = .serving }
        draft.nutrients[.energy] = "50"
        // The spoon was wrong, which says nothing about 100 mL.
        draft.follow { $0.sizes[0].weight = "20" }
        #expect(draft.nutrients == [.energy: "50", .carbs: "13.333"])
        #expect(try saved().version.contents == FoodContents(per: FoodAmount(100, .mL), nutrients: [.energy: 250, .carbs: 200.0 / 3]))
        draft.follow { $0.basis = .hundredMilliliters }
        #expect(draft.nutrients == [.energy: "50", .carbs: "66.667"])
    }

    /// Its numbers don't move, so nothing is asked and what was eaten stays.
    @Test func aPartAddedToAFoodWithItsOwnNumbersMovesNoLoggedDay() throws {
        let salad = food("Salad", kind: .dish, per: FoodAmount(servings: 1), [.energy: 400], sizes: [])
        let dressing = food("Dressing", [.energy: 300, .protein: 2])
        var draft = FoodDraft(try #require(salad.helping()))
        draft.parts = [RecipeDraft.Ingredient(try book([dressing]).helping(dressing.portion(50, "g")), optional: .included)]
        let edit = try #require(draft.valid).edit(of: salad.food.id)
        let impact = book([salad]).impact(of: edit, on: [FoodEntry(salad.portion(), day: .today, minute: 480, section: nil)])
        #expect(impact.unasked == .fix)
        let saved = try #require(book([salad]).applying(edit, .fix))
        let after = book([dressing, FoundFood(saved.food, saved.version)])
        let whole = try after.helping(of: salad.food.id)
        #expect(whole.amounts[.energy] == 400)
        #expect(whole.with(0, of: draft.parts[0].id)?.amounts[.energy] == 250)
    }
}

struct FoodDraftReadingTests {
    func label(_ name: String, per: FoodAmount = FoodAmount(312, .g), _ nutrients: NutrientAmounts) -> FoodAnswer {
        var found = food(name, kind: .product, brand: "Whole Foods Market", per: per, nutrients, sizes: per.unit == "g" ? [FoodSize("ea", grams: 312)] : [], source: .label)
        found.product = FoodProduct(id: "whole-foods-market-210843", of: found.food.id, name: name)
        found.product?.store = "Whole Foods Market"
        return FoodAnswer(found)
    }

    @Test func aReadFillsTheServingAndNutrientsAndKeepsTheBarcode() {
        var opened = FoodDraft()
        opened.barcode = "210843007991"
        let read = opened.reading(label("Chicken Tikka", [.energy: 600, .protein: 33, .fat: 26]))
        var draft = opened
        draft.merge(read, over: opened)
        #expect(draft.barcode == "210843007991")
        #expect(draft.store == "Whole Foods Market")
        #expect(draft.sizes.map(\.title) == ["1 ea"])
        #expect(draft.nutrients == [.energy: "600", .protein: "33", .fat: "26"])
        #expect(draft.valid?.per == FoodAmount(312, .g))
    }

    @Test func aLaterReadKeepsWhatTheOwnerChangedSinceTheLastOne() {
        let opened = FoodDraft()
        let first = opened.reading(label("Tikka", [.energy: 600, .protein: 33, .fat: 26]))
        var draft = opened
        draft.merge(first, over: opened)
        draft.name = "Tikka Bowl"
        draft.nutrients[.energy] = "610"

        let second = first.reading(label("Chicken Tikka", [.energy: 600, .protein: 33, .fat: 26, .fiber: 2]))
        draft.merge(second, over: first)
        #expect(draft.name == "Tikka Bowl")
        #expect(draft.brand == "Whole Foods Market")
        #expect(draft.nutrients == [.energy: "610", .protein: "33", .fat: "26", .fiber: "2"])

        draft.sizes[0].name = "bowl"
        draft.merge(second.reading(label("Tikka", per: FoodAmount(100, .g), [.energy: 1])), over: second)
        #expect(draft.sizes[0].name == "bowl")
        #expect(draft.basis == .serving)
    }

    @Test func aLabelsNumbersFollowWhatTheOwnerChoseAndTypedOnesStay() {
        let opened = FoodDraft()
        var draft = opened
        draft.basis = .hundredGrams
        draft.nutrients[.fat] = "9"
        draft.merge(opened.reading(label("Tikka", per: FoodAmount(50, .g), [.energy: 120, .fat: 4])), over: opened)
        #expect(draft.basis == .hundredGrams)
        #expect(draft.nutrients == [.energy: "240", .fat: "9"])
    }

    @Test func aPartReadFromTheLabelIsSavedWithTheFoodWhoseNumbersStayWhatWasPrinted() throws {
        let dressing = food("Dressing", id: "usda-1", [.energy: 400])
        var kit = food("Kit", kind: .product, [.energy: 150], source: .label)
        kit.version.contents.components = [FoodComponent(id: "dressing", dressing.portion(20, "g"), optional: .included)]
        kit.parts = [FoundPart(id: "dressing", food: dressing.food, version: dressing.version)]
        let made = try #require(FoodDraft().reading(FoodAnswer(kit)).valid?.newFood())
        #expect(made.parts.map(\.food.id) == ["usda-1"])
        #expect(made.helping(FoodAmount(100, .g))?.amounts[.energy] == 150)
        #expect(made.helping(FoodAmount(100, .g))?.with(0, of: "dressing")?.amounts[.energy] == 87.5)
    }
}

struct FoodDraftEnergyAndBarcodeTests {
    @Test func energySwitchedToKilojoulesDuringAReadKeepsItsUnitAndTheReadFollows() {
        let opened = FoodDraft()
        var draft = opened
        draft.energyUnit = .kj
        draft.merge(opened.reading(FoodAnswer(food("Tikka", per: FoodAmount(servings: 1), [.energy: 600, .protein: 33]))), over: opened)
        #expect(draft.energyUnit == .kj)
        #expect(draft.nutrients[.energy] == "2510.4")
        #expect(draft.nutrients[.protein] == "33")
    }

    @Test func aTypedBarcodeIsThePackageAndAStoreLabelItsItemCode() throws {
        var draft = FoodDraft()
        draft.name = "Tikka"
        draft.nutrients = [.energy: "600"]
        draft.barcode = "0894700010137"
        #expect(draft.valid?.newFood().food.id == "gtin-00894700010137")
        #expect(draft.valid?.newFood().product?.id == "00894700010137")
        draft.barcode = "210843007991"
        draft.store = "Whole Foods Market"
        #expect(draft.valid?.newFood().product?.id == "whole-foods-market-210843")
        #expect(draft.valid?.newFood().food.id.hasPrefix("gtin") == false)
    }

    /// A saved form draft restores only over the form it was saved from (`persistDraft`), so reopening has to rebuild it.
    @Test func reopeningAFoodOrRecipeBuildsTheSameDraft() {
        let spoon = food("Yogurt", yogurt.version.contents.nutrients, sizes: yogurt.food.sizes + [FoodSize("spoon", grams: 20)])
        #expect(FoodDraft(spoon.helping()!) == FoodDraft(spoon.helping()!))

        var bowl = recipe("Bowl", servings: 2, [yogurt.portion()])
        bowl.food.steps = ["Mix", "Chill"]
        let helping = try! book([yogurt, bowl]).helping(of: bowl.food.id)
        #expect(RecipeDraft(helping) == RecipeDraft(helping))
        // The logged food's icon landing meanwhile is no edit, and the saved draft reads the same after a relaunch.
        let saved = try! JSONDecoder().decode(RecipeDraft.self, from: JSONEncoder().encode(RecipeDraft(helping)))
        #expect(saved == RecipeDraft(helping))
        #expect(saved.preview?.amounts == helping.amounts)
    }
}
