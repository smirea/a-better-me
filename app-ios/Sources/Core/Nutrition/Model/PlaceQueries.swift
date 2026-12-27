import Foundation
import GRDB

/// A place as the library lists it: how often and when it was last visited, and how big its menu is.
struct PlaceListing: Hashable, Identifiable, Sendable {
    let place: Place
    /// Days with an entry eaten there.
    let visits: Int
    let lastVisit: CalendarDay?
    let items: Int
    /// Off for a chain the owner has nothing of.
    var isStored = true

    var id: UUID { place.id }

    /// The owner's places, then the chains that are not among them, by name. A chain counts all it sells.
    static func all(_ stored: [PlaceListing], chains: [GlobalPlace]) -> [PlaceListing] {
        let sizes = Dictionary(chains.map { ($0.place.id, $0.itemCount) }) { first, _ in first }
        let ids = Set(stored.map(\.id))
        return stored.map { PlaceListing(place: $0.place, visits: $0.visits, lastVisit: $0.lastVisit, items: max($0.items, sizes[$0.id] ?? 0)) }
            + chains.filter { !ids.contains($0.place.id) }.sorted { $0.place.name < $1.place.name }.map { PlaceListing(place: $0.place, visits: 0, lastVisit: nil, items: $0.itemCount, isStored: false) }
    }
}

/// One visit to a place: the entries eaten there in one meal section of a day.
struct PlaceVisit: Hashable, Identifiable, Sendable {
    let day: CalendarDay
    let section: MealSection
    let entries: [LoggedFood]
    let totals: NutrientAmounts

    var id: String { "\(day)/\(section.id)" }

    /// The entries grouped by day and the section each shows in, the newest visit first, each in the order eaten.
    static func visits(_ entries: [LoggedFood], sections: [MealSection]) -> [PlaceVisit] {
        let grouped = Dictionary(grouping: entries) { VisitKey(day: $0.day, section: sections.section(of: $0.entry).id) }
        return grouped.map { key, entries in
            let ordered = entries.sorted { ($0.minute, $0.createdAt) < ($1.minute, $1.createdAt) }
            return PlaceVisit(day: key.day, section: sections.section(of: ordered[0].entry), entries: ordered, totals: ordered.totals)
        }
        .sorted { ($0.day, $0.entries[0].minute) > ($1.day, $1.entries[0].minute) }
    }

    private struct VisitKey: Hashable {
        let day: CalendarDay
        let section: String
    }
}

/// A menu item: a food of the place as it was last eaten, with how many times it was eaten there.
struct PlaceMenuItem: Hashable, Identifiable, Sendable {
    let helping: Helping
    let timesLogged: Int
    /// What a chain sells and the owner never had, which logging it stores.
    var found: FoundFood?

    var id: String { helping.food.id }

    /// Most eaten first, then by name, so the usual order is at the top.
    static func menu(_ foods: [Helping], timesLogged: [String: Int]) -> [PlaceMenuItem] {
        foods.map { PlaceMenuItem(helping: $0, timesLogged: timesLogged[$0.food.id] ?? 0) }
            .sorted { ($1.timesLogged, $0.helping.food.name.lowercased()) < ($0.timesLogged, $1.helping.food.name.lowercased()) }
    }
}

/// A place's page: the place, its menu, and its visits.
struct PlacePage: Hashable, Sendable {
    let place: Place
    let menu: [PlaceMenuItem]
    let visits: [PlaceVisit]
    /// The foods that became another one, which then stands for them.
    var merged: Set<String> = []

    /// The page of a chain, with everything it sells after what the owner has of it.
    static func of(_ stored: PlacePage?, chain: GlobalMenu?) -> PlacePage? {
        guard let chain else { return stored }
        guard let stored else { return PlacePage(place: chain.place, menu: chain.items, visits: []) }
        let ids = stored.merged.union(stored.menu.map(\.id))
        return PlacePage(place: stored.place, menu: stored.menu + chain.items.filter { !ids.contains($0.id) }, visits: stored.visits)
    }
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
        for row in try Row.fetchAll(db, sql: "SELECT place_id, COUNT(*) AS n FROM foods WHERE place_id IS NOT NULL AND archived = 0 GROUP BY place_id") {
            items[row["place_id"]] = row["n"]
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
            let key = Place.key(id)
            let eaten = try FoodEntry.readable(db, FoodEntry.filter(Column("place_id") == key))
            let items = try Food.readable(db, Food.filter(Column("place_id") == key && Column("archived") == false))
            let menu = items.compactMap(\.versionID).map { FoodPortion(version: $0, amount: FoodAmount(servings: 1)) }
            // Wherever it was eaten, as everything else that offers the food again.
            let last = try FoodEntry.last(db, of: items.map(\.id)).map(\.portion)
            let book = try FoodBook.now(eaten.map(\.portion) + last + menu, in: db)
            let entries = book.logged(eaten)
            let again = Dictionary(last.compactMap { portion in book.food(ofVersion: portion.version).map { ($0.id, portion) } }) { first, _ in first }
            let sections = try MealSection.current(db)
            let merged = try String.fetchSet(db, sql: "SELECT id FROM foods WHERE merged_into IS NOT NULL")
            // Last, since the page watches what its first read touched, and a chain is stored while its page is open.
            guard let place = try Place.fetchOne(db, key: key) else { return nil }
            return PlacePage(
                place: place,
                menu: PlaceMenuItem.menu(
                    items.compactMap { food in again[food.id].flatMap { book.now($0) } ?? (try? book.helping(of: food.id)) },
                    timesLogged: Dictionary(entries.map { ($0.food.id, 1) }, uniquingKeysWith: +)
                ),
                visits: PlaceVisit.visits(entries, sections: sections),
                merged: merged
            )
        }
    }
}
