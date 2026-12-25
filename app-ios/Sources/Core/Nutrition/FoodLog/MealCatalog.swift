import Foundation
import GRDB
import os

/// Every meal the log knows, by `MealComponents.hash`: the recipe it was saved as, the name the model suggested, and
/// how many times it was logged. Read off the main thread from the whole log once per change, so a meal line only
/// looks its meal up.
struct MealIndex: Equatable, Sendable {
    struct SavedRecipe: Equatable, Sendable {
        /// The food's id.
        let id: String
        let name: String
    }

    /// What a section's meal line shows.
    enum Line: Equatable {
        case saved(SavedRecipe, count: Int)
        case suggested(String)
    }

    var recipes: [String: SavedRecipe] = [:]
    var names: [String: String] = [:]
    /// Meals whose stored name older instructions wrote (`MealName.version`), which are asked again.
    var stale: Set<String> = []
    /// Of the meals saved as a recipe: the sections holding exactly its foods, on any day, plus the recipe's own entries.
    var counts: [String: Int] = [:]

    /// A meal with neither a recipe nor a stored name shows `fallback`: the model's answer is on its way, or the
    /// device can't run the model.
    func line(for meal: MealComponents, fallback: String) -> Line {
        if let recipe = recipes[meal.hash] { return .saved(recipe, count: counts[meal.hash, default: 0]) }
        return .suggested(names[meal.hash] ?? fallback)
    }

    nonisolated static let read: @Sendable (Database) throws -> MealIndex = { db in
        var index = MealIndex()
        var foods: [String: (kind: String, into: String?)] = [:]
        for row in try Row.fetchAll(db, sql: "SELECT id, kind, merged_into FROM foods") { foods[row["id"]] = (row["kind"], row["merged_into"]) }
        /// The food, or the one it turned out to be, which is what the page reads. Nil for a quick add.
        func eaten(_ id: String) -> String? {
            var (home, seen) = (id, Set([id]))
            while let into = foods[home]?.into, foods[into] != nil, seen.insert(into).inserted { home = into }
            return foods[home].flatMap { $0.kind == Food.Kind.quickAdd.rawValue ? nil : home }
        }

        // As a recipe is made, so without its extras.
        var recipes: [(saved: SavedRecipe, foods: Set<String>)] = []
        for row in try Row.fetchAll(db, sql: """
            SELECT r.id, r.name, part.food_id FROM foods r
            JOIN food_versions v ON v.id = r.version_id AND v.food_id = r.id JOIN json_each(v.contents, '$.components') line
            JOIN food_versions part ON part.id = json_extract(line.value, '$.version')
            WHERE r.kind = 'recipe' AND r.archived = 0 AND ifnull(json_extract(line.value, '$.optional'), '') <> 'extra'
            ORDER BY r.updated_at, r.id
            """) {
            let recipe = SavedRecipe(id: row["id"], name: row["name"])
            if recipes.last?.saved != recipe { recipes.append((recipe, [])) }
            if let food = eaten(row["food_id"]) { recipes[recipes.count - 1].foods.insert(food) }
        }

        let sections = try MealSection.current(db)
        var meals: [String: Set<String>] = [:]
        var logged: [String: Int] = [:]
        for row in try Row.fetchAll(db, sql: """
            SELECT e.day, e.minute, e.section, v.food_id FROM food_entries e
            JOIN food_versions v ON v.id = json_extract(e.portion, '$.version') WHERE e.place_id IS NULL
            """) {
            guard let food = eaten(row["food_id"]) else { continue }
            logged[food, default: 0] += 1
            let day: String = row["day"]
            meals["\(day)/\(sections.section(of: row["section"], minute: row["minute"]).id)", default: []].insert(food)
        }
        let times = meals.values.reduce(into: [:]) { $0[$1, default: 0] += 1 }
        // Ordered by `updated_at`, so of two recipes made of the same foods the one edited last names the meal.
        for (recipe, foods) in recipes {
            guard let meal = MealComponents(keys: foods) else { continue }
            index.recipes[meal.hash] = recipe
            index.counts[meal.hash] = times[foods, default: 0] + logged[recipe.id, default: 0]
        }

        for row in try Row.fetchAll(db, sql: "SELECT id, name, version FROM meal_names") {
            index.names[row["id"]] = row["name"]
            if (row["version"] as Int? ?? 1) < MealName.version { index.stale.insert(row["id"]) }
        }
        return index
    }
}

extension MealIndex {
    /// Whether the model should name the meal: it has no stored name, or older instructions wrote the one it has.
    func needsName(_ hash: String) -> Bool { names[hash] == nil || stale.contains(hash) }
}

/// Names a meal from its foods and their amounts, one "name, amount" line each.
protocol MealNameModel: Sendable {
    /// False while the device can't run it: not eligible, Apple Intelligence off, or the model still downloading.
    var isAvailable: Bool { get }
    func name(for foods: [String]) async throws -> String
}

/// The app's one `MealIndex`, observed from the database, and the namer behind the suggestions. A meal line asks for
/// a name with `suggest`; once the index has loaded, a meal with neither a recipe nor a stored name goes to the model,
/// one at a time, and its answer is stored in `meal_names`, which the index then reads back. Without the model nothing
/// is asked, and the line keeps the name `MealComponents.fallbackName` built.
@MainActor @Observable
final class MealCatalog {
    nonisolated static let log = Logger(subsystem: "com.stefan.a-better-me", category: "meals")

    private(set) var index = MealIndex()

    @ObservationIgnored private let model: any MealNameModel
    @ObservationIgnored private var store: LocalStore?
    @ObservationIgnored private var observation: AnyDatabaseCancellable?
    @ObservationIgnored private var loaded = false
    /// Meals shown without a name, with the lines the model reads. One a recipe holds stays here, so that if the
    /// recipe is deleted or its foods change (another device, Undo) the meal is named without the page reopening.
    @ObservationIgnored private var wanted: [String: [String]] = [:]
    @ObservationIgnored private var queue: [(hash: String, foods: [String])] = []
    /// Meals asked about this launch, so one the model fails on is not asked again until the next.
    @ObservationIgnored private var asked: Set<String> = []
    @ObservationIgnored private var worker: Task<Void, Never>?

    init(model: any MealNameModel) {
        self.model = model
    }

    func start(store: LocalStore) {
        guard self.store == nil else { return }
        self.store = store
        observation = ValueObservation.tracking(MealIndex.read).removeDuplicates().start(
            in: store.database.pool,
            scheduling: .async(onQueue: .main),
            onError: { Self.log.error("Observing meals failed: \(String(describing: $0))") },
            onChange: { [weak self] index in MainActor.assumeIsolated { self?.receive(index) } }
        )
    }

    /// Asks for a name for a meal shown without one: `entries` are its foods as logged, whose amounts the model reads.
    func suggest(_ meal: MealComponents, from entries: [LoggedFood]) {
        guard model.isAvailable, !asked.contains(meal.hash), index.needsName(meal.hash) else { return }
        wanted[meal.hash] = entries.filter { $0.food.kind != .quickAdd }.map {
            [$0.helping.fullName, $0.helping.amountText, $0.helping.grams.map { AmountText.text($0, SizeUnit.g.rawValue) }].compactMap(\.self).joined(separator: ", ")
        }
        if loaded { askWanted() }
    }

    /// Returns once the index reflects the database and every wanted name has been asked for and written, for tests.
    func idle() async {
        guard let store else { return }
        try? await store.write { _ in }.value
        if let current = try? await store.read(MealIndex.read) { receive(current) }
        while let worker { await worker.value }
        if let current = try? await store.read(MealIndex.read) { receive(current) }
    }

    private func receive(_ index: MealIndex) {
        if self.index != index { self.index = index }
        loaded = true
        askWanted()
    }

    private func askWanted() {
        for (hash, foods) in wanted where index.recipes[hash] == nil {
            wanted[hash] = nil
            guard index.needsName(hash), !asked.contains(hash) else { continue }
            asked.insert(hash)
            queue.append((hash, foods))
        }
        guard worker == nil, !queue.isEmpty else { return }
        worker = Task {
            while !queue.isEmpty {
                let meal = queue.removeFirst()
                await name(meal.hash, from: meal.foods)
            }
            worker = nil
        }
    }

    private func name(_ hash: String, from foods: [String]) async {
        do {
            let name = Self.cleaned(try await model.name(for: foods))
            guard !name.isEmpty else { return Self.log.error("The model named a meal with nothing") }
            try await store?.write { db in
                if let stored = try MealName.fetchOne(db, key: hash), stored.version >= MealName.version { return }
                try MealName(id: hash, name: name).save(db)
            }.value
        } catch {
            Self.log.error("Naming a meal failed: \(String(describing: error))")
        }
    }

    /// The answer without surrounding quotes, a closing period, or extra spaces.
    nonisolated static func cleaned(_ name: String) -> String {
        name.trimmingCharacters(in: .whitespacesAndNewlines.union(CharacterSet(charactersIn: "\"'“”.")))
            .split(whereSeparator: \.isWhitespace).joined(separator: " ")
    }

    /// The model's name when it mentions both foods it picked, else the two picks joined, "Granola and Pomegranate",
    /// so a name never comes from one food.
    nonisolated static func titled(_ name: String, from foods: [String]) -> String {
        let picks = foods.map(cleaned).filter { !$0.isEmpty }
        guard picks.count >= 2 else { return name }
        return picks.allSatisfy { mentions(name, $0) } ? name : picks.prefix(2).joined(separator: " and ")
    }

    /// Whether `name` shares a word with `food`: one contains the other once plurals are singular, or they start with
    /// the same four letters, so "Berry" mentions "Blueberries" and "Tortilla" mentions "Tortillas".
    nonisolated static func mentions(_ name: String, _ food: String) -> Bool {
        let named = words(name)
        return words(food).contains { word in
            named.contains { $0.contains(word) || word.contains($0) || $0.commonPrefix(with: word).count >= 4 }
        }
    }

    private nonisolated static let connectives: Set<String> = ["and", "with", "the", "plus"]

    private nonisolated static func words(_ text: String) -> [String] {
        text.lowercased().split { !$0.isLetter }.map(String.init).filter { $0.count >= 3 && !connectives.contains($0) }.map { word in
            if word.hasSuffix("ies") { return word.dropLast(3) + "y" }
            return word.hasSuffix("s") && word.count > 3 ? String(word.dropLast()) : word
        }
    }
}
