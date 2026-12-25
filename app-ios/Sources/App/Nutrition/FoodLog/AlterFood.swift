import Feedback
import SwiftUI

/// Alter: a food with what this portion of it is made of out on the table, to change, leave out, swap, or add to. The top
/// holds its name and macros as altered, and the day's bars with it counted in, as the logger's banner counts a plate.
/// Done hands the portion back with the changes on it; the food itself is never edited. It opens on a logged entry from
/// its tile and its editor, and on a food about to be logged from its page.
struct AlterFood: View {
    private enum Opened: Identifiable {
        case add
        case swap(String, Food)

        var id: String { if case let .swap(id, _) = self { id } else { "add" } }
    }

    let helping: Helping
    /// The day it counts on; nil for a recipe's ingredient, which counts on none.
    let day: CalendarDay?
    /// The entry it is, which the day's bars leave out.
    let entry: UUID?
    let save: (Helping) -> Void

    @Environment(\.dismiss) private var dismiss
    private let opened: AlterDraft
    @State private var draft: AlterDraft
    @State private var picker: Opened?
    @FocusState private var focus: RecipeDraft.Field?

    init(_ helping: Helping, day: CalendarDay?, replacing entry: UUID?, save: @escaping (Helping) -> Void) {
        self.helping = helping
        self.day = day
        self.entry = entry
        self.save = save
        opened = AlterDraft(helping)
        _draft = State(initialValue: opened)
    }

    var body: some View {
        NavigationStack {
            Form {
                summary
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
                        save(draft.altered)
                        dismiss()
                    }
                    .disabled(!draft.isValid)
                }
            }
            .sheet(item: $picker) { picker in
                switch picker {
                case .add:
                    LoggerSheet(start: LoggerStart(), destination: .ingredients(
                        draft.ingredientList, recipe: helping.food.id, update: { draft.setIngredients($0) }
                    ))
                case let .swap(id, food):
                    IngredientSwap(recipeID: helping.food.id, swapping: food) { draft.swap(id, for: $0) }
                }
            }
        }
        .interactiveDismissDisabled(draft != opened)
        // A food made of nothing has only something to add to it.
        .onAppear { if opened.rows.isEmpty { picker = .add } }
        .feedback(self)
    }

    private var summary: some View {
        let altered = draft.altered
        return ThemedSection {
            HStack(spacing: 12) {
                FoodIcon(food: altered.food, size: 36)
                Text(altered.name).font(AppFont.rowTitle).foregroundStyle(Theme.textPrimary)
                Spacer(minLength: 8)
                MealRatingBadge(title: altered.name, amounts: altered.amounts)
            }
            MacroSummary(amounts: altered.amounts, caption: draft.problem ?? altered.amountText)
            PlateDayTotals(day: day ?? .today, plate: altered.amounts, replacing: entry, plateOnly: day == nil)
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
                            } else if let swapped = row.swapped {
                                Text("Instead of \(swapped.shortLabel)").font(AppFont.rowDetail).foregroundStyle(Theme.ratingYellow)
                                    .padding(.leading, 38)
                            }
                        }
                        .swipeActions {
                            Button("Remove", systemImage: "trash") { draft.remove(row.id) }
                                .tint(Theme.destructive)
                            Button("Swap", systemImage: "arrow.left.arrow.right") { picker = .swap(row.id, row.ingredient.helping.food) }
                                .tint(Theme.surfaceRaised)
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
            Button("Add") { picker = .add }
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
