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
        get throws {
            var foods = try book([yogurt, honey])
            foods.add(foods: [Food](), versions: [FoodVersion](), products: [small, same, tub])
            return foods
        }
    }

    func eaten(_ amount: FoodAmount, _ changes: [FoodChange] = []) -> FoodPortion {
        FoodPortion(version: yogurt.version.id, product: small.id, amount: amount, changes: changes)
    }

    @Test func aContainerCarriesOverOnlyToAPackageThatWeighsTheSame() throws {
        let container = eaten(FoodAmount(1, FoodAmount.containerUnit))
        #expect(try foods.now(container)?.grams == 150)
        #expect(try foods.now(container, in: same.id)?.amount == container.amount)
        let next = try foods.now(container, in: tub.id)
        #expect(next?.amount == FoodAmount(1, "cup"))
        #expect(next?.portion.product == tub.id)
        #expect(try foods.now(eaten(FoodAmount(200, .g)), in: tub.id)?.amount == FoodAmount(200, .g))
    }

    @Test func aDeletedSizeIsNotOfferedAgain() throws {
        var (foods, food) = (try foods, yogurt.food)
        food.sizes = [FoodSize("cup", grams: 170), FoodSize("bowl", grams: 300, isHidden: true)]
        foods.add(foods: [food], versions: [])
        #expect(try foods.helping(eaten(FoodAmount(1, "bowl"))).grams == 300)
        #expect(foods.now(eaten(FoodAmount(1, "bowl")))?.amount == FoodAmount(1, "cup"))
    }

    @Test func oneChangeWhosePackageIsGoneTakesNothingElseWithIt() throws {
        let kept = FoodChange.amount(id: "honey", FoodAmount(10, .g), version: honey.version.id)
        let gone = FoodChange.amount(id: "more", FoodAmount(1, FoodAmount.containerUnit), version: yogurt.version.id, product: "00000000000009")
        let next = try foods.now(eaten(FoodAmount(350, .g), [gone, kept]))
        #expect(next?.amount == FoodAmount(350, .g))
        #expect(next?.portion.changes == [kept])
    }
}
