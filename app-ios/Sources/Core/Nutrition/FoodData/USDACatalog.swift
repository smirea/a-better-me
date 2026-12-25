import Foundation
import GRDB

/// The bundled USDA generic foods, `Resources/Nutrition/usda-foods.sqlite`, made by `app-ios/scripts/usda-foods.ts`
/// from SR Legacy. Names and ranking priors load into memory once, about 7,300 rows; the rest is decoded only for the
/// rows a search returns.
final class USDACatalog: Sendable {
    struct Entry: Sendable {
        let fdcID: Int
        let name: String
        let text: FoodText
        /// The generator's ranking nudge: plus for the staples an owner expects first, minus for brands and dishes.
        let prior: Double
    }

    static let bundled: USDACatalog = {
        guard let url = Bundle.core.url(forResource: "usda-foods", withExtension: "sqlite") else {
            fatalError("Missing usda-foods.sqlite in the app bundle. Run bun app-ios/scripts/usda-foods.ts.")
        }
        do {
            var configuration = Configuration()
            configuration.readonly = true
            return try USDACatalog(DatabaseQueue(path: url.path, configuration: configuration))
        } catch {
            fatalError("usda-foods.sqlite does not open: \(error)")
        }
    }()

    let entries: [Entry]
    private let database: DatabaseQueue

    init(_ database: DatabaseQueue) throws {
        self.database = database
        entries = try database.read { db in
            try Row.fetchAll(db, sql: "SELECT fdc_id, name, prior FROM foods ORDER BY fdc_id").map { row in
                let name: String = row["name"]
                return Entry(fdcID: row["fdc_id"], name: name, text: FoodText(name), prior: row["prior"])
            }
        }
    }

    /// The best `limit` matches for `terms`, best first, each with its score including the prior.
    func search(_ terms: [String], limit: Int) -> [(entry: Entry, score: Double)] {
        var matches: [(entry: Entry, score: Double)] = []
        for entry in entries {
            if let score = entry.text.score(terms) { matches.append((entry, score + entry.prior)) }
        }
        return Array(matches.sorted { ($0.score, -$0.entry.name.count) > ($1.score, -$1.entry.name.count) }.prefix(limit))
    }

    /// The foods with these ids as the rows the app stores, keyed by id; unknown ids are left out. Both ids follow from
    /// the USDA's, so two devices that log a food make the same rows.
    func foods(_ ids: [Int]) throws -> [Int: FoundFood] {
        guard !ids.isEmpty else { return [:] }
        let rows = try database.read { db in
            try Row.fetchAll(db, sql: "SELECT fdc_id, name, nutrients, sizes FROM foods WHERE fdc_id IN (\(ids.map(String.init).joined(separator: ",")))")
        }
        return try Dictionary(uniqueKeysWithValues: rows.map { row in
            let id: Int = row["fdc_id"]
            let found = Date(timeIntervalSince1970: 0)
            let food = Food(id: "usda-\(id)", .plain, name: row["name"], sizes: try row.json("sizes"), at: found)
            let contents = FoodContents(per: FoodAmount(100, .g), nutrients: try row.json("nutrients"))
            return (id, FoundFood(food, FoodVersion(id: "\(food.id)-v1", of: food.id, contents, source: .usda, at: found)))
        })
    }
}
