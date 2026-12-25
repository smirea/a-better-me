import CryptoKit
import Foundation

extension FoodBook {
    /// The new versions that bring every food made of others up to its ingredients' current versions and sizes, innermost first.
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

    /// The portion's amount in the size its word means now: the visible one of the same name, once a scoop became another
    /// weight from now on. Nil when the word still means what it did: also a deleted size, one of the version's own, and a
    /// package's container. `amountNow` in `carry.ts` is the server's.
    func amountNow(_ portion: FoodPortion) -> FoodAmount? {
        let unit = portion.amount.unit
        guard let version = versions[portion.version], !version.contents.sizes.contains(where: { $0.id == unit }) else { return nil }
        if unit == FoodAmount.containerUnit, let package = portion.product.flatMap({ products[$0] }), package.grams != nil || package.milliliters != nil { return nil }
        let sizes = current(version.foodID)?.sizes ?? []
        guard let hidden = sizes.first(where: { $0.id == unit && $0.isHidden }), let instead = sizes.first(where: { !$0.isHidden && $0.name == hidden.name }) else { return nil }
        return FoodAmount(portion.amount.quantity, instead.id)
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
            // It names another food's, which nothing made with this one may turn into.
            if book.versions[versionID] != nil, book.version(of: food) == nil { return nil }
            var now = versionID
            if let old = book.versions[versionID], !old.contents.components.isEmpty {
                var next = old
                for index in next.contents.components.indices {
                    let line = next.contents.components[index].portion
                    guard let was = book.versions[line.version], let new = current(was.foodID, path: path + [id]) else { continue }
                    next.contents.components[index].portion.version = new
                    if let word = book.amountNow(line) {
                        next.contents.components[index].portion.amount = word
                        continue
                    }
                    if new == line.version { continue }
                    // Sizes of its own came with it from a food merged into this one, whose units may weigh something else.
                    guard !was.contents.sizes.isEmpty else { continue }
                    let moved = next.contents.components[index].portion
                    if book.weighsTheSame(line, moved, within: 1e-6) { continue }
                    if let weight = book.weight(of: line, as: moved) { next.contents.components[index].portion.amount = weight } else { stuck.insert(id) }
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
    }
}
