import Foundation
import GRDB
import Synchronization

/// The whole log, a day at a time. A day is worked out again only when one of its own rows changed; the rest costs a
/// fetch of raw text and no decoding, as in `SessionHistory`. Every kept day is checked against the rows it came from,
/// so one cache serves the Dashboard, Strategy, and Health.
enum FoodLogDays {
    struct Day: Sendable {
        /// The entries as stored, nil for a day that has only a day row.
        fileprivate var entries: Entries?
        fileprivate var row: NutritionDay?
        /// False while one of its entries can't be read.
        fileprivate var isWhole: Bool

        var log: NutritionLogDay
        /// Differs when what Health would hold for the day does.
        var digest: Int
    }

    fileprivate struct Entries: Equatable, Sendable {
        var text: String
        var count: Int
    }

    private struct Kept: Sendable {
        /// What of a food, a version, or a package decides what an entry holds, by table and id. A merge counts once the
        /// food it names is here.
        var foods: [String: String] = [:]
        var days: [CalendarDay: Day] = [:]
    }

    private static let kept = Mutex(Kept())

    static func read(_ db: Database) throws -> [CalendarDay: Day] {
        var entries: [CalendarDay: Entries] = [:]
        for row in try Row.fetchAll(db, sql: """
            SELECT day, count(*) AS count, group_concat(concat_ws(' ', id, minute, portion), char(10) ORDER BY id) AS text
            FROM food_entries GROUP BY day
            """) {
            guard let day = try? row.day("day") else {
                LocalStore.log.error("\(row["count"] as Int) entries have no day that can be read")
                continue
            }
            entries[day] = Entries(text: row["text"], count: row["count"])
        }
        let rows = try Dictionary(NutritionDay.readable(db).map { ($0.id, $0) }, uniquingKeysWith: { $1 })
        let foods = try Dictionary(uniqueKeysWithValues: Row.fetchAll(db, sql: """
            SELECT 'food ' || id, json_array(name, sizes, (SELECT id FROM foods home WHERE home.id = foods.merged_into)) FROM foods
            UNION ALL SELECT 'version ' || id, json_array(food_id, contents) FROM food_versions
            UNION ALL SELECT 'product ' || id, json_array(food_id, grams, milliliters) FROM food_products
            """).map { ($0[0] as String, $0[1] as String) })

        return try kept.withLock { kept in
            // One that is new changes no day that could be read without it. Any other change may be inside any recipe.
            let moved = kept.foods.contains { foods[$0.key] != $0.value }
            var days = moved ? [:] : kept.days.filter { $1.isWhole && $1.entries == entries[$0] && $1.row == rows[$0] }
            let changed = Set(entries.keys).union(rows.keys).subtracting(days.keys)
            let request = FoodEntry.filter(changed.map(\.description).contains(Column("day"))).order(Column("id"))
            let logged = try Dictionary(grouping: LoggedFood.read(db, request), by: \.day)
            for day in changed {
                let foods = logged[day] ?? []
                var digest = Hasher()
                for food in foods {
                    digest.combine(food.id)
                    digest.combine(food.minute)
                    digest.combine(food.food.name)
                    digest.combine(food.amounts)
                }
                digest.combine(rows[day]?.override)
                days[day] = Day(
                    entries: entries[day], row: rows[day], isWhole: foods.count == entries[day]?.count ?? 0,
                    log: NutritionLogDay(day: day, entries: foods, row: rows[day]), digest: digest.finalize()
                )
            }
            kept = Kept(foods: foods, days: days)
            return days
        }
    }
}
