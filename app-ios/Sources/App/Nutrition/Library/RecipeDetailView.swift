import Feedback
import SwiftUI

/// A recipe's page in the library: per-serving nutrition, the ingredients, and the steps, flat. Favorite is the toolbar's
/// heart, and Prepare, Add to Shopping List, Edit, Duplicate, and Delete sit in its Recipe Options menu.
struct RecipeDetailView: View {
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Environment(\.dismiss) private var dismiss
    @Environment(\.summaryNutrients) private var columns
    @Observe private var recipe: Helping?
    @State private var sheet: LibraryEditorSheet?
    /// The favorite this page saved, which a second tap removes.
    @State private var favorite: UUID?
    @State private var preparing = false
    @AppStorage(RecipeNutrientsScope.storageKey) private var nutrientsScope = RecipeNutrientsScope.serving
    @State private var shopping = false

    init(recipeID: String) {
        _recipe = Observe(Food.one(recipeID))
    }

    var body: some View {
        if let recipe, !recipe.food.isArchived {
            content(recipe).feedback(self)
        } else {
            // Deleting from the editor sheet leaves this page behind; it pops once its recipe is gone.
            ContentUnavailableView("Recipe deleted", systemImage: "trash")
                .onAppear { dismiss() }
        }
    }

    /// `recipe` is one serving of it.
    private func content(_ recipe: Helping) -> some View {
        let food = recipe.food
        let whole = recipe.at(recipe.version.contents.per) ?? recipe
        return Form {
            ThemedSection {
                HStack(spacing: 12) {
                    FoodIcon(food: food, size: 44)
                    Spacer(minLength: 0)
                    MealRatingBadge(title: food.name, amounts: recipe.amounts)
                }
                MacroSummary(amounts: recipe.amounts, caption: "Per \(recipe.amountText)")
            }
            ThemedSection("Details") {
                LabeledContent("Makes", value: whole.amountText)
                if let hundred = recipe.at(FoodAmount(100, .g)) {
                    LabeledContent("Per 100 g") { Text(macroLine: hundred.amounts, columns: columns) }
                }
                if let prep = food.prepMinutes { LabeledContent("Preparation Time", value: "\(prep) min") }
                if let cook = food.cookMinutes { LabeledContent("Cooking Time", value: "\(cook) min") }
                if let link = food.link, let url = URL(string: link) {
                    Link(destination: url) { Label(url.host() ?? link, systemImage: "link") }
                }
                if !food.notes.isEmpty { Text(food.notes).font(AppFont.body(15)) }
            }
            IngredientsSection(whole)
            if !food.steps.isEmpty {
                StepsSection(steps: food.steps)
            }
            NutrientBreakdown(amounts: nutrientsScope == .serving ? recipe.amounts : whole.amounts) {
                RecipeNutrientsScopePicker(scope: $nutrientsScope)
            }
        }
        .flatList()
        .nutrientTableList()
        .listSectionSpacing(.compact)
        .contentMargins(.top, 0, for: .scrollContent)
        .detailTitle(food.name)
        .toolbar { toolbar(recipe) }
        .sheet(item: $sheet) { $0.editor }
        .navigationDestination(isPresented: $preparing) { RecipePrepareView(recipe: recipe) }
        .sheet(isPresented: $shopping) { AddToShoppingListSheet(recipe: whole) }
        .sensoryFeedback(.success, trigger: favorite) { _, new in new != nil }
    }

    @ToolbarContentBuilder
    private func toolbar(_ recipe: Helping) -> some ToolbarContent {
        ToolbarItemGroup(placement: .primaryAction) {
            Button(favorite != nil ? "Remove Favorite" : "Favorite", systemImage: favorite != nil ? "heart.fill" : "heart") {
                if let favorite {
                    store.deleteFavorite(favorite)
                    self.favorite = nil
                } else {
                    let id = UUID()
                    store.addFavorite(recipe.portion, id: id)
                    favorite = id
                }
            }
            .foregroundStyle(favorite != nil ? Theme.favorite : Theme.textPrimary)
            Menu("Recipe Options", systemImage: "ellipsis") {
                Button("Prepare", systemImage: "frying.pan") { preparing = true }
                if !recipe.version.contents.components.isEmpty {
                    Button("Add to Shopping List", systemImage: "cart.badge.plus") { shopping = true }
                }
                Button("Edit", systemImage: "pencil") { sheet = LibraryEditorSheet(.edit(recipe)) }
                Button("Duplicate", systemImage: "plus.square.on.square") {
                    sheet = LibraryEditorSheet(.newRecipe(RecipeDraft(recipe).duplicate()))
                }
                Button("Delete", systemImage: "trash", role: .destructive) { delete(recipe) }
            }
        }
    }

    /// No question asked: the toast's Undo puts it back. Days it was logged on keep it either way.
    private func delete(_ recipe: Helping) {
        toasts.deleted(recipe.food.name, store.archive(recipe.food.id), in: store)
        dismiss()
    }
}

private struct StepsSection: View {
    let steps: [String]

    var body: some View {
        ThemedSection("Steps") {
            ForEach(Array(steps.enumerated()), id: \.offset) { index, step in
                HStack(alignment: .firstTextBaseline, spacing: 12) {
                    Text("\(index + 1)").font(AppFont.headline(15)).foregroundStyle(Theme.textSecondary)
                    Text(step).font(AppFont.body(15))
                }
            }
        }
    }
}

/// Prepare: MacroFactor's cooking view. The recipe summary per serving, then the ingredients scaled to the servings
/// being cooked, the numbered steps, and the nutrients per serving or for everything being cooked.
struct RecipePrepareView: View {
    let recipe: Helping
    @State private var servings: Double
    @AppStorage(RecipeNutrientsScope.storageKey) private var nutrientsScope = RecipeNutrientsScope.serving
    @State private var shopping = false

    init(recipe: Helping) {
        self.recipe = recipe
        _servings = State(initialValue: recipe.version.contents.per.quantity)
    }

    var body: some View {
        let food = recipe.food
        let cooking = recipe.at(FoodAmount(servings: servings)) ?? recipe
        let serving = recipe.at(FoodAmount(servings: 1)) ?? recipe
        Form {
            ThemedSection {
                MacroSummary(amounts: serving.amounts, caption: "Per \(serving.amountText)")
            }
            IngredientsSection(cooking, checkable: true) {
                Stepper(value: $servings, in: 0.5...100, step: 0.5) {
                    Text(cooking.amountText).font(AppFont.rowTitle)
                }
                .accessibilityValue(cooking.amountText)
            }
            if !food.steps.isEmpty {
                StepsSection(steps: food.steps)
            }
            NutrientBreakdown(amounts: nutrientsScope == .serving ? serving.amounts : cooking.amounts) {
                RecipeNutrientsScopePicker(scope: $nutrientsScope)
            }
        }
        .flatList()
        .nutrientTableList()
        .listSectionSpacing(.compact)
        .contentMargins(.top, 0, for: .scrollContent)
        .detailTitle(food.name)
        .toolbar {
            if !recipe.version.contents.components.isEmpty {
                ToolbarItem(placement: .primaryAction) {
                    Button("Add to Shopping List", systemImage: "cart.badge.plus") { shopping = true }
                }
            }
        }
        .sheet(isPresented: $shopping) { AddToShoppingListSheet(recipe: cooking) }
        .feedback(self)
    }
}
