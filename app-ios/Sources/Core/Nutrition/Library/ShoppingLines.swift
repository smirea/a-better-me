import Foundation
import GRDB

/// One line a recipe puts on a shopping list: an ingredient's short name ("Rolled oats", not the branded name) and its
/// amount as a recipe tile shows it.
struct ShoppingLine: Hashable, Identifiable, Sendable {
    let name: String
    let quantity: String

    var id: String { name.lowercased() }
}

enum ShoppingLines {
    /// ShopALotl's limit for an item's amount.
    static let maxQuantity = 40

    /// The recipe's ingredients as shopping lines, one per name since ShopALotl itself merges names that share a key.
    /// Ingredients that shorten to the same name add up where their amounts read in the same measure, and other
    /// measures are listed side by side: "17 g + 1 tbsp".
    static func lines(_ ingredients: [RecipeIngredient], shortNames: [String: String]) -> [ShoppingLine] {
        var order: [String] = []
        var amounts: [String: (name: String, servings: [Serving])] = [:]
        for ingredient in ingredients {
            let name = shortNames[FoodShortName.rowID(for: ingredient.food)] ?? FoodShortName.fallback(ingredient.food)
            let key = name.lowercased()
            if amounts[key] == nil { order.append(key) }
            var line = amounts[key] ?? (name, [])
            let measure = NutritionFormat.shortMeasure(ingredient.serving.measure)
            if let same = line.servings.firstIndex(where: { NutritionFormat.shortMeasure($0.measure) == measure }) {
                line.servings[same].quantity += ingredient.serving.quantity
            } else {
                line.servings.append(ingredient.serving)
            }
            amounts[key] = line
        }
        return order.compactMap { amounts[$0] }.map { line in
            ShoppingLine(name: line.name, quantity: quantity(line.servings.map(NutritionFormat.shortServing)))
        }
    }

    /// The amounts within ShopALotl's limit. Those that don't fit become "…", since half a number would read as the
    /// wrong amount; only a first amount's long measure name is cut.
    private static func quantity(_ amounts: [String]) -> String {
        let all = amounts.joined(separator: " + ")
        guard all.count > maxQuantity, amounts.count > 1 else { return String(all.prefix(maxQuantity)) }
        let more = " + …"
        var fitting = amounts.dropLast()
        while fitting.count > 1, fitting.joined(separator: " + ").count + more.count > maxQuantity { fitting.removeLast() }
        return fitting.joined(separator: " + ").prefix(maxQuantity - more.count) + more
    }

    /// The stored short names of the ingredients' foods, by `FoodShortName.rowID`.
    static func shortNames(_ db: Database, for ingredients: [RecipeIngredient]) throws -> [String: String] {
        let keys = Set(ingredients.map { FoodShortName.rowID(for: $0.food) })
        return Dictionary(try FoodShortName.filter(keys: keys).fetchAll(db).map { ($0.id, $0.name) }, uniquingKeysWith: { a, _ in a })
    }
}
