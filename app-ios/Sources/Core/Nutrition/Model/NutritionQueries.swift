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

extension FoodEntry {
    /// What was last eaten of each version, the last written first: the first of a food is what it is offered as again
    /// (`FoodBook.now`), wherever that is. `foods` are the ones to look for, and any that turned out to be one of them.
    static func last(_ db: Database, of foods: [String]? = nil) throws -> [(portion: FoodPortion, written: Date?)] {
        let only: SQL = foods.map { foods in
            """
            AND portion ->> 'version' IN (SELECT id FROM food_versions WHERE food_id IN (
                WITH RECURSIVE same(id) AS (SELECT value FROM json_each(\((try? RowJSON.text(foods)) ?? "[]"))
                    UNION SELECT foods.id FROM foods JOIN same ON foods.merged_into = same.id)
                SELECT id FROM same))
            """
        } ?? ""
        // The portion beside MAX() is from the row that holds it.
        return try SQLRequest<Row>(literal: """
            SELECT portion, MAX(\(sql: written)) AS last FROM food_entries
            WHERE portion IS NOT NULL \(only) GROUP BY portion ->> 'version' ORDER BY last DESC
            """).fetchAll(db).compactMap { row in
            // It leads with the entry's updated_at, a fixed-width instant.
            (try? row.json("portion") as FoodPortion).map { ($0, Instant.parse(String((row["last"] as String).prefix(24)))) }
        }
    }
}

extension Food {
    /// The food with this id, or the one it turned out to be, as `FoodBook.current`.
    static func current(_ id: String, in db: Database) throws -> Food? {
        guard var food = try fetchOne(db, key: id) else { return nil }
        var seen: Set = [food.id]
        while let into = food.mergedInto, let next = try fetchOne(db, key: into), seen.insert(into).inserted { food = next }
        return food
    }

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

    /// The owner's foods and recipes: what they made or scanned, and neither a place's menu, which is on its page, nor
    /// plain foods as the USDA has them, which are a search away. Each as it was last eaten, that one first, and after them
    /// those never eaten, the newest first.
    static let library = DatabaseQuery([Helping]()) { db in
        let foods = try readable(db, Food.filter(Column("archived") == false && Column("kind") != Kind.quickAdd.rawValue && Column("place_id") == nil)
            .filter(sql: "EXISTS (SELECT 1 FROM food_versions WHERE id = foods.version_id AND (source <> ? OR foods.kind <> ?))", arguments: [FoodVersion.Source.usda.rawValue, Kind.plain.rawValue]))
        let last = try FoodEntry.last(db, of: foods.map(\.id)).map(\.portion)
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
        var book = try of(portions, in: db)
        let current = Set(portions.flatMap(\.versions).compactMap { book.food(ofVersion: $0)?.versionID }).subtracting(book.versions.keys)
        if !current.isEmpty { book.add(try of(current.map { FoodPortion(version: $0, amount: FoodAmount(servings: 1)) }, in: db)) }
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
