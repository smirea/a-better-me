import Foundation
import GRDB

/// A place as the library lists it: how often and when it was last visited, and how big its menu is.
struct PlaceListing: Hashable, Identifiable, Sendable {
    let place: Place
    /// Days with an entry eaten there.
    let visits: Int
    let lastVisit: CalendarDay?
    let items: Int

    var id: UUID { place.id }
}

/// One visit to a place: the entries eaten there in one meal section of a day.
struct PlaceVisit: Hashable, Identifiable, Sendable {
    let day: CalendarDay
    let section: MealSection
    let entries: [FoodEntry]
    let totals: NutrientAmounts

    var id: String { "\(day)/\(section.id)" }

    /// The entries grouped by day and the section each shows in, the newest visit first, each in the order eaten.
    static func visits(_ entries: [FoodEntry], sections: [MealSection]) -> [PlaceVisit] {
        let grouped = Dictionary(grouping: entries) { VisitKey(day: $0.day, section: sections.section(of: $0).id) }
        return grouped.map { key, entries in
            let ordered = entries.sorted { ($0.minute, $0.createdAt) < ($1.minute, $1.createdAt) }
            return PlaceVisit(day: key.day, section: sections.section(of: ordered[0]), entries: ordered, totals: ordered.totals)
        }
        .sorted { ($0.day, $0.entries[0].minute) > ($1.day, $1.entries[0].minute) }
    }

    private struct VisitKey: Hashable {
        let day: CalendarDay
        let section: String
    }
}

/// A menu item: a custom food or recipe of the place, with how many times it was eaten.
struct PlaceMenuItem: Hashable, Identifiable, Sendable {
    enum Item: Hashable, Sendable {
        case food(Food), recipe(Recipe)
    }

    let item: Item
    let timesLogged: Int

    var id: String { key }
    var key: String {
        switch item {
        case let .food(food): food.id
        case let .recipe(recipe): recipe.key
        }
    }

    var snapshot: FoodSnapshot {
        switch item {
        case let .food(food): food.snapshot
        case let .recipe(recipe): recipe.snapshot
        }
    }

    /// Most eaten first, then by name, so the usual order is at the top.
    static func menu(foods: [Food], recipes: [Recipe], entries: [FoodEntry]) -> [PlaceMenuItem] {
        var counts: [String: Int] = [:]
        for entry in entries {
            guard let key = entry.linkedID ?? entry.food.foodID else { continue }
            counts[key, default: 0] += 1
        }
        let items = foods.map { Item.food($0) } + recipes.map { Item.recipe($0) }
        return items.map { item in
            let menuItem = PlaceMenuItem(item: item, timesLogged: 0)
            return PlaceMenuItem(item: item, timesLogged: counts[menuItem.key] ?? 0)
        }
        .sorted { ($1.timesLogged, $0.snapshot.name.lowercased()) < ($0.timesLogged, $1.snapshot.name.lowercased()) }
    }
}

/// A place's page: the place, its menu, and its visits.
struct PlacePage: Hashable, Sendable {
    let place: Place
    let menu: [PlaceMenuItem]
    let visits: [PlaceVisit]
}

extension Place {
    /// Every place, archived ones too, by id: an old visit still names its place, and a picker still shows the one
    /// an item or entry is at.
    static let byID = DatabaseQuery([UUID: Place]()) { db in
        Dictionary(try Place.fetchAll(db).map { ($0.id, $0) }) { first, _ in first }
    }

    /// Every place, archived ones too, by name, sorted here off the main thread for the pickers.
    static let byName = DatabaseQuery([Place]()) { db in
        try Place.fetchAll(db).sorted { $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending }
    }

    /// The library's places, the most recently visited first and never-visited ones last by name.
    static let listings = DatabaseQuery([PlaceListing]()) { db in
        let places = try Place.filter(Column("archived") == false).fetchAll(db)
        var visits: [String: (days: Int, last: String)] = [:]
        let visitRows = try Row.fetchAll(db, sql: """
            SELECT place_id, COUNT(DISTINCT day) AS days, MAX(day) AS last FROM food_entries
            WHERE place_id IS NOT NULL GROUP BY place_id
            """)
        for row in visitRows {
            visits[row["place_id"]] = (row["days"], row["last"])
        }
        var items: [String: Int] = [:]
        for table in [Food.table, Recipe.table] {
            for row in try Row.fetchAll(db, sql: "SELECT place_id, COUNT(*) AS n FROM \(table) WHERE place_id IS NOT NULL AND archived = 0 GROUP BY place_id") {
                items[row["place_id"], default: 0] += row["n"] as Int
            }
        }
        return places.map { place in
            let visit = visits[place.key]
            return PlaceListing(place: place, visits: visit?.days ?? 0, lastVisit: visit.flatMap { CalendarDay($0.last) }, items: items[place.key] ?? 0)
        }
        .sorted { a, b in
            if a.lastVisit != b.lastVisit { return (a.lastVisit?.description ?? "") > (b.lastVisit?.description ?? "") }
            return a.place.name.localizedCaseInsensitiveCompare(b.place.name) == .orderedAscending
        }
    }

    static func page(_ id: UUID) -> DatabaseQuery<PlacePage?> {
        DatabaseQuery(nil) { db in
            guard let place = try Place.fetchOne(db, key: Place.key(id)) else { return nil }
            let key = Place.key(id)
            let entries = try FoodEntry.filter(Column("place_id") == key).fetchAll(db)
            let foods = try Food.filter(Column("place_id") == key && Column("archived") == false).fetchAll(db)
            let recipes = try Recipe.filter(Column("place_id") == key && Column("archived") == false).fetchAll(db)
            return PlacePage(
                place: place,
                menu: PlaceMenuItem.menu(foods: foods, recipes: recipes, entries: entries),
                visits: PlaceVisit.visits(entries, sections: try MealSection.current(db))
            )
        }
    }
}
