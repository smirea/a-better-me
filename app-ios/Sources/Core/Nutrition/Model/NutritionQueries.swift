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
}

/// A day of the log as its page shows it.
struct LoggedDay: Equatable, Sendable {
    var entries: [LoggedFood] = []
    /// How many more were logged that can't be read yet, so the day never looks complete without them.
    var unread = 0

    static func on(_ day: CalendarDay) -> DatabaseQuery<LoggedDay> {
        DatabaseQuery(LoggedDay()) { db in
            let entries = try LoggedFood.on(day).fetch(db)
            return LoggedDay(entries: entries, unread: try FoodEntry.filter(Column("day") == day.description).fetchCount(db) - entries.count)
        }
    }
}

extension FoodEntry {
    /// Orders entries by when they were last written, so a copy onto a future day ranks by when it was copied.
    static let written = "updated_at || day || printf('%04d', minute) || created_at || id"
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
    /// has them, which are a search away. Each as it was last eaten, that one first, and after them those never eaten, the
    /// newest first.
    static let library = DatabaseQuery([Helping]()) { db in
        let foods = try readable(db, Food.filter(Column("archived") == false && Column("kind") != Kind.quickAdd.rawValue)
            .filter(sql: "EXISTS (SELECT 1 FROM food_versions WHERE id = foods.version_id AND source <> ?)", arguments: [FoodVersion.Source.usda.rawValue]))
        // The order and the portion search's history has (`FoodLibrary.read`).
        let last = try Row.fetchAll(db, sql: """
            SELECT portion ->> 'version' AS version, portion, MAX(\(FoodEntry.written)) AS last
            FROM food_entries WHERE portion IS NOT NULL GROUP BY version ORDER BY last DESC
            """).compactMap { try? $0.json("portion") as FoodPortion }
        let current = foods.compactMap { food in food.versionID.map { FoodPortion(version: $0, amount: FoodAmount(servings: 1)) } }
        let book = try FoodBook.now(last + current, in: db)
        var rest = Dictionary(foods.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        let eaten = last.compactMap { portion -> Helping? in
            guard let food = book.food(ofVersion: portion.version)?.id, rest[food] != nil, let helping = book.now(portion) else { return nil }
            rest[food] = nil
            return helping
        }
        return eaten + rest.values.sorted { ($0.createdAt, $0.name) > ($1.createdAt, $1.name) }.compactMap { try? book.helping(of: $0.id) }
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
        return try FoodBook.now(favorites.map(\.portion), in: db).favorites(favorites)
    }
}

extension FoodBook {
    /// What `now` needs of these portions: they and the current version of everything in them.
    static func now(_ portions: [FoodPortion], in db: Database) throws -> FoodBook {
        let past = try of(portions, in: db)
        let current = Set(portions.flatMap(\.versions).compactMap { past.food(ofVersion: $0)?.versionID }).subtracting(past.versions.keys)
        var book = try of(current.map { FoodPortion(version: $0, amount: FoodAmount(servings: 1)) }, in: db)
        book.add(past)
        return book
    }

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
