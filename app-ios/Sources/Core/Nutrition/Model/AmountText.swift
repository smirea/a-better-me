import Foundation

/// How a food's amount reads, on every screen: "2 large", "1.5 cups", "170 g".
enum AmountText {
    /// The quantity to what matters at its size, and the unit without its qualifier: "2 tbsp, ground" and `1 medium
    /// (7" long)` read "2 tbsp" and "1 medium". The unit's picker shows the whole name.
    static func text(_ quantity: Double, _ unit: String) -> String {
        let cut = [unit.firstIndex(of: ","), unit.range(of: " (")?.lowerBound].compactMap(\.self).min() ?? unit.endIndex
        let name = String(unit[..<cut])
        return "\(number(quantity)) \(quantity > 1 ? plural(name) : name)"
    }

    /// Two decimals under 10, one under 100, and whole from there: "0.33", "47.3", "1,460".
    static func number(_ quantity: Double) -> String {
        guard quantity < 100 else { return quantity.wholeText }
        return quantity.formatted(.number.precision(.fractionLength(0...(quantity < 10 ? 2 : 1))).locale(Locale(identifier: "en_US_POSIX")))
    }

    /// Says how big or in what state one is, and stays as it is: "2 large", "2 cans drained".
    private static let describing: Set<String> = [
        "small", "medium", "large", "extra", "jumbo", "mini", "miniature", "regular", "whole", "individual", "each", "thin", "thick",
    ]
    private static let irregular = ["leaf": "leaves", "half": "halves", "loaf": "loaves", "tomato": "tomatoes", "potato": "potatoes"]

    /// "cups chopped", "large eggs", "slices of bread", "leaves".
    static func plural(_ unit: String) -> String {
        var words = unit.split(separator: " ").map(String.init)
        guard let first = words.first else { return unit }
        // The unit leads, as in "cup sliced", and only a cup is a word.
        if first == SizeUnit.cup.rawValue {
            words[0] = "cups"
            return words.joined(separator: " ")
        }
        guard SizeUnit(rawValue: first) == nil, unit != SizeUnit.flOz.rawValue else { return unit }
        let end = words.firstIndex(of: "of") ?? words.endIndex
        guard let index = words[..<end].lastIndex(where: { word in
            let word = word.lowercased()
            return word.allSatisfy(\.isLetter) && !describing.contains(word) && !word.hasSuffix("ed") && SizeUnit(rawValue: word) == nil && word != "fl"
        }) else { return unit }
        words[index] = pluralWord(words[index])
        return words.joined(separator: " ")
    }

    private static func pluralWord(_ word: String) -> String {
        let lower = word.lowercased()
        if let known = irregular[lower] { return known }
        if lower.hasSuffix("s"), !lower.hasSuffix("ss") { return word }
        if ["ss", "x", "z", "ch", "sh"].contains(where: lower.hasSuffix) { return word + "es" }
        if lower.hasSuffix("y"), let before = lower.dropLast().last, !"aeiou".contains(before) { return word.dropLast() + "ies" }
        return word + "s"
    }
}

extension Helping {
    /// A recipe's serving is whatever share of the pot its yield makes, so it says what that weighs: "1 serving (365 g)".
    var amountText: String {
        guard food.kind == .recipe, amount.unit == FoodAmount.servingUnit, let grams else { return tightAmountText }
        return "\(tightAmountText) (\(AmountText.number(grams.rounded())) g)"
    }

    /// It without that weight, for a row too tight to show it whole.
    var tightAmountText: String { AmountText.text(amount.quantity, unitName) }

    /// The unit beside the amount's field, "large • 136 g": its whole name and, unless it is a weight, what it weighs.
    var unitText: String {
        guard SizeUnit(rawValue: amount.unit)?.isVolume != false, let grams else { return unitName }
        return "\(unitName) • \(AmountText.text(grams, SizeUnit.g.rawValue))"
    }
}
