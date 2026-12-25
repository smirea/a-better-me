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

struct ChangedFoodNameTests {
    let lettuce = food("Lettuce", [.energy: 15])
    let rice = food("White Rice", [.energy: 130])
    let dressing = food("Dressing", [.energy: 400])
    let chicken = food("Chicken Breast", [.energy: 165])
    let tofu = food("Tofu", kind: .product, brand: "Nasoya", [.energy: 80])

    private func name(_ changes: [FoodChange]) throws -> String {
        var salad = recipe("Greek salad", [lettuce.portion(100, "g"), rice.portion(100, "g"), dressing.portion(30, "g"), chicken.portion(120, "g")])
        salad.version.contents.components[2].optional = .included
        salad.version.contents.components[3].optional = .extra
        var portion = salad.portion()
        portion.changes = changes
        return try book([lettuce, rice, dressing, chicken, tofu, salad]).helping(portion).name
    }

    @Test func aChangedFoodSaysWhatWasLeftOutAddedAndMuchLessOrMoreOf() throws {
        #expect(try name([]) == "Greek salad")
        #expect(try name([.part(id: "line-2", 0)]) == "Greek salad, no dressing")
        #expect(try name([.part(id: "line-2", 0), .part(id: "line-3", 1)]) == "Greek salad, no dressing, with chicken breast")
        #expect(try name([.amount(id: "line-1", FoodAmount(90, .g))]) == "Greek salad")
        #expect(try name([.amount(id: "line-1", FoodAmount(50, .g))]) == "Greek salad, less white rice")
        #expect(try name([.part(id: "line-2", 2)]) == "Greek salad, more dressing")
        #expect(try name([.amount(id: "line-1", FoodAmount(90, .g), version: tofu.version.id)]) == "Greek salad, with Tofu")
        #expect(try name([.part(id: "line-0", 0), .part(id: "line-2", 0), .part(id: "line-3", 1)]) == "Greek salad, no lettuce, no dressing, +1")
    }
}
