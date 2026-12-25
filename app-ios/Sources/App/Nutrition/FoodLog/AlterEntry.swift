import Feedback
import GRDB
import SwiftUI

/// Alter: a logged recipe or dish with what it is made of out on the table, to change, remove, or add to. The top holds
/// its name and macros as altered, and the day's bars with it counted in, as the logger's banner counts a plate. Saving
/// keeps the entry the food's, with the changes on it (`LocalStore.alter`); the food itself is never edited.
struct AlterEntry: View {
    let entry: LoggedFood

    @Environment(LocalStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    private let opened: AlterDraft
    @State private var draft: AlterDraft
    @State private var adding = false
    @FocusState private var focus: RecipeDraft.Field?

    init(entry: LoggedFood) {
        self.entry = entry
        opened = AlterDraft(entry.helping)
        _draft = State(initialValue: opened)
    }

    var body: some View {
        NavigationStack {
            Form {
                summary(entry.helping.with(draft.changes) ?? entry.helping)
                ingredients
            }
            .flatList()
            .scrollDismissesKeyboard(.interactively)
            .focusToolbar(FocusOrder(draft.rows.filter { !$0.isRemoved }.map { .ingredientQuantity($0.id) }), focus: $focus)
            .detailTitle("Alter")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(role: .confirm) {
                        store.alter(entry.id, to: draft.changes)
                        dismiss()
                    }
                    .disabled(!draft.isValid)
                }
            }
            .sheet(isPresented: $adding) {
                LoggerSheet(start: LoggerStart(), destination: .ingredients(
                    draft.ingredientList, recipe: entry.food.id, update: { draft.setIngredients($0) }
                ))
            }
        }
        .interactiveDismissDisabled(draft != opened)
        .feedback(self)
    }

    private func summary(_ altered: Helping) -> some View {
        ThemedSection {
            HStack(spacing: 12) {
                FoodIcon(food: altered.food, size: 36)
                Text(altered.name).font(AppFont.rowTitle).foregroundStyle(Theme.textPrimary)
                Spacer(minLength: 8)
                MealRatingBadge(title: altered.name, amounts: altered.amounts)
            }
            MacroSummary(amounts: altered.amounts, caption: altered.amountText)
            PlateDayTotals(day: entry.day, plate: altered.amounts, replacing: entry.id)
                .padding(.vertical, 4)
        }
    }

    private var ingredients: some View {
        ThemedSection("Ingredients") {
            ForEach(draft.rows) { row in
                Group {
                    if row.isRemoved {
                        RemovedIngredientRow(row: row)
                            .swipeActions {
                                Button(row.isExtra ? "Add" : "Restore", systemImage: row.isExtra ? "plus" : "arrow.uturn.backward") { draft.restore(row.id) }
                                    .tint(Theme.surfaceRaised)
                            }
                    } else {
                        VStack(alignment: .leading, spacing: 4) {
                            IngredientRow(ingredient: $draft.rows.element(row).ingredient, focus: $focus)
                            if row.isAdded {
                                Text("Added").font(AppFont.rowDetail).foregroundStyle(Theme.ratingGreen)
                                    .padding(.leading, 38)
                            }
                        }
                        .swipeActions {
                            Button("Remove", systemImage: "trash") { draft.remove(row.id) }
                                .tint(Theme.destructive)
                            if !row.isAdded, row.change != nil {
                                Button("Reset", systemImage: "arrow.uturn.backward") { draft.restore(row.id) }
                                    .tint(Theme.surfaceRaised)
                            }
                        }
                    }
                }
                .ingredientListRow()
            }
        } actions: {
            Button("Add") { adding = true }
                .chipButton()
                .underline(false)
                .accessibilityLabel("Add Food")
        }
    }
}

/// An ingredient the owner took out, red and struck through until Restore, or an extra nobody switched on, dimmed: at its
/// usual amount.
private struct RemovedIngredientRow: View {
    let row: AlterDraft.Row

    var body: some View {
        let helping = row.usual ?? row.ingredient.helping
        HStack(spacing: 10) {
            FoodIcon(food: helping.food).opacity(0.5)
            Text(helping.name).lineLimit(1)
            Spacer(minLength: 8)
            Text(helping.amountText).monospacedDigit()
        }
        .font(AppFont.rowTitle)
        .strikethrough(!row.isExtra)
        .foregroundStyle(row.isExtra ? Theme.textSecondary : Theme.ratingRed)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("\(row.isExtra ? "Not included" : "Removed"), \(helping.name)")
        .accessibilityHint("Swipe to \(row.isExtra ? "add" : "restore")")
        .feedback(self)
    }
}
