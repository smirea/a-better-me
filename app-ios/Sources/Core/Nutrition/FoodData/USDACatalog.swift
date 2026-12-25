import Foundation
import GRDB

/// The bundled USDA generic foods, `Resources/Nutrition/usda-foods.sqlite`, made by `app-ios/scripts/usda-foods.ts`
/// from SR Legacy and the few staples it lacks. The foods people really eat have the names and sizes of
/// `shared/food/plain-foods.json`; the rest keep USDA's description. Names load into memory once, about 6,700 rows; the
/// rest is decoded only for the rows a search returns.
final class USDACatalog: Sendable {
    struct Entry: Sendable {
        let fdcID: Int
        /// A plain food's name, short name, and aliases, or a USDA description.
        let text: FoodText
        /// The name and aliases, without the short name, which a food's kinds share. An alias of just the food's word is how
        /// the list says which kind is meant: "soy milk" is the unsweetened one, "peas" the cooked ones.
        let said: Set<[String]>
        /// USDA's description of a plain food. It is still searched, but does not earn the food's prior: "chicken soup" is
        /// not the broth USDA files under "Soup, chicken broth". Its first part says what kind of food this is, which
        /// orders names that match alike: for "egg", egg white ("Egg, white") before egg noodles ("Noodles, egg").
        let description: FoodText?
        /// The generator's ranking nudge: plus for plain foods, minus for brands and dishes.
        let prior: Double

        func score(_ terms: [String]) -> Double? {
            guard let description else { return text.score(terms).map { $0 + prior } }
            return text.score(terms).map { $0 + prior + 2 * description.headCoverage(terms) + (said.contains(terms) ? 3 : 0) }
                ?? description.score(terms)
        }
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

    /// In the order equal matches list: plain foods by name, which puts a food's cooked, dry, and raw side by side, then
    /// the shortest description.
    let entries: [Entry]
    /// What people call each plain food, by food id, so one that is stored is found by the same words.
    let aliases: [String: FoodText]
    private let database: DatabaseQueue

    init(_ database: DatabaseQueue) throws {
        self.database = database
        entries = try database.read { db in
            try Row.fetchAll(db, sql: """
                SELECT fdc_id, name, short_name, aliases, description, prior FROM foods
                ORDER BY description IS NULL, CASE WHEN description IS NULL THEN length(name) END, name, fdc_id
                """).map { row in
                let aliases: [String]? = try (row["aliases"] as String?).map { try RowJSON.decoder.decode([String].self, from: Data($0.utf8)) }
                let short: String? = row["short_name"], description: String? = row["description"]
                return Entry(
                    fdcID: row["fdc_id"], text: FoodText(row["name"], aliases: [short].compactMap(\.self) + (aliases ?? [])),
                    said: Set(([row["name"]] + (aliases ?? [])).map(FoodText.terms)),
                    description: description.map { FoodText($0) }, prior: row["prior"]
                )
            }
        }
        aliases = Dictionary(uniqueKeysWithValues: entries.filter { $0.description != nil }.map { ("usda-\($0.fdcID)", $0.text) })
    }

    /// The best `limit` matches for `terms`, best first.
    func search(_ terms: [String], limit: Int) -> [Entry] {
        var matches: [(score: Double, index: Int)] = []
        for (index, entry) in entries.enumerated() {
            if let score = entry.score(terms) { matches.append((score, index)) }
        }
        return matches.sorted { ($0.score, -$0.index) > ($1.score, -$1.index) }.prefix(limit).map { entries[$0.index] }
    }

    /// Whether the food with this id has all of `terms` in the first part of a name or of its description. One that isn't
    /// USDA's always does: the owner named it.
    func opens(_ id: String, with terms: [String]) -> Bool {
        guard let entry = entries.first(where: { "usda-\($0.fdcID)" == id }) else { return true }
        return entry.text.opens(with: terms) || entry.description?.opens(with: terms) == true
    }

    /// The food USDA describes in exactly these words, whatever it is called here. A description of a food's twin, which
    /// differs only in a lab ("with salt"), is that food.
    func id(described description: String) throws -> Int? {
        try database.read { db in
            try Int.fetchOne(db, sql: """
                SELECT fdc_id FROM foods WHERE coalesce(description, name) = :text COLLATE NOCASE
                UNION ALL SELECT fdc_id FROM twins WHERE description = :text COLLATE NOCASE LIMIT 1
                """, arguments: ["text": description])
        }
    }

    /// The foods with these ids as the rows the app stores, keyed by id; unknown ids are left out. Both ids follow from
    /// the USDA's, so two devices that log a food make the same rows.
    func foods(_ ids: [Int]) throws -> [Int: FoundFood] {
        guard !ids.isEmpty else { return [:] }
        let rows = try database.read { db in
            try Row.fetchAll(db, sql: "SELECT fdc_id, name, short_name, nutrients, sizes FROM foods WHERE fdc_id IN (\(ids.map(String.init).joined(separator: ",")))")
        }
        return try Dictionary(uniqueKeysWithValues: rows.map { row in
            let id: Int = row["fdc_id"]
            let found = Date(timeIntervalSince1970: 0)
            var food = Food(id: "usda-\(id)", .plain, name: row["name"], sizes: try row.json("sizes"), at: found)
            food.shortName = row["short_name"]
            let contents = FoodContents(per: FoodAmount(100, .g), nutrients: try row.json("nutrients"))
            return (id, FoundFood(food, FoodVersion(id: "\(food.id)-v1", of: food.id, contents, source: .usda, at: found)))
        })
    }
}
