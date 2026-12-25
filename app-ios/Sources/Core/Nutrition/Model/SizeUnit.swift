import Foundation

/// The weights and volumes every food shares (`docs/decisions/food-data.md`): what an amount can be typed in besides
/// the food's own sizes, the favorites Settings offers, and the units Ramble hears.
enum SizeUnit: String, CaseIterable, Codable, Identifiable, Sendable {
    case g, kg, oz, lb, mL, flOz = "fl oz", tsp, tbsp, cup

    var id: Self { self }

    var isVolume: Bool {
        switch self {
        case .g, .kg, .oz, .lb: false
        case .mL, .flOz, .tsp, .tbsp, .cup: true
        }
    }

    /// Grams or milliliters in one of the unit. Volumes are what US nutrition labels mean by them (21 CFR
    /// 101.9(b)(5)(viii)), so "1 cup (240 mL)" is one cup.
    var size: Double {
        switch self {
        case .g, .mL: 1
        case .kg: 1000
        case .oz: 28.349523125
        case .lb: 453.59237
        case .flOz: 30
        case .tsp: 5
        case .tbsp: 15
        case .cup: 240
        }
    }

    static let spoons: [SizeUnit] = [.tsp, .tbsp, .cup]
}

/// A volume, and what was done to the food in it (`cup-packed`, `tbsp-ground`), which decides what the volume weighs.
/// The state is empty for a plain one.
struct FoodVolume: Hashable, Sendable {
    let unit: SizeUnit
    let state: String

    init(_ unit: SizeUnit, state: String = "") {
        self.unit = unit
        self.state = state
    }

    init?(_ text: String) {
        if let unit = SizeUnit(rawValue: text) {
            guard unit.isVolume else { return nil }
            self.init(unit)
            return
        }
        guard let dash = text.firstIndex(of: "-"), let unit = SizeUnit(rawValue: String(text[..<dash])), SizeUnit.spoons.contains(unit) else { return nil }
        let state = String(text[text.index(after: dash)...])
        guard !state.isEmpty else { return nil }
        self.init(unit, state: state)
    }

    /// The unit as an amount holds it.
    var id: String { state.isEmpty ? unit.rawValue : "\(unit.rawValue)-\(state)" }
    /// "tbsp, ground".
    var name: String { state.isEmpty ? unit.rawValue : "\(unit.rawValue), \(state.replacingOccurrences(of: "-", with: " "))" }
}
