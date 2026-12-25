import Foundation
import GRDB

extension LoggedFood {
    /// The day's entries by time, then in the order they were logged.
    static func on(_ day: CalendarDay) -> DatabaseQuery<[LoggedFood]> {
        between(day, day)
    }

    /// Entries from `start` through `end`, oldest day first.
    static func between(_ start: CalendarDay, _ end: CalendarDay) -> DatabaseQuery<[LoggedFood]> {
        DatabaseQuery([]) { db in
            try read(db, FoodEntry.filter(Column("day") >= start.description && Column("day") <= end.description)).inOrder
        }
    }

    /// The tile lines of the day's logged foods that are made of others, by entry id.
    static func tiles(on day: CalendarDay) -> DatabaseQuery<[UUID: TileIngredients]> {
        DatabaseQuery([:]) { db in
            let logged = try read(db, FoodEntry.filter(Column("day") == day.description))
            return Dictionary(uniqueKeysWithValues: logged.compactMap { food in FoodLog.tileIngredients(food.helping).map { (food.id, $0) } })
        }
    }
}

extension Sequence<LoggedFood> {
    var inOrder: [LoggedFood] { sorted { ($0.day, $0.minute, $0.createdAt) < ($1.day, $1.minute, $1.createdAt) } }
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
    /// The foods a request finds, each as one of its first size.
    static func helpings(_ db: Database, _ request: QueryInterfaceRequest<Food>) throws -> [Helping] {
        let foods = try readable(db, request)
        let book = try FoodBook.of(foods.compactMap { food in food.versionID.map { FoodPortion(version: $0, amount: FoodAmount(servings: 1)) } }, in: db)
        return foods.compactMap { food in
            do {
                return try book.helping(of: food.id)
            } catch {
                LocalStore.log.error("\(food.id) can't be read: \(error)")
                return nil
            }
        }
    }

    /// The owner's foods and recipes: what they made, scanned, or eat out, and not foods as the USDA
    /// has them, which are a search away. Each at the amount last eaten, that one first, and after them those never eaten,
    /// the newest first.
    static let library = DatabaseQuery([Helping]()) { db in
        let last = try Row.fetchAll(db, sql: """
            SELECT portion ->> 'version' AS version, portion, MAX(day || printf('%04d', minute) || created_at) AS last
            FROM food_entries WHERE portion IS NOT NULL AND day <= ? GROUP BY version ORDER BY last DESC
            """, arguments: [CalendarDay.today.description]).compactMap { try? $0.json("portion") as FoodPortion }
        let foods = try readable(db, Food.filter(Column("archived") == false && Column("kind") != Kind.quickAdd.rawValue))
        let current = foods.compactMap { food in food.versionID.map { FoodPortion(version: $0, amount: FoodAmount(servings: 1)) } }
        let book = try FoodBook.of(last + current, in: db)
        let listed = Set(foods.map(\.id))
        var helpings: [String: Helping] = [:]
        var order: [String] = []
        for var portion in last {
            // The food itself, whatever was left out of it that time.
            portion.changes = []
            guard let food = book.food(ofVersion: portion.version)?.id, listed.contains(food), helpings[food] == nil, let helping = book.now(portion) else { continue }
            helpings[food] = helping
            order.append(food)
        }
        let rest = foods.filter { helpings[$0.id] == nil }.sorted { ($0.createdAt, $0.name) > ($1.createdAt, $1.name) }.compactMap { try? book.helping(of: $0.id) }
        return (order.compactMap { helpings[$0] } + rest).filter { $0.version.source != .usda }
    }

    static func one(_ id: String) -> DatabaseQuery<Helping?> {
        DatabaseQuery(nil) { try helpings($0, Food.filter(key: id)).first }
    }
}

extension FavoriteFood {
    static let all = DatabaseQuery([FavoriteFood]()) { try read($0) }

    static func read(_ db: Database) throws -> [FavoriteFood] {
        let favorites = try FoodFavorite.readable(db).sorted { $0.createdAt < $1.createdAt }
        // The version a favorite names says which food; what it logs is that food's current one.
        return try FoodBook.all(db).favorites(favorites)
    }
}

extension FoodBook {
    func favorites(_ favorites: [FoodFavorite]) -> [FavoriteFood] {
        favorites.compactMap { favorite in now(favorite.portion).map { FavoriteFood(id: favorite.id, helping: $0) } }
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
