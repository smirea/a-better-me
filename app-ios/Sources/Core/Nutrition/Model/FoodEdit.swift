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
    /// What a container holds, when the edit changes that (`FoodBook.packed(by:)`).
    let holds: FoodSize?
    /// The foods of its parts, which may not be stored yet.
    let parts: [FoundPart]
    let change: @Sendable (inout Food, inout FoodVersion) -> Void

    init(_ food: String, version: String? = nil, package: String? = nil, holds: FoodSize? = nil, parts: [FoundPart] = [], _ change: @escaping @Sendable (inout Food, inout FoodVersion) -> Void) {
        self.food = food
        self.version = version
        self.package = package
        self.holds = holds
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
    /// not one of them, and neither is From Now On when it would move a logged day.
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
        var was = old.sizes
        if let package = packed(by: edit) {
            // What one of several packages holds is no news of the others. What the only one holds is only ever corrected, as a
            // spoon is.
            if isShared(old, package) {
                food.sizes = food.sizes.with(container: old.sizes.container)
            } else if let container = food.sizes.container {
                was = was.with(container: container)
            }
        }
        food.sizes = FoodSize.settled(food.sizes, from: was, fixing: fixing)
        if !fixing, version.contents != current.contents {
            version.id = UUID().uuidString.lowercased()
            version.createdAt = date
            version.updatedAt = date
            food.versionID = version.id
        }
        return (food, version)
    }

    /// The package that holds something else after the edit: the one it is about, else the only one of a brand's food. Nil
    /// where the food's own container says it.
    func packed(by edit: FoodEdit) -> FoodProduct? {
        guard let holds = edit.holds, let food = foods[edit.food] else { return nil }
        let all = products.values.filter { $0.foodID == food.id }
        guard var package = edit.package.flatMap({ products[$0] }) ?? (food.kind != .plain && all.count == 1 ? all[0] : nil),
              package.isWeighed || isShared(food, package) else { return nil }
        (package.grams, package.milliliters) = (holds.grams, holds.milliliters)
        return package
    }

    /// The days a fix would move, adding up the entries that eat this version, alone or in another food, before and after.
    /// `again` are the favorites, which a fix may not leave without a unit either.
    func impact(of edit: FoodEdit, on entries: [FoodEntry], again: [FoodPortion] = []) -> FoodImpact {
        /// Everything as the edit leaves it.
        func saved(_ scope: FoodEdit.Scope) -> FoodBook? {
            var after = self
            // One that becomes a food of its own takes only what its package holds to what was logged.
            if let own = ownFood(of: edit) {
                after.add(foods: [own.food], versions: [own.version], products: [own.product].compactMap(\.self))
                return after
            }
            guard let (food, version) = applying(edit, scope) else { return nil }
            after.add(
                foods: edit.parts.map(\.food).filter { foods[$0.id] == nil } + [food], versions: edit.parts.map(\.version).filter { versions[$0.id] == nil } + [version],
                products: [packed(by: edit)].compactMap(\.self)
            )
            return after
        }
        guard let id = edit.version ?? foods[edit.food]?.versionID, let old = versions[id],
              let after = saved(.fix), let food = after.foods[edit.food], let version = after.versions[id] else { return FoodImpact() }
        var canFix = true
        // What a package holds is also in what was logged of it as another food.
        let eating = packed(by: edit) == nil ? holding(Set(versions.values.filter { $0.foodID == food.id }.map(\.id) + [version.id])) : Set(versions.keys)
        // A part brings the nutrients the food never said, and leaves every number it has as it was.
        let keepsNumbers = version.contents.nutrients != nil && version.contents.nutrients == old.contents.nutrients && version.contents.per == old.contents.per
        func moves(_ portion: FoodPortion, in after: FoodBook) -> Bool? {
            portion.versions.contains(where: eating.contains) ? self.moves(portion, in: after, orGains: !keepsNumbers) : false
        }
        var impact = FoodImpact()
        let moved = entries.map { (day: $0.day, moves: moves($0.portion, in: after)) }.filter { $0.moves != false }
        impact.days = Set(moved.map(\.day)).count
        if moved.contains(where: { $0.moves == nil }) || again.contains(where: { moves($0, in: after) == nil }) { canFix = false }
        // Nor may it break a food that is made with it.
        if eating.contains(where: { wholes[$0] != nil && after.wholes[$0] == nil }) { canFix = false }
        // An extra is in no total until it is switched on.
        let extras = eating.compactMap { versions[$0] }.flatMap(\.contents.components).filter { $0.optional == .extra }.map(\.portion)
        if extras.contains(where: { (try? held($0)) != nil && (try? after.held($0)) == nil }) { canFix = false }
        impact.changes = FoodDifference(from: old, in: self, to: version, in: after, package: packed(by: edit)?.id)
        // A menu's numbers were most likely misread, and a package's or a recipe's most likely changed.
        let scopes: [FoodEdit.Scope] = food.kind == .dish || food.placeID != nil ? [.fix, .fromNowOn] : [.fromNowOn, .fix]
        impact.scopes = (version.id == food.versionID ? scopes : [.fix]).filter { canFix || $0 != .fix }
        if impact.days == 0, canFix { impact.scopes = [.fix] }
        // A spoon that weighs something else moves whatever was logged in milliliters.
        if impact.scopes.contains(.fromNowOn), let later = saved(.fromNowOn), entries.contains(where: { moves($0.portion, in: later) != false }) {
            impact.scopes.removeAll { $0 == .fromNowOn }
        }
        return impact
    }

    /// Whether a portion holds something else in `after`, nil when it can't be added up there. `orGains` counts a nutrient
    /// only `after` knows.
    func moves(_ portion: FoodPortion, in after: FoodBook, orGains: Bool = true) -> Bool? {
        guard let was = try? held(portion).nutrients else { return false }
        guard let now = try? after.held(portion).nutrients else { return nil }
        return (orGains ? was.known.union(now.known) : was.known).contains { id in
            let (a, b) = (was.counted(id), now.counted(id))
            return abs(a - b) > 1e-6 * max(1, abs(a))
        }
    }

    /// The package's own food, when it was edited as this package, the food isn't its alone (`isShared`), and the new
    /// numbers are none that rounding turns the food's into (`agrees`). What was logged keeps the numbers it had, and the
    /// other packages stay. So do their parts: one with other numbers now is a food of its own too.
    func ownFood(of edit: FoodEdit, at date: Date = .now) -> FoundFood? {
        guard let package = packed(by: edit) ?? edit.package.flatMap({ products[$0] }), let old = foods[edit.food], isShared(old, package),
              let (edited, version) = applying(edit, .fix), !agrees(version.id, with: version.contents)
        else { return nil }
        let sizes = edited.sizes.filter { !$0.isHidden }
        var food = Food(
            .product, name: edited.name == old.name ? package.name : edited.name, brand: old.kind == .plain || edited.brand == old.brand ? package.brand ?? old.brand : edited.brand,
            sizes: package.container.map(sizes.with(container:)) ?? sizes, at: date
        )
        (food.icon, food.image) = (edited.icon, edited.image)
        var own = FoodVersion(id: "\(food.id)-v1", of: food.id, version.contents, source: version.source, at: date)
        own.ingredients = version.ingredients
        var product = package
        product.foodID = food.id
        // It said how the other food's numbers weren't this package's.
        product.label = nil
        return FoundFood(food, own, product: product, parts: edit.parts.map { part in
            guard foods[part.food.id] != nil, versions[part.version.id] == nil else { return part }
            var (food, version) = (part.food, part.version)
            food.id = UUID().uuidString.lowercased()
            version.foodID = food.id
            return FoundPart(id: part.id, food: food, version: version)
        })
    }

    /// Whether the food is more than this package of it: other packages are it too, or it is a plain one, which recipes
    /// and logs name without any package.
    func isShared(_ food: Food, _ package: FoodProduct) -> Bool {
        package.foodID == food.id && (food.kind == .plain || products.values.contains { $0.foodID == food.id && $0.id != package.id })
    }

    /// With a food found in a database or on a label, as storing it leaves them: what is here stays as it is.
    func keeping(_ found: FoundFood) -> FoodBook {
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
    /// gone is only hidden, and one that weighs something else from now on is a new size beside the hidden old one. A spoon
    /// or cup is a measure, so its weight is only ever corrected. A hidden one stays right after the one it came after,
    /// since the first spoon or cup says what a milliliter weighs. `editedSizes` in `server/src/food/sizes.ts` does the same.
    static func settled(_ edited: [FoodSize], from old: [FoodSize], fixing: Bool) -> [FoodSize] {
        let before = Dictionary(old.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        var taken = Set(edited.map(\.id)).union(before.keys)
        var sizes = edited.map { size -> FoodSize in
            guard FoodVolume(size.id) == nil, let was = before[size.id], !fixing || was.isHidden && !size.isHidden,
                  was.grams != size.grams || was.milliliters != size.milliliters else { return size }
            var (next, word) = (size, size.id)
            // `scoop-2` that changes again is `scoop-3`.
            if let number = word.range(of: "-[0-9]+$", options: .regularExpression), taken.contains(String(word[..<number.lowerBound])) { word.removeSubrange(number) }
            next.id = (2...).lazy.map { "\(word)-\($0)" }.first { !taken.contains($0) }!
            taken.insert(next.id)
            return next
        }
        var place = 0
        for var size in old {
            if let index = sizes.firstIndex(where: { $0.id == size.id }) {
                place = index + 1
            } else {
                size.isHidden = true
                sizes.insert(size, at: place)
                place += 1
            }
        }
        return sizes
    }
}

extension FoodBook {
    /// Whether these numbers could be a label of this version: every number labels lead with that both report is within what
    /// label rounding explains. Twin of `differences` in `server/src/food/label.ts`; both run `shared/food/label-cases.json`.
    func agrees(_ version: String, with label: FoodContents) -> Bool {
        guard versions[version]?.contents != label else { return true }
        let amount = FoodPortion(version: version, amount: label.per)
        guard let printed = label.nutrients, let whole = try? whole(version), let own = try? held(amount).nutrients, let scale = try? made(amount) else { return false }
        /// How far rounding moves a printed number (21 CFR 101.9(c)): half its step, and all of it below the first.
        func slack(_ id: NutrientID, _ amount: Double) -> Double {
            let step: Double = switch id {
            case .energy: amount < 50 ? 5 : 10
            case .fat, "606": amount < 5 ? 0.5 : 1
            case "307": amount < 140 ? 5 : 10
            default: 1
            }
            return amount == 0 ? step : step / 2
        }
        let quantity = label.per.quantity
        /// The serving's weight is rounded too.
        let weight = label.per.unit == FoodAmount.servingUnit ? 0 : (quantity < 2 ? 0.05 : quantity < 5 ? 0.25 : 0.5) / quantity
        return (NutrientID.macros + ["606", .fiber, "269", "307"]).allSatisfy { id in
            guard let printed = printed[id], let own = own[id], let full = whole[id] else { return true }
            let off = abs(printed - own)
            return off < slack(id, 0) || off <= slack(id, printed) + slack(id, full) * scale + own * weight + 1e-6
        }
    }
}
