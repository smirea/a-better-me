import Foundation
import Testing
@testable import Core

/// What logging a food again starts from.
struct FoodAgainTests {
    let yogurt = food("Greek Yogurt", kind: .product, per: FoodAmount(170, .g), [.energy: 100], sizes: [FoodSize("cup", grams: 170)])
    let honey = food("Honey", [.energy: 300])
    let small: FoodProduct
    let same: FoodProduct
    let tub: FoodProduct

    init() {
        let food = yogurt.food.id
        func package(_ id: String, _ grams: Double) -> FoodProduct {
            var product = FoodProduct(id: id, of: food, name: "Yogurt")
            product.grams = grams
            return product
        }
        (small, same, tub) = (package("00000000000001", 150), package("00000000000002", 150), package("00000000000003", 907))
    }

    var foods: FoodBook {
        var foods = book([yogurt, honey])
        foods.add(foods: [Food](), versions: [FoodVersion](), products: [small, same, tub])
        return foods
    }

    func eaten(_ amount: FoodAmount, _ changes: [FoodChange] = []) -> FoodPortion {
        FoodPortion(version: yogurt.version.id, product: small.id, amount: amount, changes: changes)
    }

    /// "1 container" after a 150 g cup is 150 g of the tub, and what was added to it is what it was.
    @Test func aContainerIsOfferedOfAnotherPackageAsTheWeightThatWasEaten() {
        let container = eaten(FoodAmount(1, FoodAmount.containerUnit))
        #expect(foods.now(container)?.amount == container.amount)
        #expect(foods.now(container, in: same.id)?.amount == container.amount)
        let next = foods.now(container, in: tub.id)
        #expect(next?.amount == FoodAmount(150, .g))
        #expect(next?.portion.product == tub.id)

        let sweet = [FoodChange.amount(id: "honey", FoodAmount(30, .g), version: honey.version.id)]
        let sweetened = foods.now(eaten(container.amount, sweet), in: tub.id)
        #expect(sweetened?.amount == FoodAmount(180, .g))
        #expect(sweetened?.portion.changes == sweet)
    }

    /// Another food's numbers would be logged under this one's name. What was eaten names its version, and stays.
    @Test func aFoodWhoseCurrentVersionIsAnotherFoodsHasNone() throws {
        let toast = recipe("Toast", [honey.portion(20, "g")])
        var foods = foods
        foods.add(toast)
        var broken = honey.food
        broken.versionID = yogurt.version.id
        foods.add(foods: [broken], versions: [])
        let eaten = honey.portion(20, "g")
        #expect(foods.now(eaten) == nil)
        #expect(throws: FoodError.self) { try foods.helping(of: broken.id) }
        #expect(try foods.helping(eaten).amounts[.energy] == 60)
        #expect(foods.carried().versions.isEmpty)
        // In something else it is as it was eaten, not gone.
        let sweet = [FoodChange.amount(id: "honey", FoodAmount(30, .g), version: honey.version.id)]
        #expect(foods.now(FoodPortion(version: yogurt.version.id, amount: FoodAmount(200, .g), changes: sweet))?.portion.changes == sweet)
    }

    /// Of a drink whose density is known, both would do.
    @Test func aDrinkIsOfferedOfAnotherPackageInMilliliters() {
        for per in [FoodAmount(240, .mL), FoodAmount(100, .g)] {
            let milk = food("Milk", kind: .product, per: per, [.energy: 100], sizes: [FoodSize("cup", grams: 247.2)])
            var (bottle, carton) = (FoodProduct(id: "00000000000004", of: milk.food.id, name: "Milk"), FoodProduct(id: "00000000000005", of: milk.food.id, name: "Milk"))
            (bottle.milliliters, carton.milliliters) = (236, 1890)
            var foods = book([milk])
            foods.add(foods: [Food](), versions: [FoodVersion](), products: [bottle, carton])
            #expect(foods.now(FoodPortion(version: milk.version.id, product: bottle.id, amount: FoodAmount(1, FoodAmount.containerUnit)), in: carton.id)?.amount == FoodAmount(236, .mL))
        }
    }

    @Test func aPackageThatIsAnotherFoodsNowIsLeftOutAndItsContainerIsAWeight() {
        var foods = foods
        var moved = small
        moved.foodID = honey.food.id
        foods.add(foods: [Food](), versions: [FoodVersion](), products: [moved])
        #expect(foods.now(eaten(FoodAmount(1, FoodAmount.containerUnit)))?.portion == FoodPortion(version: yogurt.version.id, amount: FoodAmount(150, .g)))
    }

    @Test func aSizeThatMeansSomethingElseNowIsTheWeightThatWasEaten() {
        let whey = food("Whey", [.energy: 400], sizes: [FoodSize("scoop", grams: 45)])
        var merged = whey.version
        merged.id = "merged"
        merged.contents.sizes = [FoodSize("scoop", grams: 30)]
        var foods = book([whey])
        foods.add(foods: [Food](), versions: [merged])
        #expect(foods.now(FoodPortion(version: "merged", amount: FoodAmount(2, "scoop")))?.amount == FoodAmount(60, .g))
        foods.add(honey)
        let shake = FoodPortion(version: honey.version.id, amount: FoodAmount(200, .g), changes: [.amount(id: "whey", FoodAmount(2, "scoop"), version: "merged")])
        #expect(foods.now(shake)?.portion.changes == [.amount(id: "whey", FoodAmount(60, .g), version: whey.version.id)])

        var salad = food("Salad", [.energy: 80], sizes: [FoodSize("bowl", grams: 300), FoodSize("side", grams: 120)])
        salad.food.sizes[1].isHidden = true
        #expect(book([salad]).now(salad.portion(1, "side"))?.amount == FoodAmount(120, .g))
    }

    @Test func aCorrectedSizeAndARecipesServingKeepTheirWord() {
        var whey = food("Whey", [.energy: 400], sizes: [FoodSize("scoop", grams: 30), FoodSize(id: "scoop-2", "scoop", grams: 32)])
        whey.food.sizes[0].isHidden = true
        #expect(book([whey]).now(whey.portion(1, "scoop"))?.amount == FoodAmount(1, "scoop-2"))
        // Also where one was measured into something made with it.
        let shake = recipe("Shake", [whey.portion(1, "scoop-2"), honey.portion(10, "g")])
        var double = shake.portion()
        double.changes = [.amount(id: "line-0", FoodAmount(2, "scoop"))]
        #expect(book([whey, honey, shake]).now(double)?.portion.changes == [.amount(id: "line-0", FoodAmount(2, "scoop-2"))])

        var stew = recipe("Stew", grams: 400, [honey.portion(100, "g")])
        var edited = stew.version
        edited.id = "edited"
        edited.contents.grams = 500
        stew.food.versionID = edited.id
        var foods = book([honey])
        foods.add(foods: [stew.food], versions: [stew.version, edited])
        #expect(foods.now(stew.portion())?.amount == FoodAmount(servings: 1))
    }

    @Test func anAmountThatNeverHadAWeightStartsOnTheFirstSizeWithOnlyWhatWasAShare() {
        var soup = food("Soup", per: FoodAmount(servings: 1), [.energy: 200])
        soup.version.contents.components = [FoodComponent(id: "cream", honey.portion(10, "g"), optional: .included)]
        var weighed = soup.version
        weighed.id = "weighed"
        weighed.contents.per = FoodAmount(100, .g)
        soup.food.versionID = weighed.id
        soup.food.sizes = [FoodSize("bowl", grams: 400)]
        var foods = book([honey])
        foods.add(foods: [soup.food], versions: [soup.version, weighed])
        let plain = FoodChange.part(id: "cream", 0)
        var last = FoodPortion(version: soup.version.id, amount: FoodAmount(servings: 2), changes: [plain])
        last.changes.append(.amount(id: "honey", FoodAmount(10, .g), version: honey.version.id))
        #expect(foods.now(last)?.portion == FoodPortion(version: "weighed", amount: FoodAmount(1, "bowl"), changes: [plain]))
    }

    @Test func oneChangeWhosePackageIsGoneTakesNothingElseWithIt() {
        let kept = FoodChange.amount(id: "honey", FoodAmount(10, .g), version: honey.version.id)
        let gone = FoodChange.amount(id: "more", FoodAmount(1, FoodAmount.containerUnit), version: yogurt.version.id, product: "00000000000009")
        let next = foods.now(eaten(FoodAmount(350, .g), [gone, kept]))
        #expect(next?.amount == FoodAmount(350, .g))
        #expect(next?.portion.changes == [kept])
    }
}
