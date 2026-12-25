import Foundation

extension Food {
    /// One or two words for a tile's ingredient line, a meal's name, and a shopping list: the short name it was given,
    /// else its name up to the first comma cut to two words, so USDA's "Pepper, banana, raw" reads "Pepper" and "Organic
    /// Kefir cultured lowfat milk" reads "Kefir milk".
    var shortLabel: String {
        if let shortName, !shortName.isEmpty { return shortName }
        let lead = name.split(separator: ",", maxSplits: 1).first.map { $0.trimmingCharacters(in: .whitespaces) } ?? ""
        return Self.shortened(lead.isEmpty ? name : lead)
    }

    /// How a food is sold or prepared rather than what it is, which a short name leaves out.
    private static let descriptors: Set<String> = [
        "organic", "raw", "cooked", "plain", "fresh", "natural", "original", "classic", "unsweetened", "sweetened",
        "lowfat", "low-fat", "nonfat", "non-fat", "fat-free", "reduced-fat", "cultured", "grass-fed", "old-fashioned",
        "whole", "premium", "homemade", "frozen", "free-range", "pasture-raised", "wild-caught", "extra", "virgin",
        "unsalted", "salted", "no.", "and", "&", "'n",
    ]

    /// At most two words of `text`: what comes before "with", "or", "in", or "from", without the descriptors or
    /// numbers, then the last two words, where English puts the food ("Old-Fashioned Rolled Oats" is "Rolled Oats").
    /// Measured on 55 of the owner's foods, the last two words match a person's name for the food more
    /// often than the first two, which tend to be a brand ("Nature Valley").
    static func shortened(_ text: String) -> String {
        let lead = text.split(separator: /\s+(?i:with|or|in|from)\s+/, maxSplits: 1).first.map(String.init) ?? text
        let words = lead.split(whereSeparator: \.isWhitespace)
        let kept = words.filter { !descriptors.contains($0.lowercased()) && !$0.contains(where: \.isNumber) && $0.contains(where: \.isLetter) }
        let short = (kept.isEmpty ? words : kept).suffix(2).joined(separator: " ")
        return short.prefix(1).uppercased() + short.dropFirst()
    }
}
