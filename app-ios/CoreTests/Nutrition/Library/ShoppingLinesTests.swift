@testable import Core
import Testing

struct ShoppingLinesTests {
    private func ingredient(_ name: String, _ quantity: Double, _ measure: String) -> RecipeIngredient {
        let measure = Measure(name: measure, quantity: 1, servings: 1)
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
}
