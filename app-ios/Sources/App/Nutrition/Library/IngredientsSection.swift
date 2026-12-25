import SwiftUI

/// What a food is made of, read only, as every screen that shows it draws it: the recipe page, Prepare, the logger's
/// food detail, and the entry editor. What was changed is marked as its tile marks it: a changed amount in yellow, a
/// removed ingredient in red and struck through at its usual amount, and an added one in green. An extra nobody switched
/// on is dimmed. The lines fall under the food's sections, or its automatic groups while it shows them, one titled
/// section each. `leading` rows sit above the ingredients in the same section, such as Prepare's servings stepper. A food
/// made of nothing shows no section. `checkable` (Prepare) leads each row with a circle that strikes the ingredient
/// through as it goes in; the ticks live only as long as the section.
struct IngredientsSection<Leading: View>: View {
    /// One titled section per section of the food that has lines; a food of one section reads "Ingredients".
    let parts: [IngredientSections.Part<HelpingLine>]
    var checkable = false
    @ViewBuilder var leading: Leading
    @State private var checked: Set<HelpingLine.ID> = []

    init(_ helping: Helping, checkable: Bool = false, @ViewBuilder leading: () -> Leading = { EmptyView() }) {
        parts = helping.food.sections.filled(helping.lines)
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
                ForEach(part.ingredients) { line in
                    if checkable { checkableRow(line) } else { IngredientLineRow(line: line) }
                }
            }
        }
    }

    private func checkableRow(_ line: HelpingLine) -> some View {
        let isChecked = checked.contains(line.id)
        return Button {
            if isChecked { checked.remove(line.id) } else { checked.insert(line.id) }
        } label: {
            HStack(spacing: 12) {
                SelectionCircle(isSelected: isChecked).accessibilityHidden(true)
                IngredientLineRow(line: line)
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

private struct IngredientLineRow: View {
    let line: HelpingLine

    var body: some View {
        let helping = line.helping
        let spoken = "\(helping.name), \(helping.amountText)"
        switch line.change {
        case .kept:
            FoodRow(helping: helping)
        case .changed:
            FoodRow(helping: helping, amountColor: Theme.ratingYellow)
                .accessibilityLabel(line.usual.map { "\(spoken), changed from \($0.amountText)" } ?? spoken)
        case .removed:
            FoodRow(helping: helping, titleColor: Theme.ratingRed, amountColor: Theme.ratingRed)
                .strikethrough()
                .accessibilityLabel("Removed \(spoken)")
        case .added:
            FoodRow(helping: helping, titleColor: Theme.ratingGreen, amountColor: Theme.ratingGreen)
                .accessibilityLabel("Added \(spoken)")
        case .off:
            FoodRow(helping: helping)
                .opacity(0.5)
                .accessibilityLabel("Not included, \(spoken)")
        }
    }
}
