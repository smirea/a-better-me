import Foundation

/// One line a recipe puts on a shopping list: an ingredient's short name ("Rolled oats", not the branded name) and its
/// amount as every screen shows it (`AmountText`).
struct ShoppingLine: Hashable, Identifiable, Sendable {
    let name: String
    let quantity: String

    var id: String { name.lowercased() }
}

enum ShoppingLines {
    /// ShopALotl's limit for an item's amount.
    static let maxQuantity = 40

    /// The ingredients as shopping lines, one per name since ShopALotl itself merges names that share a key. Amounts of
    /// one name add up where their unit is the same: one of a food's own sizes only with the same food's, so a 12 oz and a
    /// 4 lb package stay apart. Other units are listed side by side: "17 g + 1 tbsp".
    static func lines(_ ingredients: [Helping]) -> [ShoppingLine] {
        struct Amount {
            let food: String?
            let unit: String
            let name: String
            var quantity: Double
        }
        var order: [String] = []
        var lines: [String: (name: String, amounts: [Amount])] = [:]
        for ingredient in ingredients {
            let name = ingredient.food.shortLabel
            let key = name.lowercased()
            if lines[key] == nil { order.append(key) }
            var line = lines[key] ?? (name, [])
            let amount = ingredient.amount
            let food = amount.isWeighed ? nil : ingredient.food.id
            if let same = line.amounts.firstIndex(where: { $0.unit == amount.unit && $0.food == food }) {
                line.amounts[same].quantity += amount.quantity
            } else {
                line.amounts.append(Amount(food: food, unit: amount.unit, name: ingredient.unitName, quantity: amount.quantity))
            }
            lines[key] = line
        }
        return order.compactMap { lines[$0] }.map { line in
            ShoppingLine(name: line.name, quantity: quantity(line.amounts.map { AmountText.text($0.quantity, $0.name) }))
        }
    }

    /// The amounts within ShopALotl's limit. Those that don't fit become "…", since half a number would read as the
    /// wrong amount; only a first amount's long unit is cut.
    private static func quantity(_ amounts: [String]) -> String {
        let all = amounts.joined(separator: " + ")
        guard all.count > maxQuantity, amounts.count > 1 else { return String(all.prefix(maxQuantity)) }
        let more = " + …"
        var fitting = amounts.dropLast()
        while fitting.count > 1, fitting.joined(separator: " + ").count + more.count > maxQuantity { fitting.removeLast() }
        return fitting.joined(separator: " + ").prefix(maxQuantity - more.count) + more
    }
}
