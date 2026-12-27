import Foundation
import GRDB

/// What kind of place a place is, which picks its default glyph and its line under the name.
enum PlaceKind: String, CaseIterable, Codable, Identifiable, Sendable {
    case restaurant, cafe, fastFood = "fast_food", foodTruck = "food_truck", market, bakery, bar, cafeteria, home, other

    var id: Self { self }

    var label: String {
        switch self {
        case .restaurant: "Restaurant"
        case .cafe: "Café"
        case .fastFood: "Fast Food"
        case .foodTruck: "Food Truck"
        case .market: "Market"
        case .bakery: "Bakery"
        case .bar: "Bar"
        case .cafeteria: "Cafeteria"
        case .home: "Someone's Home"
        case .other: "Other"
        }
    }
}

/// A row of the synced `places` table: somewhere food is bought or eaten away from home. Its menu items are the foods
/// naming it (`Food.placeID`), and its visits are the entries naming it.
struct Place: Stamped {
    static let table = "places"

    var id: UUID
    var name: String
    var kind: PlaceKind?
    /// A food icon's name or an emoji, drawn when there is no logo picture.
    var icon: String?
    /// The logo's picture id (`PictureFiles`), lowercase.
    var image: String?
    var mapsURL: String?
    /// Its website, or the page its published nutrition is on.
    var url: String?
    var notes = ""
    var isArchived = false
    var createdAt: Date
    var updatedAt: Date

    /// Everyone's, with a menu the server knows (`CHAIN` in `server/src/food/menus.ts`), so not the owner's to delete.
    var isChain: Bool { Self.isChain(id) }
    static func isChain(_ id: UUID) -> Bool { key(id).hasPrefix("00000000-") }

    init(id: UUID = UUID(), name: String, kind: PlaceKind? = nil, at date: Date = .now) {
        self.id = id
        self.name = name
        self.kind = kind
        createdAt = date
        updatedAt = date
    }

    init(row: Row) throws {
        id = try row.uuid("id")
        name = row["name"]
        kind = (row["kind"] as String?).flatMap(PlaceKind.init(rawValue:))
        icon = row["icon"]
        image = row["image"]
        mapsURL = row["maps_url"]
        url = row["url"]
        notes = row["notes"] ?? ""
        isArchived = row.flag("archived")
        createdAt = try row.instant("created_at")
        updatedAt = try row.instant("updated_at")
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = key
        container["name"] = name
        container["kind"] = kind?.rawValue
        container["icon"] = icon
        container["image"] = image
        container["maps_url"] = mapsURL
        container["url"] = url
        container["notes"] = notes
        container["archived"] = isArchived ? 1 : 0
        container["created_at"] = Instant.text(createdAt)
        container["updated_at"] = Instant.text(updatedAt)
    }
}

extension Row {
    /// A nullable UUID column; text that is no UUID reads as none.
    func optionalUUID(_ column: String) -> UUID? {
        (self[column] as String?).flatMap(UUID.init(uuidString:))
    }
}
