import Foundation
import GRDB
import os

/// Where a result comes from, in the order the logger lists them: the hour's Picks above an empty search, MacroFactor's
/// From History, then the owner's own foods, then Common and Branded. A named brand leads the two catalogs.
enum FoodSearchGroup: Int, Comparable, Sendable {
    case picks, history, favorites, custom, recipes, common, branded

    static func < (lhs: Self, rhs: Self) -> Bool { lhs.rawValue < rhs.rawValue }
}

struct FoodSearchResult: Identifiable, Hashable, Sendable {
    let group: FoodSearchGroup
    /// The food at the amount a tap adds: as last eaten, else one of its first size.
    let helping: Helping
    /// A food from the USDA or the server that is not stored yet, which logging it stores (`LocalStore.keep`), so it
    /// joins the history and shows offline.
    var found: FoundFood?

    /// One food appears once across groups.
    var key: String { helping.food.id }
    var id: String { "\(group.rawValue)/\(key)" }
}

// The server can return a plain food sold under any of the store's own brands.
private let houseBrands: [(store: [String], brands: [String])] = {
    let stores: [String: [String]] = Bundle.core.decodedJSON("house-brands")
    return stores.map { (FoodText.terms($0.key), $0.value.flatMap(FoodText.terms)) }
}()

private func brandQueryTerms(_ terms: [String]) -> [String] {
    var query = terms.flatMap { term -> [String] in
        switch term {
        case "coke", "cocacola": ["coca", "cola"]
        case "tjs": ["trader", "joe"]
        case "philly" where terms.contains("cream") && terms.contains(where: { $0.count >= 3 && "cheese".hasPrefix($0) }):
            [term, "philadelphia"]
        default: [term]
        }
    }
    for (store, brands) in houseBrands where store.allSatisfy(terms.contains) {
        query += brands
    }
    return query
}

extension Helping {
    /// A search for Jif can match the same plain peanut butter as another brand. Show which package matched.
    func name(matching terms: [String]) -> String {
        guard !terms.isEmpty, food.kind == .plain, let product, let brand = product.brand else { return name }
        let query = brandQueryTerms(terms)
        guard FoodText.terms(brand).contains(where: query.contains) else { return name }
        return Food.displayName(product.name, brand: brand)
    }
}

/// The owner's side of a search, read once when the logger opens: everything stored, one history row per food (as last
/// eaten, most recently logged first, with the days it was logged lately, in all and per meal section), each hour's and
/// section's Picks, and favorites. It also keeps the owner's meal sections and display, which the logger reads with it.
struct FoodLibrary: Sendable {
    /// How far back a history food's logged days count toward its search rank, the same window as Ramble's usual foods.
    static let usualDays = 60

    fileprivate struct Item: Sendable {
        let result: FoodSearchResult
        let text: FoodText
        /// The days in the last `usualDays` this food was logged on; zero outside the history.
        let days: Int
        /// The same days per meal section id, so a search at breakfast ranks the breakfast foods first.
        let sectionDays: [String: Int]

        init(_ result: FoodSearchResult, days: Int = 0, sectionDays: [String: Int] = [:]) {
            self.result = result
            text = FoodText(result.helping.food.name, brand: result.helping.food.brand)
            self.days = days
            self.sectionDays = sectionDays
        }
    }

    fileprivate var items: [FoodSearchGroup: [Item]] = [:]
    fileprivate var picks: [Int: [FoodSearchResult]] = [:]
    fileprivate var sectionPicks: [String: [FoodSearchResult]] = [:]
    /// Everything stored, which stands in for the USDA's and the server's copies of a food.
    private(set) var book = FoodBook()
    /// Each logged food as it was last eaten (`FoodBook.now`), by food id.
    private var latest: [String: Helping] = [:]
    private(set) var sections = MealSection.defaults
    private(set) var display = NutritionSettings.Timeline.Display.time

    static func read(_ db: Database, today: CalendarDay) throws -> FoodLibrary {
        let settings = try AppSettings.fetchOne(db, key: AppSettings.key(AppSettings.rowID))?.nutrition ?? NutritionSettings()
        let book = try FoodBook.all(db)
        var library = FoodLibrary()
        library.book = book
        library.sections = settings.mealSections
        library.display = settings.timeline.display

        /// The food a version is of, when it is one to offer again.
        func offered(_ version: String) -> Food? {
            guard let food = book.food(ofVersion: version), food.kind != .quickAdd, !food.isArchived else { return nil }
            return food
        }
        var order: [(food: Food, written: Date?)] = []
        for (portion, written) in try FoodEntry.last(db) {
            guard let food = offered(portion.version), library.latest[food.id] == nil, let helping = book.now(portion) else { continue }
            library.latest[food.id] = helping
            order.append((food, written))
        }

        let recent = try Row.fetchAll(db, sql: """
            SELECT portion, day, minute, section, updated_at || created_at || id AS written FROM food_entries
            WHERE portion IS NOT NULL AND day BETWEEN ? AND ?
            """, arguments: [today.adding(days: -(usualDays - 1)).description, today.description]).compactMap { row -> HourPicks.Entry? in
            guard let portion: FoodPortion = try? row.json("portion"), let food = offered(portion.version) else { return nil }
            return HourPicks.Entry(portion: portion, food: food.id, day: try row.day("day"), minute: row["minute"], section: row["section"], written: row["written"])
        }
        let sections = settings.mealSections
        func section(_ entry: HourPicks.Entry) -> String { sections.section(of: entry.section, minute: entry.minute).id }
        func results(_ picks: [FoodPortion]) -> [FoodSearchResult] {
            picks.compactMap { book.now($0).map { FoodSearchResult(group: .picks, helping: $0) } }
        }
        library.picks = HourPicks.picks(recent, today: today, by: { $0.minute / 60 }, hidden: settings.hiddenPicks).mapValues(results)
        library.sectionPicks = HourPicks.picks(recent, today: today, by: section, hidden: settings.hiddenSectionPicks).mapValues(results)

        var days: [String: [String: Set<CalendarDay>]] = [:]
        for entry in recent { days[entry.food, default: [:]][section(entry), default: []].insert(entry.day) }
        library.items[.history] = order.compactMap { food, written in
            if let hidden = settings.hiddenHistory[food.id], let written, written <= hidden { return nil }
            let bySection = days[food.id] ?? [:]
            let all = bySection.values.reduce(into: Set<CalendarDay>()) { $0.formUnion($1) }
            return Item(FoodSearchResult(group: .history, helping: library.latest[food.id]!), days: all.count, sectionDays: bySection.mapValues(\.count))
        }
        library.items[.favorites] = try book.favorites(FoodFavorite.readable(db).sorted { $0.createdAt < $1.createdAt })
            .map { Item(FoodSearchResult(group: .favorites, helping: $0.helping)) }
        for food in book.foods.values.sorted(by: { ($0.name, $0.id) < ($1.name, $1.id) }) {
            guard let helping = library.helping(of: food.id), offered(helping.portion.version)?.id == food.id else { continue }
            // The USDA's plain foods come up in Common, from the catalog.
            let group: FoodSearchGroup = switch helping.version.source {
            case .usda where food.kind == .plain: .common
            case .usda, .openFoodFacts: .branded
            default: food.kind == .recipe ? .recipes : .custom
            }
            if group != .common { library.items[group, default: []].append(Item(FoodSearchResult(group: group, helping: helping))) }
        }
        return library
    }

    /// A stored food as it was last eaten, else as one of its first size.
    func helping(of food: String) -> Helping? { latest[food] ?? (try? book.helping(of: food)) }

    /// The local search already has the packages and the last portions. Typing a saved UPC works offline.
    func package(_ product: FoodProduct, _ barcode: ScannedBarcode? = nil) -> FoodSearchResult? {
        guard let food = book.current(product.foodID) else { return nil }
        let stored = StoredFood(food: food, last: latest[food.id]?.portion, book: book)
        guard let pick = stored.pick(product, barcode, isNew: book.products[product.id] == nil) else { return nil }
        return FoodSearchResult(group: .branded, helping: pick.helping, found: pick.found)
    }

    /// A food a search found, as the one it is here when it is stored.
    func result(_ group: FoodSearchGroup, _ found: FoundFood) -> FoodSearchResult? {
        if group == .branded, let product = found.product {
            var stored = book.products[product.id] ?? product
            if stored.brand?.isEmpty != false { stored.brand = product.brand }
            if let result = package(stored) { return result }
        }
        if let food = book.current(found.food.id) {
            // A deleted food comes back as it was, corrections and all.
            let back = food.isArchived ? book.version(of: food).map { FoundFood(food, $0) } : nil
            return helping(of: food.id).map { FoodSearchResult(group: group, helping: $0, found: back) }
        }
        return found.helping().map { FoodSearchResult(group: group, helping: $0, found: found) }
    }
}

/// The logger's search: the owner's history, favorites, foods, and recipes, the bundled USDA foods, and, online, the
/// branded foods our server finds. Results come grouped (`FoodSearchGroup`), best match first within a group, each
/// food once. Everything but branded search and new barcodes works offline.
@MainActor
final class FoodSearch {
    nonisolated static let log = Logger(subsystem: "com.stefan.a-better-me", category: "food-search")
    nonisolated static let limit = FoodIndex.limit

    private let store: LocalStore
    private let catalog: USDACatalog
    private let branded: any BrandedFoodSource
    private(set) var library: FoodLibrary

    private init(store: LocalStore, catalog: USDACatalog, branded: any BrandedFoodSource, library: FoodLibrary) {
        self.store = store
        self.catalog = catalog
        self.branded = branded
        self.library = library
    }

    /// The search with its history read and the bundled catalog's 6,700 names loaded off the main actor, for a screen
    /// that opens one.
    static func load(store: LocalStore, catalog: USDACatalog? = nil, branded: any BrandedFoodSource = FoodDatabaseClient.live) async throws -> FoodSearch {
        let today = CalendarDay.today
        async let library = store.database.pool.read { try FoodLibrary.read($0, today: today) }
        let catalog = await Task.detached { catalog ?? .bundled }.value
        return FoodSearch(store: store, catalog: catalog, branded: branded, library: try await library)
    }

    /// Rereads the owner's side, after logging or editing foods.
    func refresh() async throws {
        let today = CalendarDay.today
        library = try await store.database.pool.read { try FoodLibrary.read($0, today: today) }
    }

    /// The usual foods of an hour or a meal section (`HourPicks`).
    func picks(_ slot: TimelineSlot) -> [FoodSearchResult] {
        switch slot {
        case let .hour(hour): library.picks[hour] ?? []
        case let .section(section): library.sectionPicks[section.id] ?? []
        }
    }

    /// Everything that needs no network. An empty query lists the history, most recently logged first (MacroFactor's
    /// Latest). `section` is the meal section the logger logs into, whose usual foods rank first in the history.
    func local(_ query: String, section: String? = nil) throws -> [FoodSearchResult] {
        try index.local(query, section: section)
    }

    /// What `local` reads, as a value a background task can search without the main actor.
    var index: FoodIndex { FoodIndex(library: library, catalog: catalog) }

    /// `local`, then the server's branded foods when `branded` is on and it answers. Offline, or when the server fails, it
    /// is `local` alone, without an error: the logger keeps working.
    func search(_ query: String, branded includeBranded: Bool = true, section: String? = nil) async throws -> [FoodSearchResult] {
        var results = try local(query, section: section)
        let trimmed = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard includeBranded, trimmed.count >= 2 else { return results }
        let remote: [FoodAnswer]
        do {
            if let barcode = ScannedBarcode(trimmed) {
                if !results.isEmpty { return results }
                let picks: [LoggerPick]
                switch try await lookup(barcode) {
                case let .found(pick): picks = [pick]
                case let .stores(options, _): picks = options
                case .invalid, .unknown, .unreachable: return []
                }
                var seen = Set<String>()
                return picks.filter { seen.insert($0.helping.food.id).inserted }.map {
                    FoodSearchResult(group: .branded, helping: $0.helping, found: $0.found)
                }
            }
            remote = try await branded.search(trimmed, limit: Self.limit)
        } catch {
            Self.log.info("Branded search failed, showing local results: \(String(describing: error))")
            return results
        }
        let named = Dictionary(grouping: results) { $0.helping.food.displayName.lowercased() }
        /// A food made a minute ago may not have reached the server, which then offers it again. Two that only share a name
        /// are two foods, and so may one be whose calories or macros nobody wrote down.
        func isHere(_ found: FoundFood) -> Bool {
            named[found.food.displayName.lowercased(), default: []].contains { result in
                var book = library.book
                if let own = result.found { book.add(own) }
                let (version, contents) = (result.helping.version.id, found.version.contents)
                guard let own = try? book.whole(version), book.agrees(version, with: contents) else { return false }
                return NutrientID.macros.allSatisfy { own[$0] != nil || contents.nutrients?[$0] == nil }
            }
        }
        var shown = Set(results.map(\.key))
        var room = Self.limit - results.count { $0.group == .branded }
        for result in remote.compactMap(\.found).compactMap({ library.result(.branded, $0) })
        where room > 0 && result.found.map(isHere) != true && shown.insert(result.key).inserted {
            results.append(result)
            room -= 1
        }
        // The bundled USDA catalog also has legacy branded products. Show current packages above those
        // for a named brand, keeping the owner's foods first and generic requests like "greek yogurt" intact.
        if let common = results.firstIndex(where: { $0.group == .common }),
           let branded = results.firstIndex(where: { $0.group == .branded }) {
            let terms = brandQueryTerms(FoodText.terms(trimmed))
            let namesBrand = results[branded...].contains { result in
                let brand = FoodText.terms(result.helping.food.shownBrand ?? result.helping.product?.brand ?? "")
                return !brand.isEmpty && brand.allSatisfy(terms.contains)
            }
            if namesBrand && !catalog.opens(results[common].key, with: terms) {
                return Array(results[..<common] + results[branded...] + results[common..<branded])
            }
        }
        return results
    }

    /// The food a typed or scanned barcode is: a stored package offline too, and any other from the server, which
    /// knows a store's own code when only one store has it. Throws when the server is unreachable. Logging what it
    /// finds stores what is new.
    func lookup(_ text: String) async throws -> BarcodeOutcome {
        guard let barcode = ScannedBarcode(text) else { return .invalid }
        return try await lookup(barcode)
    }

    private func lookup(_ barcode: ScannedBarcode) async throws -> BarcodeOutcome {
        let id = barcode.productID()
        let stored = try await store.database.pool.read { db in
            let isIt = Column("id") == id
            let products = FoodProduct.filter(barcode.storeCode.map { isIt || Column("id").like("%-\($0)") } ?? isIt)
            return try FoodProduct.readable(db, products.order(Column("store"), Column("id"))).compactMap { product in
                try StoredFood(product.foodID, in: db)?.pick(product, barcode, isNew: false)
            }
        }
        if stored.count > 1 { return .stores(stored, barcode) }
        if let pick = stored.first { return .found(pick) }
        guard let answer = try await branded.food(barcode: id ?? barcode.code) else { return .unknown(barcode) }
        guard let found = answer.found else { return .unknown(barcode, answer) }
        return .found(try await made(found, barcode))
    }

    /// A food just found or made for this barcode, ready to log. A new package of a food that is here is that food, as it
    /// is here.
    func made(_ found: FoundFood, _ barcode: ScannedBarcode) async throws -> LoggerPick {
        if let product = found.product,
           let pick = try await store.database.pool.read({ try StoredFood(found.food.id, in: $0)?.pick(product, barcode, isNew: true) }) { return pick }
        var found = found
        found.product?.foodID = found.food.id
        var book = FoodBook()
        book.add(found)
        return LoggerPick(barcode.helping(try book.helping(of: found.food.id, product: found.product?.id)), found: found)
    }
}

/// The one stored food a scan is about: as it is now, and what was last eaten of it. Reading the whole library for it took
/// longer with every logged day.
private struct StoredFood {
    let food: Food
    let last: FoodPortion?
    let book: FoodBook
}

private extension StoredFood {
    /// The food with this id, or the one it turned out to be, whose entries may name any food that was merged into it.
    init?(_ id: String, in db: Database) throws {
        guard let food = try Food.current(id, in: db), let version = food.versionID else { return nil }
        last = try FoodEntry.last(db, of: [food.id]).first?.portion
        book = try FoodBook.now([FoodPortion(version: version, amount: FoodAmount(servings: 1))] + [last].compactMap(\.self), in: db)
        self.food = food
    }

    /// The food from this package, with the rows it still needs: the package when it is new, and the food when it was
    /// deleted, which scanning brings back.
    func pick(_ product: FoodProduct, _ barcode: ScannedBarcode?, isNew: Bool) -> LoggerPick? {
        var (book, product) = (book, product)
        product.foodID = food.id
        if book.products[product.id] != product { book.add(foods: [], versions: [], products: [product]) }
        guard let version = book.version(of: food), let helping = last.flatMap({ book.now($0, in: product.id) }) ?? (try? book.helping(of: food.id, product: product.id)) else { return nil }
        return LoggerPick(barcode?.helping(helping) ?? helping, found: isNew || food.isArchived ? FoundFood(food, version, product: product) : nil)
    }
}

/// The owner's foods and the bundled catalog, searched the same way on or off the main actor: `FoodSearch` serves the
/// logger's keystrokes from it, and a meal photo matches its foods with it on a background task.
struct FoodIndex: Sendable {
    /// Per group, like MacroFactor's twenty Common results.
    static let limit = 20

    let library: FoodLibrary
    let catalog: USDACatalog

    /// Everything that needs no network. An empty query lists the history, newest first (MacroFactor's Latest).
    func local(_ query: String, section: String? = nil) throws -> [FoodSearchResult] {
        if let barcode = ScannedBarcode(query) {
            let products = library.book.products
            if let code = barcode.storeCode {
                let id = barcode.productID()
                var seen = Set<String>()
                return products.values.filter { $0.id == id || $0.id.hasSuffix("-" + code) }
                    .sorted { $0.id < $1.id }.compactMap { library.package($0, barcode) }
                    .filter { seen.insert($0.key).inserted }
            }
            guard let id = barcode.productID(), let product = products[id], let result = library.package(product, barcode) else { return [] }
            return [result]
        }
        if query.contains("-"), let product = library.book.products[query.lowercased()], let result = library.package(product) { return [result] }
        let terms = FoodText.terms(query)
        guard !terms.isEmpty else { return (library.items[.history] ?? []).prefix(Self.limit).map(\.result) }
        var shown = Set<String>()
        var results: [FoodSearchResult] = []
        func add(_ group: [FoodSearchResult]) {
            for result in group where shown.insert(result.key).inserted {
                results.append(result)
            }
        }
        add(rankByUse(library.items[.history] ?? [], terms, section: section))
        for group in [FoodSearchGroup.favorites, .custom, .recipes] {
            add(rank(library.items[group] ?? [], terms))
        }
        let matches = catalog.search(terms, limit: Self.limit + shown.count)
        let foods = try catalog.foods(matches.map(\.fdcID))
        add(Array(matches.compactMap { match in foods[match.fdcID].flatMap { library.result(.common, $0) } }
            .filter { !shown.contains($0.key) }.prefix(Self.limit)))
        add(rank(library.items[.branded] ?? [], terms))
        return results
    }

    /// The matches for a food name Ramble heard: the logged foods that hold every spoken word, most recently logged first,
    /// then `local`'s. The owner's own food outranks a generic one ("oats" is the rolled oats scanned this morning, not
    /// USDA's or an older generic entry, which `local`'s name score puts first), and a spoken brand or kind the logged
    /// food lacks ("Fairlife milk", "steel cut oats") passes over it to the search.
    func spoken(_ name: String) throws -> [FoodSearchResult] {
        let terms = FoodText.terms(name)
        let own = (library.items[.history] ?? []).filter { holds($0, terms) }.map(\.result)
        let keys = Set(own.map(\.key))
        let found = own + (try local(name)).filter { !keys.contains($0.key) }
        // "Milk" is the milk before the cold brew with oat milk.
        let only = found.filter { result in
            let name = result.helping.food.name
            guard let with = name.range(of: " with", options: .caseInsensitive) else { return false }
            return holds(result, terms) && !FoodText(String(name[..<with.lowerBound]), brand: result.helping.food.brand).holds(terms)
        }
        let last = Set(only.map(\.key))
        return found.filter { !last.contains($0.key) } + only
    }

    /// The best local food for a name the photo model gave, or nil. The model is asked for SR Legacy's own description
    /// ("Chicken, broilers or fryers, drumstick, meat and skin, cooked, roasted"), which wins outright when the bundle
    /// has it; plainer names ranked chicken skin above the drumstick. Every remaining word must match, as in typed
    /// search. Only two kinds of word may go: one no food uses at all ("skinless", "pilaf"), and then the cooking words,
    /// one at a time. Dropping any other word turned "garlic cooked" into cooked rice and a green salad into a
    /// peppercorn dressing, so a food with no honest match is left for the owner to search. A description SR Legacy
    /// lacks ("Rice, white, long-grain, parboiled, unenriched, cooked") still names its food in its first parts, so they
    /// go from the end, down to two, and the cooking words stay: "Chicken, broilers or fryers" by itself is raw giblets.
    /// USDA's first part is what the food is, so the match opens with it too, by either of its names: "Oil, vegetable,
    /// unspecified" is no margarine made of "unspecified oils", and "Salad greens" no green goddess dressing.
    func match(_ name: String) throws -> FoodSearchResult? {
        if let id = try catalog.id(described: name), let found = try catalog.foods([id])[id], let hit = library.result(.common, found) { return hit }
        let parts = name.split(separator: ",").map { FoodText.terms(String($0)) }
        let opening = parts.count > 1 ? parts[0] : []
        if let hit = try matchWords(parts.flatMap(\.self), opening) { return hit }
        for count in stride(from: parts.count - 1, through: 2, by: -1) {
            let cooking = parts[count...].joined().filter(Self.preparations.contains)
            if let hit = try matchWords(parts[..<count].flatMap(\.self) + cooking, opening) { return hit }
        }
        return nil
    }

    private func matchWords(_ words: [String], _ opening: [String]) throws -> FoodSearchResult? {
        var terms = words.filter { !Self.fillers.contains($0) && uses($0) }
        while terms.contains(where: { !Self.preparations.contains($0) }) {
            if let hit = try local(terms.joined(separator: " ")).first(where: { catalog.opens($0.key, with: opening) }) { return hit }
            guard let index = terms.lastIndex(where: { Self.preparations.contains($0) }), terms.count > 1 else { return nil }
            terms.remove(at: index)
        }
        return nil
    }

    private static let fillers: Set<String> = ["a", "an", "and", "of", "on", "or", "the", "with", "in"]
    private static let preparations: Set<String> = Set([
        "baked", "boiled", "braised", "broiled", "chopped", "cooked", "fresh", "fried", "grilled", "homemade", "mashed",
        "mixed", "plain", "poached", "raw", "roasted", "sauteed", "sliced", "steamed", "stewed", "toasted",
    ].map(FoodText.stem))

    /// Whether any food's name has the word, without decoding a row.
    private func uses(_ term: String) -> Bool {
        !catalog.search([term], limit: 1).isEmpty || library.items.values.contains { items in items.contains { score($0, [term]) != nil } }
    }

    /// A stored plain food answers to what people call it as well as to its own name, so "scallion" finds the green onions
    /// eaten before.
    private func score(_ item: FoodLibrary.Item, _ terms: [String]) -> Double? {
        [item.text.score(terms), catalog.aliases[item.result.key]?.score(terms)].compactMap(\.self).max()
    }

    private func holds(_ item: FoodLibrary.Item, _ terms: [String]) -> Bool {
        item.text.holds(terms) || catalog.aliases[item.result.key]?.holds(terms) == true
    }

    /// Whether a found food's name, brand, or everyday name has every word.
    func holds(_ result: FoodSearchResult, _ terms: [String]) -> Bool {
        holds(FoodLibrary.Item(result), terms)
    }

    /// Matching items, best score first, keeping the library's order between equals.
    private func rank(_ items: [FoodLibrary.Item], _ terms: [String]) -> [FoodSearchResult] {
        items.enumerated()
            .compactMap { index, item in score(item, terms).map { (item.result, $0, index) } }
            .sorted { ($0.1, -$0.2) > ($1.1, -$1.2) }
            .prefix(Self.limit)
            .map(\.0)
    }

    /// The history's matches, the foods the owner logs most first: names that hold every term as a whole word, then by
    /// the days logged in `section` (the meal being logged) in the last `FoodLibrary.usualDays`, then the days logged in
    /// all, then the name's score, then the newest. At breakfast the milk logged every morning beats the milk logged at
    /// dinner more often. The name score alone
    /// put USDA's "Milk, fluid, nonfat" logged once above the store-brand milk logged every morning, because the brand's
    /// name buries "milk" in its first part. Whole words still lead, so "egg" finds eggs before an eggplant logged daily.
    private func rankByUse(_ items: [FoodLibrary.Item], _ terms: [String], section: String?) -> [FoodSearchResult] {
        items.enumerated()
            .compactMap { index, item in
                score(item, terms).map { (item.result, holds(item, terms) ? 1 : 0, section.flatMap { item.sectionDays[$0] } ?? 0, item.days, $0, -index) }
            }
            .sorted { ($0.1, $0.2, $0.3, $0.4, $0.5) > ($1.1, $1.2, $1.3, $1.4, $1.5) }
            .prefix(Self.limit)
            .map(\.0)
    }
}
