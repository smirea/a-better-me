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

        private enum Key: String, CodingKey { case version, archived, mergedInto }

        init(from decoder: any Decoder) throws {
            if let version = try? decoder.singleValueContainer().decode(String.self) {
                self.version = version
                return
            }
            let container = try decoder.container(keyedBy: Key.self)
            version = try container.decode(String.self, forKey: .version)
            archived = try container.decodeIfPresent(Bool.self, forKey: .archived) ?? false
            mergedInto = try container.decodeIfPresent(String.self, forKey: .mergedInto)
        }
    }

    struct VersionRow: Decodable {
        let made: [String: String]?
        let food: String?
        let unit: String?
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
                let lines = (row.made ?? [:]).sorted { $0.key < $1.key }.map { FoodComponent(id: $0.key, FoodPortion(version: $0.value, amount: FoodAmount(servings: 1))) }
                let contents = FoodContents(per: per, nutrients: lines.isEmpty ? [.energy: 100] : nil, components: lines)
                return FoodVersion(id: id, of: row.food ?? id.replacing(#/-\d+$/#, with: ""), contents)
            }
            let names = Set(versions.map(\.foodID)).union(foods.keys)
            return FoodBook(foods: names.map { id in
                var food = Food(id: id, .plain, name: id)
                food.versionID = foods[id]?.version
                food.isArchived = foods[id]?.archived ?? true
                food.mergedInto = foods[id]?.mergedInto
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
                (version.foodID, Dictionary(uniqueKeysWithValues: version.contents.components.map { ($0.id, names[$0.portion.version] ?? $0.portion.version) }))
            }
            #expect(contents.count == one.carried.count, "\(one.name)")
            #expect(Dictionary(contents) { $1 } == one.carried, "\(one.name)")
            #expect(stuck == one.stuck ?? [], "\(one.name)")
            for (food, id) in one.ids ?? [:] { #expect(versions.first { $0.foodID == food }?.id == id, "\(one.name)") }
        }
    }
}
