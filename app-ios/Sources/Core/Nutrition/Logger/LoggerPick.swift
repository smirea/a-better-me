import Foundation

/// A food picked in the logger, with the rows logging it stores first when it was found in a database or on a label.
struct LoggerPick: Hashable, Sendable {
    var helping: Helping
    var found: FoundFood?
    /// The package just scanned, which an edit is then about. Any other pick is of the food, whatever package was eaten last.
    var package: String?
    /// Where it is eaten, for a pick from a place's last visit that is no menu item of it. A menu item needs none: a log
    /// of one is eaten at its place (`LocalStore.log`).
    var placeID: UUID?

    init(_ helping: Helping, found: FoundFood? = nil, placeID: UUID? = nil) {
        self.helping = helping
        self.found = found
        self.placeID = placeID
    }

    init(_ result: FoodSearchResult) {
        self.init(result.helping, found: result.found)
    }

    /// A food just made: a quick add, or one Create saved.
    init?(_ found: FoundFood) {
        guard let helping = found.helping() else { return nil }
        self.init(helping, found: found)
    }

    /// The entry logging this pick.
    func entry(day: CalendarDay, minute: Int, section: String?) -> FoodEntry {
        var entry = FoodEntry(helping.portion, day: day, minute: minute, section: section)
        entry.placeID = placeID
        return entry
    }
}

/// A recipe's ingredients as the logger adds to them, changes, and removes them (`LoggerDestination.ingredients`). The
/// Food Log needs no list of its own: an add there is logged at once.
struct IngredientList: Hashable, Sendable {
    struct Item: Identifiable, Hashable, Sendable {
        let id: String
        var pick: LoggerPick
    }

    private(set) var items: [Item]
    /// Whether one can be eaten with a part of it left out. A recipe's can; a food Alter adds is a food and an amount.
    private let holdsShares: Bool

    init(_ items: [Item] = [], holdsShares: Bool = true) {
        self.items = items
        self.holdsShares = holdsShares
    }

    var isEmpty: Bool { items.isEmpty }
    var totals: NutrientAmounts { items.map(\.pick.helping.amounts).total }

    @discardableResult
    mutating func add(_ pick: LoggerPick) -> String {
        let id = UUID().uuidString.lowercased()
        items.append(Item(id: id, pick: LoggerPick(pick.helping.unchanged, found: pick.found)))
        set(pick.helping, of: id)
        return id
    }

    /// What was different about it and can't be said of an ingredient becomes ingredients of its own, after it. One with
    /// everything left out is none.
    mutating func set(_ helping: Helping, of id: String) {
        guard let index = items.firstIndex(where: { $0.id == id }) else { return }
        let lines = if holdsShares {
            (try? helping.recipeLines()) ?? [helping]
        } else {
            helping.portion.changes == items[index].pick.helping.portion.changes ? [helping] : helping.plainLines
        }
        guard let first = lines.first else { return remove(id) }
        items[index].pick.helping = first
        items.insert(contentsOf: lines.dropFirst().map { Item(id: UUID().uuidString.lowercased(), pick: LoggerPick($0)) }, at: index + 1)
    }

    mutating func setIcon(_ icon: String?, of food: String) {
        for index in items.indices where items[index].pick.helping.food.id == food {
            items[index].pick.helping = items[index].pick.helping.with(icon: icon)
        }
    }

    mutating func remove(_ id: String) {
        items.removeAll { $0.id == id }
    }

    func item(_ id: String) -> Item? { items.first { $0.id == id } }
}

/// When an add is logged: a calendar day and an hour, MacroFactor's hour-granular time chip. The minute comes from the
/// clock when logging, so foods logged one after another keep their order. A section's + or the section picker also
/// names the meal section, which an add logs into whatever the minute.
struct LogTime: Hashable, Sendable {
    var day: CalendarDay
    var hour: Int {
        didSet { section = nil }
    }
    var section: MealSection?

    init(day: CalendarDay, hour: Int, section: MealSection? = nil) {
        self.day = day
        self.hour = hour
        self.section = section
    }

    static func now(_ date: Date = .now, calendar: Calendar = .current) -> LogTime {
        LogTime(day: CalendarDay(date, in: calendar), hour: calendar.component(.hour, from: date))
    }

    func minute(at date: Date = .now, calendar: Calendar = .current) -> Int {
        hour * 60 + calendar.component(.minute, from: date)
    }

    /// The meal section this time logs into: the one picked, else the one its minute falls in.
    func section(in sections: [MealSection], at date: Date = .now, calendar: Calendar = .current) -> MealSection {
        section ?? sections.section(at: minute(at: date, calendar: calendar))
    }

    /// The pill this time logs under: its hour, or in the Sections display its section.
    func slot(in sections: [MealSection], showsSections: Bool, at date: Date = .now, calendar: Calendar = .current) -> TimelineSlot {
        showsSections ? .section(section(in: sections, at: date, calendar: calendar)) : .hour(hour)
    }

    /// "2 PM" today, "2 PM · Jul 31" on any other day. With `sections` (the Sections display), the section instead:
    /// "Lunch", "Lunch · Jul 31".
    func label(today: CalendarDay = .today, sections: [MealSection]? = nil, now: Date = .now) -> String {
        let slot = section?.name ?? sections.map { section(in: $0, at: now).name } ?? NutritionFormat.hour(hour)
        guard day != today else { return slot }
        return "\(slot) · \(NutritionFormat.shortDay(day))"
    }
}
