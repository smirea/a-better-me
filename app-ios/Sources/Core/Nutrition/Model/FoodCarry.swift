import CryptoKit
import Foundation

extension FoodBook {
    /// The new versions that bring every food made of others up to its ingredients' current versions, innermost first.
    /// Always new ones: another phone that is offline may have eaten the old one already. `stuck` are the foods it leaves
    /// as they are, because they contain themselves or the new version can't be added up.
    ///
    /// The server runs the same after every write (`shared/food/carry.ts`), so both must make the same rows: the id
    /// follows from the food, the version replaced, and what is in the new one. `carry-cases.json` is run by both.
    func carried(at date: Date = .now) -> (versions: [FoodVersion], stuck: [String]) {
        var carry = Carry(book: self, date: date)
        for food in foods.values.sorted(by: { $0.id < $1.id }) where !food.isArchived && food.mergedInto == nil { _ = carry.current(food.id, path: []) }
        return (carry.made, carry.stuck.sorted())
    }

    /// A lowercase UUID from the SHA-256 of `carry|<food>|<replaced>|<component versions in order>`.
    static func carriedID(_ food: String, _ replaced: String, _ components: [String]) -> String {
        let hash = SHA256.hash(data: Data((["carry", food, replaced] + components).joined(separator: "|").utf8)).map { String(format: "%02x", $0) }.joined()
        var rest = Substring(hash)
        return [8, 4, 4, 4, 12].map { count in
            defer { rest = rest.dropFirst(count) }
            return String(rest.prefix(count))
        }.joined(separator: "-")
    }

    private struct Carry {
        var book: FoodBook
        let date: Date
        var made: [FoodVersion] = []
        var stuck = Set<String>()
        private var settled: [String: String] = [:]

        init(book: FoodBook, date: Date) {
            self.book = book
            self.date = date
        }

        /// The version this food is at, once everything it is made of is.
        mutating func current(_ id: String, path: [String]) -> String? {
            if let start = path.firstIndex(of: id) {
                stuck.formUnion(path[start...])
                return nil
            }
            guard let food = book.foods[id] else { return nil }
            if let into = food.mergedInto { return current(into, path: path + [id]) }
            guard let versionID = food.versionID, settled[id] == nil else { return settled[id] }
            var now = versionID
            if let old = book.versions[versionID], !old.contents.components.isEmpty {
                var next = old
                for index in next.contents.components.indices {
                    let line = next.contents.components[index].portion
                    guard let was = book.versions[line.version], let new = current(was.foodID, path: path + [id]), new != line.version else { continue }
                    next.contents.components[index].portion.version = new
                    // Sizes of its own came with it from a food merged into this one, whose units may weigh something else.
                    guard !was.contents.sizes.isEmpty else { continue }
                    if let amount = sameAmount(line, with: new) { next.contents.components[index].portion.amount = amount } else { stuck.insert(id) }
                }
                if next.contents != old.contents, !stuck.contains(id) {
                    // The id may be taken by contents that were corrected since.
                    repeat { next.id = FoodBook.carriedID(old.foodID, next.id, next.contents.components.map(\.portion.version)) }
                        while book.versions[next.id].map { $0.foodID != next.foodID || $0.contents != next.contents } ?? false
                    next.createdAt = date
                    next.updatedAt = date
                    var trial = book
                    trial.add(foods: [], versions: [next])
                    let extras = next.contents.components.filter { $0.optional == .extra }
                    if trial.wholes[next.id] != nil, extras.allSatisfy({ (try? trial.held($0.portion)) != nil }) {
                        book = trial
                        made.append(next)
                        now = next.id
                    } else {
                        stuck.insert(id)
                    }
                }
            }
            settled[id] = now
            return now
        }

        /// The amount of a portion once it goes on with a version whose units may weigh something else: as it is where
        /// that is what it was, else that weight. Nil when the version can't be measured so.
        private func sameAmount(_ portion: FoodPortion, with version: String) -> FoodAmount? {
            func mass(_ version: String, _ amount: FoodAmount) -> Mass? {
                var portion = portion
                (portion.version, portion.amount) = (version, amount)
                return try? book.held(portion).mass
            }
            guard let was = mass(portion.version, portion.amount) else { return nil }
            let known = Mass.keys.filter { was[keyPath: $0] != nil }
            if let now = mass(version, portion.amount) {
                let both = known.compactMap { key in now[keyPath: key].map { (was[keyPath: key]!, $0) } }
                if both.isEmpty == known.isEmpty, both.allSatisfy({ abs($0 - $1) <= 1e-6 * max($0, $1) }) { return portion.amount }
            }
            let weights = [was.grams.map { FoodAmount($0, "g") }, was.milliliters.map { FoodAmount($0, "mL") }]
            return weights.lazy.compactMap(\.self).first { mass(version, $0) != nil }
        }
    }
}
