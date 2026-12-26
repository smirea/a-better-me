import Foundation
import GRDB

/// A row of the synced `foods` table: anything that can be eaten. It holds what it is called and how it looks; its
/// numbers are its versions' (`docs/decisions/food-data.md`).
struct Food: Stamped {
    static let table = "foods"

    enum Kind: String, Codable, Sendable {
        /// The generic food many packages can be: eggs, olive oil.
        case plain
        /// One brand's own food, whose label agrees with no plain one.
        case product
        /// Cooked and sold ready to eat.
        case dish
        /// Made of components.
        case recipe
        /// Typed numbers. Search, the library, and meals skip it.
        case quickAdd = "quick_add"
    }

    /// `usda-<fdcId>` for a USDA food, `gtin-<14 digits>` for one first met by its barcode, else a lowercase UUID.
    var id: String
    var kind: Kind
    var name: String
    /// One or two words for tight rows, when `name` is longer than that.
    var shortName: String?
    var brand: String?
    var icon: String?
    /// The picture id (`PictureFiles`) of the package photo that stands in for the icon.
    var image: String?
    /// The place whose menu item this is, listed on its page rather than in the library.
    var placeID: UUID?
    /// The version a new log, favorite, or recipe uses. Past entries name their own.
    var versionID: String?
    /// The food this one turned out to be.
    var mergedInto: String?
    /// The first is the one offered first.
    var sizes: [FoodSize] = []
    var isArchived = false
    var notes = ""
    /// A recipe's layout, preparation, and page.
    var sections = IngredientSections()
    var steps: [String] = []
    var prepMinutes: Int?
    var cookMinutes: Int?
    var link: String?
    var createdAt: Date
    var updatedAt: Date

    init(id: String = UUID().uuidString.lowercased(), _ kind: Kind, name: String, brand: String? = nil, sizes: [FoodSize] = [], at date: Date = .now) {
        self.id = id
        self.kind = kind
        self.name = name
        self.brand = brand
        self.sizes = sizes
        createdAt = date
        updatedAt = date
    }

    /// "Protein Bar By Barebells", as MacroFactor names branded foods. A plain food is the same whoever packed it, so it
    /// shows no brand, and "Coca-Cola" already says it.
    var displayName: String { Self.displayName(name, brand: shownBrand) }

    static func displayName(_ name: String, brand: String?) -> String {
        guard let brand, !brand.isEmpty, !name.localizedCaseInsensitiveContains(brand) else { return name }
        return "\(name) By \(brand)"
    }

    var shownBrand: String? { kind == .plain || brand?.isEmpty != false ? nil : brand }

    func hasName(of other: Food) -> Bool { [name, brand ?? ""].map { $0.lowercased() } == [other.name, other.brand ?? ""].map { $0.lowercased() } }

    static let quickAddName = "Quick Add"

    /// A quick add's name as typed, trimmed, or "Quick Add" when left blank.
    static func quickAddName(_ typed: String?) -> String {
        let trimmed = typed?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        return trimmed.isEmpty ? quickAddName : trimmed
    }

    init(row: Row) throws {
        id = row["id"]
        kind = (row["kind"] as String?).flatMap(Kind.init(rawValue:)) ?? .product
        name = row["name"]
        shortName = row["short_name"]
        brand = row["brand"]
        icon = row["icon"]
        image = row["image"]
        placeID = row.optionalUUID("place_id")
        versionID = row["version_id"]
        mergedInto = row["merged_into"]
        sizes = try row.json("sizes")
        isArchived = row.flag("archived")
        notes = row["notes"] ?? ""
        // Lenient: a layout it cannot read never hides the recipe, which reads as one section instead.
        sections = (row["ingredient_sections"] as String?).flatMap { try? RowJSON.decoder.decode(IngredientSections.self, from: Data($0.utf8)) } ?? IngredientSections()
        steps = try (row["steps"] as String?).map { try RowJSON.decoder.decode([String].self, from: Data($0.utf8)) } ?? []
        prepMinutes = row["prep_minutes"]
        cookMinutes = row["cook_minutes"]
        link = row["link"]
        createdAt = try row.instant("created_at")
        updatedAt = try row.instant("updated_at")
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = id
        container["kind"] = kind.rawValue
        container["name"] = name
        container["short_name"] = shortName
        container["brand"] = brand
        container["icon"] = icon
        container["image"] = image
        container["place_id"] = placeID.map(Place.key)
        container["version_id"] = versionID
        container["merged_into"] = mergedInto
        container["sizes"] = try RowJSON.text(sizes)
        container["archived"] = isArchived ? 1 : 0
        container["notes"] = notes
        container["ingredient_sections"] = sections == IngredientSections() ? nil : try RowJSON.text(sections)
        container["steps"] = steps.isEmpty ? nil : try RowJSON.text(steps)
        container["prep_minutes"] = prepMinutes
        container["cook_minutes"] = cookMinutes
        container["link"] = link
        container["created_at"] = Instant.text(createdAt)
        container["updated_at"] = Instant.text(updatedAt)
    }
}
