import Foundation
import Testing
@testable import Core

/// The bundled SR Legacy file itself: what the owner sees first for the foods logged most, and the nutrients and
/// sizes a USDA row decodes to.
struct USDACatalogTests {
    let catalog = USDACatalog.bundled

    func top(_ query: String, _ count: Int = 1) throws -> [String] {
        let ids = catalog.search(FoodText.terms(query), limit: count).map(\.fdcID)
        let foods = try catalog.foods(ids)
        return ids.compactMap { foods[$0]?.food.name }
    }

    @Test(arguments: [
        ("egg", "Egg"), ("eggs", "Egg"), ("oats", "Rolled oats, dry"), ("evoo", "Olive oil"), ("scallion", "Green onion"),
        ("salt", "Salt"), ("peas", "Green peas, cooked"), ("banana", "Banana"),
        ("soy milk", "Soy milk, unsweetened"), ("milk chocolate", "Milk chocolate"),
        ("frozen cut green beans", "Green beans, frozen"), ("raw green beans", "Green beans, raw"),
        ("frozen cauliflower florets", "Cauliflower, frozen"), ("frozen peas", "Green peas, frozen"),
        ("frozen peas and carrots", "Peas and carrots, frozen"), ("frozen corn", "Sweet corn, frozen"),
    ])
    func whatAPersonTypesFindsThePlainFoodFirst(query: String, food: String) throws {
        #expect(try top(query) == [food])
    }

    @Test func theSameFoodCookedAndRawOrDryListsSideBySide() throws {
        #expect(try top("rice", 2) == ["White rice, cooked", "White rice, dry"])
        #expect(try top("chicken breast", 2) == ["Chicken breast, skinless, cooked", "Chicken breast, skinless, raw"])
    }

    @Test func rowsOnlyALabTellsApartShowOnce() throws {
        #expect(try top("eggplant boiled", 20) == ["Eggplant, cooked"])
        #expect(try catalog.id(described: "Eggplant, cooked, boiled, drained, with salt") == 169229)
    }

    @Test func aRowIsTheFoodPerHundredGramsWithItsHouseholdSizesInGrams() throws {
        let banana = try #require(try catalog.foods([173944])[173944])
        #expect(banana.food.id == "usda-173944")
        #expect(banana.version.id == "usda-173944-v1")
        #expect(banana.food.name == "Banana")
        #expect(banana.version.contents.per == FoodAmount(100, .g))
        let nutrients = try #require(banana.version.contents.nutrients)
        #expect([nutrients[.energy], nutrients[.protein], nutrients[.fat], nutrients[.carbs], nutrients[.fiber]] == [89, 1.09, 0.33, 22.84, 2.6])
        #expect([nutrients["306"], nutrients["401"], nutrients["255"], nutrients["901"], nutrients["902"]] == [358, 8.7, 74.91, 0.027, 0.046])
        #expect(nutrients.allSatisfy { NutrientRegistry.nutrient($0.key) != nil })
        let first = try #require(banana.helping())
        #expect(first.grams == 118)
        #expect(first.unitName == "medium")
        #expect(abs((first.amounts[.energy] ?? 0) - 89 * 1.18) < 1e-9)
    }
}
