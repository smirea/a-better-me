import Foundation
import GRDB

/// The foods, versions, and packages some portions need, and the one way to read a portion: what it is of and what it
/// holds (`FoodMath`). Read in the same transaction as the entries, so a screen gets them joined and never calculates.
struct FoodBook: Sendable {
    private(set) var foods: [String: Food] = [:]
    private(set) var versions: [String: FoodVersion] = [:]
    private(set) var products: [String: FoodProduct] = [:]
    /// What one `per` of each version holds, worked out once.
    private(set) var wholes: [String: NutrientAmounts] = [:]
    /// Differs when any row does, so comparing two books costs nothing.
    private var stamp = 0

    init() {}

    init(foods: some Sequence<Food>, versions: some Sequence<FoodVersion>, products: some Sequence<FoodProduct> = []) {
        add(foods: foods, versions: versions, products: products)
    }

    /// Adds rows, or puts them in place of the ones with their ids.
    mutating func add(foods: some Sequence<Food>, versions: some Sequence<FoodVersion>, products: some Sequence<FoodProduct> = []) {
        func put<R: SyncedRecord>(_ row: R, in rows: inout [String: R]) where R.ID == String {
            stamp ^= row.hashValue
            if let old = rows.updateValue(row, forKey: row.id) {
                stamp ^= old.hashValue
                if old != row { wholes = [:] }
            }
        }
        for food in foods { put(food, in: &self.foods) }
        for product in products { put(product, in: &self.products) }
        for version in versions { put(version, in: &self.versions) }
        for id in self.versions.keys where wholes[id] == nil { fill(id) }
    }

    mutating func add(_ found: FoundFood) {
        add(foods: found.parts.map(\.food) + [found.food], versions: found.parts.map(\.version) + [found.version], products: [found.product].compactMap(\.self))
    }

    /// Keeps the whole of a version and of everything it is made of. One that can't be added up is left out, and says
    /// why where it is read.
    private mutating func fill(_ id: String, path: [String] = []) {
        guard wholes[id] == nil, !path.contains(id), let version = versions[id] else { return }
        for line in version.contents.components { fill(line.portion.version, path: path + [id]) }
        if let whole = try? whole(id) { wholes[id] = whole }
    }

    /// The food a version is of, or the one it turned out to be.
    func food(ofVersion id: String) -> Food? { versions[id].flatMap { current($0.foodID) } }

    /// The food with this id, or the one it turned out to be.
    func current(_ id: String) -> Food? { becoming(id).last }

    /// The food, and each one it turned out to be since.
    private func becoming(_ id: String) -> [Food] {
        var all = [foods[id]].compactMap(\.self)
        while let into = all.last?.mergedInto, let next = foods[into], !all.contains(where: { $0.id == into }) { all.append(next) }
        return all
    }

    /// The version a food is at now. None when the one it names is another food's, whose numbers would be logged as this
    /// one's: it is not offered again until that is put right, and what was eaten of it names its own version.
    func version(of food: Food) -> FoodVersion? {
        food.versionID.flatMap { versions[$0] }.flatMap { current($0.foodID)?.id == (current(food.id) ?? food).id ? $0 : nil }
    }
}

extension FoodBook: Hashable {
    static func == (lhs: FoodBook, rhs: FoodBook) -> Bool {
        lhs.stamp == rhs.stamp && lhs.foods.count == rhs.foods.count && lhs.versions.count == rhs.versions.count && lhs.products.count == rhs.products.count
    }

    func hash(into hasher: inout Hasher) { hasher.combine(stamp) }
}

/// What a component of a `FoundFood` that can be left out or added is, by the component's id.
struct FoundPart: Hashable, Sendable {
    let id: String
    let food: Food
    let version: FoodVersion
}

/// A food with the version and package that came with it, from a database or a label: what is saved, whole, the first
/// time it is logged (`LocalStore.keep`).
struct FoundFood: Hashable, Sendable {
    var food: Food
    var version: FoodVersion
    var product: FoodProduct?
    var parts: [FoundPart] = []
    /// The chain whose menu item it is.
    var place: Place?

    /// `version` becomes the food's current one.
    init(_ food: Food, _ version: FoodVersion, product: FoodProduct? = nil, parts: [FoundPart] = [], place: Place? = nil) {
        self.parts = parts
        self.place = place
        self.food = food
        self.food.versionID = version.id
        self.version = version
        self.product = product
    }

    /// The same under ids no other food has.
    var asItsOwn: FoundFood {
        var (food, version, product) = (food, version, product)
        food.id = UUID().uuidString.lowercased()
        (version.id, version.foodID) = ("\(food.id)-v1", food.id)
        product?.foodID = food.id
        return FoundFood(food, version, product: product, parts: parts, place: place)
    }

    /// Typed numbers: a food of its own, one serving of which is what was typed.
    static func quickAdd(_ amounts: NutrientAmounts, name: String? = nil) -> FoundFood {
        let food = Food(.quickAdd, name: Food.quickAddName(name))
        return FoundFood(food, FoodVersion(of: food.id, FoodContents(per: FoodAmount(servings: 1), nutrients: amounts)))
    }
}

extension FoodBook {
    /// Every food, version, and package there is.
    static func all(_ db: Database) throws -> FoodBook {
        FoodBook(foods: try Food.readable(db), versions: try FoodVersion.readable(db), products: try FoodProduct.readable(db))
    }

    /// Those the portions name, and everything they are made of.
    static func of(_ portions: some Sequence<FoodPortion>, in db: Database) throws -> FoodBook {
        // A page watches what its first read touched, and one opened empty has touched none of these.
        try db.registerAccess(to: Food.all())
        try db.registerAccess(to: FoodVersion.all())
        try db.registerAccess(to: FoodProduct.all())
        var versions: [String: FoodVersion] = [:]
        var products = Set<String>()
        var wanted = Set<String>()
        for portion in portions {
            wanted.formUnion(portion.versions)
            products.formUnion(portion.products)
        }
        while !wanted.isEmpty {
            let found = try FoodVersion.readable(db, FoodVersion.filter(keys: wanted))
            wanted = []
            for version in found { versions[version.id] = version }
            for line in found.flatMap(\.contents.components) {
                products.formUnion(line.portion.products)
                if versions[line.portion.version] == nil { wanted.insert(line.portion.version) }
            }
        }
        var foods = try Food.readable(db, Food.filter(keys: Set(versions.values.map(\.foodID))))
        var merged = Set(foods.compactMap(\.mergedInto)).subtracting(foods.map(\.id))
        while !merged.isEmpty {
            let into = try Food.readable(db, Food.filter(keys: merged))
            foods += into
            merged = Set(into.compactMap(\.mergedInto)).subtracting(foods.map(\.id))
        }
        return FoodBook(foods: foods, versions: versions.values, products: try FoodProduct.readable(db, FoodProduct.filter(keys: products)))
    }
}

extension FoodBook {
    /// Only what the portions name and what that is made of, to keep with something that outlives the database read.
    func only(_ portions: some Sequence<FoodPortion>) -> FoodBook {
        var versions: [String: FoodVersion] = [:]
        var products = Set<String>()
        func take(_ portion: FoodPortion) {
            products.formUnion(portion.products)
            for id in portion.versions where versions[id] == nil {
                guard let version = self.versions[id] else { continue }
                versions[id] = version
                version.contents.components.forEach { take($0.portion) }
            }
        }
        portions.forEach(take)
        var foods: [String: Food] = [:]
        for version in versions.values {
            for food in becoming(version.foodID) { foods[food.id] = food }
        }
        return FoodBook(foods: foods.values, versions: versions.values, products: products.compactMap { self.products[$0] })
    }

    mutating func add(_ book: FoodBook) {
        add(foods: book.foods.values, versions: book.versions.values, products: book.products.values)
    }
}

extension SyncedRecord {
    /// The rows that decode. Another device or the server may have written one this app can't read; it is logged and left
    /// out, so it never takes the rest with it.
    static func readable(_ db: Database, _ request: QueryInterfaceRequest<Self> = Self.all()) throws -> [Self] {
        var failed: [String] = []
        let rows = try Row.fetchAll(db, request.asRequest(of: Row.self)).compactMap { row in
            do {
                return try Self(row: row)
            } catch {
                failed.append("\(row["id"] as String? ?? "?"): \(error)")
                return nil
            }
        }
        if let first = failed.first { LocalStore.log.error("\(failed.count) of \(table) did not decode, such as \(first)") }
        return rows
    }
}
