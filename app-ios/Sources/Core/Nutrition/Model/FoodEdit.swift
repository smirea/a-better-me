import Foundation

/// What an editor changes about a food, applied to its rows as they are when it is saved, so an icon the model found or a
/// photo another device added meanwhile stays.
struct FoodEdit: Sendable {
    enum Scope: CaseIterable, Sendable {
        /// Over the version there is: every day, favorite, and recipe using it follows.
        case fix
        /// A new version, which past days don't follow.
        case fromNowOn

        var title: String { self == .fix ? "Fix Past Entries" : "From Now On" }
    }

    /// The food's id.
    let food: String
    /// The version whose numbers were on screen, nil for the food's current one. An older one can only be fixed.
    let version: String?
    /// The package the food was scanned as (`FoodBook.ownFood(of:)`).
    let package: String?
    /// The foods of its parts, which may not be stored yet.
    let parts: [FoundPart]
    let change: @Sendable (inout Food, inout FoodVersion) -> Void

    init(_ food: String, version: String? = nil, package: String? = nil, parts: [FoundPart] = [], _ change: @escaping @Sendable (inout Food, inout FoodVersion) -> Void) {
        self.food = food
        self.version = version
        self.package = package
        self.parts = parts
        self.change = change
    }
}

extension Helping {
    /// Whether the food has other numbers now.
    var isPast: Bool { food.versionID != version.id }
}

/// What a save would do to what was logged.
struct FoodImpact: Hashable, Sendable {
    /// The logged days whose totals a fix would move.
    var days = 0
    /// What the edit changes, for the question.
    var changes = FoodDifference()
    /// The ways to save it, the likelier first. A fix that would leave something logged in a unit the food no longer has is
    /// not one of them.
    var scopes = [FoodEdit.Scope.fix]

    /// How to save without asking, nil when the owner has to say.
    var unasked: FoodEdit.Scope? {
        if days > 0, scopes.contains(.fix) { return nil }
        return scopes.first
    }
}

extension FoodBook {
    /// The food and the edited version as the edit leaves them.
    func applying(_ edit: FoodEdit, _ scope: FoodEdit.Scope, at date: Date = .now) -> (food: Food, version: FoodVersion)? {
        guard let old = foods[edit.food], let current = edit.version.map({ versions[$0] }) ?? version(of: old) else { return nil }
        let fixing = scope == .fix || current.id != old.versionID
        var (food, version) = (old, current)
        edit.change(&food, &version)
        food.sizes = FoodSize.settled(food.sizes, from: old.sizes, fixing: fixing)
        if !fixing, version.contents != current.contents {
            version.id = UUID().uuidString.lowercased()
            version.createdAt = date
            version.updatedAt = date
            food.versionID = version.id
        }
        return (food, version)
    }

    /// The days a fix would move, adding up the entries that eat this version, alone or in another food, before and after.
    /// `again` are the favorites, which a fix may not leave without a unit either.
    func impact(of edit: FoodEdit, on entries: [FoodEntry], again: [FoodPortion] = []) -> FoodImpact {
        guard ownFood(of: edit) == nil, let (food, version) = applying(edit, .fix), let old = versions[version.id] else { return FoodImpact() }
        var after = self
        after.add(foods: edit.parts.map(\.food).filter { foods[$0.id] == nil } + [food], versions: edit.parts.map(\.version).filter { versions[$0.id] == nil } + [version])
        var canFix = true
        let eating = holding(Set(versions.values.filter { $0.foodID == food.id }.map(\.id) + [version.id]))
        // A part brings the nutrients the food never said, and leaves every number it has as it was.
        let keepsNumbers = version.contents.nutrients != nil && version.contents.nutrients == old.contents.nutrients && version.contents.per == old.contents.per
        /// Whether a fix moves it.
        func moves(_ portion: FoodPortion) -> Bool {
            guard portion.versions.contains(where: eating.contains), let was = try? held(portion).nutrients else { return false }
            guard let now = try? after.held(portion).nutrients else {
                canFix = false
                return true
            }
            let ids = keepsNumbers ? Set(was.keys) : Set(was.keys).union(now.keys)
            return ids.contains { id in
                let (a, b) = (was[id] ?? 0, now[id] ?? 0)
                return abs(a - b) > 1e-6 * max(1, abs(a))
            }
        }
        var impact = FoodImpact()
        impact.days = Set(entries.filter { moves($0.portion) }.map(\.day)).count
        for portion in again { _ = moves(portion) }
        // Nor may it break a food that is made with it.
        if eating.contains(where: { wholes[$0] != nil && after.wholes[$0] == nil }) { canFix = false }
        // An extra is in no total until it is switched on.
        let extras = eating.compactMap { versions[$0] }.flatMap(\.contents.components).filter { $0.optional == .extra }.map(\.portion)
        if extras.contains(where: { (try? held($0)) != nil && (try? after.held($0)) == nil }) { canFix = false }
        impact.changes = FoodDifference(from: old, in: self, to: version, in: after)
        // A menu's numbers were most likely misread, and a package's or a recipe's most likely changed.
        let scopes: [FoodEdit.Scope] = food.kind == .dish || food.placeID != nil ? [.fix, .fromNowOn] : [.fromNowOn, .fix]
        impact.scopes = (version.id == food.versionID ? scopes : [.fix]).filter { canFix || $0 != .fix }
        if impact.days == 0, canFix { impact.scopes = [.fix] }
        return impact
    }

    /// The package's own food, when it was edited as this package, others are the same food, and the new numbers are none
    /// that rounding turns the food's into (`FoodContents.agrees`). What was logged keeps the numbers it had, and
    /// the other packages stay.
    func ownFood(of edit: FoodEdit, at date: Date = .now) -> FoundFood? {
        guard let package = edit.package.flatMap({ products[$0] }), package.foodID == edit.food, products.values.contains(where: { $0.foodID == edit.food && $0.id != package.id }),
              let old = foods[edit.food], let (edited, version) = applying(edit, .fix), let before = versions[version.id], !before.contents.agrees(with: version.contents)
        else { return nil }
        var food = Food(.product, name: edited.name == old.name ? package.name : edited.name, brand: edited.brand == old.brand ? package.brand ?? old.brand : edited.brand, sizes: edited.sizes.filter { !$0.isHidden }, at: date)
        (food.icon, food.image) = (edited.icon, edited.image)
        var own = FoodVersion(id: "\(food.id)-v1", of: food.id, version.contents, source: version.source, at: date)
        own.ingredients = version.ingredients
        var product = package
        product.foodID = food.id
        return FoundFood(food, own, product: product)
    }

    /// With a food found in a database or on a label, as storing it leaves them: what is here stays as it is.
    func keeping(_ found: FoundFood?) -> FoodBook {
        guard let found else { return self }
        var book = self
        book.add(
            foods: foods[found.food.id] == nil ? [found.food] : [], versions: versions[found.version.id] == nil ? [found.version] : [],
            products: [found.product].compactMap(\.self).filter { products[$0.id] == nil }
        )
        return book
    }

    /// These versions, and every one made with them, however deep.
    func holding(_ ids: Set<String>) -> Set<String> {
        var made: [String: [String]] = [:]
        for version in versions.values {
            for component in version.contents.components { made[component.portion.version, default: []].append(version.id) }
        }
        var found = ids
        var wanted = Array(ids)
        while let next = wanted.popLast() {
            for id in made[next] ?? [] where found.insert(id).inserted { wanted.append(id) }
        }
        return found
    }
}

extension FoodSize {
    /// The sizes to store for the ones an editor leaves. A size keeps meaning what it did in what was logged: one that is
    /// gone is only hidden, and one that weighs something else from now on is a new size beside the hidden old one.
    static func settled(_ edited: [FoodSize], from old: [FoodSize], fixing: Bool) -> [FoodSize] {
        let before = Dictionary(old.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        var taken = Set(edited.map(\.id)).union(before.keys)
        var kept = Set<String>()
        var retired: [FoodSize] = []
        func hidden(_ size: FoodSize) -> FoodSize {
            var size = size
            size.isHidden = true
            return size
        }
        let sizes = edited.map { size -> FoodSize in
            let isTaken = !kept.insert(size.id).inserted
            guard isTaken || before[size.id].map({ was in
                (!fixing || was.isHidden && !size.isHidden) && (was.grams != size.grams || was.milliliters != size.milliliters)
            }) ?? false else { return size }
            var next = size
            next.id = (2...).lazy.map { "\(size.id)-\($0)" }.first { !taken.contains($0) }!
            taken.insert(next.id)
            if !isTaken, let was = before[size.id] { retired.append(hidden(was)) }
            return next
        }
        return sizes + retired + old.filter { !kept.contains($0.id) }.map(hidden)
    }
}

extension FoodContents {
    /// Whether both could be the same food's label: every number both report is within what label rounding explains, at
    /// this one's amount. The server compares every nutrient (`server/src/food/label.ts`); this is its calories, macros, and sodium,
    /// which are what makes a package another food to the owner.
    func agrees(with label: FoodContents) -> Bool {
        guard let own = nutrients, let printed = label.nutrients else { return self == label }
        guard let unit = SizeUnit(rawValue: per.unit), let other = SizeUnit(rawValue: label.per.unit), unit.isVolume == other.isVolume else {
            return per == label.per && own == printed
        }
        let scale = label.per.quantity * other.size / (per.quantity * unit.size)
        /// How far rounding moves a printed number (21 CFR 101.9(c)): half its step, and all of it below the first.
        func slack(_ id: NutrientID, _ amount: Double) -> Double {
            let step: Double = switch id {
            case .energy: amount < 50 ? 5 : 10
            case .fat: amount < 5 ? 0.5 : 1
            case "307": amount < 140 ? 5 : 10
            default: 1
            }
            return amount == 0 ? step : step / 2
        }
        return (NutrientID.macros + ["307"]).allSatisfy { id in
            guard let printed = printed[id], let own = own[id] else { return true }
            return abs(printed - own * scale) <= slack(id, printed) + slack(id, own) * scale + 1e-6
        }
    }
}
