import Foundation

/// What an editor changes about a food, applied to its rows as they are when it is saved, so an icon the model found or a
/// photo another device added meanwhile stays.
struct FoodEdit: Sendable {
    enum Scope: Hashable, Sendable {
        /// Over the version there is: every day, favorite, and recipe using it follows.
        case fix
        /// A new version, which past days don't follow.
        case fromNowOn

        var title: String { self == .fix ? "Fix past entries" : "From now on" }
    }

    /// The food's id.
    let food: String
    let change: @Sendable (inout Food, inout FoodVersion) -> Void

    init(_ food: String, _ change: @escaping @Sendable (inout Food, inout FoodVersion) -> Void) {
        self.food = food
        self.change = change
    }
}

/// What a save would do to what was logged.
struct FoodImpact: Hashable, Sendable {
    /// The logged days whose totals a fix would move.
    var days = 0
    /// False when a fix would leave something logged in a unit the food no longer has.
    var canFix = true
    /// What the question starts on: a menu item is nearly always corrected, anything else changed.
    var suggested = FoodEdit.Scope.fromNowOn

    /// How to save without asking, nil when the owner has to say.
    var unasked: FoodEdit.Scope? {
        guard canFix else { return .fromNowOn }
        return days == 0 ? .fix : nil
    }
}

extension FoodBook {
    /// The food and its current version as the edit leaves them.
    func applying(_ edit: FoodEdit, _ scope: FoodEdit.Scope, at date: Date = .now) -> (food: Food, version: FoodVersion)? {
        guard let old = foods[edit.food], let current = version(of: old) else { return nil }
        var (food, version) = (old, current)
        edit.change(&food, &version)
        food.sizes = FoodSize.settled(food.sizes, from: old.sizes, fixing: scope == .fix)
        if scope == .fromNowOn, version.contents != current.contents {
            version.id = UUID().uuidString.lowercased()
            version.createdAt = date
            version.updatedAt = date
            food.versionID = version.id
        }
        return (food, version)
    }

    /// The days a fix would move, adding up the entries that eat this food, alone or in another, before and after. `again`
    /// are the favorites, which a fix may not leave without a unit either.
    func impact(of edit: FoodEdit, on entries: [FoodEntry], again: [FoodPortion] = []) -> FoodImpact {
        guard let (food, version) = applying(edit, .fix) else { return FoodImpact() }
        var after = self
        after.add(foods: [food], versions: [version])
        var impact = FoodImpact(suggested: food.placeID != nil || food.kind == .dish ? .fix : .fromNowOn)
        let eating = versions(holding: food.id)
        /// Nil when it moves nothing.
        func moves(_ portion: FoodPortion) -> Bool {
            guard portion.versions.contains(where: eating.contains), let was = try? held(portion).nutrients else { return false }
            guard let now = try? after.held(portion).nutrients else {
                impact.canFix = false
                return true
            }
            return Set(was.keys).union(now.keys).contains { abs((was[$0] ?? 0) - (now[$0] ?? 0)) > 1e-6 * max(1, abs(was[$0] ?? 0)) }
        }
        impact.days = Set(entries.filter { moves($0.portion) }.map(\.day)).count
        for portion in again { _ = moves(portion) }
        // Nor may it break a food that is made with it.
        if eating.contains(where: { wholes[$0] != nil && after.wholes[$0] == nil }) { impact.canFix = false }
        return impact
    }

    /// The versions of a food, and every one made with them, however deep.
    private func versions(holding food: String) -> Set<String> {
        var made: [String: [String]] = [:]
        for version in versions.values {
            for component in version.contents.components { made[component.portion.version, default: []].append(version.id) }
        }
        var found = Set(versions.values.filter { $0.foodID == food }.map(\.id))
        var wanted = Array(found)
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
            kept.insert(size.id)
            guard let was = before[size.id], !fixing || was.isHidden, was.grams != size.grams || was.milliliters != size.milliliters else { return size }
            var next = size
            next.id = (2...).lazy.map { "\(size.id)-\($0)" }.first { !taken.contains($0) }!
            taken.insert(next.id)
            retired.append(hidden(was))
            return next
        }
        return sizes + retired + old.filter { !kept.contains($0.id) }.map(hidden)
    }
}
