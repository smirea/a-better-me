import Foundation

/// What the food's nutrition is entered for: its label's serving, which is the first size, or a round amount.
enum NutritionBasis: String, CaseIterable, Codable, Identifiable, Sendable {
    case serving, hundredGrams = "100 g", hundredMilliliters = "100 mL"

    var id: Self { self }
}

/// The food editor's fields as typed, so the form binds text and validation and conversion stay testable.
struct FoodDraft: Codable, Equatable, Sendable {
    /// One way the food comes and what it weighs, as labels say it: "1 scoop = 31 g", "2 cookies = 30 g".
    struct SizeDraft: Codable, Equatable, Identifiable, Sendable {
        var id = UUID()
        /// The `FoodSize` it was read from.
        var size: String?
        var quantity = "1"
        var name = ""
        var weight = ""
        var unit = SizeUnit.g
        /// Numbers for a weight no size of the food explains, which saving makes no size of.
        var isOnlyAWeight = false
        /// What one weighed as it was read, and the fields that said so, which show three decimals: a row nobody typed in
        /// weighs exactly that.
        fileprivate var read: FoodSize?
        fileprivate var readAs: [String] = []
        fileprivate var typed: [String] { [quantity, weight, unit.rawValue] }
        fileprivate var fields: [String] { typed + [name] }

        fileprivate mutating func reads(_ size: FoodSize) {
            (self.size, name, read, readAs) = (size.id, size.name, size, typed)
        }

        fileprivate var isBlank: Bool { (name + weight).allSatisfy(\.isWhitespace) }

        /// "2 cookies", or the weight when it has no name.
        var title: String {
            let name = name.trimmingCharacters(in: .whitespaces)
            if name.isEmpty, isOnlyAWeight { return "\(weight) \(unit.rawValue)" }
            return AmountText.text(NumberText.parse(quantity) ?? 1, name.isEmpty ? FoodAmount.servingUnit : name)
        }
    }

    /// The numbers as they were read, which are kept for the amount they were read for however they are looked at.
    private struct Kept: Codable, Equatable {
        var basis: NutritionBasis
        /// In kcal, as they are stored.
        var nutrients: NutrientAmounts
        /// Of all the food's sizes, which the fields don't show everything of.
        var density: Double?
        /// What the fields say while nobody has typed in them.
        var shown: [NutrientID: String]
    }

    enum Field: Hashable, Sendable {
        case name, brand, store, barcode, ingredients
        case sizeQuantity(UUID), sizeName(UUID), sizeWeight(UUID)
        case nutrient(NutrientID)
        case part(String)
    }

    /// A draft that passed validation, in the model's terms.
    struct Valid: Equatable, Sendable {
        var name: String
        var brand: String?
        /// The package it was read from or scanned as, by its barcode.
        var barcode: String?
        var store: String?
        var icon: String?
        var image: String?
        var ingredients: String?
        /// In grams or mL whenever the serving's weight is typed.
        var per: FoodAmount
        /// Whether that is the label's serving, not 100 g or mL.
        var isForServing: Bool
        var nutrients: NutrientAmounts
        var sizes: [FoodSize]
        var source: FoodVersion.Source
        var placeID: UUID?
        var parts: [RecipeDraft.Ingredient] = []
        var isPast: Bool
        /// What a container holds, once that was changed.
        var holds: FoodSize?
    }

    var icon: String?
    /// The picture id of the package photo picked to stand in for the icon.
    var image: String?
    var name = ""
    var brand = ""
    /// The package a scan is making the food from.
    var barcode = ""
    var store = ""
    var basis = NutritionBasis.serving
    /// The first is the label's serving while the numbers are for it. Without a weight the food is only counted in servings.
    var sizes = [SizeDraft(id: UUID(draftRow: 0))]
    /// Energy is typed in this unit and stored in kcal.
    var energyUnit = NutritionSettings.EnergyUnit.kcal
    var nutrients: [NutrientID: String] = [:]
    var ingredients = ""
    /// What can be left out of it or added, such as a kit's dressing. Its own numbers stay as they are typed.
    var parts: [RecipeDraft.Ingredient] = []
    /// The place whose menu item it is; nil for a food of the library.
    var placeID: UUID?
    /// Where the numbers are from: typed, unless a label was read.
    var source = FoodVersion.Source.owner
    /// The food there is that its photos say it is.
    var known: FoundFood?
    /// The numbers of an older version, whose only size is its serving's. The food's other sizes are not its own.
    var isPast = false
    /// Nil for a food whose numbers are all typed.
    private var kept: Kept?
    /// What a container held as the editor opened on a food: what the package it is about does, else the food's own.
    private var container: FoodSize?

    init() {}

    /// Reads a saved food back into its fields. The numbers stay for the amount they were given for. A dish's blank
    /// nutrients are the sum of its parts. Edited as a `package`, its container is what that holds.
    init(_ helping: Helping, package: String? = nil) {
        let (food, version) = (helping.food, helping.version)
        placeID = food.placeID
        icon = food.icon
        image = food.image
        ingredients = version.ingredients ?? ""
        name = food.name
        brand = food.brand ?? ""
        source = version.source
        isPast = helping.isPast
        parts = helping.parts
        var sizes = food.sizes
        if let container = package.flatMap({ helping.book.products[$0]?.container }) { sizes = sizes.with(container: container) }
        container = sizes.container
        read(per: version.contents.per, nutrients: version.contents.nutrients ?? [:], sizes: version.contents.sizes + sizes, grams: version.contents.grams)
        // What nothing is known of can be for any amount.
        if helping.amounts.isEmpty, version.contents.components.isEmpty { kept = nil }
    }

    mutating func read(per: FoodAmount, nutrients: NutrientAmounts, sizes: [FoodSize], grams: Double? = nil) {
        self.nutrients = nutrients.mapValues { NumberText.text($0) }
        basis = .serving
        var others = isPast ? sizes : sizes.filter { !$0.isHidden }
        var serving: SizeDraft?
        if let unit = SizeUnit(rawValue: per.unit) {
            if per.quantity * unit.size == 100 {
                basis = unit.isVolume ? .hundredMilliliters : .hundredGrams
            } else {
                var row = SizeDraft(weight: NumberText.text(per.quantity * unit.size), unit: unit.isVolume ? .mL : .g, isOnlyAWeight: true)
                if let (size, count) = FoodSize.counting(per, in: others) {
                    others.removeAll { $0.id == size.id }
                    (row.quantity, row.isOnlyAWeight) = (NumberText.text(count), false)
                    row.reads(size)
                }
                serving = row
            }
        } else {
            serving = SizeDraft(quantity: NumberText.text(per.quantity), weight: grams.map { NumberText.text($0) } ?? "")
        }
        if isPast { others = [] }
        self.sizes = [serving].compactMap(\.self) + others.map { size in
            let isVolume = size.grams == nil
            var row = SizeDraft(weight: NumberText.text(size.grams ?? size.milliliters), unit: isVolume ? .mL : .g)
            row.reads(size)
            return row
        }
        for index in self.sizes.indices { self.sizes[index].id = UUID(draftRow: index) }
        kept = Kept(basis: basis, nutrients: nutrients, density: FoodBook.density(sizes), shown: self.nutrients)
    }

    /// What the numbers can be shown for: what they are kept for, and every amount that can be compared with it. 100 g of
    /// a drink can't until a cup or spoon of it has a weight.
    var bases: [NutritionBasis] { NutritionBasis.allCases.filter { $0 == basis || factor($0) != nil } }

    /// Changes what the numbers are shown for or in, a size, or the energy's unit. The ones nobody typed follow, so that
    /// looking at them another way changes nothing; a typed one was read off a label and stays.
    mutating func follow(_ change: (inout FoodDraft) -> Void) {
        change(&self)
        show()
    }

    private mutating func show() {
        guard var kept, let factor = factor(basis) else { return }
        for (id, amount) in kept.nutrients {
            let text = NumberText.text(amount * factor / (id == .energy ? energyUnit.toKcal(1) : 1))
            if nutrients[id] == kept.shown[id] { nutrients[id] = text }
            kept.shown[id] = text
        }
        self.kept = kept
    }

    /// The amount of the food `basis` is, as far as the fields say.
    private func amount(_ basis: NutritionBasis) -> FoodAmount {
        switch basis {
        case .hundredGrams: return FoodAmount(100, .g)
        case .hundredMilliliters: return FoodAmount(100, .mL)
        case .serving:
            guard let row = sizes.first else { return FoodAmount(servings: 1) }
            let weight = (NumberText.parse(row.weight) ?? 0) * row.unit.size
            if weight > 0 { return FoodAmount(weight, row.unit.isVolume ? .mL : .g) }
            return FoodAmount(servings: NumberText.parse(row.quantity).flatMap { $0 > 0 ? $0 : nil } ?? 1)
        }
    }

    /// How many times what the numbers are kept for `basis` is; nil when the two can't be compared.
    private func factor(_ basis: NutritionBasis) -> Double? {
        guard let kept, kept.basis != basis else { return 1 }
        let (shown, own) = (amount(basis), amount(kept.basis))
        if shown.unit == own.unit { return shown.quantity / own.quantity }
        let typed = sizes.compactMap { row -> FoodSize? in
            guard !row.unit.isVolume, let weight = NumberText.parse(row.weight), let quantity = NumberText.parse(row.quantity), quantity > 0 else { return nil }
            return FoodSize(id: row.size ?? FoodSize.id(row.name), row.name, grams: weight * row.unit.size / quantity)
        }
        guard shown.isWeighed, own.isWeighed, let density = FoodBook.density(typed) ?? kept.density else { return nil }
        return shown.unit == SizeUnit.g.rawValue ? shown.quantity / density / own.quantity : shown.quantity * density / own.quantity
    }

    /// Whether the numbers are for this row, which then can't go: the weight they are for stays.
    private func isServing(_ id: UUID) -> Bool { (basis == .serving || kept?.basis == .serving) && sizes.first?.id == id }

    mutating func removeSize(_ id: UUID) {
        guard isServing(id) else { return sizes.removeAll { $0.id == id } }
        let old = sizes[0]
        sizes[0] = SizeDraft(id: id, weight: old.weight, unit: old.unit, isOnlyAWeight: !old.weight.isEmpty)
    }

    /// The sizes a label gives with the container its package is, or else the one this opened with.
    func packed(_ sizes: [FoodSize], in package: FoodProduct?) -> [FoodSize] { (package?.container ?? container).map(sizes.with(container:)) ?? sizes }

    /// A new label says nothing about the food's other sizes, so they stay.
    mutating func keepSizes(of opened: FoodDraft) {
        guard !isPast else { return }
        let read = Set(sizes.compactMap(\.size))
        sizes += opened.sizes.filter { size in size.size.map { !read.contains($0) } ?? false }
        for index in sizes.indices { sizes[index].id = UUID(draftRow: index) }
    }

    /// Takes a new read of the photos, except where the owner changed a field since `baseline`, the draft as the last
    /// read (or the editor's opening) left it. Name, brand, store, barcode, ingredients, and the parts each move alone, and
    /// so do the sizes. What the numbers are for only moves with the sizes; when the owner chose another, the numbers
    /// follow there. Each nutrient moves alone, so fixing calories by hand keeps that fix through a read of one more photo.
    mutating func merge(_ read: FoodDraft, over baseline: FoodDraft) {
        if name == baseline.name { name = read.name }
        if brand == baseline.brand { brand = read.brand }
        if store == baseline.store { store = read.store }
        if barcode == baseline.barcode { barcode = read.barcode }
        if ingredients == baseline.ingredients { ingredients = read.ingredients }
        if parts == baseline.parts { parts = read.parts }
        (source, known) = (read.source, read.known)
        if sizes.map(\.fields) == baseline.sizes.map(\.fields) {
            sizes = read.sizes
            if basis == baseline.basis { basis = read.basis }
        }
        if energyUnit == baseline.energyUnit { energyUnit = read.energyUnit }
        for id in Set(read.nutrients.keys).union(baseline.nutrients.keys) where nutrients[id] == (kept?.shown ?? baseline.nutrients)[id] {
            nutrients[id] = read.nutrients[id]
        }
        kept = read.kept
        if factor(basis) == nil { basis = read.basis }
        show()
    }

    /// The logger's list applied back. What is added comes with the food, and can be left out.
    mutating func setParts(_ list: IngredientList) {
        parts = list.applied(to: parts) { part, old in part.optional = old?.optional ?? .included }
    }

    /// What the nutrients left blank will hold once saved as an edit of `food`: what it is made of, as far as that knows.
    func blanks(of food: Helping?) -> NutrientAmounts {
        let kept = food?.version.contents.components.filter { $0.optional == nil } ?? []
        let sum = (kept.compactMap { try? food?.book.held($0.portion).nutrients } + parts.filter { $0.optional != .extra }.map(\.helping.amounts)).total
        let typed = nutrients.compactMapValues { NumberText.parse($0) }
        return typed.filled(from: sum).filter { typed[$0.key] == nil }.scaled(by: factor(basis) ?? 1)
    }

    var issues: [Field: String] { validate().issues }
    var valid: Valid? { validate().valid }

    private func validate() -> (valid: Valid?, issues: [Field: String]) {
        var issues: [Field: String] = [:]
        let name = self.name.trimmingCharacters(in: .whitespaces)
        if name.isEmpty { issues[.name] = "Food name is required" }

        var made: [FoodSize] = []
        for row in sizes where !row.isBlank {
            let isServing = isServing(row.id)
            let quantity = NumberText.parse(row.quantity) ?? 0
            let weight = (NumberText.parse(row.weight) ?? 0) * row.unit.size
            let one = quantity > 0 ? weight / quantity : 0
            var name = row.name.trimmingCharacters(in: .whitespaces)
            if quantity <= 0 { issues[.sizeQuantity(row.id)] = "Must be greater than 0" }
            if weight <= 0 || !one.isFinite { issues[.sizeWeight(row.id)] = "Needs a weight or volume" }
            if name.isEmpty {
                if row.isOnlyAWeight { continue }
                guard isServing else { issues[.sizeName(row.id)] = "Needs a name"; continue }
                name = FoodAmount.servingUnit
            }
            guard one > 0, one.isFinite else { continue }
            // Ids are words, so a second size of a name takes a number.
            let base = row.size ?? FoodSize.id(name)
            var id = base
            if made.contains(where: { $0.id == base }) {
                // Two of one spoon would say two things about what a milliliter weighs.
                if FoodVolume(base) != nil { issues[.sizeName(row.id)] = "There is one already" }
                id = (2...).lazy.map { "\(base)-\($0)" }.first { id in !made.contains { $0.id == id } }!
            }
            if let read = row.read, row.typed == row.readAs {
                made.append(FoodSize(id: id, name, grams: read.grams, milliliters: read.milliliters))
            } else {
                made.append(FoodSize(id: id, name, grams: row.unit.isVolume ? nil : one, milliliters: row.unit.isVolume ? one : nil))
            }
        }
        let factor = factor(basis)
        let own = factor == nil ? basis : kept?.basis ?? basis
        let per = amount(own)
        // The ones the food has already can be there without: a label says what the box weighs, not always the serving.
        if per.unit == FoodAmount.servingUnit, let first = sizes.first, !made.isEmpty, sizes.contains(where: { $0.size == nil && !$0.isBlank }) { issues[.sizeWeight(first.id)] = "Needed for the other sizes" }

        var amounts = NutrientAmounts()
        for (id, text) in nutrients where !text.trimmingCharacters(in: .whitespaces).isEmpty {
            guard let value = NumberText.parse(text), value >= 0 else {
                issues[.nutrient(id)] = "Enter a number of 0 or more"
                continue
            }
            if let kept, let amount = kept.nutrients[id], factor != nil, text == kept.shown[id] {
                amounts[id] = amount
            } else {
                amounts[id] = (id == .energy ? energyUnit.toKcal(value) : value) / (factor ?? 1)
            }
        }

        for part in parts where !part.isValid { issues[.part(part.id)] = "Must be greater than 0" }

        if let code = Self.optional(barcode), ScannedBarcode(code) == nil { issues[.barcode] = "Not a barcode" }

        guard issues.isEmpty else { return (nil, issues) }
        // A past version's sizes are not the food's.
        let holds = isPast ? container : made.container.map { container?.corrected($0) ?? $0 }
        let valid = Valid(
            name: name, brand: Self.optional(brand), barcode: Self.optional(barcode), store: Self.optional(store), icon: icon, image: image,
            ingredients: Self.optional(ingredients), per: per, isForServing: own == .serving, nutrients: amounts, sizes: made, source: source, placeID: placeID, parts: parts, isPast: isPast,
            holds: holds?.grams == container?.grams && holds?.milliliters == container?.milliliters ? nil : holds
        )
        return (valid, [:])
    }

    private static func optional(_ text: String) -> String? {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? nil : trimmed
    }
}

extension FoodSize {
    /// What a size says besides its weight stays, unless the weight was corrected: a guess is one no longer.
    fileprivate func corrected(_ size: FoodSize) -> FoodSize {
        var next = self
        next.name = size.name
        next.isHidden = false
        if size.grams.map({ $0 != grams }) ?? false || size.milliliters.map({ $0 != milliliters }) ?? false {
            next.isEstimated = false
            // One that says both keeps the other, which is how the food's volume is known.
            let both = grams != nil && milliliters != nil
            next.grams = size.grams ?? (both ? grams : nil)
            next.milliliters = size.milliliters ?? (both ? milliliters : nil)
        }
        return next
    }
}

extension FoodDraft.Valid {
    private func write(into food: inout Food, _ version: inout FoodVersion) {
        food.name = name
        // Many brands' packages can be one plain food, so it has none.
        food.brand = food.kind == .plain ? nil : brand
        food.icon = icon
        food.image = image
        food.placeID = placeID
        let before = version.contents
        var (per, sizes, serving) = (per, sizes, Double?.none)
        if isForServing, before.per.unit == FoodAmount.servingUnit, per.unit != before.per.unit, !food.sizes.contains(where: { $0.id == FoodAmount.servingUnit }) {
            let index = sizes.firstIndex { $0.id == FoodAmount.servingUnit }
            if before.grams != nil, let index, let one = sizes[index].grams {
                // A dish that is counted in servings says what they weigh, which is no size of its own.
                (per, serving) = (FoodAmount(servings: (per.quantity / one).unless(typedAs: before.per.quantity)), per.quantity.unless(typedAs: before.grams))
                sizes.remove(at: index)
            } else if index == nil {
                // What was logged in servings goes on meaning one.
                let one = per.quantity / before.per.quantity
                sizes.append(FoodSize(FoodAmount.servingUnit, grams: per.unit == "g" ? one : nil, milliliters: per.unit == "g" ? nil : one, isHidden: true))
            }
        }
        if let old = SizeUnit(rawValue: before.per.unit), per.unit == (old.isVolume ? "mL" : "g"), NumberText.text(per.quantity) == NumberText.text(before.per.quantity * old.size) {
            per = before.per
        }
        version.contents.per = per
        version.contents.grams = serving

        let old = Dictionary(food.sizes.enumerated().map { ($1.id, (index: $0, size: $1)) }, uniquingKeysWith: { first, _ in first })
        // Everything eaten since is counted in the food's sizes too, so an older version leaves them alone.
        if !isPast {
            /// The serving leads the form, and what is offered first stays as it was. One that comes back is last, but a spoon
            /// or cup, since the first of those counts.
            func place(_ id: String) -> Int { old[id].flatMap { $0.size.isHidden && FoodVolume(id) == nil ? nil : $0.index } ?? .max }
            food.sizes = sizes.map { size in old[size.id].map { $0.size.corrected(size) } ?? size }.enumerated()
                .sorted { (place($0.element.id), $0.offset) < (place($1.element.id), $1.offset) }
                .map(\.element)
        }
        // The rest of what a dish is made of stays around its parts.
        let kept = Dictionary(parts.map { ($0.id, $0.component) }, uniquingKeysWith: { first, _ in first })
        let was = Set(before.components.map(\.id))
        version.contents.components = before.components.compactMap { $0.optional == nil ? $0 : kept[$0.id] } + parts.map(\.component).filter { !was.contains($0.id) }
        version.contents.nutrients = nutrients.isEmpty && !version.contents.components.isEmpty ? nil
            : Dictionary(uniqueKeysWithValues: nutrients.map { ($0.key, $0.value.unless(typedAs: before.nutrients?[$0.key])) })
        version.contents.estimated = before.estimated.filter { version.contents.nutrients?[$0] == before.nutrients?[$0] }
        version.ingredients = ingredients
        // A common food isn't the owner's until its numbers are.
        version.source = source == .usda && version.contents != before ? .owner : source
    }

    /// The scanned package, as itself and as the food first met by it.
    private var code: (package: String, food: String)? {
        guard let barcode, let read = ScannedBarcode(barcode), let package = read.productID(store: store ?? brand ?? "store") else { return nil }
        return (package, package.contains("-") ? UUID().uuidString.lowercased() : "gtin-\(package)")
    }

    /// A food of its own. A place's is a dish, and one with a brand or a barcode is that brand's product.
    func newFood() -> FoundFood {
        let code = code
        let kind: Food.Kind = placeID != nil ? .dish : brand != nil || code != nil ? .product : .plain
        var food = code.map { Food(id: $0.food, kind, name: name) } ?? Food(kind, name: name)
        var version = FoodVersion(of: food.id, FoodContents(per: per))
        if code != nil { version.id = "\(food.id)-v1" }
        write(into: &food, &version)
        return FoundFood(food, version, product: product(of: food.id), parts: parts.map(\.found))
    }

    func edit(of food: String, version: String? = nil, package: String? = nil) -> FoodEdit {
        FoodEdit(food, version: version, package: package, holds: holds, parts: parts.map(\.found)) { food, version in
            let container = food.sizes.container
            write(into: &food, &version)
            // What the package holds is no news of the food's own container while nobody changed it.
            if holds == nil, food.sizes.container != nil { food.sizes = food.sizes.with(container: container) }
        }
    }

    /// The package scanned, as a package of the food.
    private func product(of food: String) -> FoodProduct? {
        guard let code else { return nil }
        var product = FoodProduct(id: code.package, of: food, name: name)
        product.brand = brand
        product.store = store
        // A store's own label is another weight on every package.
        if code.food.hasPrefix("gtin-"), let container = sizes.first(where: { $0.id == FoodAmount.containerUnit }) {
            (product.grams, product.milliliters) = (container.grams, container.milliliters)
        }
        return product
    }
}

extension Helping {
    /// What it is made of that can be left out or added, as an editor lists it.
    var parts: [RecipeDraft.Ingredient] {
        version.contents.components.filter { $0.optional != nil }.compactMap { part in
            (try? book.helping(part.portion)).map { RecipeDraft.Ingredient($0, id: part.id, optional: part.optional, isEstimated: part.isEstimated, section: part.section, group: part.group) }
        }
    }
}

extension RecipeDraft.Ingredient {
    /// The rows its food is, to store with what it is a part of.
    var found: FoundPart { FoundPart(id: id, food: helping.food, version: helping.version) }
}

extension Double {
    /// `old` when it reads the same in a field, which shows three decimals: saving a food nobody changed the numbers of
    /// must not round them.
    func unless(typedAs old: Double?) -> Double {
        guard let old, NumberText.text(old) == NumberText.text(self) else { return self }
        return old
    }
}
