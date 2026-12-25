import Foundation

extension Helping {
    /// What the food is called with what was different about it, "Greek salad, no dressing, with chicken": what was left
    /// out, then what was added or eaten in place of something, then what there was half of or half again as much of.
    /// Smaller differences are only an amount. Two at most, and how many more there are.
    static func name(_ food: Food, _ lines: [HelpingLine]) -> String {
        func names(_ word: String, _ matches: (HelpingLine) -> Bool) -> [String] {
            lines.filter(matches).map { "\(word) \(inline($0.helping.food))" }
        }
        func share(_ line: HelpingLine) -> Double? {
            guard line.change == .changed, !line.isSwapped, let eaten = line.eaten, let usual = line.usual else { return nil }
            if let eaten = eaten.grams, let usual = usual.grams { return usual > 0 ? eaten / usual : nil }
            return eaten.amount.unit == usual.amount.unit && usual.amount.quantity > 0 ? eaten.amount.quantity / usual.amount.quantity : nil
        }
        let changes = names("no") { $0.change == .removed }
            + names("with") { $0.change == .added || $0.isSwapped }
            + names("less") { share($0).map { $0 <= 0.5 } ?? false }
            + names("more") { share($0).map { $0 >= 1.5 } ?? false }
        let more = changes.count > 2 ? ["+\(changes.count - 2)"] : []
        return ([food.displayName] + changes.prefix(2) + more).joined(separator: ", ")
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
        guard change == .changed, let eaten, let usual else { return false }
        return eaten.food.id != usual.food.id
    }
}
