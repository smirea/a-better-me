import Foundation
import Testing
@testable import Core

private func ingredient(_ name: String, grams: Double) -> RecipeDraft.Ingredient {
    let gram = Measure(name: "g", quantity: 1, servings: 0.01)
    let food = FoodSnapshot(foodID: name, source: .custom, name: name, brand: nil, nutrition: FoodNutrition(nutrients: [.energy: 100], baseGrams: 100, measures: [gram]))
    return .init(RecipeIngredient(FoodPortion(food, serving: Serving(measure: gram, quantity: grams))))
}

private func names(_ draft: RecipeDraft) -> [String: [String]] {
    Dictionary(uniqueKeysWithValues: draft.parts.map { ($0.section.name, $0.ingredients.map(\.food.name)) })
}

struct IngredientSectionsTests {
    private func chilli() -> RecipeDraft {
        var draft = RecipeDraft()
        draft.ingredients = [ingredient("Onion", grams: 150), ingredient("Cumin", grams: 2), ingredient("Salt", grams: 6), ingredient("Beef", grams: 450)]
        return draft
    }

    @Test func deletingASectionMovesItsIngredientsToTheSectionAboveOrBelowWhenFirst() {
        var draft = chilli()
        let topping = draft.addSection()
        draft.move(draft.ingredients[0].id, to: topping)
        let last = draft.addSection()
        draft.move(draft.ingredients.first { $0.value.food.name == "Beef" }!.id, to: last)

        draft.deleteSection(last)
        #expect(draft.sections.sections.map(\.id) == [IngredientSections.first.id, topping])
        #expect(names(draft)["New Section"] == ["Onion", "Beef"])

        draft.deleteSection(IngredientSections.first.id)
        #expect(draft.parts.map(\.section.id) == [topping])
        #expect(draft.parts[0].ingredients.count == 4)

        draft.deleteSection(topping)
        #expect(draft.parts.count == 1)
    }

    @Test func aDraggedIngredientJoinsTheSectionOfTheHeaderAboveIt() {
        var draft = chilli()
        let spices = draft.addSection()
        // Rows: [Ingredients, Onion, Cumin, Salt, Beef, New Section]; Onion dropped after the last header.
        draft.moveRows(fromOffsets: [1], toOffset: 6)
        #expect(draft.parts.last?.section.id == spices)
        #expect(draft.parts.last?.ingredients.map(\.food.name) == ["Onion"])

        // Dropped above every header, it is in the first section.
        draft.moveRows(fromOffsets: [5], toOffset: 0)
        #expect(draft.parts[0].ingredients.map(\.food.name) == ["Onion", "Cumin", "Salt", "Beef"])
    }

    @Test func spicesListLargestFirstAndTheToggleKeepsTheOwnersSections() async {
        var draft = chilli()
        let topping = draft.addSection()
        draft.move(draft.ingredients[3].id, to: topping)
        let owners = draft.parts.map { Set($0.ingredients.map(\.id)) }

        let groups = await IngredientGrouper.group(dish: "Chilli", draft.ungrouped, existing: [], model: nil)
        draft.applyGroups(groups)
        #expect(draft.sections.grouped)
        #expect(names(draft)[IngredientGrouper.spices] == ["Salt", "Cumin"])

        // A manual move in the groups sticks: grouping again places nothing that is already placed.
        let protein = draft.parts.first { $0.section.name == "Protein" }!.section.id
        draft.move(draft.ingredients.first { $0.value.food.name == "Onion" }!.id, to: protein)
        #expect(draft.ungrouped.isEmpty)

        draft.sections.grouped = false
        #expect(draft.parts.map { Set($0.ingredients.map(\.id)) } == owners)
        draft.sections.grouped = true
        #expect(names(draft)["Protein"] == ["Beef", "Onion"])
    }

    @Test func aRecipeSavedBeforeSectionsReadsAsOneIngredientsSection() throws {
        let recipe = Recipe(name: "Chilli")
        #expect(recipe.sections.shown == [IngredientSections.first])
        #expect(try RowJSON.decoder.decode(IngredientSections.self, from: Data(#"{"sections":[],"groups":[],"grouped":true}"#.utf8)).shown == [IngredientSections.first])
    }

    @Test func groupsAreOnUnlessTheOwnerTurnedThemOffForThatRecipe() throws {
        func decode(_ json: String) throws -> IngredientSections { try RowJSON.decoder.decode(IngredientSections.self, from: Data(json.utf8)) }
        let first = #"{"id":"00000000-0000-0000-0000-000000000001","name":"Ingredients"}"#
        let spices = #"{"id":"00000000-0000-0000-0000-000000000002","name":"Spices"}"#
        #expect(Recipe(name: "Chilli").sections.grouped)
        #expect(try decode(#"{"sections":[\#(first)],"groups":[],"grouped":false}"#).grouped)
        #expect(try decode(#"{"sections":[\#(first)],"groups":[\#(spices)]}"#).grouped)
        #expect(try !decode(#"{"sections":[\#(first)],"groups":[\#(spices)],"grouped":false}"#).grouped)
        #expect(try !decode(#"{"sections":[\#(first)],"groups":[],"grouped":false,"chosen":true}"#).grouped)
    }

    @Test func aFoodTheOwnerMovedIntoAGroupGoesThereInAnyRecipeAheadOfTheKeywords() async {
        let cocoa = ingredient("Cocoa, dry powder", grams: 11).value
        let flour = ingredient("Flour", grams: 200).value
        let groups = await IngredientGrouper.group(
            dish: "Brownies", [cocoa, flour], existing: [], remembered: [FoodSearchResult.key(cocoa.food): IngredientGrouper.spices], model: nil
        )
        #expect(groups.first { $0.name == IngredientGrouper.spices }?.ids == [cocoa.id])
        #expect(groups.first { $0.name == "Dry" }?.ids == [flour.id])
    }
}
