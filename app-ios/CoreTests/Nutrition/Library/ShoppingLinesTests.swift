@testable import Core
import Testing

struct ShoppingLinesTests {
    private func ingredient(_ name: String, _ quantity: Double, _ measure: String, servings: Double = 1) -> RecipeIngredient {
        let measure = Measure(name: measure, quantity: 1, servings: servings)
        let food = FoodSnapshot(source: .custom, name: name, nutrition: FoodNutrition(nutrients: NutrientAmounts(), measures: [measure]))
        return RecipeIngredient(FoodPortion(food, serving: Serving(measure: measure, quantity: quantity)))
    }

    @Test("A shopping line carries the recipe's whole amount of a food it lists more than once")
    func repeatedIngredient() {
        let lines = ShoppingLines.lines([
            ingredient("Olive oil", 10, "g"), ingredient("Broccoli", 1, "bunch"), ingredient("Olive oil", 7, "g"), ingredient("Olive oil", 1, "tbsp"),
        ], shortNames: [:])
        #expect(lines == [ShoppingLine(name: "Olive oil", quantity: "17 g + 1 tbsp"), ShoppingLine(name: "Broccoli", quantity: "1 bunch")])
    }

    @Test("Grams add up before rounding, whatever weight each food's nutrition is given for")
    func gramsOfDifferentFoods() {
        let lines = ShoppingLines.lines([ingredient("Oats", 10.5, "g", servings: 0.01), ingredient("Oats", 10.5, "g", servings: 1)], shortNames: [:])
        #expect(lines.map(\.quantity) == ["21 g"])
    }

    @Test("An amount too long for ShopALotl never shows part of a number: whole amounts, then a sign there is more")
    func longAmounts() {
        let lines = ShoppingLines.lines([ingredient("Cocoa", 1, "tablespoon Ghirardelli label 2011"), ingredient("Cocoa", 120, "g")], shortNames: [:])
        #expect(lines.map(\.quantity) == ["1 tablespoon Ghirardelli label 2011 + …"])
        let long = ShoppingLines.lines([ingredient("Cocoa", 1, String(repeating: "x", count: 60)), ingredient("Cocoa", 120, "g")], shortNames: [:])
        #expect(long.map(\.quantity) == ["1 " + String(repeating: "x", count: 34) + " + …"])
    }

    @Test("Packages of different sizes are not added up as one package")
    func packageSizes() {
        let lines = ShoppingLines.lines([ingredient("Squash", 0.5, "package (12 oz)"), ingredient("Squash", 0.5, "package (4 lb)")], shortNames: [:])
        #expect(lines.map(\.quantity) == ["0.5 package + 0.5 package"])
    }
}
