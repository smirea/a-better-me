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

    /// A food as it is now, starting on its usual size or the package serving.
    func helping(of food: String, _ amount: FoodAmount? = nil, product: String? = nil) throws -> Helping {
        guard let version = foods[food].flatMap(version(of:))?.id else { throw FoodError("\(food) has no version of its own") }
        return try helping(FoodPortion(version: version, product: product, amount: amount ?? firstAmount(of: version, product: product)))
    }

    /// The same food as it is now, to log again as it was last eaten, from `package` when another one was just scanned. An
    /// amount that says nothing now starts on the first size, with only what was a share.
    func now(_ portion: FoodPortion, in package: String? = nil) -> Helping? {
        guard let (previous, isMeasured) = again(portion, in: package) else { return nil }
        var next = previous
        if !isMeasured {
            next.amount = firstAmount(of: next.version, product: next.product)
            next.changes.removeAll { !$0.isPart }
        }
        return try? helping(next)
    }

    /// The portion as a new log of the same thing would be, nil for a food without a version now. When the word for the
    /// amount means something else now, the amount is the weight that was eaten: 150 g of a 907 g tub after a 150 g cup.
    /// `isMeasured` is false, and the amount as it was, when that can't be said either. `now` in `server/src/food/reader.ts`
    /// is the same, and `shared/food/again-cases.json` is run by both.
    func again(_ portion: FoodPortion, in package: String? = nil) -> (portion: FoodPortion, isMeasured: Bool)? {
        guard let food = food(ofVersion: portion.version), let version = version(of: food) else { return nil }
        let components = Dictionary(version.contents.components.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        func product(_ id: String?, of food: Food?) -> String? {
            id.flatMap { products[$0] }.flatMap { current($0.foodID)?.id == food?.id ? $0.id : nil }
        }
        /// What can't be measured any more, its package gone, goes alone and not with the rest. What is of a food without a
        /// version now is what was eaten.
        func now(_ was: FoodPortion) -> FoodPortion? {
            guard let (eaten, isMeasured) = again(was) else { return (try? held(was)).map { _ in was } }
            return isMeasured ? eaten : nil
        }
        var next = portion
        next.version = version.id
        next.product = product(package ?? portion.product, of: food)
        next.changes = portion.changes.compactMap { change in
            guard case let .amount(id, amount, other, package) = change else {
                return change.part == components[change.id]?.usual ? nil : components[change.id].map { _ in change }
            }
            if let other {
                return now(FoodPortion(version: other, product: package, amount: amount)).map { .amount(id: id, $0.amount, version: $0.version, product: $0.product) }
            }
            guard var line = components[id]?.portion else { return nil }
            // What it is made with was measured as its line was then, and not as it is now.
            var was = versions[portion.version]?.contents.components.first { $0.id == id }?.portion ?? line
            (was.product, was.amount) = (package ?? was.product, amount)
            guard let eaten = now(was) else { return nil }
            let own = package.flatMap { _ in product(eaten.product, of: self.food(ofVersion: line.version)) }
            (line.product, line.amount) = (own ?? line.product, eaten.amount)
            return (weighsTheSame(eaten, line, within: 1e-6) ? eaten.amount : weight(of: eaten, as: line)).map { .amount(id: id, $0, product: own) }
        }
        let amount = amount(of: portion, as: next, food)
        next.amount = amount ?? portion.amount
        return (next, amount != nil)
    }

    /// What the portion's amount is as `next`: the same word, or the size that took its place (`amountNow`), unless that
    /// means something else, as the container of another package, a size from before its food was merged into this one, or a
    /// deleted size does. Then it is the weight, and nil when that is not known.
    private func amount(of portion: FoodPortion, as next: FoodPortion, _ food: Food) -> FoodAmount? {
        guard let version = versions[portion.version] else { return nil }
        let unit = portion.amount.unit
        var same = next
        same.version = portion.version
        let word = amountNow(same)
        let isPackages = unit == FoodAmount.containerUnit && next.product.flatMap { products[$0] }?.isWeighed == true
        if word != nil || isPackages || !food.sizes.contains(where: { $0.id == unit && $0.isHidden }) {
            same = next
            same.amount = word ?? portion.amount
            let isOther = unit == FoodAmount.containerUnit && next.product != portion.product || version.foodID != food.id || version.contents.sizes.contains { $0.id == unit }
            if isOther ? weighsTheSame(portion, same, within: 1e-6) : (try? held(same)) != nil { return same.amount }
        }
        return weight(of: portion, as: next)
    }

    /// Whether both are as much, as far as it is known.
    func weighsTheSame(_ one: FoodPortion, _ other: FoodPortion, within share: Double = 0.01) -> Bool {
        guard let one = try? held(one).mass, let other = try? held(other).mass else { return false }
        let known = Mass.keys.filter { one[keyPath: $0] != nil }
        let both = known.compactMap { key in other[keyPath: key].map { (one[keyPath: key]!, $0) } }
        return both.isEmpty == known.isEmpty && both.allSatisfy { abs($0 - $1) <= share * max($0, $1) }
    }

    /// What the portion weighs, as an amount of `next`, or its volume when that is a drink; nil when that can't be measured
    /// so.
    func weight(of portion: FoodPortion, as next: FoodPortion) -> FoodAmount? {
        guard let was = try? held(portion).mass else { return nil }
        let known = [was.grams.map { FoodAmount($0, .g) }, was.milliliters.map { FoodAmount($0, .mL) }].compactMap(\.self)
        return (isPoured(next) ? known.reversed() : known).first { amount in
            var next = next
            next.amount = amount
            return (try? held(next)) != nil
        }
    }

    /// Whether its label measures it in mL: its numbers are for a volume, or the package says only that of itself.
    private func isPoured(_ portion: FoodPortion) -> Bool {
        if let per = versions[portion.version]?.contents.per.unit, FoodVolume(per) != nil { return true }
        return portion.product.flatMap { products[$0] }.map { $0.milliliters != nil && $0.grams == nil } ?? false
    }
}

// MARK: Units

/// A unit the food can be measured in: what an amount's `unit` says, and what a person reads.
struct FoodUnit: Hashable, Identifiable, Sendable {
    let id: String
    let name: String
}

/// What the amount's picker offers: the food's own sizes, and the weights and volumes it can be measured in, the owner's
/// favorites apart.
struct UnitChoices: Hashable, Sendable {
    var sizes: [FoodUnit] = []
    var favorites: [FoodUnit] = []
    var measures: [FoodUnit] = []

    var all: [FoodUnit] { sizes + favorites + measures }
    /// The keypad's one line of chips. The favorites keep their place from food to food, and nobody scrolls past every
    /// other weight and volume to reach a scoop.
    var chips: [[FoodUnit]] { [favorites, sizes, measures].filter { !$0.isEmpty } }
}

extension FoodBook {
    func units(of version: String, product: String? = nil, favorites: [String] = []) -> UnitChoices {
        guard let row = versions[version], let food = foods[row.foodID] else { return UnitChoices() }
        let known = row.contents.sizes + food.sizes
        var sizes = known.filter { !$0.isHidden }.map(\.id)
        if product != nil { sizes.append(FoodAmount.containerUnit) }
        if row.contents.per.unit == FoodAmount.servingUnit { sizes.append(FoodAmount.servingUnit) }

        let shared = SizeUnit.allCases.map(\.rawValue)
        var measures = shared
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
        return UnitChoices(sizes: offered(sizes), favorites: offered(favorites.filter(shared.contains)), measures: offered(measures))
    }

    func unitName(_ unit: String, of version: String) -> String {
        if let row = versions[version], let size = (row.contents.sizes + (foods[row.foodID]?.sizes ?? [])).first(where: { $0.id == unit }) { return size.name }
        return FoodVolume(unit)?.name ?? unit
    }

    /// A new package starts on its own portion, at most one container. Previous amounts bypass this default.
    private func firstAmount(of version: String, product: String?) -> FoodAmount {
        let per = versions[version]?.contents.per ?? FoodAmount(servings: 1)
        let first = units(of: version, product: product).sizes.first.map { FoodAmount(1, $0.id) } ?? per
        guard let package = product.flatMap({ products[$0] }) else { return first }
        func portion(_ amount: FoodAmount) -> FoodPortion { FoodPortion(version: version, product: product, amount: amount) }
        let container = FoodAmount(1, FoodAmount.containerUnit)
        let printed = package.label.flatMap { measures($0.per.unit, of: version, product: product) ? $0.per : nil }
        let label = printed ?? per
        if weighsTheSame(portion(container), portion(label)) {
            return weighsTheSame(portion(first), portion(container)) ? first : container
        }
        // A generic “serving” can be 170 g while this yogurt's is 150 g. Keep real
        // units like tablespoons and slices, and ignore per-100 comparison panels.
        var choice = first == container ? label : first
        if first.unit == FoodAmount.servingUnit, let printed, printed.quantity != 100,
           !weighsTheSame(portion(first), portion(printed)) { choice = printed }
        // A condiment packet can be smaller than the bottle's tablespoon.
        if package.isWeighed, let mass = try? held(portion(choice)).mass,
           (mass.grams ?? 0) > (package.grams ?? .infinity) || (mass.milliliters ?? 0) > (package.milliliters ?? .infinity) {
            return container
        }
        return choice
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
        return eaten(amount, version, product, in: component).flatMap { try? book.helping($0) }
    }

    /// What a change measured: another food, or the component's own at another amount.
    private func eaten(_ amount: FoodAmount, _ version: String?, _ product: String?, in component: FoodComponent?) -> FoodPortion? {
        if let version { return FoodPortion(version: version, product: product, amount: amount) }
        guard var portion = component?.portion else { return nil }
        portion.amount = amount
        portion.product = product ?? portion.product
        return portion
    }

    /// As it is made, without what was different about it.
    var unchanged: Helping { portion.changes.isEmpty ? self : with([]) ?? self }

    /// What it is as foods without changes: itself, or what was eaten of each thing it is made of. A food with numbers of
    /// its own can't be taken apart, so it is taken as it is made, beside what was added to it.
    var plainLines: [Helping] {
        if portion.changes.isEmpty { return [self] }
        if version.contents.nutrients == nil, !version.contents.components.isEmpty { return lines.compactMap(\.eaten).flatMap(\.plainLines) }
        let added = lines.filter { $0.change == .added }.compactMap(\.eaten)
        return [unchanged.at(amount(without: added.map { FoodBook.Mass(grams: $0.grams, milliliters: $0.milliliters) }))].compactMap(\.self) + added.flatMap(\.plainLines)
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
            guard let eaten = eaten(amount, other, product, in: line) else { continue }
            if other == nil, let line, made > 0 {
                own.changes.append(.part(id: id, try book.made(eaten) / (book.made(line.portion) * made)))
                continue
            }
            if let line, line.optional != .extra { own.changes.append(.part(id: id, 0)) }
            if amount.quantity > 0 { added.append(eaten) }
        }
        guard made > 0 else { return added }
        own.amount = self.amount(without: try added.map { try book.held($0).mass })
        return (own.amount.quantity > 0 ? [own] : []) + added
    }

    /// The amount once what was added to it is weighed on its own: a weighed plate had that on it. None for less than an
    /// amount can say.
    private func amount(without added: [FoodBook.Mass]) -> FoodAmount {
        guard amount.isWeighed, !added.isEmpty else { return amount }
        func rest(_ whole: Double?, _ key: KeyPath<FoodBook.Mass, Double?>, _ unit: SizeUnit) -> FoodAmount? {
            guard let whole, let more = FoodBook.Mass.sum(added, key) else { return nil }
            return FoodAmount(whole - more < 0.0005 ? 0 : whole - more, unit)
        }
        return rest(grams, \.grams, .g) ?? rest(milliliters, \.milliliters, .mL) ?? amount
    }
}
