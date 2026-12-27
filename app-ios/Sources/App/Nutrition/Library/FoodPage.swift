import Feedback
import SwiftUI

/// A food's page in the library: the nutrition of one of its first size, what it is made of, a recipe's steps, every
/// nutrient, and its history, flat. Favorite is the toolbar's heart, and Edit and Delete sit in its ⋯ menu, with
/// Prepare, Add to Shopping List, and Duplicate for a recipe.
struct FoodPage: View {
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Environment(\.dismiss) private var dismiss
    @Environment(\.summaryNutrients) private var columns
    @Observe private var stored: Helping?
    /// What a chain sells and is not stored yet, which favoriting or editing it stores.
    private let found: FoundFood?
    @State private var sheet: LibraryEditorSheet?
    /// The favorite this page saved, which a second tap removes.
    @State private var favorite: UUID?
    @State private var preparing = false
    @AppStorage(RecipeNutrientsScope.storageKey) private var nutrientsScope = RecipeNutrientsScope.serving
    @State private var shopping = false

    init(food: String, found: FoundFood? = nil) {
        _stored = Observe(Food.one(food))
        self.found = found
    }

    private var isStored: Bool { stored.map { !$0.food.isArchived } ?? false }

    var body: some View {
        if let helping = isStored ? stored : found?.helping() {
            content(helping).feedback(self)
        } else {
            // Deleting from the editor sheet leaves this page behind; it pops once its food is gone.
            ContentUnavailableView("Food deleted", systemImage: "trash")
                .onAppear { dismiss() }
        }
    }

    /// `helping` is one of its first size, a recipe's one serving.
    private func content(_ helping: Helping) -> some View {
        let food = helping.food
        let isRecipe = food.kind == .recipe
        let whole = isRecipe ? helping.at(helping.version.contents.per) ?? helping : helping
        let hundred = [FoodAmount(100, .g), FoodAmount(100, .mL)].lazy.compactMap { $0 == helping.amount ? nil : helping.at($0) }.first
        return Form {
            ThemedSection {
                HStack(spacing: 12) {
                    FoodIcon(food: food, size: 44)
                    if let brand = food.shownBrand { Text(brand).font(AppFont.body(15)).foregroundStyle(Theme.textSecondary) }
                    Spacer(minLength: 0)
                    if isRecipe { MealRatingBadge(title: food.name, amounts: helping.amounts) }
                }
                MacroSummary(amounts: helping.amounts, caption: "Per \(helping.amountText)")
            }
            if isRecipe || hundred != nil {
                ThemedSection("Details") {
                    if isRecipe { LabeledContent("Makes", value: whole.amountText) }
                    if let hundred {
                        LabeledContent("Per \(hundred.amountText)") { Text(macroLine: hundred.amounts, columns: columns) }
                    }
                    if let prep = food.prepMinutes { LabeledContent("Preparation Time", value: "\(prep) min") }
                    if let cook = food.cookMinutes { LabeledContent("Cooking Time", value: "\(cook) min") }
                    if let link = food.link, let url = URL(string: link) {
                        Link(destination: url) { Label(url.host() ?? link, systemImage: "link") }
                    }
                    if !food.notes.isEmpty { Text(food.notes).font(AppFont.body(15)) }
                }
            }
            IngredientsSection(whole)
            if let ingredients = helping.version.ingredients {
                ThemedSection("Ingredients") {
                    Text(ingredients).font(AppFont.body(15)).foregroundStyle(Theme.textSecondary).textSelection(.enabled)
                }
            }
            if !food.steps.isEmpty {
                StepsSection(steps: food.steps)
            }
            NutrientBreakdown(amounts: !isRecipe || nutrientsScope == .serving ? helping.amounts : whole.amounts) {
                if isRecipe { RecipeNutrientsScopePicker(scope: $nutrientsScope) }
            }
            FoodHistoryRow(food: food.id)
        }
        .flatList()
        .nutrientTableList()
        .listSectionSpacing(.compact)
        .contentMargins(.top, 0, for: .scrollContent)
        .detailTitle(food.name)
        .toolbar { toolbar(helping) }
        .sheet(item: $sheet) { $0.editor }
        .navigationDestination(isPresented: $preparing) { RecipePrepareView(recipe: helping) }
        .sheet(isPresented: $shopping) { AddToShoppingListSheet(recipe: whole) }
        .sensoryFeedback(.success, trigger: favorite) { _, new in new != nil }
    }

    @ToolbarContentBuilder
    private func toolbar(_ helping: Helping) -> some ToolbarContent {
        let isRecipe = helping.food.kind == .recipe
        ToolbarItemGroup(placement: .primaryAction) {
            Button(favorite != nil ? "Remove Favorite" : "Favorite", systemImage: favorite != nil ? "heart.fill" : "heart") {
                if let favorite {
                    store.deleteFavorite(favorite)
                    self.favorite = nil
                } else {
                    let id = UUID()
                    store.addFavorite(helping.portion, keeping: isStored ? nil : found, id: id)
                    favorite = id
                }
            }
            .foregroundStyle(favorite != nil ? Theme.favorite : Theme.textPrimary)
            Menu(isRecipe ? "Recipe Options" : "Food Options", systemImage: "ellipsis") {
                if isRecipe {
                    Button("Prepare", systemImage: "frying.pan") { preparing = true }
                    if !helping.version.contents.components.isEmpty {
                        Button("Add to Shopping List", systemImage: "cart.badge.plus") { shopping = true }
                    }
                }
                Button("Edit", systemImage: "pencil") { sheet = LibraryEditorSheet(.edit(helping, found: isStored ? nil : found)) }
                if isRecipe {
                    Button("Duplicate", systemImage: "plus.square.on.square") { sheet = LibraryEditorSheet(LibraryEditorSheet.duplicate(helping)) }
                }
                if isStored { Button("Delete", systemImage: "trash", role: .destructive) { delete(helping) } }
            }
        }
    }

    /// No question asked: the toast's Undo puts it back. Days it was logged on keep it either way.
    private func delete(_ helping: Helping) {
        toasts.deleted(helping.food.name, store.archive(helping.food.id), in: store)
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
