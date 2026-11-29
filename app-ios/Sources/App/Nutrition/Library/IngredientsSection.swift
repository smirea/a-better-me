import SwiftUI

/// A recipe's ingredients, read only, as every screen that shows them draws them: the recipe page, Prepare, the
/// logger's food detail, and a logged recipe's entry editor. An altered recipe marks its changes as its tile does: a
/// changed amount in yellow, a removed ingredient in red and struck through at the recipe's amount, and an added one in
/// green.
/// `leading` rows sit above the ingredients in the same section, such as Prepare's servings stepper. A recipe with no
/// ingredients shows no section. `checkable` (Prepare) leads each row with a circle that strikes the ingredient
/// through as it goes in; the ticks live only as long as the section.
struct IngredientsSection<Leading: View>: View {
    let ingredients: [IngredientAlteration]
    var checkable = false
    @ViewBuilder var leading: Leading
    @State private var checked: Set<IngredientAlteration.ID> = []

    init(_ ingredients: [IngredientAlteration], checkable: Bool = false, @ViewBuilder leading: () -> Leading = { EmptyView() }) {
        self.ingredients = ingredients
        self.checkable = checkable
        self.leading = leading()
    }

    init(_ ingredients: [RecipeIngredient], checkable: Bool = false, @ViewBuilder leading: () -> Leading = { EmptyView() }) {
        self.init(ingredients.map(IngredientAlteration.init(kept:)), checkable: checkable, leading: leading)
    }

    var body: some View {
        if !ingredients.isEmpty {
            ThemedSection("Ingredients") {
                leading
                if checkable {
                    CheckableIngredientRows(ingredients: ingredients, checked: $checked)
                } else {
                    IngredientRows(ingredients: ingredients)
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

