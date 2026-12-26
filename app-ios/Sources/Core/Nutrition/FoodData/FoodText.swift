import Foundation

/// What a food is called as search reads it: its name and any others people type for it, each with case and accents
/// folded, split into words, and stemmed so "Bananas" matches "banana" and "cookie" matches "Cookies". Names keep USDA's
/// comma structure ("Chicken, broilers or fryers, breast"), whose first part names the food and the rest describe it, so
/// `score` weighs a match there most.
struct FoodText: Sendable {
    private struct Name: Sendable {
        let words: [String]
        /// The words of the first two comma-separated parts.
        let head: [String]
        let second: [String]
    }

    private let names: [Name]

    init(_ name: String, brand: String? = nil, aliases: [String] = []) {
        let brand = Self.terms(brand ?? "")
        names = ([name] + aliases).map { name in
            let parts = name.split(separator: ",", omittingEmptySubsequences: false).map { Self.terms(String($0)) }
            return Name(words: parts.flatMap(\.self) + brand, head: parts.first ?? [], second: parts.dropFirst().first ?? [])
        }
    }

    /// The query's search terms, stemmed the same way as names.
    static func terms(_ text: String) -> [String] {
        words(text.folding(options: [.caseInsensitive, .diacriticInsensitive], locale: nil)).map { stem(String($0)) }
    }

    /// The parts of `name` that `terms` matched, for drawing them bold: a whole word when its stem is a term ("Bananas"
    /// for "banana"), else as many of the word's first letters as the longest term it starts with ("Ban" for "ban").
    static func matches(in name: String, terms: [String]) -> [Range<String.Index>] {
        guard !terms.isEmpty else { return [] }
        var ranges: [Range<String.Index>] = []
        for token in words(name) {
            let index = token.startIndex, end = token.endIndex
            let word = stem(token.folding(options: [.caseInsensitive, .diacriticInsensitive], locale: nil))
            if terms.contains(word) {
                ranges.append(index..<end)
            } else if let term = terms.filter({ starts(word, with: $0) }).max(by: { $0.count < $1.count }) {
                ranges.append(index..<(name.index(index, offsetBy: term.count, limitedBy: end) ?? end))
            }
        }
        return ranges
    }

    /// Keep initials and apostrophes together, both for matching and for highlighting: "M&M" must not match "milk"
    /// twice, "H-E-B" is "heb", and "Reese's" is one word like "reeses".
    private static func words(_ text: String) -> [Substring] {
        if !text.contains(where: { $0 == "&" || $0 == "'" || $0 == "’" || $0 == "-" }) {
            let parts = text.split { !$0.isLetter && !$0.isNumber && $0 != "%" }
            // Most of the offline catalog has no initials. Avoid matching a regex on every name at startup.
            if parts.count < 3 || parts.count(where: { $0.utf8.count == 1 }) < 3 { return parts }
        }
        return text.matches(of: /\b\p{L}\s*&\s*\p{L}(?:['’]?[sS])?\b|\b\p{L}(?:[ -]\p{L}){2,}(?:['’][sS])?\b|[\p{L}\p{N}%]+(?:['’][\p{L}\p{N}%]+)*/).map(\.output)
    }

    /// Plural and "-ie" endings, so both sides of a match reduce to one form; a query word also matches any word it
    /// starts, which covers the rest of what the user has not typed yet. The "e" of an "-es" goes from the singular too, so
    /// "quiches" is "quiche" and "peaches" is "peach" without a list of which is which.
    static func stem(_ word: String) -> String {
        if word.contains("&") { return String(word.filter(\.isLetter).prefix(2)) }
        var word = word.contains(where: { $0 == "'" || $0 == "’" || $0 == "-" || $0 == " " })
            ? String(word.filter { $0 != "'" && $0 != "’" && $0 != "-" && $0 != " " })
            : word
        guard word.count > 3 else { return word }
        if word.count > 4, word.hasSuffix("ies") { return String(word.dropLast(3)) + "y" }
        if word.count > 4, word.hasSuffix("ie") { return String(word.dropLast(2)) + "y" }
        if word.hasSuffix("s"), !word.hasSuffix("ss") { word.removeLast() }
        if word.count > 4, word.hasSuffix("oe") { word.removeLast() }
        if word.count > 3, ["che", "she", "xe", "sse"].contains(where: word.hasSuffix) { word.removeLast() }
        return word
    }

    /// Whether `term` is `word` as far as it has been typed. A stem swaps "ie" for "y", so "cooki" and "frie" are on the way
    /// to the stems "cooky" and "fry", and "candie", which became "candy", is on the way to "candied". "Fry" itself is
    /// whole: "fries" are no fried egg.
    private static func starts(_ word: String, with term: String) -> Bool {
        if word.hasPrefix(term) { return true }
        if term.count > 3, term.last == "y" { return word.hasPrefix(term.dropLast() + "ie") }
        let typed = term.hasSuffix("ie") ? term.dropLast() : term[...]
        return typed.last == "i" && word.last == "y" && word.dropLast() == typed.dropLast()
    }

    /// Whether every term is one of a name's words, not just the start of one: a spoken name is said whole, so "oat" is
    /// not "Oatmeal".
    func holds(_ terms: [String]) -> Bool {
        !terms.isEmpty && names.contains { terms.allSatisfy($0.words.contains) }
    }

    /// How well `terms` name this food, by the name they fit best, or nil when no name has them all. Covering the first
    /// part outweighs everything ("Bananas, raw" for "banana"); a match in the second part counts for less ("Fish,
    /// salmon"), whole words beat prefixes ("Egg white" over "Eggplant" for "egg"), and a shorter, plainer name beats a
    /// longer one.
    func score(_ terms: [String]) -> Double? {
        guard !terms.isEmpty else { return nil }
        return names.lazy.compactMap { Self.score(terms, $0) }.max()
    }

    private static func score(_ terms: [String], _ name: Name) -> Double? {
        var exact = 0
        for term in terms {
            if name.words.contains(term) {
                exact += 1
            } else if !name.words.contains(where: { starts($0, with: term) }) {
                return nil
            }
        }
        return 10 * max(coverage(terms, name.head), 0.6 * coverage(terms, name.second)) + 3 * Double(exact) / Double(terms.count) - 0.5 * Double(name.words.count)
    }

    /// Whether the first part of a name has every one of `terms`.
    func opens(with terms: [String]) -> Bool {
        names.contains { terms.allSatisfy($0.head.contains) }
    }

    /// How much of the first part of the name `terms` cover, from 0 to 1.
    func headCoverage(_ terms: [String]) -> Double {
        names.first.map { Self.coverage(terms, $0.head) } ?? 0
    }

    private static func coverage(_ terms: [String], _ part: [String]) -> Double {
        guard !part.isEmpty else { return 0 }
        let covered = part.reduce(0.0) { sum, word in sum + (terms.contains(word) ? 1 : terms.contains(where: { starts(word, with: $0) }) ? 0.5 : 0) }
        return covered / Double(part.count)
    }
}
