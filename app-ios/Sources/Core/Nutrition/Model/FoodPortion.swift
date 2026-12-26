import Foundation

/// A number and a unit, exactly as typed. The unit is a `SizeUnit`'s name, the id of one of the food's `FoodSize`s, or
/// `serving` for a version whose `per` is in servings.
struct FoodAmount: Hashable, Codable, Sendable {
    static let servingUnit = "serving"
    static let containerUnit = "container"

    var quantity: Double
    var unit: String

    init(_ quantity: Double, _ unit: String) {
        self.quantity = quantity
        self.unit = unit
    }

    init(_ quantity: Double, _ unit: SizeUnit) { self.init(quantity, unit.rawValue) }
    init(servings: Double) { self.init(servings, Self.servingUnit) }

    /// A weight or a volume, which says what was on the plate. Any other unit is a count of the food as it is made.
    var isWeighed: Bool { SizeUnit(rawValue: unit) != nil || FoodVolume(unit) != nil }

    func scaled(by factor: Double) -> FoodAmount { FoodAmount(quantity * factor, unit) }
}

/// What was different about a component in one entry. Everything else about the food was as it is made.
enum FoodChange: Hashable, Identifiable, Sendable {
    /// A share of what the food is made with: 0 left it out, 0.5 is half, 1 of an extra added it.
    case part(id: String, Double)
    /// What was measured, as eaten. With `version` it is another food, in that component's place or added.
    case amount(id: String, FoodAmount, version: String? = nil, product: String? = nil)

    var id: String {
        switch self {
        case let .part(id, _), let .amount(id, _, _, _): id
        }
    }

    var version: String? {
        if case let .amount(_, _, version, _) = self { version } else { nil }
    }

    var product: String? {
        if case let .amount(_, _, _, product) = self { product } else { nil }
    }

    var part: Double? {
        if case let .part(_, part) = self { part } else { nil }
    }

    var isPart: Bool { part != nil }
}

extension FoodChange: Codable {
    private enum Key: String, CodingKey { case id, part, amount, version, product }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: Key.self)
        let id = try container.decode(String.self, forKey: .id)
        if let part = try container.decodeIfPresent(Double.self, forKey: .part) {
            self = .part(id: id, part)
        } else {
            self = .amount(
                id: id, try container.decode(FoodAmount.self, forKey: .amount),
                version: try container.decodeIfPresent(String.self, forKey: .version), product: try container.decodeIfPresent(String.self, forKey: .product)
            )
        }
    }

    func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: Key.self)
        try container.encode(id, forKey: .id)
        switch self {
        case let .part(_, part):
            try container.encode(part, forKey: .part)
        case let .amount(_, amount, version, product):
            try container.encode(amount, forKey: .amount)
            try container.encodeIfPresent(version, forKey: .version)
            try container.encodeIfPresent(product, forKey: .product)
        }
    }
}

/// This much of this version of a food, from this package, with these changes: what an entry, a favorite, and a
/// component each say. It holds no copy of the food; `FoodBook` reads what it comes to.
struct FoodPortion: Hashable, Sendable {
    var version: String
    var product: String?
    var amount: FoodAmount
    /// One for each component that differed.
    var changes: [FoodChange] = []

    init(version: String, product: String? = nil, amount: FoodAmount, changes: [FoodChange] = []) {
        self.version = version
        self.product = product
        self.amount = amount
        self.changes = changes
    }

    /// Every version and package it names itself. What those are made of name more.
    var versions: [String] { [version] + changes.compactMap(\.version) }
    var products: [String] { [product].compactMap(\.self) + changes.compactMap(\.product) }
}

extension FoodPortion: Codable {
    fileprivate enum Key: String, CodingKey { case version, product, amount, changes }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: Key.self)
        version = try container.decode(String.self, forKey: .version)
        product = try container.decodeIfPresent(String.self, forKey: .product)
        amount = try container.decode(FoodAmount.self, forKey: .amount)
        changes = try container.decodeIfPresent([FoodChange].self, forKey: .changes) ?? []
    }

    func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: Key.self)
        try container.encode(version, forKey: .version)
        try container.encodeIfPresent(product, forKey: .product)
        try container.encode(amount, forKey: .amount)
        if !changes.isEmpty { try container.encode(changes, forKey: .changes) }
    }
}

/// A food inside another, by its exact version. Its changes are only ever shares.
struct FoodComponent: Hashable, Identifiable, Sendable {
    /// Whether a switch leaves it out. `included` is in the food's own numbers (a salad's dressing), `extra` is not
    /// (chicken on a salad).
    enum Switch: String, Codable, Sendable { case included, extra }

    /// The same in every version of the food, so a past change still applies.
    var id: String
    var portion: FoodPortion
    var optional: Switch?
    /// The id of the component an `extra` is eaten instead of: the Colby Jack a burger can have for its cheddar. Switching
    /// one of them on takes the other off.
    var instead: String?
    /// The amount is a guess, until somebody gives one.
    var isEstimated = false
    /// Its section in the food's `IngredientSections.sections`, and its automatic group in `.groups`.
    var section: UUID?
    var group: UUID?

    init(id: String = UUID().uuidString.lowercased(), _ portion: FoodPortion, optional: Switch? = nil, instead: String? = nil, isEstimated: Bool = false, section: UUID? = nil, group: UUID? = nil) {
        self.id = id
        self.portion = portion
        self.optional = optional
        self.instead = optional == .extra ? instead : nil
        self.isEstimated = isEstimated
        self.section = section
        self.group = group
    }

    /// The share of it the food is made with when nothing was changed.
    var usual: Double { optional == .extra ? 0 : 1 }

    /// What it shares with everything that can be eaten in its place: the id of the one they stand in for.
    var choice: String { instead ?? id }
}

extension [FoodComponent] {
    /// Once what others are eaten `instead` of was removed, the first of them is what the rest stand in for.
    var regrouped: [FoodComponent] {
        var heads = Dictionary(map { ($0.id, $0.id) }, uniquingKeysWith: { first, _ in first })
        return map { one in
            guard let gone = one.instead else { return one }
            var one = one
            if heads[gone] == nil { heads[gone] = one.id }
            one.instead = heads[gone] == one.id ? nil : heads[gone]
            return one
        }
    }
}

extension FoodComponent: Codable {
    private enum Key: String, CodingKey { case id, optional, instead, estimated, section, group }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: Key.self)
        id = try container.decode(String.self, forKey: .id)
        portion = try FoodPortion(from: decoder)
        optional = try container.decodeIfPresent(Switch.self, forKey: .optional)
        instead = try container.decodeIfPresent(String.self, forKey: .instead)
        isEstimated = try container.decodeIfPresent(Bool.self, forKey: .estimated) ?? false
        section = try container.decodeIfPresent(UUID.self, forKey: .section)
        group = try container.decodeIfPresent(UUID.self, forKey: .group)
    }

    func encode(to encoder: any Encoder) throws {
        try portion.encode(to: encoder)
        var container = encoder.container(keyedBy: Key.self)
        try container.encode(id, forKey: .id)
        try container.encodeIfPresent(optional, forKey: .optional)
        try container.encodeIfPresent(instead, forKey: .instead)
        if isEstimated { try container.encode(true, forKey: .estimated) }
        try container.encodeIfPresent(section, forKey: .section)
        try container.encodeIfPresent(group, forKey: .group)
    }
}

/// One way a food comes: a scoop, a large egg, a cup of it packed. Its grams or milliliters are always known.
struct FoodSize: Hashable, Identifiable, Sendable {
    /// What an amount's unit says, so it reads on its own: `scoop`, `container`, `cup-packed`.
    var id: String
    var name: String
    var grams: Double?
    var milliliters: Double?
    /// The weight is a guess.
    var isEstimated = false
    /// Replaced or removed, and still what past amounts mean.
    var isHidden = false

    init(id: String? = nil, _ name: String, grams: Double? = nil, milliliters: Double? = nil, isEstimated: Bool = false, isHidden: Bool = false) {
        self.id = id ?? Self.id(name)
        self.name = name
        self.grams = grams
        self.milliliters = milliliters
        self.isEstimated = isEstimated
        self.isHidden = isHidden
    }

    /// "Cup, packed" as `cup-packed`: at most five lowercase words, as the server's `slug` makes them, which a weight or a
    /// milliliter can't be.
    static func id(_ name: String) -> String {
        let folded = name.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: Locale(identifier: "en_US_POSIX")).lowercased()
        let words = folded.decomposedStringWithCompatibilityMapping.replacing(/['’]/, with: "")
            .split { !($0.isASCII && ($0.isLetter || $0.isNumber)) }.prefix(5).joined(separator: "-")
        return words.isEmpty || ["g", "kg", "oz", "lb", "ml"].contains(words) ? "size-\(words.isEmpty ? "1" : words)" : words
    }
}

extension [FoodSize] {
    /// The one that is offered.
    var container: FoodSize? { first { $0.id == FoodAmount.containerUnit && !$0.isHidden } }

    /// With a container that holds what this one does: the one there is, by its name and in its place, else last. None for nil.
    func with(container: FoodSize?) -> [FoodSize] {
        guard let container else { return filter { $0.id != FoodAmount.containerUnit } }
        guard let index = firstIndex(where: { $0.id == FoodAmount.containerUnit }) else { return self + [container] }
        var sizes = self
        sizes[index] = container
        sizes[index].name = self[index].name
        return sizes
    }
}

extension FoodSize: Codable {
    private enum Key: String, CodingKey { case id, name, grams, milliliters, estimated, hidden }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: Key.self)
        id = try container.decode(String.self, forKey: .id)
        name = try container.decode(String.self, forKey: .name)
        grams = try container.decodeIfPresent(Double.self, forKey: .grams)
        milliliters = try container.decodeIfPresent(Double.self, forKey: .milliliters)
        isEstimated = try container.decodeIfPresent(Bool.self, forKey: .estimated) ?? false
        isHidden = try container.decodeIfPresent(Bool.self, forKey: .hidden) ?? false
    }

    /// The flags are written only when set, as the server's validator wants them.
    func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: Key.self)
        try container.encode(id, forKey: .id)
        try container.encode(name, forKey: .name)
        try container.encodeIfPresent(grams, forKey: .grams)
        try container.encodeIfPresent(milliliters, forKey: .milliliters)
        if isEstimated { try container.encode(true, forKey: .estimated) }
        if isHidden { try container.encode(true, forKey: .hidden) }
    }
}
