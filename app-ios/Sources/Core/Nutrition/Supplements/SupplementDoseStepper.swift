import Foundation

/// Smart − / + step sizing for `SupplementDoseSheet`, derived from a supplement's serving size and unit.
enum SupplementDoseStepper {
    /// Countable dosage forms step in whole numbers when their serving is a whole count.
    private static let wholeUnits: Set<String> = [
        "capsule", "capsules", "cap", "caps", "caplet", "caplets",
        "softgel", "softgels", "gelcap", "gelcaps", "gel", "gels", "pearl", "pearls",
        "tablet", "tablets", "tab", "tabs", "pill", "pills",
        "gummy", "gummies", "chew", "chews", "chewable", "chewables",
        "lozenge", "lozenges", "pastille", "pastilles", "wafer", "wafers",
        "mint", "mints", "strip", "strips", "melt", "melts", "troche", "troches",
        "packet", "packets", "pack", "packs", "sachet", "sachets",
        "stick", "sticks", "pouch", "pouches", "patch", "patches",
        "bottle", "bottles", "vial", "vials", "ampoule", "ampoules",
        "shot", "shots", "bar", "bars", "piece", "pieces",
        "drop", "drops", "spray", "sprays", "pump", "pumps", "puff", "puffs", "squirt", "squirts",
    ]

    /// Household and scoop measures step by half a serving (1 scoop -> 0.5, 0.5 scoop -> 0.25, 2 scoops -> 1).
    private static let halfUnits: Set<String> = [
        "scoop", "scoops",
        "tsp", "teaspoon", "teaspoons",
        "tbsp", "tablespoon", "tablespoons",
        "cup", "cups",
        "dropper", "droppers", "dropperful", "dropperfuls",
        "serving", "servings", "dose", "doses",
    ]

    private static let epsilon = 1e-9

    /// The increment (in the serving's unit) for one − / + tap.
    static func step(for serving: Supplement.Serving) -> Double {
        let quantity = serving.quantity
        guard quantity > 0, quantity.isFinite else { return 1 }
        let word = trailingUnitWord(serving.unit)
        if wholeUnits.contains(word), quantity >= 1, abs(quantity - quantity.rounded()) < epsilon {
            return max(1, niceStep(atMost: quantity / 4, wholeOnly: true))
        }
        if halfUnits.contains(word), quantity >= 0.5 - epsilon {
            return niceStep(atMost: quantity / 2, wholeOnly: false)
        }
        return niceStep(atMost: quantity / 4, wholeOnly: false)
    }

    /// Steps `current` (in the serving's unit) up (`up: true`) or down (`up: false`) onto the serving's step grid.
    /// Returns `nil` when stepping down would not stay strictly positive, or when stepping up cannot advance cleanly.
    /// A nil or non-positive `current` steps up to one `step` and cannot step down.
    static func stepped(from current: Double?, up: Bool, serving: Supplement.Serving) -> Double? {
        let increment = step(for: serving)
        guard let current, current.isFinite, current > 0 else {
            return up ? increment : nil
        }
        let ratio = current / increment
        guard ratio.isFinite else { return nil }
        let multiple: Double
        if up {
            multiple = (ratio + epsilon).rounded(.down) + 1
        } else {
            let previous = (ratio - epsilon).rounded(.up) - 1
            guard previous >= 1 else { return nil }
            multiple = previous
        }
        let next = clean(multiple * increment, increment: increment)
        guard next.isFinite, next > 0, up ? next > current : next < current else { return nil }
        return next
    }

    /// Largest human-friendly step in the ladder <= `target`, never below `0.01` (`NumberText.plain`'s 2-decimal
    /// precision) or `1` when `wholeOnly` is true.
    /// Ladder: `[0.01, 0.02, 0.05]` below 0.1; `[1, 2.5, 5] * 10^k` from 0.1 up (with `[1, 2, 5]` in `1..<10` when
    /// `wholeOnly` is true so discrete counts never step by `2.5`).
    private static func niceStep(atMost target: Double, wholeOnly: Bool) -> Double {
        if wholeOnly {
            if target + epsilon < 2 { return 1 }
            if target + epsilon < 5 { return 2 }
            if target + epsilon < 10 { return 5 }
        } else {
            if target + epsilon < 0.02 { return 0.01 }
            if target + epsilon < 0.05 { return 0.02 }
            if target + epsilon < 0.1 { return 0.05 }
        }
        let adjusted = target * (1 + epsilon)
        let exponent = floor(log10(adjusted))
        let base = pow(10, exponent)
        let scaled = adjusted / base
        let factor: Double = if scaled >= 5 {
            5
        } else if scaled >= 2.5 {
            2.5
        } else {
            1
        }
        let value = factor * base
        return clean(value, increment: value)
    }

    /// Strips binary-float drift like `0.30000000000000004` without losing precision on large values.
    private static func clean(_ value: Double, increment: Double) -> Double {
        if increment >= 1, abs(increment - increment.rounded()) < epsilon {
            return value.rounded()
        }
        guard value < 1e12 else { return value }
        return (value * 100).rounded() / 100
    }

    private static func trailingUnitWord(_ unit: String) -> String {
        let head = unit.split(separator: "(", maxSplits: 1).first ?? Substring(unit)
        return head.split(whereSeparator: \.isWhitespace).last?
            .trimmingCharacters(in: .punctuationCharacters)
            .lowercased() ?? ""
    }
}
