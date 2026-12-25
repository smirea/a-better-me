import Foundation
import GRDB

/// What is in a version of a food: one value and one column, because numbers for 170 g mean nothing beside a `per` of
/// 100 g.
struct FoodContents: Hashable, Sendable {
    /// What the numbers and components are for: grams or mL whenever they are known, else servings (a recipe's 4).
    var per: FoodAmount
    /// Measured or published amounts. One missing here is the sum of the components'.
    var nutrients: NutrientAmounts?
    /// The nutrients above that are estimates.
    var estimated: [NutrientID] = []
    /// What it is made of, in order.
    var components: [FoodComponent] = []
    /// What `per` weighs when it is in servings: a recipe's cooked weight.
    var grams: Double?
    /// Sizes that weigh something else in this version than in the food, from before two foods were merged.
    var sizes: [FoodSize] = []

    init(per: FoodAmount, nutrients: NutrientAmounts? = nil, components: [FoodComponent] = [], grams: Double? = nil) {
        self.per = per
        self.nutrients = nutrients
        self.components = components
        self.grams = grams
    }

    /// The components in the food's own numbers.
    var included: [FoodComponent] { components.filter { $0.optional != .extra } }
}

extension FoodContents: Codable {
    private enum Key: String, CodingKey { case per, nutrients, estimated, components, grams, sizes }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: Key.self)
        per = try container.decode(FoodAmount.self, forKey: .per)
        nutrients = try container.decodeIfPresent(NutrientAmounts.self, forKey: .nutrients)
        estimated = try container.decodeIfPresent([NutrientID].self, forKey: .estimated) ?? []
        components = try container.decodeIfPresent([FoodComponent].self, forKey: .components) ?? []
        grams = try container.decodeIfPresent(Double.self, forKey: .grams)
        sizes = try container.decodeIfPresent([FoodSize].self, forKey: .sizes) ?? []
    }

    /// An empty list is left out, as the server's validator wants it.
    func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: Key.self)
        try container.encode(per, forKey: .per)
        try container.encodeIfPresent(nutrients, forKey: .nutrients)
        if !estimated.isEmpty { try container.encode(estimated, forKey: .estimated) }
        if !components.isEmpty { try container.encode(components, forKey: .components) }
        try container.encodeIfPresent(grams, forKey: .grams)
        if !sizes.isEmpty { try container.encode(sizes, forKey: .sizes) }
    }
}

/// A row of the synced `food_versions` table: what is known about a food for a stretch of time. A fix edits the row, so
/// every day, favorite, and recipe using it follows; a change from now on adds a row and moves `Food.versionID`.
struct FoodVersion: Stamped {
    static let table = "food_versions"

    /// Where the numbers are from. `published` is a restaurant's or store's own nutrition, `owner` typed by hand.
    enum Source: String, Codable, Sendable {
        case label, published, usda, openFoodFacts = "open_food_facts", owner, estimate, macrofactor
    }

    var id: String
    var foodID: String
    var contents: FoodContents
    /// The ingredients statement as the package prints it. Shown and searched, never counted.
    var ingredients: String?
    var source: Source
    /// The page the numbers are from.
    var sourceURL: String?
    var sourceNote: String?
    var createdAt: Date
    var updatedAt: Date

    init(id: String = UUID().uuidString.lowercased(), of foodID: String, _ contents: FoodContents, source: Source = .owner, at date: Date = .now) {
        self.id = id
        self.foodID = foodID
        self.contents = contents
        self.source = source
        createdAt = date
        updatedAt = date
    }

    init(row: Row) throws {
        id = row["id"]
        foodID = row["food_id"]
        contents = try row.json("contents")
        ingredients = row["ingredients"]
        source = (row["source"] as String?).flatMap(Source.init(rawValue:)) ?? .owner
        sourceURL = row["source_url"]
        sourceNote = row["source_note"]
        createdAt = try row.instant("created_at")
        updatedAt = try row.instant("updated_at")
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = id
        container["food_id"] = foodID
        container["contents"] = try RowJSON.text(contents)
        container["ingredients"] = ingredients
        container["source"] = source.rawValue
        container["source_url"] = sourceURL
        container["source_note"] = sourceNote
        container["created_at"] = Instant.text(createdAt)
        container["updated_at"] = Instant.text(updatedAt)
    }
}
