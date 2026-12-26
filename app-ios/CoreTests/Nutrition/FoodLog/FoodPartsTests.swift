import Foundation
import Testing
@testable import Core

/// None, Half, All: what a page's rows are, and what they write.
struct FoodPartsTests {
    let beans = food("Beans", [.energy: 100]), beef = food("Beef", [.energy: 200]), turkey = food("Turkey", [.energy: 150])
    let sauce = food("Dressing", [.energy: 400]), milk = food("Milk", [.energy: 50])
    let chili: FoundFood

    init() {
        var chili = recipe("Chili", grams: 340, [beans.portion(150, "g"), beef.portion(160, "g"), sauce.portion(30, "g")])
        chili.version.contents.components[2].optional = .included
        self.chili = chili
    }

    func helping(_ amount: FoodAmount = FoodAmount(servings: 1), _ changes: [FoodChange] = []) throws -> Helping {
        try book([beans, beef, turkey, sauce, milk, chili]).helping(FoodPortion(version: chili.version.id, amount: amount, changes: changes))
    }

    func calories(_ helping: Helping?) -> Double? { helping?.amounts[.energy]?.rounded() }

    @Test func thePartsAreWhatIsOptionalAndWhateverThePortionChanges() throws {
        #expect(try FoodParts(helping()).rows(of: helping()).map(\.id) == ["line-2"])
        let changed = try helping(FoodAmount(servings: 1), [.part(id: "line-0", 0.5), .amount(id: "milk", FoodAmount(30, .g), version: milk.version.id)])
        #expect(FoodParts(changed).rows(of: changed).map(\.share) == [0.5, 1, 1])
    }

    @Test func aRowPutBackStaysOnThePage() throws {
        let opened = try helping(FoodAmount(servings: 1), [.part(id: "line-0", 0.5)])
        let parts = FoodParts(opened)
        let back = try #require(opened.with(1, of: parts.rows(of: opened)[0]))
        #expect(back.portion.changes.isEmpty)
        #expect(parts.rows(of: back).map(\.id) == ["line-0", "line-2"])
    }

    /// At 1.5 servings, so All is what was added to that amount, not to one serving.
    @Test func anAddedFoodTakenOutComesBackAtItsAmountGrownWithTheEntry() throws {
        let opened = try helping(FoodAmount(servings: 1.5), [.amount(id: "milk", FoodAmount(30, .g), version: milk.version.id)])
        let parts = FoodParts(opened)
        let out = try #require(opened.with(0, of: parts.rows(of: opened)[1]))
        #expect(out.portion.changes.isEmpty)
        let two = try #require(out.at(FoodAmount(servings: 3)))
        let row = try #require(parts.rows(of: two).first { $0.id == "milk" })
        #expect(row.share == 0)
        #expect(two.with(1, of: row)?.portion.changes == [.amount(id: "milk", FoodAmount(60, .g), version: milk.version.id)])
        #expect(two.with(0.5, of: row)?.portion.changes == [.amount(id: "milk", FoodAmount(30, .g), version: milk.version.id)])
    }

    @Test func aSwappedFoodsRowIsAboutTheFoodEatenUntilItIsReset() throws {
        let opened = try helping(FoodAmount(servings: 1), [.amount(id: "line-1", FoodAmount(160, .g), version: turkey.version.id)])
        var parts = FoodParts(opened)
        let none = try #require(opened.with(0, of: parts.rows(of: opened)[0]))
        parts.follow(none)
        let row = parts.rows(of: none)[0]
        #expect(row.helping.food.name == "Turkey")
        #expect(calories(none) == 270.0)
        #expect(calories(none.with(0.5, of: row)) == 390.0)
        #expect(none.resetting(row)?.portion.changes == [])
    }

    @Test func anExtraSwappedForAnotherFoodIsNoChangeOnceItIsLeftOut() throws {
        var chili = chili
        chili.version.contents.components[2].optional = .extra
        let swapped = FoodPortion(version: chili.version.id, amount: FoodAmount(servings: 1), changes: [.amount(id: "line-2", FoodAmount(30, .g), version: milk.version.id)])
        let opened = try book([beans, beef, sauce, milk, chili]).helping(swapped)
        #expect(opened.with(0, of: FoodParts(opened).rows(of: opened)[0])?.portion.changes == [])
    }

    /// The dressing's place can have milk or beef in it.
    @Test func whatIsEatenInsteadOfAPartTakesItsPlaceInItsRow() throws {
        var chili = chili
        chili.version.contents.components += [
            FoodComponent(id: "milk", milk.portion(30, "g"), optional: .extra, instead: "line-2"),
            FoodComponent(id: "beef", beef.portion(30, "g"), optional: .extra, instead: "line-2"),
        ]
        let opened = try book([beans, beef, sauce, milk, chili]).helping(chili.portion())
        let parts = FoodParts(opened)
        func row(_ helping: Helping) throws -> FoodPart {
            let rows = parts.rows(of: helping)
            #expect(rows.count == 1)
            return try #require(rows.first)
        }
        #expect(try row(opened).id == "line-2")
        #expect(try row(opened).choices.map(\.id) == ["line-2", "milk", "beef"])
        let half = try #require(opened.with(0.5, of: row(opened)))
        let milky = try #require(half.choosing("milk", for: row(half)))
        #expect(milky.portion.changes == [.part(id: "line-2", 0), .part(id: "milk", 0.5)])
        #expect(try row(milky).id == "milk")
        let beefy = try #require(milky.choosing("beef", for: row(milky)))
        #expect(beefy.portion.changes.count == 2)
        #expect(calories(beefy) == calories(opened).map { $0 - 120 + 30 })
        #expect(try beefy.choosing("line-2", for: row(beefy))?.with(1, of: "line-2")?.portion.changes == [])
        let none = try #require(beefy.with(0, of: row(beefy)))
        #expect(try row(none).share == 0)
        #expect(calories(none.with(1, of: try row(none))) == calories(opened))
        // Another food in the dressing's place is no choice, so picking the dressing puts it back.
        let swapped = try opened.book.helping(FoodPortion(
            version: chili.version.id, amount: opened.amount, changes: [.amount(id: "line-2", FoodAmount(30, .g), version: beans.version.id)]
        ))
        #expect(try swapped.choosing("line-2", for: row(swapped))?.portion.changes == [])
        // An extra's own is none of it, so picking it is all of it, whether something else was there or nothing.
        let other = try opened.book.helping(FoodPortion(
            version: chili.version.id, amount: opened.amount, changes: [.part(id: "line-2", 0), .amount(id: "milk", FoodAmount(30, .g), version: beans.version.id)]
        ))
        #expect(try other.choosing("milk", for: row(other))?.portion.changes == [.part(id: "line-2", 0), .part(id: "milk", 1)])
        #expect(try none.choosing("line-2", for: row(none))?.portion.changes == [])
    }

    @Test func resettingOneOfTwoThatAreEatenTogetherInAlterKeepsTheOther() throws {
        var chili = chili
        chili.version.contents.components.append(FoodComponent(id: "milk", milk.portion(30, "g"), optional: .extra, instead: "line-2"))
        let both = FoodPortion(version: chili.version.id, amount: FoodAmount(servings: 1), changes: [.amount(id: "line-2", FoodAmount(10, .g)), .part(id: "milk", 1)])
        var draft = AlterDraft(try book([beans, beef, sauce, milk, chili]).helping(both))
        draft.restore("line-2")
        #expect(draft.changes == [.part(id: "milk", 1)])
        draft.remove("milk")
        draft.restore("milk")
        #expect(draft.changes == [.part(id: "line-2", 0), .part(id: "milk", 1)])
    }

    @Test func whatIsAlwaysInAFoodHasARowOnceSomethingCanTakeItsPlace() throws {
        var chili = chili
        chili.version.contents.components.append(FoodComponent(id: "turkey", turkey.portion(160, "g"), optional: .extra, instead: "line-1"))
        let opened = try book([beans, beef, turkey, sauce, chili]).helping(chili.portion())
        #expect(FoodParts(opened).rows(of: opened).map(\.id) == ["line-1", "line-2"])
        let swapped = try #require(opened.choosing("turkey", for: FoodParts(opened).rows(of: opened)[0]))
        #expect(FoodParts(opened).rows(of: swapped).map(\.id) == ["line-2", "turkey"])
    }

    @Test func whatIsLeftOnceAPartWasRemovedFromAFoodStandsInForTheFirstOfThem() {
        let extra = { (id: String, food: FoundFood, instead: String?) in FoodComponent(id: id, food.portion(30, "g"), optional: .extra, instead: instead) }
        let left = [extra("milk", milk, "gone"), extra("beef", beef, "gone"), extra("beans", beans, "milk")].regrouped
        #expect(left.map(\.instead) == [nil, "milk", "milk"])
    }

    /// None would be a lie, and tapping it would do nothing.
    @Test func aTraceOfAPartIsNotNone() throws {
        let opened = try helping(FoodAmount(servings: 1), [.amount(id: "line-2", FoodAmount(0.1, .g))])
        #expect(FoodParts(opened).rows(of: opened).map(\.share) == [nil])
    }

    @Test func alteringAWeighedPlateShowsTheRestMakingUpForWhatWasLeftOutAndRefusesMoreThanItWeighs() throws {
        var draft = AlterDraft(try helping(FoodAmount(340, .g)))
        draft.remove("line-2")
        #expect(draft.rows[0].ingredient.helping.grams?.rounded() == 165)
        #expect(draft.isValid)
        draft.rows[0].ingredient.type("400")
        #expect(!draft.isValid)
    }

    /// 340 g of milk is the whole plate, so nothing of the chili is on it until there is less milk.
    @Test func aShareComesBackAsItWasOnceAWeighedPlateHasRoomForIt() throws {
        let half = FoodChange.part(id: "line-2", 0.5)
        var draft = AlterDraft(try helping(FoodAmount(340, .g), [half]))
        var list = draft.ingredientList
        list.add(LoggerPick(try book([milk]).helping(milk.portion(340, "g"))))
        draft.setIngredients(list)
        draft.restore("line-2")
        draft.rows[3].ingredient.type("100")
        #expect(draft.changes.first == half)
        #expect(draft.rows.allSatisfy { !$0.isRemoved })
    }

    @Test func swappingAnIngredientForItsOwnFoodAsItIsMadeEatsItAsItIsMade() throws {
        let sub = chili.portion(1)
        let bowl = recipe("Bowl", [FoodPortion(version: sub.version, amount: sub.amount, changes: [.part(id: "line-2", 0)])])
        let foods = book([beans, beef, sauce, chili, bowl])
        var draft = AlterDraft(try foods.helping(bowl.portion()))
        draft.swap("line-0", for: try foods.helping(sub))
        #expect(calories(draft.altered) == calories(try helping()))
    }
}
