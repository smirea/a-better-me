#if DEBUG
import Foundation
import GRDB

/// How the dev seeds (`DevSeed`) make and eat foods. Every row's id comes from the food's key, so a second seed of the
/// same food is the same rows.
extension FoundFood {
    /// A food of one amount's numbers, `days` old.
    static func seed(
        _ key: String, _ kind: Food.Kind, _ name: String, _ icon: String?, brand: String? = nil, source: FoodVersion.Source = .label,
        _ contents: FoodContents, sizes: [FoodSize] = [], age days: Int = 60
    ) -> FoundFood {
        let date = Date.now.addingTimeInterval(-Double(days) * 86400)
        var food = Food(id: DevSeed.key(key), kind, name: name, brand: brand, sizes: sizes, at: date)
        food.icon = icon
        return FoundFood(food, FoodVersion(id: DevSeed.key("\(key)/version"), of: food.id, contents, source: source, at: date))
    }

    /// A plain food as USDA has it, by its weight.
    static func usda(_ name: String, _ icon: String, _ nutrients: NutrientAmounts, grams: Double, sizes: [FoodSize] = []) -> FoundFood {
        seed("usda/\(name)", .plain, name, icon, source: .usda, FoodContents(per: FoodAmount(grams, .g), nutrients: nutrients), sizes: sizes)
    }

    /// So much of a food, in its first size when no unit is given.
    typealias Part = (food: FoundFood, quantity: Double, unit: String?)

    /// A recipe as its editor saves it, weighing what its ingredients do unless a cooked weight is given.
    static func recipe(
        _ key: String, _ name: String, _ icon: String, servings: Double, cookedGrams: Double? = nil, prep: Int? = nil, cook: Int? = nil,
        _ ingredients: [Part], steps: [String], age days: Int
    ) -> FoundFood {
        let portions = ingredients.map { $0.food.portion($0.quantity, $0.unit) }
        var book = FoodBook()
        for ingredient in ingredients { book.add(ingredient.food) }
        let weights = portions.compactMap { book.mass($0.amount, of: $0.version, product: $0.product)?.grams }
        var made = seed("recipe/\(key)", .recipe, name, icon, source: .owner, FoodContents(
            per: FoodAmount(servings: servings), components: portions.enumerated().map { index, portion in
                FoodComponent(id: DevSeed.key("recipe/\(key)/\(index)"), portion)
            }, grams: cookedGrams ?? (weights.count == portions.count ? weights.reduce(0, +) : nil)
        ), age: days)
        made.food.prepMinutes = prep
        made.food.cookMinutes = cook
        made.food.steps = steps
        return made
    }

    /// So much of it, in its first size when no unit is given.
    func portion(_ quantity: Double = 1, _ unit: String? = nil, _ changes: [FoodChange] = []) -> FoodPortion {
        FoodPortion(
            version: version.id, product: product?.id,
            amount: FoodAmount(quantity, unit ?? food.sizes.first?.id ?? version.contents.per.unit), changes: changes
        )
    }

    /// The nth thing it is made of.
    func component(_ index: Int) -> String { version.contents.components[index].id }

    /// The same food in this package.
    func packaged(_ product: FoodProduct) -> FoundFood { FoundFood(food, version, product: product) }
}

extension DevSeed {
    static func key(_ key: String) -> String { id(key).uuidString.lowercased() }
}

extension FoodEntry {
    /// An entry logged as it was eaten, into the section its minute falls in.
    static func seed(_ key: String, _ portion: FoodPortion, day: CalendarDay, minute: Int) -> FoodEntry {
        var entry = FoodEntry(portion, day: day, minute: minute, section: MealSection.defaults.section(at: minute).id, at: day.date(atMinute: minute))
        entry.id = DevSeed.id(key)
        return entry
    }
}
#endif
