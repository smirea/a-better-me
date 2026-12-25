import Foundation
import GRDB

/// A row of the synced `food_products` table: one package on a shelf and the food it is.
struct FoodProduct: Stamped {
    static let table = "food_products"

    /// The numbers as its own label prints them, when the food's are not this label's. Never counted.
    struct Label: Hashable, Codable, Sendable {
        var per: FoodAmount
        var nutrients: NutrientAmounts
        var ingredients: String?
    }

    /// The barcode as 14 digits, or `<store>-<item code>` for a store's own label.
    var id: String
    var foodID: String
    var brand: String?
    var name: String
    var store: String?
    /// What one whole package holds, which is its `container` size.
    var grams: Double?
    var milliliters: Double?
    var image: String?
    var label: Label?
    var createdAt: Date
    var updatedAt: Date

    /// Whether it is a `container` to measure in.
    var isWeighed: Bool { (grams ?? 0) > 0 || (milliliters ?? 0) > 0 }
    var container: FoodSize? { isWeighed ? FoodSize(FoodAmount.containerUnit, grams: grams, milliliters: milliliters) : nil }

    init(id: String, of foodID: String, name: String, at date: Date = .now) {
        self.id = id
        self.foodID = foodID
        self.name = name
        createdAt = date
        updatedAt = date
    }

    init(row: Row) throws {
        id = row["id"]
        foodID = row["food_id"]
        brand = row["brand"]
        name = row["name"]
        store = row["store"]
        grams = row["grams"]
        milliliters = row["milliliters"]
        image = row["image"]
        label = try (row["label"] as String?).map { try RowJSON.decoder.decode(Label.self, from: Data($0.utf8)) }
        createdAt = try row.instant("created_at")
        updatedAt = try row.instant("updated_at")
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = id
        container["food_id"] = foodID
        container["brand"] = brand
        container["name"] = name
        container["store"] = store
        container["grams"] = grams
        container["milliliters"] = milliliters
        container["image"] = image
        container["label"] = try label.map(RowJSON.text)
        container["created_at"] = Instant.text(createdAt)
        container["updated_at"] = Instant.text(updatedAt)
    }
}
