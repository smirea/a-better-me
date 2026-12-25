#if DEBUG
import Foundation
import GRDB

/// The dev seed's (`DevSeed`) library: foods with their labels' numbers, one of them in two packages, two dishes with a
/// part that can be left out or added, recipes made of them and the seeded USDA foods, a food and a recipe with an older
/// version, and favorites. `FoodLogSeed` logs some of them on the seeded days.
enum LibrarySeed {
    private static func labelled(
        _ key: String, _ name: String, _ icon: String, brand: String? = nil, per: FoodAmount, _ nutrients: NutrientAmounts, sizes: [FoodSize], age days: Int
    ) -> FoundFood {
        .seed("library/\(key)", brand == nil ? .plain : .product, name, icon, brand: brand, FoodContents(per: per, nutrients: nutrients), sizes: sizes, age: days)
    }

    static let whey = labelled("whey", "Whey Protein", "protein-shake", brand: "Optimum Nutrition", per: FoodAmount(31, .g), [.energy: 120, .protein: 24, .fat: 1.5, .carbs: 3, "307": 130, "301": 130], sizes: [FoodSize("scoop", grams: 31)], age: 45)
    /// Its label had a gram more protein until twenty days ago.
    static let wheyBefore: FoundFood = {
        var before = whey
        before.version.id = DevSeed.key("library/whey/version/before")
        before.version.contents.nutrients?.merge([.protein: 25, .carbs: 2]) { $1 }
        before.food.versionID = before.version.id
        return before
    }()
    static let sourdough = labelled("sourdough", "Sourdough Bread", "bread", per: FoodAmount(50, .g), [.energy: 130, .protein: 5, .fat: 0.8, .carbs: 26, .fiber: 1.1, "307": 290], sizes: [FoodSize("slice", grams: 50)], age: 32)
    static let granola = labelled("granola", "Homemade Granola", "cereal", per: FoodAmount(60, .g), [.energy: 280, .protein: 7, .fat: 13, .carbs: 34, .fiber: 4, "304": 60], sizes: [FoodSize("cup", grams: 120)], age: 21)
    static let coldBrew = labelled("cold-brew", "Cold Brew with Oat Milk", "coffee", brand: "Chamberlain", per: FoodAmount(330, .mL), [.energy: 90, .protein: 1, .fat: 3, .carbs: 14, "301": 120], sizes: [FoodSize("bottle", milliliters: 330)], age: 9)

    /// One food in two packages: the label of either is the food's, and a container is as big as the package says.
    static let yogurt = labelled("yogurt", "Greek Yogurt, Nonfat", "milk", per: FoodAmount(100, .g), [.energy: 59, .protein: 10.3, .fat: 0.4, .carbs: 3.6, "301": 111], sizes: [FoodSize("cup", grams: 245)], age: 45)
    static let fage = package("00689544001737", of: yogurt, "Total 0% Greek Yogurt", brand: "Fage", store: "Whole Foods Market", grams: 170)
    static let chobani = package("00818290010018", of: yogurt, "Nonfat Plain Greek Yogurt", brand: "Chobani", store: "Trader Joe's", grams: 150)

    private static func package(_ barcode: String, of found: FoundFood, _ name: String, brand: String, store: String, grams: Double) -> FoundFood {
        var product = FoodProduct(id: barcode, of: found.food.id, name: name, at: found.food.createdAt)
        product.brand = brand
        product.store = store
        product.grams = grams
        return found.packaged(product)
    }

    private static func dish(_ key: String, _ name: String, _ icon: String, brand: String, _ parts: [(FoodPortion, FoodComponent.Switch?)], age days: Int) -> FoundFood {
        .seed("library/\(key)", .dish, name, icon, brand: brand, source: .published, FoodContents(
            per: FoodAmount(servings: 1), components: parts.enumerated().map { index, part in
                FoodComponent(id: DevSeed.key("library/\(key)/\(index)"), part.0, optional: part.1)
            }
        ), age: days)
    }

    static let dressing = FoundFood.usda("Greek Dressing", "olive", [.energy: 65, .protein: 0, .fat: 7, .carbs: 0.8, "307": 140], grams: 15, sizes: [FoodSize("tbsp", grams: 15)])
    static let feta = FoundFood.usda("Feta Cheese", "cheese", [.energy: 75, .protein: 4, .fat: 6, .carbs: 1.2, "301": 140, "307": 260], grams: 28)

    /// Its dressing can be left out.
    static let greekSalad = dish("greek-salad", "Greek Salad", "salad", brand: "Corner Café", [
        (FoodLogSeed.salad.portion(2), nil), (feta.portion(40, "g"), nil), (dressing.portion(3), .included),
    ], age: 25)
    /// Its chicken can be added.
    static let caesar = dish("caesar", "Caesar Salad", "salad", brand: "Sweetgreen", [
        (FoodLogSeed.salad.portion(2), nil), (dressing.portion(2), .included), (FoodLogSeed.chicken.portion(120, "g"), .extra),
    ], age: 20)

    static let egg = FoundFood.usda("Egg, Whole, Raw", "egg", [.energy: 72, .protein: 6.3, .fat: 4.8, .carbs: 0.4, "601": 186, "328": 1.1], grams: 50, sizes: [FoodSize("large", grams: 50)])

    /// Protein was added two days ago, so the days before it have less.
    static let overnightOats = FoundFood.recipe(
        "overnight-oats", "Overnight Oats", "cereal", servings: 2, prep: 5,
        [(FoodLogSeed.oats, 0.5, nil), (fage, 1, FoodAmount.containerUnit), (FoodLogSeed.banana, 1, nil), (whey, 1, nil)],
        steps: ["Stir the oats, yogurt, and protein together with a splash of water.", "Slice the banana on top, cover, and refrigerate overnight."],
        age: 38
    )
    static let overnightOatsBefore: FoundFood = {
        var before = overnightOats
        before.version.id = DevSeed.key("recipe/overnight-oats/version/before")
        before.version.contents.components.removeLast()
        before.version.contents.grams = before.version.contents.grams.map { $0 - 31 }
        before.food.versionID = before.version.id
        return before
    }()
    static let chickenRiceBowl = FoundFood.recipe(
        "chicken-rice-bowl", "Chicken Rice Bowl", "bento", servings: 2, cookedGrams: 590, prep: 10, cook: 25,
        [(FoodLogSeed.chicken, 2, nil), (FoodLogSeed.rice, 1.5, nil), (FoodLogSeed.salad, 1, nil)],
        steps: ["Cook the rice.", "Grill the chicken breasts and slice them.", "Divide the rice, chicken, and salad between two bowls."],
        age: 30
    )
    static let salmonSalad = FoundFood.recipe(
        "salmon-salad", "Salmon Salad", "salad", servings: 1, prep: 5, cook: 15,
        [(FoodLogSeed.salmon, 1, nil), (FoodLogSeed.salad, 2, nil), (FoodLogSeed.almonds, 0.5, "oz")],
        steps: ["Bake the salmon at 200 °C for 12 to 15 minutes.", "Flake it over the salad and scatter the almonds."],
        age: 14
    )
    static let proteinPancakes = FoundFood.recipe(
        "protein-pancakes", "Protein Pancakes", "pancakes", servings: 2, cookedGrams: 330, prep: 5, cook: 10,
        [(FoodLogSeed.oats, 0.5, nil), (FoodLogSeed.banana, 1, nil), (whey, 1, nil), (egg, 2, nil)],
        steps: ["Blend everything into a batter.", "Cook ladlefuls in a hot pan, two minutes a side."],
        age: 6
    )

    static let oliveOil = FoundFood.usda("Olive Oil", "olive", [.energy: 884, .protein: 0, .fat: 100, .carbs: 0], grams: 100, sizes: [FoodSize("tbsp", grams: 13.5)])

    private static let sauceParts: [FoundFood.Part] = [
        (FoundFood.usda("Ground Beef, 93% Lean", "beef", [.energy: 172, .protein: 21, .fat: 9, .carbs: 0], grams: 113), 0.8, "lb"),
        (FoundFood.usda("Venison Burger", "meat", [.energy: 180, .protein: 23, .fat: 9, .carbs: 0], grams: 113), 12.8, "oz"),
        (FoundFood.usda("San Marzano Tomatoes", "tomato", [.energy: 25, .protein: 1, .fat: 0, .carbs: 5], grams: 113), 12.8, "oz"),
        (FoundFood.usda("Shallot", "onion", [.energy: 72, .protein: 2.5, .fat: 0.1, .carbs: 16.8], grams: 100, sizes: [FoodSize("tbsp, chopped", grams: 10)]), 4, nil),
        (FoundFood.usda("Baby Squash", "cucumber", [.energy: 21, .protein: 2.7, .fat: 0.4, .carbs: 3.2], grams: 120, sizes: [FoodSize("medium", grams: 120)]), 1.6, nil),
        (oliveOil, 2, nil),
    ]
    /// Long ingredient amounts ("1 tbsp, chopped", "0.4 medium"), which the Food Log tile's amount column caps.
    static let pastaSauce = FoundFood.recipe(
        "pasta-sauce", "Pasta Sauce", "pasta", servings: 4, prep: 10, cook: 40,
        sauceParts,
        steps: ["Brown the meats with the shallot.", "Add the tomatoes and squash and simmer for 30 minutes."],
        age: 3
    )

    private static let chilliParts: [FoundFood.Part] = [
        (FoundFood.usda("Red bell peppers, raw", "bell-pepper", [.energy: 37, .protein: 1.2, .fat: 0.4, .carbs: 7], grams: 186, sizes: [FoodSize("large (3\" diameter x 3 3/4\")", grams: 186)]), 1, nil),
        (FoundFood.usda("Onion, White, Yellow or Red, Raw", "onion", [.energy: 60, .protein: 1.6, .fat: 0.2, .carbs: 14], grams: 150, sizes: [FoodSize("large", grams: 150)]), 1, nil),
        (labelled("garlic", "Chopped Garlic", "garlic", brand: "Emperor's Kitchen", per: FoodAmount(5, .g), [.energy: 5, .protein: 0, .fat: 0, .carbs: 1], sizes: [FoodSize("tsp", grams: 5)], age: 30), 10, nil),
        (labelled("elk", "Ground Elk", "meat", brand: "First Light Farms", per: FoodAmount(112, .g), [.energy: 119, .protein: 22.7, .fat: 3, .carbs: 0], sizes: [FoodSize("package", grams: 454)], age: 30), 1, nil),
        (labelled("ground-beef", "Organic Ground Beef", "beef", brand: "Organic Rancher", per: FoodAmount(112, .g), [.energy: 170, .protein: 25, .fat: 9, .carbs: 0], sizes: [FoodSize("package", grams: 454)], age: 30), 1, nil),
        (FoundFood.usda("Salt, table", "salt", [.energy: 0, .protein: 0, .fat: 0, .carbs: 0, "307": 38758], grams: 100, sizes: [FoodSize("tbsp", grams: 18)]), 1.5, nil),
        (FoundFood.usda("Spices, chili powder", "salt", [.energy: 22, .protein: 1, .fat: 1, .carbs: 4], grams: 8, sizes: [FoodSize("tbsp", grams: 8)]), 2, nil),
        (FoundFood.usda("Spices, cumin seed", "salt", [.energy: 23, .protein: 1, .fat: 1, .carbs: 3], grams: 6, sizes: [FoodSize("tbsp, whole", grams: 6)]), 1, nil),
        (FoundFood.usda("Spices, paprika", "salt", [.energy: 6, .protein: 0.3, .fat: 0.3, .carbs: 1.2], grams: 2.3, sizes: [FoodSize("tsp", grams: 2.3)]), 1, nil),
        (FoundFood.usda("Spices, oregano, dried", "salt", [.energy: 5, .protein: 0.2, .fat: 0.1, .carbs: 1.2], grams: 1.8, sizes: [FoodSize("tsp, ground", grams: 1.8)]), 1, nil),
        (FoundFood.usda("Spices, pepper, red or cayenne", "salt", [.energy: 6, .protein: 0.2, .fat: 0.3, .carbs: 1], grams: 1.8, sizes: [FoodSize("tsp", grams: 1.8)]), 0.5, nil),
        (FoundFood.usda("Cocoa, dry powder, unsweetened", "chocolate", [.energy: 12, .protein: 1, .fat: 0.7, .carbs: 3], grams: 5.4, sizes: [FoodSize("tbsp", grams: 5.4)]), 2, nil),
        (labelled("kidney-beans", "Organic Dark Red Kidney Beans", "beans", brand: "365 Whole Foods Market", per: FoodAmount(130, .g), [.energy: 100, .protein: 7, .fat: 0, .carbs: 18, .fiber: 6], sizes: [FoodSize("can", grams: 439)], age: 30), 1, nil),
        (labelled("black-beans", "Black Beans, No Salt Added", "beans", brand: "365 Whole Foods Market", per: FoodAmount(130, .g), [.energy: 110, .protein: 7, .fat: 0, .carbs: 19, .fiber: 7], sizes: [FoodSize("can", grams: 439)], age: 30), 1, nil),
        (labelled("tomatoes", "Crushed Fire Roasted Tomatoes", "tomato", brand: "Muir Glen Organic", per: FoodAmount(123, .g), [.energy: 40, .protein: 2, .fat: 0, .carbs: 8], sizes: [FoodSize("cup", grams: 246)], age: 30), 28, "oz"),
        (labelled("marinara", "Marinara", "canned-food", brand: "Rao's Homemade", per: FoodAmount(125, .g), [.energy: 100, .protein: 2, .fat: 8, .carbs: 5], sizes: [FoodSize("cup", grams: 250)], age: 30), 1, nil),
        (labelled("mushrooms", "Organic Sliced Mushrooms With Sea Salt", "mushroom", brand: "365 Whole Foods Market", per: FoodAmount(120, .g), [.energy: 30, .protein: 3, .fat: 0, .carbs: 4], sizes: [FoodSize("can, drained", grams: 120)], age: 30), 2, nil),
    ]
    /// The owner's chilli, about the size of his (2026-11-30): produce, meats, a row of spices, cans, and long measures,
    /// for the ingredient sections and the group toggle.
    static let chilli = FoundFood.recipe(
        "chilli", "Chilli", "stew", servings: 6, prep: 20, cook: 90,
        chilliParts,
        steps: ["Brown the meats with the onion, peppers, and garlic.", "Stir in the spices, then the beans, tomatoes, and marinara, and simmer for an hour."],
        age: 1
    )

    /// An older version comes after its food, which stays as it is now.
    private static let foods = [whey, wheyBefore, sourdough, granola, coldBrew, fage, chobani, dressing, feta, greekSalad, caesar, egg]
    private static let recipes = [overnightOats, overnightOatsBefore, chickenRiceBowl, salmonSalad, proteinPancakes, pastaSauce, chilli]

    /// Favorites at the amounts the owner reaches for: half a cup of granola, one and a half ounces of almonds.
    static let favorites: [FoodFavorite] = [
        FoodLogSeed.banana.portion(), granola.portion(0.5), FoodLogSeed.almonds.portion(1.5, "oz"), whey.portion(), overnightOats.portion(),
    ].enumerated().map { index, portion in
        var favorite = FoodFavorite(portion, at: .now.addingTimeInterval(-Double(20 - index) * 86400))
        favorite.id = DevSeed.id("library/favorite/\(index)")
        return favorite
    }

    static func insert(in db: Database) throws {
        for found in foods + (sauceParts + chilliParts).map(\.food) + recipes {
            try LocalStore.keep(found, in: db, at: found.food.createdAt)
        }
        for (now, days) in [(whey, 20), (overnightOats, 2)] {
            guard let first = try FoodVersion.fetchOne(db, key: now.version.id) else { continue }
            var changed = first
            changed.createdAt = .now.addingTimeInterval(-Double(days) * 86400)
            try changed.update(db, from: first)
        }
        for favorite in favorites { try LocalStore.put(favorite, in: db) }
    }
}
#endif
