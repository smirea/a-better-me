import Foundation
import GRDB

extension FoodEntry {
    /// The day's entries by time, then in the order they were logged.
    static func on(_ day: CalendarDay) -> DatabaseQuery<[FoodEntry]> {
        DatabaseQuery([]) { db in
            try FoodEntry.filter(Column("day") == day.description).fetchAll(db).sorted { ($0.minute, $0.createdAt) < ($1.minute, $1.createdAt) }
        }
    }

    /// The tile lines of the day's logged recipes, by entry id. An entry holds a snapshot of its recipe's nutrition,
    /// not its ingredients, so they come from the recipe as it is now, as Explode reads them; a deleted one lists none.
    /// An altered one lists its own alterations, and still reads its recipe when present so multi-serving recipes keep
    /// the compact tile style. Each line takes its food's stored short name, so this observation also redraws the tiles
    /// when `FoodShortNaming` writes one.
    static func recipeIngredients(on day: CalendarDay) -> DatabaseQuery<[UUID: RecipeTileIngredients]> {
        DatabaseQuery([:]) { db in
            let entries = try FoodEntry.filter(Column("day") == day.description)
                .filter(sql: "json_extract(food, '$.source') = ?", arguments: [FoodSource.recipe.rawValue]).fetchAll(db)
            let recipeIDs = Set(entries.compactMap(\.food.foodID))
            let recipes = Dictionary(uniqueKeysWithValues: try Recipe.filter(keys: recipeIDs).fetchAll(db).map { ($0.key, $0) })
            var lists: [(id: UUID, lines: [IngredientAlteration], style: RecipeTileIngredients.Style)] = []
            for entry in entries {
                let recipe = entry.food.foodID.flatMap { recipes[$0] }
                let lines = FoodLog.ingredients(entry.serving, of: entry, recipe: recipe)
                if !lines.isEmpty {
                    lists.append((entry.id, lines, FoodLog.tileStyle(for: recipe)))
                }
            }
            let foods = lists.flatMap { $0.lines.map(\.food) }
            var labels = IngredientLabels()
            for name in try FoodShortName.filter(keys: Set(foods.map { FoodShortName.rowID(for: $0) })).fetchAll(db) {
                labels.shortNames[name.id] = name.name
            }
            let iconless = Set(foods.filter { $0.icon == nil }.compactMap(\.foodID))
            for row in try Food.select(Column("id"), Column("icon")).filter(keys: iconless).filter(Column("icon") != nil)
                .asRequest(of: Row.self).fetchAll(db) {
                labels.icons[row["id"]] = row["icon"]
            }
            return Dictionary(uniqueKeysWithValues: lists.map { ($0.id, FoodLog.tileIngredients($0.lines, labels: labels, style: $0.style)) })
        }
    }

    /// Entries from `start` through `end`, oldest day first.
    static func between(_ start: CalendarDay, _ end: CalendarDay) -> DatabaseQuery<[FoodEntry]> {
        DatabaseQuery([]) { db in
            try FoodEntry.filter(Column("day") >= start.description && Column("day") <= end.description).fetchAll(db)
                .sorted { ($0.day, $0.minute, $0.createdAt) < ($1.day, $1.minute, $1.createdAt) }
        }
    }
}

extension NutritionDay {
    /// The rows from `start` through `end`; days without one are plain.
    static func between(_ start: CalendarDay, _ end: CalendarDay) -> DatabaseQuery<[NutritionDay]> {
        DatabaseQuery([]) { db in
            try NutritionDay.filter(Column("id") >= start.description && Column("id") <= end.description).fetchAll(db)
        }
    }

    static func one(_ day: CalendarDay) -> DatabaseQuery<NutritionDay> {
        DatabaseQuery(NutritionDay(id: day)) { try NutritionDay.fetchOne($0, key: key(day)) ?? NutritionDay(id: day) }
    }
}

extension Food {
    static let library = DatabaseQuery([Food]()) { db in
        try Food.filter(Column("archived") == false).fetchAll(db)
            .sorted { $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending }
    }

    static func one(_ id: String) -> DatabaseQuery<Food?> {
        DatabaseQuery(nil) { try Food.fetchOne($0, key: id) }
    }
}

extension Recipe {
    static let library = DatabaseQuery([Recipe]()) { db in
        try Recipe.filter(Column("archived") == false).fetchAll(db)
            .sorted { $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending }
    }
}

extension FoodFavorite {
    static let all = DatabaseQuery([FoodFavorite]()) { db in
        try FoodFavorite.fetchAll(db).sorted { $0.createdAt < $1.createdAt }
    }
}

extension BodyMetric {
    /// Every visual body fat and tape measurement, oldest first. The activity totals are years of days, which the
    /// screens read through `BodyReadings` instead.
    static let measurements = DatabaseQuery([BodyMetric]()) { db in
        try BodyMetric.filter(!BodyMetricKind.activity.map(\.rawValue).contains(Column("kind"))).fetchAll(db)
            .sorted { ($0.day, $0.kind.rawValue) < ($1.day, $1.kind.rawValue) }
    }
}

extension NutritionPlan {
    /// Oldest first; `effective(on:in:)` picks a day's plan.
    static let all = DatabaseQuery([NutritionPlan]()) { db in
        try NutritionPlan.fetchAll(db).sorted { $0.id < $1.id }
    }
}

extension NutrientGoal {
    static let all = DatabaseQuery([NutrientGoal]()) { db in
        try NutrientGoal.fetchAll(db).sorted { ($0.startsOn, $0.nutrient.rawValue) < ($1.startsOn, $1.nutrient.rawValue) }
    }
}
