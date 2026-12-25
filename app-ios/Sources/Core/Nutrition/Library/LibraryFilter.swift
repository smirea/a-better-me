import Foundation

/// Filtering and sorting for the library lists. Every word of the query must appear in the name or brand.
enum LibraryFilter {
    static func menu(_ items: [PlaceMenuItem], matching query: String) -> [PlaceMenuItem] {
        items.filter { matches($0.helping.food, query) }
    }

    /// `foods` are in the order they were last eaten (`Food.library`).
    static func foods(_ foods: [Helping], matching query: String, sort: LibrarySort = .lastEaten) -> [Helping] {
        let matching = foods.filter { matches($0.food, query) }
        return switch sort {
        case .lastEaten: matching
        case .created: matching.sorted { $0.food.createdAt > $1.food.createdAt }
        case .modified: matching.sorted { modified($0) > modified($1) }
        case .aToZ: matching.sorted { $0.food.name.localizedStandardCompare($1.food.name) == .orderedAscending }
        case .zToA: matching.sorted { $0.food.name.localizedStandardCompare($1.food.name) == .orderedDescending }
        }
    }

    /// Favorites keep their saved order, oldest first.
    static func favorites(_ favorites: [FavoriteFood], matching query: String) -> [FavoriteFood] {
        favorites.filter { matches($0.food, query) }
    }

    /// Fixing its numbers changes the version and not the food.
    private static func modified(_ helping: Helping) -> Date { max(helping.food.updatedAt, helping.version.updatedAt) }

    private static func matches(_ food: Food, _ query: String) -> Bool {
        let name = food.displayName
        return query.split(separator: " ").allSatisfy { name.localizedStandardContains($0) }
    }
}

/// The library's sort menu, remembered when another is picked. Last Eaten, Created, and Modified start with the most recent.
enum LibrarySort: String, CaseIterable, Identifiable {
    static let storageKey = "nutrition.library.sort"

    case lastEaten = "Last Eaten", created = "Created", modified = "Modified", aToZ = "A–Z", zToA = "Z–A"

    var id: Self { self }
}
