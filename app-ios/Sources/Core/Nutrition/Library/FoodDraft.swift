import Foundation

/// What the food's nutrition is entered for, MacroFactor's Serving | 100 g | 100 ml.
enum NutritionBasis: String, CaseIterable, Codable, Identifiable, Sendable {
    case serving = "Serving", hundredGrams = "100 g", hundredMilliliters = "100 ml"

    var id: Self { self }
}

/// The food editor's fields as typed, so the form binds text and validation and conversion stay testable.
struct FoodDraft: Codable, Equatable, Sendable {
    /// One more way the food comes: a scoop, a container.
    struct SizeDraft: Codable, Equatable, Identifiable, Sendable {
        var id = UUID()
        /// The `FoodSize` it was read from.
        var size: String?
        var name = ""
        /// What one of it weighs or holds, in grams, or in mL for a food measured by volume.
        var weight = ""
    }

    enum Field: Hashable, Sendable {
        case name, brand, store, barcode, servingWeight, servingQuantity, servingName, ingredients
        case sizeName(UUID), sizeWeight(UUID)
        case nutrient(NutrientID)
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
        var per: FoodAmount
        var nutrients: NutrientAmounts
        var sizes: [FoodSize]
        var source: FoodVersion.Source
        var placeID: UUID?
        var parts: [RecipeDraft.Ingredient] = []
    }

    var icon: String?
    /// The picture id of the package photo picked to stand in for the icon.
    var image: String?
    var name = ""
    var brand = ""
    /// A package to add. The ones the food already has are its `FoodProduct`s.
    var barcode = ""
    var store = ""
    var basis = NutritionBasis.serving
    /// What the serving weighs. Without it the food is only ever counted in servings.
    var servingWeight = ""
    var servingWeightUnit = SizeUnit.g
    /// How many of `servingName` the serving is, "2" "cookie".
    var servingQuantity = "1"
    var servingName = FoodAmount.servingUnit
    /// The `FoodSize` the serving is counted in.
    var servingSize: String?
    var sizes: [SizeDraft] = []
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

    init() {}

    /// Reads a saved food back into its fields. The numbers stay for the amount they were given for; the serving is
    /// counted in the size that goes into it a round number of times, or has no name when none does. A dish's blank
    /// nutrients are the sum of its parts.
    init(_ helping: Helping) {
        let (food, version) = (helping.food, helping.version)
        placeID = food.placeID
        icon = food.icon
        image = food.image
        ingredients = version.ingredients ?? ""
        name = food.name
        brand = food.brand ?? ""
        source = version.source
        parts = helping.parts
        read(per: version.contents.per, nutrients: version.contents.nutrients ?? [:], sizes: food.sizes)
    }

    mutating func read(per: FoodAmount, nutrients: NutrientAmounts, sizes: [FoodSize]) {
        var sizes = sizes.filter { !$0.isHidden }
        self.nutrients = nutrients.mapValues { NumberText.text($0) }
        (basis, servingWeight, servingWeightUnit, servingQuantity, servingName, servingSize) = (.serving, "", .g, "1", FoodAmount.servingUnit, nil)
        if let unit = SizeUnit(rawValue: per.unit) {
            servingWeightUnit = unit
            servingWeight = NumberText.text(per.quantity)
            let base = per.quantity * unit.size
            let counted = sizes.indices.lazy.compactMap { index -> (Int, Double)? in
                guard let one = unit.isVolume ? sizes[index].milliliters : sizes[index].grams, one > 0 else { return nil }
                let count = base / one
                // Halves and thirds are how labels count: "2 cookies", "1/2 cup".
                return abs((count * 12).rounded() - count * 12) < 0.02 && count <= 24 ? (index, count) : nil
            }.first
            if per == FoodAmount(100, .g) {
                basis = .hundredGrams
            } else if per == FoodAmount(100, .mL) {
                basis = .hundredMilliliters
            } else if let (index, count) = counted {
                let size = sizes.remove(at: index)
                (servingName, servingSize, servingQuantity) = (size.name, size.id, NumberText.text(count))
            } else {
                servingName = ""
            }
        }
        let isVolume = weighsVolume
        self.sizes = sizes.enumerated().map { index, size in
            SizeDraft(id: UUID(draftRow: index), size: size.id, name: size.name, weight: (isVolume ? size.milliliters : size.grams).map { NumberText.text($0) } ?? "")
        }
    }

    /// A copy for Duplicate: the same fields under a new name, without the barcode, which has to find one food.
    func duplicate() -> FoodDraft {
        var copy = self
        copy.name = "\(name) (Copy)"
        copy.barcode = ""
        copy.servingSize = nil
        copy.sizes = sizes.map { SizeDraft(name: $0.name, weight: $0.weight) }
        return copy
    }

    /// Whether the food's sizes are typed in mL.
    private var weighsVolume: Bool { basis == .hundredMilliliters || basis == .serving && servingWeightUnit.isVolume }
    var sizeUnit: SizeUnit { weighsVolume ? .mL : .g }

    /// The amount the nutrients are for, in grams or mL whenever its weight is typed.
    private var per: FoodAmount {
        switch basis {
        case .hundredGrams: FoodAmount(100, .g)
        case .hundredMilliliters: FoodAmount(100, .mL)
        case .serving:
            if let weight = NumberText.parse(servingWeight), weight > 0 { FoodAmount(weight, servingWeightUnit) } else { FoodAmount(servings: 1) }
        }
    }

    /// The serving the nutrients describe, as the editor's header shows it: "1 scoop (50 g)", "100 g".
    var basisLabel: String {
        switch basis {
        case .hundredGrams: return "100 g"
        case .hundredMilliliters: return "100 ml"
        case .serving:
            guard let weight = NumberText.parse(servingWeight), weight > 0 else { return "1 serving" }
            let size = "\(NumberText.text(weight)) \(servingWeightUnit.rawValue)"
            let name = servingName.trimmingCharacters(in: .whitespaces)
            return name.isEmpty ? size : "\(servingQuantity.trimmingCharacters(in: .whitespaces)) \(name) (\(size))"
        }
    }

    var issues: [Field: String] { validate().issues }
    var valid: Valid? { validate().valid }

    private func validate() -> (valid: Valid?, issues: [Field: String]) {
        var issues: [Field: String] = [:]
        let name = self.name.trimmingCharacters(in: .whitespaces)
        if name.isEmpty { issues[.name] = "Food name is required" }

        let per = per
        var made: [FoodSize] = []
        /// Ids are words, so a second size of a name takes a number.
        func add(_ id: String?, _ name: String, _ weight: Double) {
            let base = id ?? FoodSize.id(name)
            let free = ([base] + (2...20).map { "\(base)-\($0)" }).first { id in !made.contains { $0.id == id } } ?? base
            made.append(FoodSize(id: free, name, grams: weighsVolume ? nil : weight, milliliters: weighsVolume ? weight : nil))
        }
        if basis == .serving {
            let typed = !servingWeight.trimmingCharacters(in: .whitespaces).isEmpty
            if typed, (NumberText.parse(servingWeight) ?? 0) <= 0 { issues[.servingWeight] = "Must be greater than 0" }
            if !typed, !sizes.isEmpty { issues[.servingWeight] = "Needed for the other sizes" }
            let servingName = self.servingName.trimmingCharacters(in: .whitespaces)
            let quantity = NumberText.parse(servingQuantity) ?? 0
            if typed, !servingName.isEmpty {
                if quantity > 0 {
                    add(servingSize, servingName, per.quantity * servingWeightUnit.size / quantity)
                } else {
                    issues[.servingQuantity] = "Serving quantity cannot be zero"
                }
            }
        }
        for size in sizes {
            let weight = NumberText.parse(size.weight) ?? 0
            let name = size.name.trimmingCharacters(in: .whitespaces)
            if name.isEmpty { issues[.sizeName(size.id)] = "Name is required" }
            if weight <= 0 { issues[.sizeWeight(size.id)] = "Must be greater than 0" }
            add(size.size, name, weight)
        }

        var amounts = NutrientAmounts()
        for (id, text) in nutrients where !text.trimmingCharacters(in: .whitespaces).isEmpty {
            guard let value = NumberText.parse(text), value >= 0 else {
                issues[.nutrient(id)] = "Enter a number of 0 or more"
                continue
            }
            amounts[id] = id == .energy ? energyUnit.toKcal(value) : value
        }

        guard issues.isEmpty else { return (nil, issues) }
        let valid = Valid(
            name: name, brand: Self.optional(brand), barcode: Self.optional(barcode), store: Self.optional(store), icon: icon, image: image,
            ingredients: Self.optional(ingredients), per: per, nutrients: amounts, sizes: made, source: source, placeID: placeID, parts: parts
        )
        return (valid, [:])
    }

    private static func optional(_ text: String) -> String? {
        let trimmed = text.trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? nil : trimmed
    }
}

extension FoodDraft.Valid {
    private func write(into food: inout Food, _ version: inout FoodVersion) {
        food.name = name
        food.brand = brand
        food.icon = icon
        food.image = image
        food.placeID = placeID
        // What a size says besides its weight stays, unless the weight was corrected: a guess is one no longer.
        let old = Dictionary(food.sizes.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        food.sizes = sizes.map { size in
            guard let was = old[size.id] else { return size }
            var next = was
            next.name = size.name
            next.isHidden = false
            func moved(_ a: Double?, _ b: Double?) -> Bool { b.map { b in abs((a ?? 0) - b) > 0.005 * b } ?? false }
            if moved(was.grams, size.grams) || moved(was.milliliters, size.milliliters) {
                (next.grams, next.milliliters, next.isEstimated) = (size.grams, size.milliliters, false)
            }
            return next
        }
        let before = version.contents
        version.contents.per = FoodAmount(per.quantity.unless(typedAs: per.unit == before.per.unit ? before.per.quantity : nil), per.unit)
        version.contents.nutrients = nutrients.isEmpty && !before.components.isEmpty ? nil
            : Dictionary(uniqueKeysWithValues: nutrients.map { ($0.key, $0.value.unless(typedAs: before.nutrients?[$0.key])) })
        // The rest of what a dish is made of stays around its parts.
        let kept = Dictionary(parts.map { ($0.id, $0.component) }, uniquingKeysWith: { first, _ in first })
        let was = Set(before.components.map(\.id))
        version.contents.components = before.components.compactMap { $0.optional == nil ? $0 : kept[$0.id] } + parts.map(\.component).filter { !was.contains($0.id) }
        version.contents.estimated = before.estimated.filter { version.contents.nutrients?[$0] == before.nutrients?[$0] }
        version.ingredients = ingredients
        version.source = source
    }

    /// The scanned package, as itself and as the food first met by it.
    private var code: (package: String, food: String)? {
        guard let barcode, let read = ScannedBarcode(barcode), let package = read.productID(store: store ?? brand ?? "store") else { return nil }
        return (package, read.isStoreItem ? UUID().uuidString.lowercased() : "gtin-\(package)")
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

    func edit(of food: String) -> FoodEdit {
        FoodEdit(food) { write(into: &$0, &$1) }
    }

    /// The package typed or scanned, as a package of the food.
    func product(of food: String) -> FoodProduct? {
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
