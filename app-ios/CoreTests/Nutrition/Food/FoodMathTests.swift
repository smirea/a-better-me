import Foundation
import Testing
@testable import Core

/// A file under `shared/food/`, which the server's tests read too.
func sharedFood<T: Decodable>(_ name: String, as _: T.Type) throws -> T {
    let root = URL(filePath: #filePath).deletingLastPathComponent().appending(path: "../../../../shared/food/\(name)")
    return try JSONDecoder().decode(T.self, from: Data(contentsOf: root))
}

/// The rows a file of cases is about.
struct SharedFoods: Decodable {
    struct FoodRow: Decodable {
        let id: String
        let versionId: String?
        let mergedInto: String?
        let sizes: [FoodSize]
    }

    struct VersionRow: Decodable {
        let id: String
        let foodId: String
        let contents: FoodContents

        private enum Key: String, CodingKey { case id, foodId }

        init(from decoder: any Decoder) throws {
            let container = try decoder.container(keyedBy: Key.self)
            id = try container.decode(String.self, forKey: .id)
            foodId = try container.decode(String.self, forKey: .foodId)
            contents = try FoodContents(from: decoder)
        }
    }

    struct ProductRow: Decodable {
        let id: String
        let foodId: String?
        let grams: Double?
        let milliliters: Double?
    }

    let foods: [FoodRow]
    let versions: [VersionRow]
    let products: [ProductRow]

    var book: FoodBook {
        FoodBook(
            foods: foods.map { row in
                var food = Food(id: row.id, .plain, name: row.id, sizes: row.sizes)
                (food.versionID, food.mergedInto) = (row.versionId, row.mergedInto)
                return food
            },
            versions: versions.map { FoodVersion(id: $0.id, of: $0.foodId, $0.contents) },
            products: products.map { row in
                var product = FoodProduct(id: row.id, of: row.foodId ?? "egg", name: row.id)
                (product.grams, product.milliliters) = (row.grams, row.milliliters)
                return product
            }
        )
    }
}

/// `shared/food/cases.json`, whose answers `shared/food/food.ts` gives as well.
private struct Cases: Decodable {
    struct Resolve: Decodable {
        let name: String
        let portion: FoodPortion
        let nutrients: NutrientAmounts?
        let grams: Double?
        let milliliters: Double?
        let error: Bool?
    }

    struct Rescale: Decodable {
        let name: String
        let portion: FoodPortion
        let amount: FoodAmount
        let changes: [FoodChange]?
        let error: Bool?
    }

    struct WithPart: Decodable {
        let name: String
        let portion: FoodPortion
        let id: String
        let part: Double
        let changes: [FoodChange]?
        let error: Bool?
    }

    let resolve: [Resolve]
    let rescaled: [Rescale]
    let withPart: [WithPart]
}

private func near(_ a: Double?, _ b: Double?) -> Bool {
    guard let a, let b else { return a == nil && b == nil }
    return abs(a - b) <= 1e-6
}

struct FoodMathTests {
    private let cases: Cases
    private let book: FoodBook

    init() throws {
        cases = try sharedFood("cases.json", as: Cases.self)
        book = try sharedFood("cases.json", as: SharedFoods.self).book
    }

    private func same(_ changes: [FoodChange], _ expected: [FoodChange]?) -> Bool {
        let expected = expected ?? []
        return changes.count == expected.count && zip(changes, expected).allSatisfy { pair in
            switch pair {
            case let (.part(a, x), .part(b, y)): a == b && near(x, y)
            case let (.amount(a, x, v, p), .amount(b, y, w, q)): a == b && x.unit == y.unit && near(x.quantity, y.quantity) && v == w && p == q
            default: false
            }
        }
    }

    @Test func aPortionHoldsWhatTheServerSaysItHolds() throws {
        #expect(!cases.resolve.isEmpty)
        for one in cases.resolve {
            guard one.error != true else {
                #expect(throws: FoodError.self, "\(one.name)") { try book.held(one.portion) }
                continue
            }
            let held = try book.held(one.portion)
            let expected = one.nutrients ?? [:]
            #expect(Set(held.nutrients.keys) == Set(expected.keys), "\(one.name)")
            for (id, value) in expected { #expect(near(held.nutrients[id], value), "\(one.name): \(id.rawValue) \(held.nutrients[id] ?? .nan)") }
            #expect(near(held.mass.grams, one.grams), "\(one.name): \(String(describing: held.mass.grams)) g")
            #expect(near(held.mass.milliliters, one.milliliters), "\(one.name): \(String(describing: held.mass.milliliters)) mL")
        }
    }

    @Test func aPortionAtAnotherAmountChangesAsItDoesOnTheServer() throws {
        #expect(!cases.rescaled.isEmpty)
        for one in cases.rescaled {
            guard one.error != true else {
                #expect(throws: FoodError.self, "\(one.name)") { try book.rescaled(one.portion, to: one.amount) }
                continue
            }
            let next = try book.rescaled(one.portion, to: one.amount)
            #expect(next.amount == one.amount && same(next.changes, one.changes), "\(one.name)")
        }
    }

    @Test func aPartTurnedOffOrOnIsWrittenAsItIsOnTheServer() throws {
        #expect(!cases.withPart.isEmpty)
        for one in cases.withPart {
            guard one.error != true else {
                #expect(throws: FoodError.self, "\(one.name)") { try book.portion(one.portion, with: one.part, of: one.id) }
                continue
            }
            let next = try book.portion(one.portion, with: one.part, of: one.id)
            #expect(next.amount == one.portion.amount && same(next.changes, one.changes), "\(one.name)")
        }
    }

    @Test func aFoodMergedTwiceIsWhatItBecameInWhatIsKeptOfItAndByItsBarcode() {
        var (a, b) = (food("A", id: "a", [.energy: 100]), food("B", id: "b", [.energy: 100]))
        let c = food("C", id: "c", [.energy: 100])
        a.food.mergedInto = "b"
        b.food.mergedInto = "c"
        a.product = FoodProduct(id: "00000000000017", of: "a", name: "Pack")
        let all = Core.FoodBook(foods: [a.food, b.food, c.food], versions: [a.version, b.version, c.version], products: [a.product!])
        #expect(all.only([a.portion(1, "g")]).food(ofVersion: a.version.id)?.id == "c")
        #expect(all.products["00000000000017"].flatMap { all.current($0.foodID) }?.id == "c")
    }
}
