import Feedback
import SwiftUI

/// Create Recipe and Edit Recipe: MacroFactor's "Build your recipe" and "Preparation" steps (§6.2) in one Form,
/// with the derived nutrition per serving or for the whole recipe as the ingredients change. `onCreate` hears about a
/// new recipe, and `onCreateAndAdd` adds the logger's "Create & Add". Add Ingredient opens the logger itself, where
/// every add is an ingredient at once.
struct RecipeEditor: View {
    private let recipeID: UUID?
    private let onCreate: ((Recipe) -> Void)?
    private let onCreateAndAdd: ((Recipe) -> Void)?
    private let draftKey: String?
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Environment(\.dismiss) private var dismiss
    /// The draft as the editor opened, so a swipe down cannot drop unsaved changes.
    @State private var opened: RecipeDraft
    @State private var draft: RecipeDraft
    @State private var showErrors = false
    @State private var choosingIcon = false
    @State private var ingredientSheet: IngredientSheet?
    @State private var perServing = true
    @State private var showAllNutrients = false
    @FocusState private var focus: RecipeDraft.Field?

    init(recipe: Recipe? = nil, draft: RecipeDraft? = nil, onCreate: ((Recipe) -> Void)? = nil, onCreateAndAdd: ((Recipe) -> Void)? = nil) {
        recipeID = recipe?.id
        self.onCreate = onCreate
        self.onCreateAndAdd = onCreateAndAdd
        let opened = draft ?? recipe.map(RecipeDraft.init) ?? RecipeDraft()
        draftKey = recipe.map { "recipe.\($0.id)" } ?? (opened == RecipeDraft() ? "recipe.new" : nil)
        _opened = State(initialValue: opened)
        _draft = State(initialValue: opened)
    }

    var body: some View {
        let issues = showErrors ? draft.issues : [:]
        let preview = draft.preview
        NavigationStack {
            Form {
                build(issues, preview: preview)
                IngredientSectionsEditor(
                    draft: $draft, focus: $focus, issues: issues,
                    add: { ingredientSheet = .add($0) },
                    swap: { ingredientSheet = .swap($0, $1) },
                    // Groups placing themselves as the editor opens are not the owner's edit, so a swipe down still
                    // closes it.
                    autoGrouped: { if $0 == opened { opened = draft } }
                )
                nutrition(preview)
                if showAllNutrients {
                    NutrientBreakdown(amounts: perServing ? preview.nutrition.nutrients : RecipeMath.total(preview.ingredients))
                }
                preparation(issues)
                steps
                if recipeID != nil {
                    ThemedSection {
                        Button("Delete Recipe", systemImage: "trash", role: .destructive) { delete() }
                            .foregroundStyle(Theme.destructive)
                    }
                }
            }
            .flatList()
            .nutrientTableList()
            .scrollDismissesKeyboard(.interactively)
            .focusToolbar(draft.focusOrder, focus: $focus)
            .detailTitle(recipeID == nil ? "Create Recipe" : "Edit Recipe")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) {
                        DraftStore.clear(draftKey)
                        dismiss()
                    }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(role: .confirm) { save(adding: false) }
                        .disabled(draft.servingCount == nil)
                }
                if onCreateAndAdd != nil {
                    ToolbarItem(placement: .bottomBar) {
                        Button("Create & Add") { save(adding: true) }
                            .disabled(draft.servingCount == nil)
                    }
                }
            }
            .sheet(isPresented: $choosingIcon) { FoodIconPicker(selection: $draft.icon) }
            .sheet(item: $ingredientSheet) { sheet in
                switch sheet {
                case let .add(section):
                    LoggerSheet(start: LoggerStart(), destination: .ingredients(
                        IngredientList(draft.ingredients.map(\.listItem)), recipe: recipeID.map(Recipe.key), update: { draft.setIngredients($0, into: section) }
                    ))
                case let .swap(id, food):
                    IngredientSwap(recipeID: recipeID, swapping: food) { portion in
                        guard let index = draft.ingredients.firstIndex(where: { $0.id == id }) else { return }
                        draft.ingredients[index].replace(with: portion)
                    }
                }
            }
        }
        .interactiveDismissDisabled(draft != opened)
        .persistDraft($draft, key: draftKey, unchanged: opened)
        .feedback(self)
    }

    private func build(_ issues: [RecipeDraft.Field: String], preview: Recipe) -> some View {
        ThemedSection("Recipe", subtitle: preview.servings == 1 ? nil : preview.cookedGrams.map { "\(NutritionFormat.amount($0 / preview.servings)) g per serving" }) {
            HStack(spacing: 12) {
                FoodIcon(icon: draft.icon, name: draft.name, source: .recipe, size: 36).editsIcon { choosingIcon = true }
                TextField("Recipe Name", text: $draft.name)
                    .focused($focus, equals: .name)
                    .accessibilityLabel("Recipe Name")
            }
            FieldIssue(issues[.name])
            LabeledContent("Serving Quantity") {
                HStack(spacing: 12) {
                    TextField("Required", text: $draft.servings)
                        .keyboardType(.decimalPad)
                        .focused($focus, equals: .servings)
                        .multilineTextAlignment(.trailing)
                        .frame(width: 56)
                        .accessibilityLabel("Serving Quantity")
                    Stepper("Serving Quantity", value: servingSteps, in: 1...999).labelsHidden()
                }
            }
            FieldIssue(draft.servingsIssue)
            LabeledContent("Total Weight") {
                HStack(spacing: 4) {
                    TextField(draft.ingredientGrams > 0 ? NutritionFormat.amount(draft.ingredientGrams) : "Weight after cooking", text: $draft.totalWeight)
                        .keyboardType(.decimalPad)
                        .multilineTextAlignment(.trailing)
                        .focused($focus, equals: .totalWeight)
                        .accessibilityLabel("Total Weight in grams")
                    Text("g").foregroundStyle(Theme.textSecondary)
                }
            }
            FieldIssue(issues[.totalWeight])
        }
    }

    private func nutrition(_ preview: Recipe) -> some View {
        let amounts = perServing ? preview.nutrition.nutrients : RecipeMath.total(preview.ingredients)
        return ThemedSection("Nutrition") {
            HStack {
                Picker("Nutrition Per", selection: $perServing) {
                    Text("Serving").tag(true)
                    Text("Recipe").tag(false)
                }
                .pickerStyle(.segmented)
                MealRatingBadge(title: draft.name.isEmpty ? "Your New Recipe" : draft.name, amounts: amounts)
            }
            // The row's separator otherwise starts at the tag, its first text.
            .alignmentGuide(.listRowSeparatorLeading) { $0[.leading] }
            MacroSummary(
                amounts: amounts,
                caption: perServing ? "Per \(servingLabel(preview))" : "For \(NumberText.plain(preview.servings)) servings"
            )
            Toggle("All Nutrients", isOn: $showAllNutrients).tint(Theme.accent)
        }
    }

    private func preparation(_ issues: [RecipeDraft.Field: String]) -> some View {
        ThemedSection("Preparation") {
            minutesField("Preparation Time", text: $draft.prepMinutes, field: .prepMinutes)
            FieldIssue(issues[.prepMinutes])
            minutesField("Cooking Time", text: $draft.cookMinutes, field: .cookMinutes)
            FieldIssue(issues[.cookMinutes])
            PlacePicker(selection: $draft.placeID)
            TextField("Link to the recipe", text: $draft.link)
                .keyboardType(.URL)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .focused($focus, equals: .link)
                .accessibilityLabel("Link")
            FieldIssue(issues[.link])
            VStack(alignment: .trailing, spacing: 4) {
                TextField("Describe the recipe", text: limited($draft.notes, to: RecipeDraft.notesLimit), axis: .vertical)
                    .lineLimit(3...10)
                    .accessibilityLabel("Description")
                Text("\(draft.notes.count)/\(RecipeDraft.notesLimit)").font(AppFont.caption(11)).foregroundStyle(Theme.textTertiary)
            }
        }
    }

    private var steps: some View {
        ThemedSection("Steps") {
            ForEach(Array(draft.steps.enumerated()), id: \.element.id) { index, step in
                VStack(alignment: .leading, spacing: 4) {
                    Text("Step \(index + 1)").font(AppFont.headline(13)).foregroundStyle(Theme.textSecondary)
                    TextField("Describe this step", text: limited($draft.steps.element(step).text, to: RecipeDraft.stepLimit), axis: .vertical)
                        .lineLimit(1...8)
                        .accessibilityLabel("Step \(index + 1)")
                }
            }
            .onDelete { draft.steps.remove(atOffsets: $0) }
            .onMove { draft.steps.move(fromOffsets: $0, toOffset: $1) }
        } actions: {
            Button("Add") { draft.steps.append(RecipeDraft.Step()) }
                .accessibilityLabel("Add Step")
        }
    }

    private func minutesField(_ title: String, text: Binding<String>, field: RecipeDraft.Field) -> some View {
        LabeledContent(title) {
            HStack(spacing: 4) {
                TextField("0", text: text)
                    .keyboardType(.numberPad)
                    .focused($focus, equals: field)
                    .multilineTextAlignment(.trailing)
                    .accessibilityLabel(title)
                Text("min").foregroundStyle(Theme.textSecondary)
            }
        }
    }

    private var servingSteps: Binding<Double> {
        Binding { draft.servingCount ?? 1 } set: { draft.servings = NumberText.text($0) }
    }

    private func limited(_ text: Binding<String>, to limit: Int) -> Binding<String> {
        Binding { text.wrappedValue } set: { text.wrappedValue = String($0.prefix(limit)) }
    }

    private func servingLabel(_ recipe: Recipe) -> String {
        NutritionFormat.serving(FoodPortion(recipe.snapshot).serving, of: recipe.snapshot)
    }

    private func save(adding: Bool) {
        showErrors = true
        guard let valid = draft.valid else { return }
        if let recipeID {
            store.editRecipe(recipeID) { valid.write(into: &$0) }
            if valid.icon != opened.icon {
                var edited = Recipe(name: valid.name)
                edited.id = recipeID
                valid.write(into: &edited)
                store.setIcon(valid.icon, of: edited.snapshot)
            }
        } else {
            let recipe = valid.newRecipe()
            store.saveRecipe(recipe)
            onCreate?(recipe)
            if adding { onCreateAndAdd?(recipe) }
        }
        DraftStore.clear(draftKey)
        dismiss()
    }

    /// No question asked: the toast on the screen underneath puts it back as it was last saved.
    private func delete() {
        if let recipeID { toasts.deleted(opened.name, store.deleteRecipe(recipeID), in: store) }
        DraftStore.clear(draftKey)
        dismiss()
    }
}

extension RecipeDraft {
    /// The fields top to bottom, through each ingredient's quantity; the description and steps take returns, so the
    /// keyboard bar stops before them.
    var focusOrder: FocusOrder<Field> {
        FocusOrder([.name, .servings, .totalWeight] + parts.flatMap { $0.ingredients.map { .ingredientQuantity($0.id) } } + [.prepMinutes, .cookMinutes, .link])
    }
}

/// What the recipe editor's ingredient sheet shows: the logger for a section's Add, or Swap for the ingredient with this id.
private enum IngredientSheet: Identifiable {
    case add(UUID)
    case swap(UUID, FoodSnapshot)

    var id: String {
        switch self {
        case let .add(section): "add-\(section)"
        case let .swap(id, _): id.uuidString
        }
    }
}

/// An ingredient with its quantity typed in place and its measure picked from the food's measures. Switching the
/// measure converts the quantity, so the amount stays the same. The quantity ends the name's first line in a filled
/// pill that reads as editable, and the measure's menu sits under it, right-aligned on the macros line (owner,
/// 2026-11-30), so the pills line up row to row and a long measure ("large - 3" diameter") never squeezes the name.
struct IngredientRow: View {
    @Binding var ingredient: RecipeDraft.Ingredient
    let focus: FocusState<RecipeDraft.Field?>.Binding
    @Environment(\.summaryNutrients) private var columns

    var body: some View {
        let food = ingredient.value.food
        HStack(spacing: 10) {
            FoodIcon(food: food)
            VStack(alignment: .leading, spacing: 2) {
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    Text(food.displayName)
                        .font(AppFont.rowTitle)
                        .foregroundStyle(Theme.textPrimary)
                        .lineLimit(2)
                        .frame(maxWidth: .infinity, alignment: .leading)
                    quantity(food)
                }
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    Text(macroLine: food.amounts(ingredient.value.serving), columns: columns)
                        .font(AppFont.rowDetail)
                        .foregroundStyle(Theme.textSecondary)
                        .lineLimit(1)
                        .fixedSize()
                    Spacer(minLength: 0)
                    measureMenu(food)
                }
            }
        }
        .feedback(self)
    }

    private func quantity(_ food: FoodSnapshot) -> some View {
        TextField("1", text: Binding { ingredient.quantity } set: { ingredient.type($0) })
            .keyboardType(.decimalPad)
            .multilineTextAlignment(.center)
            .monospacedDigit()
            .frame(width: 48)
            .padding(.vertical, 4)
            .padding(.horizontal, 4)
            .background(Theme.surfaceRaised, in: .rect(cornerRadius: 8))
            .focused(focus, equals: .ingredientQuantity(ingredient.id))
            .accessibilityLabel("\(food.name) quantity")
    }

    private func measureMenu(_ food: FoodSnapshot) -> some View {
        Menu {
            Picker("\(food.name) measure", selection: measure) {
                ForEach(food.nutrition.allMeasures, id: \.name) { Text($0.name).tag($0.name) }
            }
        } label: {
            HStack(spacing: 3) {
                Text(ingredient.value.serving.measure.name).lineLimit(1)
                Image(systemName: "chevron.up.chevron.down").imageScale(.small)
            }
            .font(AppFont.rowDetail)
            .foregroundStyle(Theme.textPrimary)
        }
        .accessibilityLabel("\(food.name) measure")
        .accessibilityValue(ingredient.value.serving.measure.name)
    }

    private var measure: Binding<String> {
        Binding { ingredient.value.serving.measure.name } set: { name in
            guard let target = ingredient.value.food.nutrition.allMeasures.first(where: { $0.name == name }) else { return }
            ingredient.switchMeasure(to: target)
        }
    }
}

extension View {
    /// An editable ingredient's list row: no separators and tight insets, in the recipe editor and Alter alike (owner,
    /// 2026-11-30: "Remove separator between rows and reclaim").
    func ingredientListRow() -> some View {
        listRowSeparator(.hidden)
            .listRowInsets(EdgeInsets(top: 5, leading: Theme.margin, bottom: 5, trailing: Theme.margin))
    }
}
