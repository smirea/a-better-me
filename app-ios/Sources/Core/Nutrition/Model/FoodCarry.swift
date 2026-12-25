import CryptoKit
import Foundation

extension FoodBook {
    /// The new versions that bring every food made of others up to its ingredients' current versions, innermost first.
    /// Always new ones: another phone that is offline may have eaten the old one already. `stuck` are the foods it leaves
    /// as they are, because they contain themselves or the new version can't be added up.
    ///
    /// The server runs the same after every write (`shared/food/carry.ts`), so both must make the same rows: the id
    /// follows from the version replaced and what is in the new one. `carry-cases.json` is run by both.
    func carried(at date: Date = .now) -> (versions: [FoodVersion], stuck: [String]) {
        var carry = Carry(book: self, date: date)
        for food in foods.values.sorted(by: { $0.id < $1.id }) where !food.isArchived && food.mergedInto == nil { _ = carry.current(food.id, path: []) }
        return (carry.made, carry.stuck.sorted())
    }

    /// A lowercase UUID from the SHA-256 of `carry|<replaced>|<component versions in order>`.
    static func carriedID(_ replaced: String, _ components: [String]) -> String {
        let hash = SHA256.hash(data: Data((["carry", replaced] + components).joined(separator: "|").utf8)).map { String(format: "%02x", $0) }.joined()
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
                    guard let of = book.versions[next.contents.components[index].portion.version]?.foodID, let new = current(of, path: path + [id]) else { continue }
                    next.contents.components[index].portion.version = new
                }
                if next.contents != old.contents, !stuck.contains(id) {
                    next.id = FoodBook.carriedID(old.id, next.contents.components.map(\.portion.version))
                    next.createdAt = date
                    next.updatedAt = date
                    var trial = book
                    trial.add(foods: [], versions: [next])
                    if trial.wholes[next.id] != nil {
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
