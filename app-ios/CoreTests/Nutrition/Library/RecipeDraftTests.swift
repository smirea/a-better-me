import Foundation
import Testing
@testable import Core

/// 100 kcal, 2 g protein, and 20 g carbs per 100 g; a large one is 150 g.
private let banana = food("Banana", [.energy: 100, .protein: 2, .carbs: 20], sizes: [FoodSize("large", grams: 150)])

struct RecipeDraftTests {
    @Test func aRecipeDividesIntoServingsAndGramsOfItsCookedWeight() throws {
        let powder = food("Powder", per: FoodAmount(servings: 1), [.energy: 50, .fat: 5])
        let bread = recipe("Banana Bread", servings: 2, grams: 128, [banana.portion(), powder.portion()])
        let book = book([banana, powder, bread])
        let serving = try book.helping(of: bread.food.id)
        #expect(serving.amounts == [.energy: 100, .protein: 1.5, .carbs: 15, .fat: 2.5])
        #expect(serving.grams == 64)
        #expect(serving.at(FoodAmount(1, .g))?.amounts == [.energy: 1.5625, .protein: 0.0234375, .carbs: 0.234375, .fat: 0.0390625])
    }

    @Test func prepareShowsTheIngredientsForTheServingsCooked() throws {
        let bread = recipe("Banana Bread", servings: 2, [banana.portion(1.5)])
        let cooked = try book([banana, bread]).helping(of: bread.food.id, FoodAmount(servings: 3))
        #expect(cooked.lines.map { $0.helping.typed } == ["2.25 large"])
    }

    @Test func aBlankTotalWeightFollowsTheIngredients() throws {
        var draft = RecipeDraft()
        draft.name = "Bread"
        draft.servings = "2"
        draft.ingredients = [.init(try #require(banana.helping()))]
        #expect(draft.cookedGrams == 150)
        #expect(draft.preview?.grams == 75)

        #expect(draft.valid?.grams == 150)
        draft.totalWeight = "120"
        #expect(draft.valid?.grams == 120)
        for (typed, shown) in [("", ""), ("150", ""), ("120", "120")] {
            draft.totalWeight = typed
            let saved = try #require(draft.valid).newFood()
            #expect(RecipeDraft(try book([banana, saved]).helping(of: saved.food.id)).totalWeight == shown)
        }
    }

    @Test func savingARecipeNobodyChangedChangesNothing() throws {
        let third = recipe("Bread", servings: 3, grams: 1000.0 / 3, [banana.portion(1.0 / 3), yogurt.portion(100.0 / 7, "g")])
        let book = book([banana, yogurt, third])
        let draft = RecipeDraft(try book.helping(of: third.food.id))
        #expect(book.applying(try #require(draft.valid).edit(of: third.food.id), .fromNowOn)?.version == third.version)
    }

    @Test func aGuessedAmountIsOneUntilSomebodyGivesTheAmount() throws {
        var kit = recipe("Kit", servings: 1, [banana.portion(20, "g")])
        kit.version.contents.components[0].isEstimated = true
        let kept = RecipeDraft(try book([banana, kit]).helping(of: kit.food.id))
        func isGuess(_ change: (inout RecipeDraft.Ingredient) -> Void) -> Bool? {
            var draft = kept
            change(&draft.ingredients[0])
            return draft.valid?.components[0].isEstimated
        }
        #expect(isGuess { $0.place(in: UUID(), grouped: false) } == true)
        #expect(isGuess { $0.type("25") } == false)
        #expect(isGuess { $0.switchUnit(to: "oz") } == false)
        #expect(isGuess { $0.replace(with: yogurt.helping()!) } == false)
    }
}

struct LibraryFilterTests {
    private func made(_ name: String, brand: String? = nil, created: TimeInterval) -> Helping {
        var found = food(name, kind: .product, brand: brand, per: FoodAmount(servings: 1), [:])
        found.food.createdAt = Date(timeIntervalSince1970: created)
        found.food.updatedAt = Date(timeIntervalSince1970: 1000 - created)
        found.version.updatedAt = found.food.createdAt
        return found.helping()!
    }

    @Test func everyWordOfTheQueryMatchesTheNameOrBrandAndTheSortOrders() {
        let foods = [made("Greek Yogurt", brand: "Fage", created: 1), made("apple", created: 3), made("Égg Whites", created: 2)]
        func names(_ query: String, _ sort: LibrarySort = .aToZ) -> [String] { LibraryFilter.foods(foods, matching: query, sort: sort).map(\.food.name) }
        #expect(names("") == ["apple", "Égg Whites", "Greek Yogurt"])
        #expect(names("", .zToA) == ["Greek Yogurt", "Égg Whites", "apple"])
        #expect(names("", .created) == ["apple", "Égg Whites", "Greek Yogurt"])
        #expect(names("", .modified) == ["Greek Yogurt", "Égg Whites", "apple"])
        #expect(names("yog fage") == ["Greek Yogurt"])
        #expect(names("egg") == ["Égg Whites"])
        #expect(names("yogurt apple").isEmpty)
    }

    @Test func aListedRecipeShowsWhatItsServingWeighs() throws {
        for (servings, energy, text) in [(4.0, 300.0, "1 serving (365 g)"), (1, 1200, "1 serving (1,460 g)")] {
            let sauce = recipe("Pasta sauce", servings: servings, grams: 1460, [banana.portion(8)])
            let serving = try book([banana, sauce]).helping(of: sauce.food.id)
            #expect(serving.amounts[.energy] == energy)
            #expect(serving.amountText == text)
        }
        #expect(try #require(banana.helping()).amountText == "1 large")
    }
}
