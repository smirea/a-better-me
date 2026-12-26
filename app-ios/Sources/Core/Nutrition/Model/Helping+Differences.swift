import Foundation

extension Helping {
    /// The amount with what was different, "1 serving, no dressing", on every row that shows what was or would be eaten.
    var eatenText: String { Self.joined(amountText, differences) }

    /// It without a recipe's weight, for a row too tight to show it whole.
    var tightEatenText: String { Self.joined(tightAmountText, differences) }

    /// The food with what was different, "Greek Salad, no dressing", where no amount is shown: a toast, a visit.
    var fullName: String { Self.joined(name, differences) }

    private static func joined(_ text: String, _ differences: String?) -> String { differences.map { "\(text), \($0)" } ?? text }

    /// What was different, in the fewest words: what was left out, then what was added or eaten in place of something,
    /// then what there was another amount of. Two at most, and how many more there are.
    static func differences(_ lines: [HelpingLine]) -> String? {
        let own = Set(lines.filter { $0.component != nil && $0.eaten != nil }.map(\.helping.food.id))
        // "With American cheese" says there was no Pepper Jack.
        let replaced = Set(lines.compactMap { $0.eaten == nil ? nil : $0.component?.instead })
        var left: [String] = [], added: [String] = [], amounts: [String] = []
        for line in lines {
            let name = inline(line.helping.food)
            switch line.change {
            case .kept, .off: continue
            case .removed where replaced.contains(line.id): continue
            case .removed: left.append("no \(name)")
            // More of what is in it already is extra of it.
            case .added where line.isAdded && own.contains(line.helping.food.id): added.append("extra \(name)")
            case .added where line.share == 0.5: added.append("half the \(name)")
            case .added: added.append("with \(name)")
            case .changed where line.isSwapped: added.append("with \(name)")
            case .changed:
                switch line.share {
                case 1?: continue
                case 0.5?: amounts.append("half the \(name)")
                case let share?: amounts.append("\(share < 1 ? "less" : "extra") \(name)")
                // An amount that can't be compared with the usual one is said as it is.
                case nil: amounts.append("\(line.helping.tightAmountText) \(name)")
                }
            }
        }
        let all = left + added + amounts
        guard !all.isEmpty else { return nil }
        return (all.prefix(2) + (all.count > 2 ? ["+\(all.count - 2)"] : [])).joined(separator: ", ")
    }

    /// A product keeps its name's capitals, and so does a word with more than its first, as in "BBQ sauce".
    private static func inline(_ food: Food) -> String {
        guard food.kind != .product else { return food.shortLabel }
        return food.shortLabel.split(separator: " ").map { word in
            word.dropFirst().contains(where: \.isUppercase) ? String(word) : word.lowercased()
        }.joined(separator: " ")
    }
}

extension HelpingLine {
    /// Another food was eaten in this one's place.
    var isSwapped: Bool {
        guard let eaten, let usual else { return false }
        return eaten.food.id != usual.food.id
    }

    /// How much was eaten of what the food holds of it; nil when the two can't be compared.
    var share: Double? {
        guard let usual, !isSwapped else { return nil }
        return eaten.map { $0.share(of: usual) } ?? 0
    }
}

extension Helping {
    /// How much of `whole` this is, to a hundredth, so an amount worked out from a share reads as that share.
    func share(of whole: Helping) -> Double? {
        let (mine, all): (Double?, Double?) = if whole.grams != nil, grams != nil {
            (grams, whole.grams)
        } else if whole.milliliters != nil, milliliters != nil {
            (milliliters, whole.milliliters)
        } else if amount.unit == whole.amount.unit {
            (amount.quantity, whole.amount.quantity)
        } else {
            (nil, nil)
        }
        guard let mine, let all, all > 0 else { return nil }
        return (mine / all * 100).rounded() / 100
    }
}
