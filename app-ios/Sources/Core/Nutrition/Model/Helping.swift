import Foundation

/// A portion with what it is of and what it holds: what every screen shows of a food, already worked out. `FoodBook`
/// makes them, so one that exists always adds up.
struct Helping: Sendable {
    let portion: FoodPortion
    let food: Food
    /// What was different about it, "no dressing, half the rice"; nil for one eaten as it is made.
    fileprivate(set) var differences: String?
    let version: FoodVersion
    let product: FoodProduct?
    let amounts: NutrientAmounts
    /// What it weighs and what space it takes, as far as each is known.
    let grams: Double?
    let milliliters: Double?
    /// What it was read from, so it can be asked about another amount without the database.
    let book: FoodBook

    var amount: FoodAmount { portion.amount }
    var name: String { food.displayName }

    /// The same at another amount, what was measured growing with it; nil when the food can't be measured in it.
    func at(_ amount: FoodAmount) -> Helping? {
        guard amount.quantity > 0 else { return nil }
        return try? book.helping(book.rescaled(portion, to: amount))
    }

    /// The same with a component at this share of what the food is made with.
    func with(_ part: Double, of component: String) -> Helping? {
        try? book.helping(book.portion(portion, with: part, of: component))
    }

    /// The same with these changes instead of its own.
    func with(_ changes: [FoodChange]) -> Helping? { with(changes, eating: []) }

    /// The same, when what they add or swap in can be of another book, such as a search's (`AlterDraft`).
    func with(_ changes: [FoodChange], eating others: [Helping]) -> Helping? {
        var (book, next) = (book, portion)
        for other in others where book.versions[other.version.id] == nil || other.product.map({ book.products[$0.id] == nil }) == true { book.add(other.book) }
        next.changes = changes
        return try? book.helping(next)
    }

    /// One of its first size, as it is made.
    var asMade: Helping { (try? book.helping(of: food.id)) ?? self }

    /// The same portion of its food as just edited: `now`, or the version it is already of once that was fixed.
    func edited(_ now: Helping) -> Helping {
        var book = book
        book.add(now.book)
        // A package edited into a food of its own.
        if now.food.id != food.id { return (try? book.helping(FoodPortion(version: now.version.id, product: portion.product, amount: amount))) ?? now }
        return (now.version.id == version.id ? try? book.helping(portion) : book.now(portion)) ?? now
    }

    /// The same with an icon just picked for its food.
    func with(icon: String?) -> Helping {
        var (food, book) = (food, book)
        food.icon = icon
        book.add(foods: [food], versions: [])
        return (try? book.helping(portion)) ?? self
    }

    /// Whether the food is in it, itself or as part of what it is made of.
    func holds(_ food: String) -> Bool { book.only([portion]).foods[food] != nil }
}

extension Helping: Hashable {
    static func == (lhs: Helping, rhs: Helping) -> Bool { lhs.portion == rhs.portion && lhs.book == rhs.book }

    func hash(into hasher: inout Hasher) {
        hasher.combine(portion)
        hasher.combine(book)
    }
}

extension FoodBook {
    func helping(_ portion: FoodPortion) throws -> Helping {
        let held = try held(portion)
        guard let version = versions[portion.version], let food = food(ofVersion: portion.version) else { throw FoodError("No food version \(portion.version)") }
        var helping = Helping(
            portion: portion, food: food, version: version, product: portion.product.flatMap { products[$0] },
            amounts: held.nutrients, grams: held.mass.grams, milliliters: held.mass.milliliters, book: self
        )
        if !portion.changes.isEmpty { helping.differences = Helping.differences(helping.lines) }
        return helping
    }

    /// A food as it is now, one of its first size when no amount is given.
    func helping(of food: String, _ amount: FoodAmount? = nil, product: String? = nil) throws -> Helping {
        guard let version = foods[food]?.versionID else { throw FoodError("No food \(food)") }
        return try helping(FoodPortion(version: version, product: product, amount: amount ?? firstAmount(of: version, product: product)))
    }

    /// The same food as it is now, to log again with everything that was different about it, from `package` when another
    /// one was just scanned. In one of its first size when the food no longer has the unit, and when a container isn't as
    /// big as the one before: a whole 907 g tub is never offered after a 150 g cup.
    func now(_ portion: FoodPortion, in package: String? = nil) -> Helping? {
        guard let food = food(ofVersion: portion.version), let version = version(of: food) else { return nil }
        let components = Dictionary(version.contents.components.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        var next = portion
        next.version = version.id
        next.product = (package ?? portion.product).flatMap { products[$0] }?.id
        next.changes = portion.changes.compactMap { change in
            switch change {
            case let .part(id, part):
                return components[id].flatMap { $0.usual == part ? nil : change }
            case let .amount(id, amount, of, product):
                // One that can't be measured any more, its package gone, goes alone and not with the rest.
                let product = product.flatMap { products[$0] }?.id
                let line = of == nil ? components[id]?.portion : nil
                guard let eaten = of.flatMap({ self.food(ofVersion: $0)?.versionID }) ?? line?.version,
                      measures(amount.unit, of: eaten, product: product ?? line?.product) else { return nil }
                return .amount(id: id, amount, version: of == nil ? nil : eaten, product: product)
            }
        }
        if let unit = visibleUnit(portion.amount.unit, of: version, food) {
            next.amount.unit = unit
            let isContainer = unitName(portion.amount.unit, of: portion.version) == FoodAmount.containerUnit
            if !isContainer || weighsTheSame(portion, next), let helping = try? helping(next) { return helping }
        }
        next.amount = firstAmount(of: version.id, product: next.product)
        if let helping = try? helping(next) { return helping }
        // What was measured can outweigh the new amount.
        next.changes.removeAll { !$0.isPart }
        return try? helping(next)
    }

    /// Whether one of the unit is as big in both.
    private func weighsTheSame(_ one: FoodPortion, _ other: FoodPortion) -> Bool {
        func size(_ portion: FoodPortion) -> Mass? {
            try? held(FoodPortion(version: portion.version, product: portion.product, amount: FoodAmount(1, portion.amount.unit))).mass
        }
        guard let one = size(one), let other = size(other) else { return false }
        return Mass.keys.contains { key in
            guard let one = one[keyPath: key], let other = other[keyPath: key] else { return false }
            return abs(one - other) <= 0.01 * max(one, other)
        }
    }

    /// A size that was replaced by another of its name reads as that one: a new scoop is logged from now on. Nil for one
    /// that was deleted.
    private func visibleUnit(_ unit: String, of version: FoodVersion, _ food: Food) -> String? {
        let sizes = version.contents.sizes + food.sizes
        guard let size = sizes.first(where: { $0.id == unit }), size.isHidden else { return unit }
        return sizes.first { !$0.isHidden && $0.name == size.name }?.id
    }
}

// MARK: Units

/// A unit the food can be measured in: what an amount's `unit` says, and what a person reads.
struct FoodUnit: Hashable, Identifiable, Sendable {
    let id: String
    let name: String
}

/// What the amount's picker offers: the food's own sizes, then the weights and volumes it can be measured in with the
/// owner's favorites leading.
struct UnitChoices: Hashable, Sendable {
    var sizes: [FoodUnit]
    var measures: [FoodUnit]

    var all: [FoodUnit] { sizes + measures }
}

extension FoodBook {
    func units(of version: String, product: String? = nil, favorites: [String] = []) -> UnitChoices {
        guard let row = versions[version], let food = foods[row.foodID] else { return UnitChoices(sizes: [], measures: []) }
        let known = row.contents.sizes + food.sizes
        var sizes = known.filter { !$0.isHidden }.map(\.id)
        if product != nil { sizes.append(FoodAmount.containerUnit) }
        if row.contents.per.unit == FoodAmount.servingUnit { sizes.append(FoodAmount.servingUnit) }

        let shared = SizeUnit.allCases.map(\.rawValue)
        var measures = favorites.filter(shared.contains) + shared
        // Without a plain spoon of it, only the ones that say how it was packed weigh something.
        if Self.density(known) == nil {
            for state in known.compactMap({ size in FoodVolume(size.id).flatMap { $0.state.isEmpty || size.grams == nil ? nil : $0.state } }) {
                measures += SizeUnit.spoons.map { FoodVolume($0, state: state).id }
            }
        }
        var seen = Set<String>()
        func offered(_ units: [String]) -> [FoodUnit] {
            units.filter { seen.insert($0).inserted && self.measures($0, of: version, product: product) }
                .map { FoodUnit(id: $0, name: unitName($0, of: version)) }
        }
        return UnitChoices(sizes: offered(sizes), measures: offered(measures))
    }

    func unitName(_ unit: String, of version: String) -> String {
        if let row = versions[version], let size = (row.contents.sizes + (foods[row.foodID]?.sizes ?? [])).first(where: { $0.id == unit }) { return size.name }
        return FoodVolume(unit)?.name ?? unit
    }

    /// One of the first size, else what the numbers are for: 100 g, one serving.
    private func firstAmount(of version: String, product: String?) -> FoodAmount {
        if let first = units(of: version, product: product).sizes.first { return FoodAmount(1, first.id) }
        return versions[version]?.contents.per ?? FoodAmount(servings: 1)
    }
}

extension Helping {
    func units(favorites: [String] = []) -> UnitChoices {
        book.units(of: portion.version, product: portion.product, favorites: favorites)
    }

    var unitName: String { book.unitName(amount.unit, of: portion.version) }

    /// Whether the food can be measured in the unit.
    func measures(_ unit: String) -> Bool { book.measures(unit, of: portion.version, product: portion.product) }
}

// MARK: Lines

/// One thing a food is made of, at the amount this helping holds, or something added to it: a line of its page, its tile,
/// and Alter.
struct HelpingLine: SectionedLine, Hashable, Identifiable, Sendable {
    enum Change: Hashable, Sendable {
        case kept, changed, removed, added
        /// An extra nobody switched on. It is offered, and no part of what was eaten.
        case off
    }

    /// The component's id, or the change's for something added.
    let id: String
    /// Nil for something added.
    let component: FoodComponent?
    /// What the food holds of it as it is made; for an extra, what switching it on adds.
    let usual: Helping?
    /// Nil when it was left out.
    let eaten: Helping?
    /// What there is to draw: what was eaten, else what was left out.
    let helping: Helping

    init?(id: String, component: FoodComponent? = nil, usual: Helping? = nil, eaten: Helping?) {
        guard let helping = eaten ?? usual else { return nil }
        self.id = id
        self.component = component
        self.usual = usual
        self.eaten = eaten
        self.helping = helping
    }

    var change: Change {
        guard let component else { return .added }
        guard let eaten else { return component.optional == .extra ? .off : .removed }
        if component.optional == .extra { return .added }
        return eaten.portion == usual?.portion ? .kept : .changed
    }

    var section: UUID? { component?.section }
    var group: UUID? { component?.group }
    var grams: Double? { helping.grams }
    var isAdded: Bool { component == nil }
}

extension FoodPortion {
    func scaled(by factor: Double) -> FoodPortion {
        var next = self
        next.amount = amount.scaled(by: factor)
        return next
    }
}

extension Helping {
    /// What it is made of in the food's order, then what was added to it. Empty for a food made of nothing.
    var lines: [HelpingLine] {
        let components = version.contents.components
        guard !components.isEmpty || !portion.changes.isEmpty, var made = try? book.made(portion) else { return [] }
        // What was added can be all a weighed plate held. The food's own was left out then, at what the plate would hold.
        let isNone = made < 1e-9
        if isNone, let plain = try? book.made(FoodPortion(version: portion.version, product: portion.product, amount: amount)) { made = plain }
        let changes = Dictionary(portion.changes.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        let own = components.compactMap { component -> HelpingLine? in
            let usual = try? book.helping(component.portion.scaled(by: made))
            let eaten: Helping?
            switch changes[component.id] {
            case nil: eaten = isNone || component.optional == .extra ? nil : usual
            case let .part(_, part)?: eaten = isNone || part == 0 ? nil : try? book.helping(component.portion.scaled(by: made * part))
            case let .amount(_, amount, version, product)?: eaten = measured(amount, version, product, in: component)
            }
            return HelpingLine(id: component.id, component: component, usual: usual, eaten: eaten)
        }
        let ids = Set(components.map(\.id))
        return own + portion.changes.compactMap { change in
            guard !ids.contains(change.id), case let .amount(id, amount, version?, product) = change else { return nil }
            return HelpingLine(id: id, eaten: measured(amount, version, product, in: nil))
        }
    }

    private func measured(_ amount: FoodAmount, _ version: String?, _ product: String?, in component: FoodComponent?) -> Helping? {
        guard amount.quantity > 0 else { return nil }
        if let version { return try? book.helping(FoodPortion(version: version, product: product, amount: amount)) }
        guard var portion = component?.portion else { return nil }
        portion.amount = amount
        portion.product = product ?? portion.product
        return try? book.helping(portion)
    }

    /// As it is made, without what was different about it.
    var unchanged: Helping { portion.changes.isEmpty ? self : with([]) ?? self }

    /// What it is as foods without changes: itself, or what was eaten of each thing it is made of. A food with numbers of
    /// its own can't be taken apart, so it is taken as it is made, beside what was added to it.
    var plainLines: [Helping] {
        if portion.changes.isEmpty { return [self] }
        if canExplode { return lines.compactMap(\.eaten).flatMap(\.plainLines) }
        let added = lines.filter { $0.change == .added }.compactMap(\.eaten)
        guard !added.isEmpty, amount.isWeighed, let made = try? book.made(portion) else { return [unchanged] + added.flatMap(\.plainLines) }
        // The plate had what was added on it, which is weighed on its own now.
        let own = made < 1e-9 ? nil : unchanged.at(version.contents.per.scaled(by: made))
        return [own].compactMap(\.self) + added.flatMap(\.plainLines)
    }

    /// `asLines`, worked out.
    func recipeLines() throws -> [Helping] { try asLines().map(book.helping) }

    /// What it is as lines of a recipe, which hold only shares: itself with what was measured as shares, and each food
    /// added to it on its own. They add up to what it holds.
    func asLines() throws -> [FoodPortion] {
        guard portion.changes.contains(where: { !$0.isPart }) else { return [portion] }
        let made = try book.made(portion)
        var own = portion
        own.changes = []
        var added: [FoodPortion] = []
        for change in portion.changes {
            let line = version.contents.components.first { $0.id == change.id }
            guard case let .amount(id, amount, other, product) = change else {
                own.changes.append(change)
                continue
            }
            if other == nil, let line, made > 0 {
                var eaten = line.portion
                eaten.amount = amount
                eaten.product = product ?? eaten.product
                own.changes.append(.part(id: id, try book.made(eaten) / (book.made(line.portion) * made)))
                continue
            }
            if let line, line.optional != .extra { own.changes.append(.part(id: id, 0)) }
            guard amount.quantity > 0, let version = other ?? line?.portion.version else { continue }
            added.append(FoodPortion(version: version, product: product ?? (other == nil ? line?.portion.product : nil), amount: amount))
        }
        guard made > 0 else { return added }
        if amount.isWeighed {
            // The plate had what was added on it, which is weighed on its own now.
            let extra = try added.map { try book.held($0).mass }
            if let grams, let more = FoodBook.Mass.sum(extra, \.grams) {
                own.amount = FoodAmount(grams - more, .g)
            } else if let milliliters, let more = FoodBook.Mass.sum(extra, \.milliliters) {
                own.amount = FoodAmount(milliliters - more, .mL)
            }
        }
        return [own] + added
    }
}
