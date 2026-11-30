import SwiftUI

/// A recipe's ingredients, read only, as every screen that shows them draws them: the recipe page, Prepare, the
/// logger's food detail, and a logged recipe's entry editor. An altered recipe marks its changes as its tile does: a
/// changed amount in yellow, a removed ingredient in red and struck through at the recipe's amount, and an added one in
/// green. The lines fall under the recipe's sections, or its automatic groups while it shows them, one titled section each.
/// `leading` rows sit above the ingredients in the same section, such as Prepare's servings stepper. A recipe with no
/// ingredients shows no section. `checkable` (Prepare) leads each row with a circle that strikes the ingredient
/// through as it goes in; the ticks live only as long as the section.
struct IngredientsSection<Leading: View>: View {
    /// One titled section per recipe section that has lines; a recipe of one section reads "Ingredients" as before.
    let parts: [(section: IngredientSection, lines: [IngredientAlteration])]
    var checkable = false
    @ViewBuilder var leading: Leading
    @State private var checked: Set<IngredientAlteration.ID> = []

    /// `recipe` places each line in its section; lines of no recipe, or added ones, read as one section.
    init(_ ingredients: [IngredientAlteration], of recipe: Recipe?, checkable: Bool = false, @ViewBuilder leading: () -> Leading = { EmptyView() }) {
        let sections = recipe?.sections ?? IngredientSections()
        parts = sections.arrange(ingredients, by: recipe?.ingredients ?? [])
        self.checkable = checkable
        self.leading = leading()
    }

    init(_ ingredients: [RecipeIngredient], sections: IngredientSections, checkable: Bool = false, @ViewBuilder leading: () -> Leading = { EmptyView() }) {
        parts = sections.arrange(ingredients.map(IngredientAlteration.init(kept:)), by: ingredients)
        self.checkable = checkable
        self.leading = leading()
    }

    var body: some View {
        // Over several sections, `leading` (Prepare's stepper) is about all of them, so it stands above the first.
        let split = parts.count > 1
        if split, Leading.self != EmptyView.self { ThemedSection { leading } }
        ForEach(parts, id: \.section.id) { part in
            ThemedSection(part.section.name) {
                if !split { leading }
                if checkable {
                    CheckableIngredientRows(ingredients: part.lines, checked: $checked)
                } else {
                    IngredientRows(ingredients: part.lines)
                }
            }
        }
    }
}

private struct IngredientRows: View {
    let ingredients: [IngredientAlteration]

    var body: some View {
        ForEach(ingredients) { line in
            AlteredIngredientRow(line: line)
        }
    }
}

private struct CheckableIngredientRows: View {
    let ingredients: [IngredientAlteration]
    @Binding var checked: Set<IngredientAlteration.ID>

    var body: some View {
        ForEach(ingredients) { line in
            let isChecked = checked.contains(line.id)
            Button {
                if isChecked { checked.remove(line.id) } else { checked.insert(line.id) }
            } label: {
                HStack(spacing: 12) {
                    SelectionCircle(isSelected: isChecked).accessibilityHidden(true)
                    AlteredIngredientRow(line: line)
                        .strikethrough(isChecked)
                        .opacity(isChecked ? 0.4 : 1)
                }
                .contentShape(.rect)
            }
            .buttonStyle(.plain)
            .animation(.snappy, value: isChecked)
            .accessibilityAddTraits(isChecked ? .isSelected : [])
        }
    }
}

private struct AlteredIngredientRow: View {
    let line: IngredientAlteration

    var body: some View {
        switch (line.change, line.original, line.serving) {
        case let (.removed, original?, _):
            FoodRow(food: line.food, serving: original, titleColor: Theme.ratingRed, servingColor: Theme.ratingRed)
                .strikethrough()
                .accessibilityLabel("Removed \(line.food.displayName), \(NutritionFormat.serving(original))")
        case let (.changed, original?, eaten?):
            FoodRow(food: line.food, serving: eaten, servingColor: Theme.ratingYellow)
                .accessibilityLabel("\(line.food.displayName), \(NutritionFormat.serving(eaten)), changed from \(NutritionFormat.serving(original))")
        case let (.added, _, eaten?):
            FoodRow(food: line.food, serving: eaten, titleColor: Theme.ratingGreen, servingColor: Theme.ratingGreen)
                .accessibilityLabel("Added \(line.food.displayName), \(NutritionFormat.serving(eaten))")
        case let (_, _, eaten?):
            FoodRow(food: line.food, serving: eaten)
        default:
            EmptyView()
        }
    }
}

