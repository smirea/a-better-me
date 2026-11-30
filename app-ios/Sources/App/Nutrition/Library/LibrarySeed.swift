#if DEBUG
import Foundation
import GRDB

/// The dev seed's (`DevSeed`) library: custom foods, recipes built from them and the seeded USDA foods, and favorites
/// at named servings. `FoodLogSeed` logs some of them on the seeded days, at full and partial servings.
enum LibrarySeed {
    private static func custom(_ key: String, _ name: String, _ icon: String, brand: String? = nil, _ nutrients: NutrientAmounts, grams: Double? = nil, milliliters: Double? = nil, measure: Measure, age days: Int) -> Food {
        var food = Food(name: name, brand: brand, nutrition: FoodNutrition(nutrients: nutrients, baseGrams: grams, baseMilliliters: milliliters, measures: [measure]))
        food.id = DevSeed.id("library/food/\(key)").uuidString.lowercased()
        food.icon = icon
        food.createdAt = .now.addingTimeInterval(-Double(days) * 86400)
        food.updatedAt = food.createdAt
        return food
    }

    static let whey = custom("whey", "Whey Protein", "protein-shake", brand: "Optimum Nutrition", [.energy: 120, .protein: 24, .fat: 1.5, .carbs: 3, "307": 130, "301": 130], grams: 31, measure: Measure(name: "scoop", quantity: 1, servings: 1), age: 40)
    static let sourdough = custom("sourdough", "Sourdough Bread", "bread", [.energy: 130, .protein: 5, .fat: 0.8, .carbs: 26, .fiber: 1.1, "307": 290], grams: 50, measure: Measure(name: "slice", quantity: 1, servings: 1), age: 32)
    static let granola = custom("granola", "Homemade Granola", "cereal", [.energy: 280, .protein: 7, .fat: 13, .carbs: 34, .fiber: 4, "304": 60], grams: 60, measure: Measure(name: "cup", quantity: 0.5, servings: 1), age: 21)
    static let coldBrew = custom("cold-brew", "Cold Brew with Oat Milk", "coffee", brand: "Chamberlain", [.energy: 90, .protein: 1, .fat: 3, .carbs: 14, "301": 120], milliliters: 330, measure: Measure(name: "bottle", quantity: 1, servings: 1), age: 9)

    static let egg = FoodSnapshot(
        source: .usda, name: "Egg, Whole, Raw", icon: "egg",
        nutrition: FoodNutrition(nutrients: [.energy: 72, .protein: 6.3, .fat: 4.8, .carbs: 0.4, "601": 186, "328": 1.1], baseGrams: 50, measures: [Measure(name: "large", quantity: 1, servings: 1)])
    )

    private static func recipe(
        _ key: String, _ name: String, _ icon: String, servings: Double, cookedGrams: Double? = nil, prep: Int?, cook: Int?,
        _ ingredients: [(FoodSnapshot, Double)], steps: [String], age days: Int
    ) -> Recipe {
        var recipe = Recipe(name: name, servings: servings)
        recipe.id = DevSeed.id("library/recipe/\(key)")
        recipe.icon = icon
        recipe.cookedGrams = cookedGrams
        recipe.prepMinutes = prep
        recipe.cookMinutes = cook
        recipe.steps = steps
        recipe.ingredients = ingredients.enumerated().map { index, item in
            let (food, quantity) = item
            var ingredient = RecipeIngredient(FoodPortion(food, serving: Serving(measure: food.nutrition.measures[0], quantity: quantity)))
            ingredient.id = DevSeed.id("library/recipe/\(key)/\(index)")
            return ingredient
        }
        recipe.createdAt = .now.addingTimeInterval(-Double(days) * 86400)
        recipe.updatedAt = recipe.createdAt
        return recipe
    }

    static let overnightOats = recipe(
        "overnight-oats", "Overnight Oats", "cereal", servings: 2, prep: 5, cook: nil,
        [(FoodLogSeed.oats, 1), (FoodLogSeed.yogurt, 1), (FoodLogSeed.banana, 1), (whey.snapshot, 1)],
        steps: ["Stir the oats, yogurt, and protein together with a splash of water.", "Slice the banana on top, cover, and refrigerate overnight."],
        age: 38
    )
    static let chickenRiceBowl = recipe(
        "chicken-rice-bowl", "Chicken Rice Bowl", "bento", servings: 2, cookedGrams: 590, prep: 10, cook: 25,
        [(FoodLogSeed.chicken, 2), (FoodLogSeed.rice, 1.5), (FoodLogSeed.salad, 1)],
        steps: ["Cook the rice.", "Grill the chicken breasts and slice them.", "Divide the rice, chicken, and salad between two bowls."],
        age: 30
    )
    static let salmonSalad = recipe(
        "salmon-salad", "Salmon Salad", "salad", servings: 1, prep: 5, cook: 15,
        [(FoodLogSeed.salmon, 1), (FoodLogSeed.salad, 2), (FoodLogSeed.almonds, 0.5)],
        steps: ["Bake the salmon at 200 °C for 12 to 15 minutes.", "Flake it over the salad and scatter the almonds."],
        age: 14
    )
    static let proteinPancakes = recipe(
        "protein-pancakes", "Protein Pancakes", "pancakes", servings: 2, cookedGrams: 330, prep: 5, cook: 10,
        [(FoodLogSeed.oats, 1), (FoodLogSeed.banana, 1), (whey.snapshot, 1), (egg, 2)],
        steps: ["Blend everything into a batter.", "Cook ladlefuls in a hot pan, two minutes a side."],
        age: 6
    )

    private static func usda(_ name: String, _ icon: String, _ nutrients: NutrientAmounts, grams: Double, _ measure: Measure) -> FoodSnapshot {
        FoodSnapshot(source: .usda, name: name, icon: icon, nutrition: FoodNutrition(nutrients: nutrients, baseGrams: grams, measures: [measure]))
    }

    /// Long ingredient amounts ("1 tbsp chopped", "0.4 medium"), which the Food Log tile's amount column caps.
    static let pastaSauce = recipe(
        "pasta-sauce", "Pasta Sauce", "pasta", servings: 4, prep: 10, cook: 40,
        [
            (usda("Ground Beef, 93% Lean", "beef", [.energy: 172, .protein: 21, .fat: 9, .carbs: 0], grams: 113, Measure(name: "lb", quantity: 0.25, servings: 1)), 3.2),
            (usda("Venison Burger", "meat", [.energy: 180, .protein: 23, .fat: 9, .carbs: 0], grams: 113, Measure(name: "oz", quantity: 4, servings: 1)), 3.2),
            (usda("San Marzano Tomatoes", "tomato", [.energy: 25, .protein: 1, .fat: 0, .carbs: 5], grams: 113, Measure(name: "oz", quantity: 4, servings: 1)), 3.2),
            (usda("Shallot", "onion", [.energy: 7, .protein: 0.3, .fat: 0, .carbs: 1.7], grams: 10, Measure(name: "tbsp chopped", quantity: 1, servings: 1)), 4),
            (usda("Baby Squash", "cucumber", [.energy: 21, .protein: 2.7, .fat: 0.4, .carbs: 3.2], grams: 120, Measure(name: "medium", quantity: 1, servings: 1)), 1.6),
            (usda("Olive Oil", "olive", [.energy: 119, .protein: 0, .fat: 13.5, .carbs: 0], grams: 13.5, Measure(name: "tbsp", quantity: 1, servings: 1)), 2),
        ],
        steps: ["Brown the meats with the shallot.", "Add the tomatoes and squash and simmer for 30 minutes."],
        age: 3
    )

    /// The owner's chilli, about the size of his (2026-11-30): produce, meats, a row of spices, cans, and long measures,
    /// for the ingredient sections and the group toggle.
    static let chilli = recipe(
        "chilli", "Chilli", "stew", servings: 6, prep: 20, cook: 90,
        [
            (usda("Red bell peppers, raw", "bell-pepper", [.energy: 37, .protein: 1.2, .fat: 0.4, .carbs: 7], grams: 186, Measure(name: "large - 3\" diameter x 3 3/4\"", quantity: 1, servings: 1)), 1),
            (usda("Onion, White, Yellow or Red, Raw", "onion", [.energy: 60, .protein: 1.6, .fat: 0.2, .carbs: 14], grams: 150, Measure(name: "large", quantity: 1, servings: 1)), 1),
            (usda("Emperor's Kitchen chopped garlic", "garlic", [.energy: 5, .protein: 0, .fat: 0, .carbs: 1], grams: 5, Measure(name: "serving", quantity: 1, servings: 1)), 10),
            (usda("Ground Elk By First Light Farms", "meat", [.energy: 482, .protein: 92, .fat: 12, .carbs: 0], grams: 454, Measure(name: "package", quantity: 1, servings: 1)), 1),
            (usda("Organic Ground Beef By Organic Rancher", "beef", [.energy: 688, .protein: 101, .fat: 36, .carbs: 0], grams: 454, Measure(name: "package", quantity: 1, servings: 1)), 1),
            (usda("Salt, table", "salt", [.energy: 0, .protein: 0, .fat: 0, .carbs: 0], grams: 18, Measure(name: "tbsp", quantity: 1, servings: 1)), 1.5),
            (usda("Spices, chili powder", "salt", [.energy: 22, .protein: 1, .fat: 1, .carbs: 4], grams: 8, Measure(name: "tbsp", quantity: 1, servings: 1)), 2),
            (usda("Spices, cumin seed", "salt", [.energy: 23, .protein: 1, .fat: 1, .carbs: 3], grams: 6, Measure(name: "tbsp, whole", quantity: 1, servings: 1)), 1),
            (usda("Spices, paprika", "salt", [.energy: 6, .protein: 0.3, .fat: 0.3, .carbs: 1.2], grams: 2.3, Measure(name: "tsp", quantity: 1, servings: 1)), 1),
            (usda("Spices, oregano, dried", "salt", [.energy: 5, .protein: 0.2, .fat: 0.1, .carbs: 1.2], grams: 1.8, Measure(name: "tsp, ground", quantity: 1, servings: 1)), 1),
            (usda("Spices, pepper, red or cayenne", "salt", [.energy: 6, .protein: 0.2, .fat: 0.3, .carbs: 1], grams: 1.8, Measure(name: "tsp", quantity: 1, servings: 1)), 0.5),
            (usda("Cocoa, dry powder, unsweetened", "chocolate", [.energy: 12, .protein: 1, .fat: 0.7, .carbs: 3], grams: 5.4, Measure(name: "tbsp", quantity: 1, servings: 1)), 2),
            (usda("Organic Dark Red Kidney Beans By 365 Whole Foods Market", "beans", [.energy: 22, .protein: 1.5, .fat: 0, .carbs: 2.6], grams: 28, Measure(name: "oz", quantity: 1, servings: 1)), 15.5),
            (usda("Black Beans No Salt Added By 365 Whole Foods Market", "beans", [.energy: 24, .protein: 1.5, .fat: 0, .carbs: 2.4], grams: 28, Measure(name: "oz", quantity: 1, servings: 1)), 15.5),
            (usda("Crushed Fire Roasted Tomatoes By Muir Glen Organic", "tomato", [.energy: 9, .protein: 0.4, .fat: 0, .carbs: 1.8], grams: 28, Measure(name: "oz", quantity: 1, servings: 1)), 28),
            (usda("Marinara By Rao's Homemade", "canned-food", [.energy: 100, .protein: 2, .fat: 8, .carbs: 5], grams: 125, Measure(name: "serving", quantity: 1, servings: 1)), 2),
            (usda("Organic Sliced Mushrooms With Sea Salt By 365 WHOLE FOODS MARKET", "mushroom", [.energy: 30, .protein: 3, .fat: 0, .carbs: 4], grams: 120, Measure(name: "can drained", quantity: 1, servings: 1)), 2),
        ],
        steps: ["Brown the meats with the onion, peppers, and garlic.", "Stir in the spices, then the beans, tomatoes, and marinara, and simmer for an hour."],
        age: 1
    )

    static let foods = [whey, sourdough, granola, coldBrew]
    static let recipes = [overnightOats, chickenRiceBowl, salmonSalad, proteinPancakes, pastaSauce, chilli]

    /// Favorites at the servings the owner reaches for: half a cup of granola, one and a half ounces of almonds.
    static let favorites: [FoodFavorite] = [
        (FoodLogSeed.banana, 1.0), (granola.snapshot, 0.5), (FoodLogSeed.almonds, 1.5), (whey.snapshot, 1), (overnightOats.snapshot, 1),
    ].enumerated().map { index, item in
        let (food, quantity) = item
        var favorite = FoodFavorite(FoodPortion(food, serving: Serving(measure: food.nutrition.measures[0], quantity: quantity)), at: .now.addingTimeInterval(-Double(20 - index) * 86400))
        favorite.id = DevSeed.id("library/favorite/\(index)")
        return favorite
    }

    static func insert(in db: Database) throws {
        for food in foods { try LocalStore.put(food, in: db) }
        for recipe in recipes { try LocalStore.put(recipe, in: db) }
        for favorite in favorites { try LocalStore.put(favorite, in: db) }
    }
}
#endif
