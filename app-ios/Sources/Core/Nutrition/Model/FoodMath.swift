import Foundation

/// A reference to a row that isn't there, or an amount in a unit the food can't be measured in. Never a wrong number.
struct FoodError: Error, CustomStringConvertible, Hashable {
    let description: String

    init(_ description: String) { self.description = description }
}

/// What an amount of a food holds: the only place the app calculates nutrition. `shared/food/food.ts` is the same for the
/// server, and `shared/food/cases.json` is run by both. The rules are in `docs/decisions/food-data.md`.
extension FoodBook {
    /// What an amount weighs and what space it takes, as far as each is known.
    struct Mass: Hashable, Sendable {
        var grams: Double?
        var milliliters: Double?

        static let keys: [KeyPath<Mass, Double?> & Sendable] = [\.grams, \.milliliters]

        func scaled(by factor: Double) -> Mass { Mass(grams: grams.map { $0 * factor }, milliliters: milliliters.map { $0 * factor }) }

        /// Unknown as soon as one of them is.
        static func sum(_ all: [Mass], _ key: KeyPath<Mass, Double?>) -> Double? {
            all.reduce(0) { total, one in
                guard let total, let value = one[keyPath: key] else { return nil }
                return total + value
            }
        }
    }

    struct Held: Hashable, Sendable {
        var nutrients: NutrientAmounts
        var mass: Mass

        /// Nothing of it holds nothing, and says nothing about the nutrients it would have had.
        static let nothing = Held(nutrients: [:], mass: Mass(grams: 0, milliliters: 0))

        func scaled(by factor: Double) -> Held {
            factor == 0 ? .nothing : Held(nutrients: nutrients.scaled(by: factor), mass: mass.scaled(by: factor))
        }

        /// Numbers near the largest there are, or an amount per almost nothing, add up to more than a number can hold.
        fileprivate func finite(of version: FoodVersion) throws -> Held {
            guard nutrients.values.allSatisfy(\.isFinite), mass.grams?.isFinite ?? true, mass.milliliters?.isFinite ?? true else {
                throw FoodError("Food version \(version.id) adds up to more than a number can hold")
            }
            return self
        }
    }

    func held(_ portion: FoodPortion) throws -> Held { try resolve(portion, path: []) }

    /// What one `per` of a version holds.
    func whole(_ version: String) throws -> NutrientAmounts { try whole(rows(version).version, path: []) }

    /// How many `per`s of the version a portion is, once what was measured came out of a weighed plate.
    func made(_ portion: FoodPortion) throws -> Double {
        let rows = try rows(portion)
        let full = full(rows)
        return try count(rows, portion.amount, full, changed(rows, full, portion.changes, path: []))
    }

    /// The same food at another amount. What was measured grows with it: half of a pancake with 10 g more oil has 5 g
    /// more. Parts are shares, so they stay.
    func rescaled(_ portion: FoodPortion, to amount: FoodAmount) throws -> FoodPortion {
        var next = portion
        next.amount = amount
        guard portion.changes.contains(where: { !$0.isPart }) else { return next }
        let rows = try rows(portion.version, portion.product)
        // First, so that nothing without an answer gets one at another amount.
        let now = try held(portion).mass
        var factor: Double?
        if amount.unit == portion.amount.unit {
            factor = amount.quantity / portion.amount.quantity
        } else if amount.isWeighed {
            let then = mass(amount, rows)
            let key = Mass.keys.first { (then?[keyPath: $0] ?? 0) != 0 && (now[keyPath: $0] ?? 0) != 0 }
            factor = key.map { then![keyPath: $0]! / now[keyPath: $0]! }
        } else {
            let full = full(rows)
            let made = try count(rows, portion.amount, full, changed(rows, full, portion.changes, path: []))
            factor = made == 0 ? nil : try count(rows, amount, full, []) / made
        }
        guard let factor, factor != 0, factor.isFinite else { throw FoodError("\(rows.food.id) can't go from \(portion.amount.unit) to \(amount.unit)") }
        next.changes = portion.changes.map { change in
            guard case let .amount(id, amount, version, product) = change else { return change }
            return .amount(id: id, amount.scaled(by: factor), version: version, product: product)
        }
        return next
    }

    /// The portion with a component at `part` of what the food is made with: 0 leaves it out, 0.5 is half, 1 of an extra
    /// adds it, in place of what it is eaten `instead` of. The amount stays as it was typed.
    func portion(_ portion: FoodPortion, with part: Double, of id: String) throws -> FoodPortion {
        let rows = try rows(portion.version, portion.product)
        guard let line = rows.version.contents.components.first(where: { $0.id == id }) else { throw FoodError("\(rows.food.id) has no component \(id)") }
        var next = portion
        func set(_ line: FoodComponent, _ part: Double) {
            next.changes.removeAll { $0.id == line.id }
            if part != line.usual { next.changes.append(.part(id: line.id, part)) }
        }
        // One that was eaten beside another already only changes its own share.
        let isEaten = switch portion.changes.first(where: { $0.id == id }) {
        case nil: line.usual > 0
        case let .part(_, share)?: share > 0
        case let .amount(_, amount, _, _)?: amount.quantity > 0
        }
        if part > 0, !isEaten {
            for other in rows.version.contents.components where other.id != id && other.choice == line.choice { set(other, 0) }
        }
        set(line, part)
        return next
    }

    /// Whether an amount of the food in this unit can be added up.
    func measures(_ unit: String, of version: String, product: String? = nil) -> Bool {
        (try? held(FoodPortion(version: version, product: product, amount: FoodAmount(1, unit)))) != nil
    }

    // MARK: Twin of food.ts

    private struct Rows {
        let version: FoodVersion
        let food: Food
        var product: FoodProduct?

        /// A merged version's own sizes come before the food's.
        var sizes: [FoodSize] { version.contents.sizes.isEmpty ? food.sizes : version.contents.sizes + food.sizes }
    }

    /// A component the changes touch: what `per` holds of it, and instead of that a share of `per`, or what was eaten.
    private struct Changed {
        var was: Held?
        var share: Held?
        var eaten: Held?
    }

    /// No amount of anything is less than none of it. An agent can't write that, but a phone may have.
    private func rows(_ portion: FoodPortion) throws -> Rows {
        let isReal = portion.amount.quantity >= 0 && portion.changes.allSatisfy { change in
            switch change {
            case let .part(_, part): part >= 0
            case let .amount(_, amount, _, _): amount.quantity >= 0
            }
        }
        guard isReal else { throw FoodError("Less than none of food version \(portion.version)") }
        return try rows(portion.version, portion.product)
    }

    private func rows(_ id: String, _ package: String? = nil) throws -> Rows {
        guard let version = versions[id] else { throw FoodError("No food version \(id)") }
        guard version.contents.per.quantity > 0 else { throw FoodError("Food version \(id) has numbers for no amount of it") }
        guard let food = foods[version.foodID] else { throw FoodError("No food \(version.foodID)") }
        guard let package else { return Rows(version: version, food: food) }
        guard let product = products[package] else { throw FoodError("No package \(package)") }
        return Rows(version: version, food: food, product: product)
    }

    /// A size, a package, or a dish that weighs 0 has no weight. A phone may have written one.
    private static func positive(_ weight: Double?) -> Double? { weight.flatMap { $0 > 0 ? $0 : nil } }

    /// Grams in one milliliter in this state, from any spoon or cup the sizes weigh.
    static func density(_ sizes: [FoodSize], state: String = "") -> Double? {
        for size in sizes {
            if let spoon = FoodVolume(size.id), spoon.state == state, let grams = positive(size.grams) { return grams / spoon.unit.size }
        }
        return nil
    }

    private func mass(_ amount: FoodAmount, _ rows: Rows) -> Mass? {
        let (quantity, unit, sizes) = (amount.quantity, amount.unit, rows.sizes)
        func both(grams: Double?, milliliters: Double?) -> Mass {
            let (grams, milliliters) = (Self.positive(grams), Self.positive(milliliters))
            let plain = grams == nil || milliliters == nil ? Self.density(sizes) : nil
            return Mass(
                grams: grams ?? milliliters.flatMap { volume in plain.map { volume * $0 } },
                milliliters: milliliters ?? grams.flatMap { weight in plain.map { weight / $0 } }
            ).scaled(by: quantity)
        }
        if let spoon = FoodVolume(unit) {
            if spoon.state.isEmpty { return both(grams: nil, milliliters: spoon.unit.size) }
            return Self.density(sizes, state: spoon.state).map { Mass(grams: spoon.unit.size * $0, milliliters: spoon.unit.size).scaled(by: quantity) }
        }
        if let weight = SizeUnit(rawValue: unit) { return both(grams: weight.size, milliliters: nil) }
        if unit == FoodAmount.containerUnit, let product = rows.product, Self.positive(product.grams) != nil || Self.positive(product.milliliters) != nil {
            return both(grams: product.grams, milliliters: product.milliliters)
        }
        let per = rows.version.contents.per
        if unit == per.unit, let grams = Self.positive(rows.version.contents.grams) { return both(grams: grams / per.quantity, milliliters: nil) }
        if let size = sizes.first(where: { $0.id == unit }) { return both(grams: size.grams, milliliters: size.milliliters) }
        return unit == per.unit ? Mass() : nil
    }

    /// What one `per` weighs. A package has no say in it.
    private func full(_ rows: Rows) -> Mass {
        var rows = rows
        rows.product = nil
        return mass(rows.version.contents.per, rows) ?? Mass()
    }

    /// `path` is the versions being added up around this one, which it may not contain.
    private func whole(_ version: FoodVersion, path: [String]) throws -> NutrientAmounts {
        if let known = wholes[version.id] { return known }
        guard version.contents.nutrients?.values.allSatisfy({ $0 >= 0 }) ?? true else {
            throw FoodError("Food version \(version.id) holds less than none of a nutrient")
        }
        let parts = try version.contents.included.map { try line($0.portion, of: version, path: path).nutrients }.total
        return version.contents.nutrients.map { $0.filled(from: parts) } ?? parts
    }

    private func line(_ portion: FoodPortion, of version: FoodVersion, path: [String]) throws -> Held {
        try resolve(portion, path: path + [version.id])
    }

    /// How much a gram of component weighs once it is in the food: a stew loses water, so 1,000 g of raw chicken is less
    /// than that on the plate. When the food's energy comes from its components they are all there is to it, and shrink or
    /// swell to its weight. Otherwise some may be missing, and only what would outweigh the food is known to have shrunk.
    private func shrinkage(_ rows: Rows, _ full: Mass, path: [String]) throws -> Double? {
        guard let grams = full.grams, grams != 0 else { return 1 }
        let raw = Mass.sum(try rows.version.contents.included.map { try line($0.portion, of: rows.version, path: path).mass }, \.grams)
        if rows.version.contents.nutrients?[.energy] != nil {
            guard let raw, raw > grams else { return 1 }
            return grams / raw
        }
        guard let raw, raw != 0 else { return nil }
        return grams / raw
    }

    private func changed(_ rows: Rows, _ full: Mass, _ changes: [FoodChange], path: [String]) throws -> [Changed] {
        guard !changes.isEmpty else { return [] }
        let version = rows.version
        let shrunk = try shrinkage(rows, full, path: path)
        func cooked(_ part: Held) -> Held { Held(nutrients: part.nutrients, mass: shrunk.map { part.mass.scaled(by: $0) } ?? Mass()) }
        return try changes.compactMap { change in
            let line = version.contents.components.first { $0.id == change.id }
            let was = try line.flatMap { $0.optional == .extra ? nil : cooked(try self.line($0.portion, of: version, path: path)) }
            if case let .amount(_, amount, food?, product) = change {
                return Changed(was: was, eaten: try resolve(FoodPortion(version: food, product: product, amount: amount), path: path))
            }
            // A change to a line a fix removed says nothing.
            guard let line else { return nil }
            switch change {
            case let .part(_, part):
                return Changed(was: was, share: try (was ?? cooked(self.line(line.portion, of: version, path: path))).scaled(by: part))
            case let .amount(_, amount, _, product):
                guard amount.quantity != 0 else { return Changed(was: was, eaten: .nothing) }
                var eaten = line.portion
                eaten.amount = amount
                eaten.product = product ?? eaten.product
                return Changed(was: was, eaten: cooked(try self.line(eaten, of: version, path: path)))
            }
        }
    }

    /// How many `per`s were eaten. A count (1 container, 2 servings) is a share of the food as it is made. A weight or a
    /// volume is what was on the plate, changes and all, so what was measured comes out of it first.
    private func count(_ rows: Rows, _ amount: FoodAmount, _ full: Mass, _ changes: [Changed]) throws -> Double {
        let (food, per) = (rows.food, rows.version.contents.per)
        guard let plate = mass(amount, rows) else { throw FoodError("\(food.id) has no \(amount.unit)") }
        let isWeighed = amount.isWeighed
        if amount.unit == per.unit, !isWeighed || changes.isEmpty { return amount.quantity / per.quantity }
        for key in Mass.keys {
            guard let weight = plate[keyPath: key], let whole = full[keyPath: key], whole != 0 else { continue }
            if !isWeighed || changes.isEmpty { return weight / whole }
            guard let was = Mass.sum(changes.compactMap(\.was?.mass), key), let share = Mass.sum(changes.compactMap(\.share?.mass), key),
                  let eaten = Mass.sum(changes.compactMap(\.eaten?.mass), key) else { continue }
            let one = whole - was + share
            let rest = weight - eaten
            if rest < -1e-9 * weight { throw FoodError("\(food.id): \(amount.quantity) \(amount.unit) is less than what was added to it") }
            if one > 1e-9 * whole { return max(0, rest) / one }
            if rest <= 1e-9 * weight { return 0 }
            throw FoodError("\(food.id): nothing is left to make up \(amount.quantity) \(amount.unit)")
        }
        throw FoodError("\(food.id)\(rows.product.map { " (\($0.id))" } ?? "") can't be measured in \(amount.unit)")
    }

    private func resolve(_ portion: FoodPortion, path: [String]) throws -> Held {
        let rows = try rows(portion)
        let version = rows.version
        guard !path.contains(version.id) else { throw FoodError("Food version \(version.id) contains itself") }
        let full = full(rows)
        let changes = try changed(rows, full, portion.changes, path: path)
        let made = try count(rows, portion.amount, full, changes)
        let plate = mass(portion.amount, rows) ?? Mass()
        let holds = try whole(version, path: path).scaled(by: made)
        func onPlate(_ mass: Mass) -> Mass { Mass(grams: plate.grams ?? mass.grams, milliliters: plate.milliliters ?? mass.milliliters) }
        if changes.isEmpty { return try Held(nutrients: holds, mass: onPlate(full.scaled(by: made))).finite(of: version) }

        let was = changes.compactMap { $0.was?.scaled(by: made) }
        let now = changes.map { $0.eaten ?? $0.share!.scaled(by: made) }
        func net(_ key: KeyPath<Mass, Double?>) -> Double? {
            guard let whole = full[keyPath: key], let before = Mass.sum(was.map(\.mass), key), let after = Mass.sum(now.map(\.mass), key) else { return nil }
            let (all, left) = (whole * made, whole * made - before + after)
            // Below zero, the food's own weight and its parts' contradict each other, so nobody knows what is left.
            return left < -1e-9 * all ? nil : max(0, left)
        }
        let ids = Set(portion.changes.map(\.id))
        let kept = try version.contents.included.filter { !ids.contains($0.id) }.map { try line($0.portion, of: version, path: path).nutrients }.total
        let (before, after) = (was.map(\.nutrients).total, now.map(\.nutrients).total)
        let parts = kept.scaled(by: made) + after
        let mass = Mass(grams: net(\.grams), milliliters: net(\.milliliters))
        return try Held(
            nutrients: version.contents.nutrients.map { $0.scaled(by: made).shifted(holding: holds, from: before, to: after, parts: parts) } ?? parts,
            mass: portion.amount.isWeighed ? onPlate(mass) : mass
        ).finite(of: version)
    }
}

extension [NutrientAmounts] {
    var total: NutrientAmounts {
        var sum: NutrientAmounts = reduce(into: [:]) { $0 = $0 + $1 }
        // From each by itself, or the sum would hang on their order: one's net carbs never go below zero.
        if sum[.netCarbs] != nil { sum[.netCarbs] = reduce(0) { $0 + ($1.amount(of: .netCarbs) ?? 0) } }
        return sum
    }
}

extension NutrientAmounts {
    /// These amounts with what they leave out taken from `rest`. Net carbs and total sugar alcohols follow from other
    /// nutrients, so they come from `rest` only when these could not derive them, or they would contradict them.
    func filled(from rest: NutrientAmounts) -> NutrientAmounts {
        guard !rest.isEmpty else { return self }
        var result = rest.merging(self) { $1 }
        if self[.netCarbs] == nil, self[.carbs] != nil { result[.netCarbs] = nil }
        if self[.sugarAlcohols] == nil, sugarAlcoholTotal != nil { result[.sugarAlcohols] = nil }
        return result
    }

    /// A version's own numbers cover all of it, so what changed moves them by the difference, never below zero.
    fileprivate func shifted(holding holds: NutrientAmounts, from was: NutrientAmounts, to now: NutrientAmounts, parts: NutrientAmounts) -> NutrientAmounts {
        var moved = self
        // As in `+`: once a changed part reports one of these, the food's own is written out too.
        for id in [NutrientID.netCarbs, .sugarAlcohols] where moved[id] == nil && (was[id] ?? now[id]) != nil { moved[id] = holds.counted(id) }
        for (id, value) in moved { moved[id] = Swift.max(0, value + now.counted(id) - was.counted(id)) }
        return moved.filled(from: parts)
    }
}
