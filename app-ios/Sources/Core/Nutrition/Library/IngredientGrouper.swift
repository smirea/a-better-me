import Foundation

/// Sorts a recipe's ingredients into the few groups a cook preps them in, chosen for the dish. Asks once.
protocol IngredientGroupModel: Sendable {
    /// False while the device can't run it: not eligible, Apple Intelligence off, or the model still downloading.
    var isAvailable: Bool { get }
    /// The groups in prep order, each with the 1-based numbers of its ingredients in `ingredients`.
    func groups(dish: String, ingredients: [String], existing: [String]) async throws -> [(name: String, numbers: [Int])]
}

/// The recipe editor's group toggle. The on-device model picks groups for the dish (a cake's Wet and Dry, a chilli's
/// Produce and Protein); without it, or when it fails or leaves an ingredient out, a keyword match places each one in
/// Produce, Protein, Wet, Dry, Spices, or Other. Either way Spices is one group by that name, listed largest first.
enum IngredientGrouper {
    struct Group: Equatable, Sendable {
        var name: String
        var ids: [UUID]
    }

    static let spices = "Spices"
    static let other = "Other"

    /// The model is trusted for the groups a dish has, their order, and the ingredients the keywords don't know. On
    /// 2026-11-30 it put salt in Wet, a chicken breast in Wet, rice in Protein, and dropped Spices from a banana bread,
    /// so a keyword match always wins. Over both, a food the owner moved into a group goes to that group by name
    /// (`remembered`, by `FoodSearchResult.key`), in any recipe.
    static func group(
        dish: String, _ ingredients: [RecipeIngredient], existing: [String], remembered: [String: String] = [:], model: (any IngredientGroupModel)?
    ) async -> [Group] {
        guard !ingredients.isEmpty else { return [] }
        var chosen: [String] = []
        var picks: [UUID: String] = [:]
        if let model, model.isAvailable,
           let answer = try? await model.groups(dish: dish, ingredients: ingredients.map(\.food.displayName), existing: existing) {
            for (name, numbers) in answer {
                let name = cleaned(name)
                guard !name.isEmpty else { continue }
                if !chosen.contains(name) { chosen.append(name) }
                for number in numbers where ingredients.indices.contains(number - 1) && picks[ingredients[number - 1].id] == nil {
                    picks[ingredients[number - 1].id] = name
                }
            }
        }
        var groups = chosen.map { Group(name: $0, ids: []) }
        for ingredient in ingredients {
            let kind = fallback(ingredient.food.displayName)
            let name = remembered[FoodSearchResult.key(ingredient.food)] ?? (kind == other ? picks[ingredient.id] ?? kind : kind)
            if let index = groups.firstIndex(where: { $0.name == name }) { groups[index].ids.append(ingredient.id) } else { groups.append(Group(name: name, ids: [ingredient.id])) }
        }
        let rank = { (group: Group) -> Int in
            group.name == other ? .max : chosen.firstIndex(of: group.name) ?? (chosen.count + (fallbackOrder.firstIndex(of: group.name) ?? fallbackOrder.count))
        }
        return groups.filter { !$0.ids.isEmpty }.sorted { rank($0) < rank($1) }
    }

    /// A model's group name in title case, with every spice or seasoning group named Spices so it sorts by size.
    static func cleaned(_ name: String) -> String {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines.union(.punctuationCharacters))
        let lower = trimmed.lowercased()
        if ["spice", "season", "herb"].contains(where: lower.contains) { return spices }
        return trimmed.split(separator: " ").map { $0.prefix(1).uppercased() + $0.dropFirst() }.joined(separator: " ")
    }

    static let fallbackOrder = ["Produce", "Protein", "Wet", "Dry", spices, other]

    /// The keyword match: the first group with a word in the name, checked in an order that settles the overlaps
    /// ("Spices, pepper, red or cayenne" before the bell peppers, cocoa and baking powder before the spice powders,
    /// canned tomatoes before fresh ones).
    static func fallback(_ name: String) -> String {
        // What follows "with" or the brand's "By" is not the food: "Sliced Mushrooms With Sea Salt".
        // "No Salt Added" beans are beans.
        let lower = ["no salt added", "no salt", "salt added", "low sodium"].reduce(name.lowercased().components(separatedBy: " with ")[0].components(separatedBy: " by ")[0]) {
            $0.replacingOccurrences(of: $1, with: "")
        }
        let words = Set(lower.split(whereSeparator: { !$0.isLetter }).flatMap { word in word.hasSuffix("s") ? [String(word), String(word.dropLast())] : [String(word)] })
        let has = { (keys: [String]) in keys.contains { key in key.contains(" ") ? lower.contains(key) : words.contains(key) } }
        if lower.hasPrefix("spices") { return spices }
        for (group, keys) in keywords where has(keys) { return group }
        return other
    }

    private static let keywords: [(String, [String])] = [
        ("Dry", ["baking powder", "baking soda", "cocoa", "cacao", "flour", "protein powder", "cornstarch", "yeast"]),
        ("Wet", ["broth", "stock", "marinara", "sauce", "paste", "crushed", "diced", "canned", "puree", "salsa", "ketchup"]),
        (spices, [
            "salt", "spice", "spices", "seasoning", "cumin", "paprika", "oregano", "cayenne", "cinnamon", "nutmeg", "turmeric",
            "coriander", "curry", "masala", "thyme", "rosemary", "bay", "clove", "cloves", "cardamom", "allspice", "chili powder",
            "chile powder", "garlic powder", "onion powder", "pepper flakes", "black pepper", "peppercorn", "peppercorns", "dried",
            "sage", "dill", "fennel", "mustard seed", "za'atar", "sumac",
        ]),
        ("Protein", [
            "beef", "chicken", "pork", "elk", "turkey", "lamb", "venison", "bison", "sausage", "bacon", "ham", "fish", "salmon",
            "tuna", "cod", "shrimp", "tofu", "tempeh", "seitan", "beans", "bean", "lentils", "chickpeas", "peas", "steak", "meat",
        ]),
        ("Wet", [
            "extract", "water", "milk", "cream", "oil", "butter", "vinegar", "juice", "wine", "beer", "yogurt", "egg", "eggs", "honey",
            "syrup", "molasses", "buttermilk", "kefir", "coconut milk", "tomatoes", "tomato",
        ]),
        ("Dry", [
            "sugar", "oats", "oat", "rice", "pasta", "quinoa", "cornmeal", "breadcrumbs", "starch", "nuts", "almonds", "walnuts",
            "pecans", "seeds", "chips", "noodles", "bread", "crackers", "granola", "coconut",
        ]),
        ("Produce", [
            "onion", "onions", "garlic", "pepper", "peppers", "carrot", "carrots", "celery", "mushroom", "mushrooms", "spinach",
            "kale", "lettuce", "potato", "potatoes", "zucchini", "squash", "broccoli", "cauliflower", "cabbage", "cilantro",
            "parsley", "basil", "lime", "lemon", "apple", "banana", "berries", "blueberries", "strawberries", "corn", "avocado",
            "cucumber", "jalapeno", "jalapeño", "ginger", "shallot", "shallots", "leek", "scallions", "eggplant", "beet",
        ]),
    ]
}
