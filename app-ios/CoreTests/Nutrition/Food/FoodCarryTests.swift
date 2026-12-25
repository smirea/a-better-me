import Foundation
import Testing
@testable import Core

/// `shared/food/carry-cases.json`, whose answers `shared/food/carry.ts` gives as well: the phone and the server must make
/// the same rows under the same ids, or a recipe gets two versions of one change.
private struct Cases: Decodable {
    struct FoodRow: Decodable {
        let version: String
        var archived = false
        var mergedInto: String?
        var sizes: [String: Double] = [:]

        private enum Key: String, CodingKey { case version, archived, mergedInto, sizes }

        init(from decoder: any Decoder) throws {
            if let version = try? decoder.singleValueContainer().decode(String.self) {
                self.version = version
                return
            }
            let container = try decoder.container(keyedBy: Key.self)
            version = try container.decode(String.self, forKey: .version)
            archived = try container.decodeIfPresent(Bool.self, forKey: .archived) ?? false
            mergedInto = try container.decodeIfPresent(String.self, forKey: .mergedInto)
            sizes = try container.decodeIfPresent([String: Double].self, forKey: .sizes) ?? [:]
        }
    }

    struct VersionRow: Decodable {
        let made: [String: String]?
        let food: String?
        let unit: String?
        let sizes: [String: Double]?
    }

    /// `scoop-2` is another scoop, and one less than nothing is the hidden one it took the place of.
    static func sizes(_ weights: [String: Double]) -> [FoodSize] {
        weights.map { FoodSize(id: $0.key, $0.key.replacing(#/-\d+$/#, with: ""), grams: abs($0.value), isHidden: $0.value < 0) }
    }

    /// `egg-1`, or `extra about 2 scoop egg-1`.
    static func component(_ id: String, _ said: String) -> FoodComponent {
        let words = said.split(separator: " ").map(String.init)
        let amount = words.count > 1 ? FoodAmount(Double(words[words.count - 3])!, words[words.count - 2]) : FoodAmount(servings: 1)
        return FoodComponent(id: id, FoodPortion(version: words.last!, amount: amount), optional: words.first == "extra" ? .extra : nil, isEstimated: words.contains("about"))
    }

    static func says(_ line: FoodComponent, _ version: String) -> String {
        let amount = line.portion.amount
        return (line.isEstimated ? "about " : "") + (amount == FoodAmount(servings: 1) ? version : "\(amount.quantity.formatted(.number.locale(Locale(identifier: "en_US")))) \(amount.unit) \(version)")
    }

    struct Case: Decodable {
        let name: String
        let foods: [String: FoodRow]
        let versions: [String: VersionRow]
        let carried: [String: [String: String]]
        let ids: [String: String]?
        let stuck: [String]?

        var book: FoodBook {
            let versions = versions.map { id, row in
                let per = FoodAmount(1, row.unit ?? "serving")
                let lines = (row.made ?? [:]).sorted { $0.key < $1.key }.map { Cases.component($0.key, $0.value) }
                var contents = FoodContents(per: per, nutrients: lines.isEmpty ? [.energy: 100] : nil, components: lines)
                contents.sizes = Cases.sizes(row.sizes ?? [:])
                return FoodVersion(id: id, of: row.food ?? id.replacing(#/-\d+$/#, with: ""), contents)
            }
            let names = Set(versions.map(\.foodID)).union(foods.keys)
            return FoodBook(foods: names.map { id in
                var food = Food(id: id, .plain, name: id)
                food.versionID = foods[id]?.version
                food.isArchived = foods[id]?.archived ?? true
                food.mergedInto = foods[id]?.mergedInto
                food.sizes = Cases.sizes(foods[id]?.sizes ?? [:])
                return food
            }, versions: versions)
        }
    }

    let cases: [Case]
}

struct FoodCarryTests {
    @Test func aNewVersionReachesTheFoodsMadeWithItAsTheServerCarriesIt() throws {
        let cases = try sharedFood("carry-cases.json", as: Cases.self).cases
        #expect(!cases.isEmpty)
        for one in cases {
            let (versions, stuck) = one.book.carried()
            let names = Dictionary(uniqueKeysWithValues: versions.map { ($0.id, "=\($0.foodID)") })
            let contents = versions.map { version in
                (version.foodID, Dictionary(uniqueKeysWithValues: version.contents.components.map { ($0.id, Cases.says($0, names[$0.portion.version] ?? $0.portion.version)) }))
            }
            #expect(contents.count == one.carried.count, "\(one.name)")
            #expect(Dictionary(contents) { $1 } == one.carried, "\(one.name)")
            #expect(stuck == one.stuck ?? [], "\(one.name)")
            for (food, id) in one.ids ?? [:] { #expect(versions.first { $0.foodID == food }?.id == id, "\(one.name)") }
        }
    }
}
