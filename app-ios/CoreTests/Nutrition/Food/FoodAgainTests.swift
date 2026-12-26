import Foundation
import Testing
@testable import Core

/// `shared/food/again-cases.json`, whose answers the server's `now` and `editedSizes` give as well.
private struct Cases: Decodable {
    struct Now: Decodable {
        let name: String
        let portion: FoodPortion
        let now: FoodPortion?
    }

    struct Sizes: Decodable {
        let name: String
        let from, asked, sizes: [FoodSize]
        let fromNowOn: Bool
    }

    let now: [Now]
    let sizes: [Sizes]
}

/// What logging a food again starts from.
struct FoodAgainTests {
    @Test func aPackageCanSupplyItsOwnServingWithoutReplacingAnEverydayUnit() throws {
        func start(_ size: FoodSize, label: Double) throws -> FoodAmount {
            var item = food("Yogurt", [.energy: 59], sizes: [size])
            var package = FoodProduct(id: "00041220965793", of: item.food.id, name: "Yogurt")
            package.label = .init(per: FoodAmount(label, .g), nutrients: [.energy: 90])
            item.product = package
            return try book([item]).helping(of: item.food.id, product: package.id).amount
        }

        let serving = FoodSize("serving", grams: 170)
        #expect(try start(serving, label: 150) == FoodAmount(150, .g))
        #expect(try start(serving, label: 170) == FoodAmount(servings: 1))
        #expect(try start(serving, label: 100) == FoodAmount(servings: 1))
        #expect(try start(FoodSize("tbsp", grams: 16), label: 33) == FoodAmount(1, "tbsp"))
    }

    @Test func aPortionMeansNowWhatTheServerSaysItDoes() throws {
        let book = try sharedFood("again-cases.json", as: SharedFoods.self).book
        for one in try sharedFood("again-cases.json", as: Cases.self).now {
            let again = book.again(one.portion).flatMap { $0.isMeasured ? $0.portion : nil }
            #expect(again == one.now, "\(one.name)")
        }
    }

    @Test func editedSizesAreTheServersForTheSameEdit() throws {
        for one in try sharedFood("again-cases.json", as: Cases.self).sizes {
            #expect(FoodSize.settled(one.asked, from: one.from, fixing: !one.fromNowOn) == one.sizes, "\(one.name)")
        }
    }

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
        #expect(throws: FoodError.self) { try foods.helping(of: broken.id) }
        #expect(try foods.helping(honey.portion(20, "g")).amounts[.energy] == 60)
        #expect(foods.carried().versions.isEmpty)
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
}
