import Foundation
import Testing
@testable import Core

struct AmountTextTests {
    @Test func moreThanOneOfAUnitReadsAsEnglishSaysIt() {
        for (quantity, unit, text) in [
            (2, "large", "2 large"), (2, "large egg", "2 large eggs"), (1.5, "cup", "1.5 cups"), (0.5, "cup", "0.5 cup"), (1, "scoop", "1 scoop"),
            (2, "cup chopped", "2 cups chopped"), (2, "tbsp, ground", "2 tbsp"), (3, "tbsp chopped", "3 tbsp chopped"), (2, "fl oz", "2 fl oz"),
            (2, "medium (7\" long)", "2 medium"), (2, "can drained", "2 cans drained"), (2, "slice of bread", "2 slices of bread"),
            (3, "leaf", "3 leaves"), (2, "half", "2 halves"), (2, "patty", "2 patties"), (2, "sandwich", "2 sandwiches"), (12, "chips", "12 chips"),
        ] as [(Double, String, String)] {
            #expect(AmountText.text(quantity, unit) == text)
        }
    }

    @Test func aQuantityIsRoundedToWhatMattersAtItsSize() {
        #expect([1.0 / 3, 9.999, 47.33, 170.4].map { AmountText.text($0, "g") } == ["0.33 g", "10 g", "47.3 g", "170 g"])
    }
}

struct DifferencesTests {
    let lettuce = food("Lettuce", [.energy: 15])
    let rice = food("White Rice", [.energy: 130])
    let dressing = food("Dressing", [.energy: 400])
    let chicken = food("Chicken Breast", [.energy: 165])
    let tofu = food("Tofu", kind: .product, brand: "Nasoya", [.energy: 80])

    private func said(_ changes: [FoodChange]) throws -> String {
        var salad = recipe("Greek salad", [lettuce.portion(100, "g"), rice.portion(100, "g"), dressing.portion(30, "g"), chicken.portion(120, "g")])
        salad.version.contents.components[2].optional = .included
        salad.version.contents.components[3].optional = .extra
        var portion = salad.portion()
        portion.changes = changes
        return try book([lettuce, rice, dressing, chicken, tofu, salad]).helping(portion).tightEatenText
    }

    @Test func whatWasDifferentIsSaidAfterTheAmountInTheFewestWords() throws {
        #expect(try said([]) == "1 serving")
        #expect(try said([.part(id: "line-2", 0)]) == "1 serving, no dressing")
        #expect(try said([.part(id: "line-1", 0.5)]) == "1 serving, half the white rice")
        #expect(try said([.part(id: "line-2", 0), .part(id: "line-3", 1)]) == "1 serving, no dressing, with chicken breast")
        #expect(try said([.part(id: "line-3", 0.5)]) == "1 serving, half the chicken breast")
        #expect(try said([.amount(id: "line-1", FoodAmount(90, .g))]) == "1 serving, less white rice")
        #expect(try said([.part(id: "line-2", 2)]) == "1 serving, extra dressing")
        #expect(try said([.amount(id: "line-1", FoodAmount(90, .g), version: tofu.version.id)]) == "1 serving, with Tofu")
        #expect(try said([.amount(id: "more", FoodAmount(10, .g), version: dressing.version.id)]) == "1 serving, extra dressing")
        #expect(try said([.part(id: "line-2", 0), .amount(id: "more", FoodAmount(10, .g), version: dressing.version.id)]) == "1 serving, no dressing, with dressing")
        #expect(try said([.part(id: "line-0", 0), .part(id: "line-2", 0), .part(id: "line-3", 1)]) == "1 serving, no lettuce, no dressing, +1")
    }
}
