import Foundation
import Testing
@testable import Core

struct FoodDraftTests {
    @Test func aServingWithAWeightIsForItsGramsAndIsOneOfTheFoodsSizes() throws {
        var draft = FoodDraft()
        draft.name = "  Greek Yogurt "
        draft.brand = " "
        draft.servingWeight = "170"
        draft.servingQuantity = "2"
        draft.servingName = "container"
        draft.nutrients = [.energy: "150", .protein: "15", .fat: "", .fiber: "0,5"]

        #expect(draft.issues.isEmpty)
        #expect(draft.basisLabel == "2 container (170 g)")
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
        draft.servingWeight = "2"
        draft.servingWeightUnit = .cup
        draft.servingName = "bottle"
        #expect(draft.valid?.per == FoodAmount(2, .cup))
        #expect(draft.valid?.sizes == [FoodSize("bottle", milliliters: 473.176473)])
        #expect(draft.sizeUnit == .mL)

        draft.servingWeightUnit = .lb
        #expect(draft.valid?.sizes == [FoodSize("bottle", grams: 907.18474)])
        #expect(draft.sizeUnit == .g)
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
        let kefir = food("Kefir", per: FoodAmount(236.5882365, .mL), [.energy: 100.0 / 3, .protein: 1.23456], sizes: [FoodSize("cup", milliliters: 236.5882365), FoodSize("spoon", milliliters: 14.78676478125)])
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

    @Test("Duplicating a food leaves its barcode on the original, so a scan finds one food")
    func duplicateDropsTheBarcode() {
        var draft = FoodDraft()
        draft.name = "Yogurt"
        draft.barcode = "012345678905"
        #expect(draft.duplicate().barcode.isEmpty)
        #expect(draft.barcode == "012345678905")
    }
}

struct FoodDraftReadingTests {
    let panel = FoodLabel(
        name: "Chicken Tikka", brand: "Whole Foods Market", store: "Whole Foods Market", per: FoodAmount(312, .g),
        nutrients: [.energy: 600, .protein: 33, .fat: 26], sizes: [FoodSize("ea", grams: 312)]
    )

    @Test func aReadFillsTheServingAndNutrientsAndKeepsTheBarcode() {
        var opened = FoodDraft()
        opened.barcode = "210843"
        let read = opened.reading(panel)
        var draft = opened
        draft.merge(read, over: opened)
        #expect(draft.barcode == "210843")
        #expect(draft.store == "Whole Foods Market")
        #expect(draft.basisLabel == "1 ea (312 g)")
        #expect(draft.nutrients == [.energy: "600", .protein: "33", .fat: "26"])
        #expect(draft.valid?.per == FoodAmount(312, .g))
    }

    @Test func aLaterReadKeepsWhatTheOwnerChangedSinceTheLastOne() {
        let opened = FoodDraft()
        let first = opened.reading(FoodLabel(name: "Tikka", per: panel.per, nutrients: panel.nutrients, sizes: panel.sizes))
        var draft = opened
        draft.merge(first, over: opened)
        draft.name = "Tikka Bowl"
        draft.nutrients[.energy] = "610"

        var more = panel
        more.nutrients?[.fiber] = 2
        let second = first.reading(more)
        draft.merge(second, over: first)
        #expect(draft.name == "Tikka Bowl")
        #expect(draft.brand == "Whole Foods Market")
        #expect(draft.nutrients == [.energy: "610", .protein: "33", .fat: "26", .fiber: "2"])

        draft.servingName = "bowl"
        draft.merge(second.reading(FoodLabel(per: FoodAmount(100, .g), nutrients: [.energy: 1])), over: second)
        #expect(draft.servingName == "bowl")
        #expect(draft.basis == .serving)
    }
}

struct FoodDraftEnergyAndBarcodeTests {
    @Test func energySwitchedToKilojoulesDuringAReadKeepsItsUnitAndAmount() {
        let opened = FoodDraft()
        var draft = opened
        draft.energyUnit = .kj
        draft.merge(opened.reading(FoodLabel(per: FoodAmount(servings: 1), nutrients: [.energy: 600, .protein: 33])), over: opened)
        #expect(draft.energyUnit == .kj)
        #expect(draft.nutrients[.energy] == nil)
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
