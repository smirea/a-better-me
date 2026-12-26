import Foundation
import GRDB
@testable import Core

/// Holds every database of a run, and goes with it. Left in the Mac's temporary folder, they had grown to 24 GB.
private let testFolder: URL = {
    atexit { try? FileManager.default.removeItem(at: testFolder) }
    return FileManager.default.temporaryDirectory.appending(path: "core-tests-\(UUID().uuidString)")
}()

/// A path for a new database, alone in its folder.
func testDatabase() throws -> URL {
    let folder = testFolder.appending(path: UUID().uuidString)
    try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    return folder.appending(path: "a.sqlite")
}

/// UTC with Monday first, the calendar date-based suites compute in.
let utc: Calendar = {
    var calendar = Calendar(identifier: .gregorian)
    calendar.timeZone = TimeZone(identifier: "UTC")!
    calendar.firstWeekday = 2
    return calendar
}()

/// 8 AM UTC on a `YYYY-MM-DD` day.
func day(_ text: String, _ hour: Int = 8) -> Date {
    let parts = text.split(separator: "-").map { Int($0)! }
    return utc.date(from: DateComponents(year: parts[0], month: parts[1], day: parts[2], hour: hour))!
}

typealias Engine = NutritionEngine

func calendarDay(_ text: String) -> CalendarDay { CalendarDay(text)! }

/// 120 kcal, 10 g protein, 4 g fat, 12 g carbs, and 2 g fiber per 100 g; a container is 150 g.
let yogurt = food(
    "Yogurt", id: "usda-171304", [.energy: 120, .protein: 10, .fat: 4, .carbs: 12, .fiber: 2], sizes: [FoodSize("container", grams: 150)], source: .usda
)

/// A food whose numbers are for `per`. Its first version is `<id>-v1`, as for every food whose id follows from what it is.
func food(
    _ name: String, kind: Food.Kind = .plain, id: String = UUID().uuidString.lowercased(), brand: String? = nil, per: FoodAmount = FoodAmount(100, .g),
    _ nutrients: NutrientAmounts?, sizes: [FoodSize] = [], source: FoodVersion.Source = .owner
) -> FoundFood {
    let food = Food(id: id, kind, name: name, brand: brand, sizes: sizes)
    return FoundFood(food, FoodVersion(id: "\(id)-v1", of: id, FoodContents(per: per, nutrients: nutrients), source: source))
}

/// A recipe for `servings` of these.
func recipe(_ name: String, servings: Double = 1, grams: Double? = nil, _ parts: [FoodPortion]) -> FoundFood {
    var found = food(name, kind: .recipe, per: FoodAmount(servings: servings), nil)
    found.version.contents.components = parts.enumerated().map { FoodComponent(id: "line-\($0)", $1) }
    found.version.contents.grams = grams
    return found
}

extension FoundFood {
    /// `quantity` of a unit, by itself of the food's first size, else a serving.
    func portion(_ quantity: Double = 1, _ unit: String? = nil) -> FoodPortion {
        FoodPortion(version: version.id, product: product?.id, amount: FoodAmount(quantity, unit ?? food.sizes.first?.id ?? FoodAmount.servingUnit))
    }
}

extension Helping {
    /// The amount as it is stored, "2 tbsp, ground", for tests of which amount something comes to.
    var typed: String { "\(NumberText.plain(amount.quantity)) \(unitName)" }
}

func book(_ foods: [FoundFood]) -> FoodBook {
    var book = FoodBook()
    for food in foods { book.add(food) }
    return book
}

extension LoggedFood {
    /// A logged food without a database; `made` are the foods it is made of or changed with.
    init(_ food: FoundFood, _ portion: FoodPortion? = nil, day: CalendarDay, minute: Int, section: String? = nil, made: [FoundFood] = [], at date: Date = .now) {
        let entry = FoodEntry(portion ?? food.portion(), day: day, minute: minute, section: section, at: date)
        self.init(entry: entry, helping: try! book(made + [food]).helping(entry.portion))
    }
}

extension LocalStore {
    /// Waits for every write called so far, since writes run in call order.
    func settled() async throws {
        try await write { _ in }.value
    }

    /// Logs a food as the logger does, storing it when it is new.
    func log(_ food: FoundFood, _ portion: FoodPortion? = nil, on day: CalendarDay, minute: Int, section: String? = nil) {
        log([FoodEntry(portion ?? food.portion(), day: day, minute: minute, section: section)], keeping: [food], placing: true)
    }

    func logged(on day: CalendarDay) async throws -> [LoggedFood] {
        try await settled()
        return try readBlocking(LoggedFood.on(day).fetch)
    }
}

/// A catalog in the generator's shape over a few rows per 100 g, with the priors the generator gives them.
func fixtureCatalog(_ rows: [(id: Int, name: String, prior: Double, nutrients: NutrientAmounts, sizes: [FoodSize])]) throws -> USDACatalog {
    let database = try DatabaseQueue()
    try database.write { db in
        try db.execute(sql: "CREATE TABLE foods (fdc_id INTEGER PRIMARY KEY, name TEXT NOT NULL, short_name TEXT, aliases TEXT, description TEXT, prior REAL NOT NULL, nutrients TEXT NOT NULL, sizes TEXT NOT NULL)")
        try db.execute(sql: "CREATE TABLE twins (description TEXT NOT NULL, fdc_id INTEGER NOT NULL)")
        for row in rows {
            try db.execute(sql: "INSERT INTO foods (fdc_id, name, prior, nutrients, sizes) VALUES (?, ?, ?, ?, ?)", arguments: [row.id, row.name, row.prior, RowJSON.text(row.nutrients), RowJSON.text(row.sizes)])
        }
    }
    return try USDACatalog(database)
}

/// Answers from fixed foods, or fails like a phone without a network.
struct StubBranded: BrandedFoodSource {
    var products: [String: FoodAnswer] = [:]
    var hits: [FoundFood] = []
    var brandMatch: [String: String] = [:]
    var offline = false

    func food(barcode: String) async throws -> FoodAnswer? {
        if offline { throw URLError(.notConnectedToInternet) }
        return products[barcode]
    }

    func search(_ query: String, limit: Int) async throws -> [FoodAnswer] {
        if offline { throw URLError(.notConnectedToInternet) }
        return hits.map {
            var answer = FoodAnswer($0)
            answer.matchedBrand = brandMatch[query] == $0.food.id
            return answer
        }
    }
}

extension BarcodeOutcome {
    var pick: LoggerPick? { if case let .found(pick) = self { pick } else { nil } }
}
