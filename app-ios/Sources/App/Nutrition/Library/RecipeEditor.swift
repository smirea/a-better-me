import Feedback
import SwiftUI

/// Create Recipe and Edit Recipe: MacroFactor's "Build your recipe" and "Preparation" steps (§6.2) in one Form,
/// with the derived nutrition per serving or for the whole recipe as the ingredients change. `onSave` hears about the
/// recipe as stored, and `onCreateAndAdd` adds the logger's "Create & Add". Add Ingredient opens the logger itself, where
/// every add is an ingredient at once.
struct RecipeEditor: View {
    private let editing: Helping?
    private let onSave: ((FoundFood) -> Void)?
    private let onCreateAndAdd: ((LoggerPick) -> Void)?
    private let draftKey: String?
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Environment(\.dismiss) private var dismiss
    /// The draft as the editor opened, so a swipe down cannot drop unsaved changes.
    @State private var opened: RecipeDraft
    @State private var draft: RecipeDraft
    @State private var saving: FoodSave?
    @State private var showErrors = false
    @State private var choosingIcon = false
    @State private var ingredientSheet: IngredientSheet?
    @State private var perServing = true
    @State private var showAllNutrients = false
    @FocusState private var focus: RecipeDraft.Field?

    init(recipe: Helping? = nil, draft: RecipeDraft? = nil, onSave: ((FoundFood) -> Void)? = nil, onCreateAndAdd: ((LoggerPick) -> Void)? = nil) {
        editing = recipe
        self.onSave = onSave
        self.onCreateAndAdd = onCreateAndAdd
        let opened = draft ?? recipe.map(RecipeDraft.init) ?? RecipeDraft()
        draftKey = recipe.map { "recipe.\($0.version.id)" } ?? (opened == RecipeDraft() ? "recipe.new" : nil)
        _opened = State(initialValue: opened)
        _draft = State(initialValue: opened)
    }

    var body: some View {
        let issues = showErrors ? draft.issues : [:]
        let serving = draft.preview
        let preview = perServing ? serving : serving?.at(FoodAmount(servings: draft.servingCount ?? 1))
        NavigationStack {
            Form {
                if let editing, editing.isPast { PastVersionSection(editing) }
                build(issues, gramsPerServing: serving?.grams)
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
                    NutrientBreakdown(amounts: preview?.amounts ?? [:])
                }
                preparation(issues)
                steps
                if let editing, !editing.isPast {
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
            .detailTitle(editing == nil ? "Create Recipe" : "Edit Recipe")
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
            .sheet(item: $ingredientSheet) {
                IngredientSheetView(sheet: $0, ingredients: $draft.ingredients, inside: editing?.food.id) { list, section in draft.setIngredients(list, into: section) }
            }
        }
        .interactiveDismissDisabled(draft != opened)
        .savesFood($saving, saved: finish)
        .persistDraft($draft, key: draftKey, unchanged: opened)
        .feedback(self)
    }

    private func build(_ issues: [RecipeDraft.Field: String], gramsPerServing: Double?) -> some View {
        ThemedSection("Recipe", subtitle: draft.servingCount == 1 ? nil : gramsPerServing.map { "\(AmountText.text($0, SizeUnit.g.rawValue)) per serving" }) {
            HStack(spacing: 12) {
                FoodIcon(icon: draft.icon, name: draft.name, kind: .recipe, size: 36).editsIcon { choosingIcon = true }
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
                    TextField(draft.ingredientGrams.flatMap { $0 > 0 ? AmountText.number($0) : nil } ?? "Weight after cooking", text: $draft.totalWeight)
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

    private func nutrition(_ preview: Helping?) -> some View {
        let amounts = preview?.amounts ?? [:]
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
                caption: preview.map { perServing ? "Per \($0.amountText)" : "For \($0.amountText)" }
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

    private func save(adding: Bool) {
        showErrors = true
        guard let valid = draft.valid else { return }
        if let editing {
            saving = FoodSave(edit: valid.edit(of: editing.food.id, version: editing.isPast ? editing.version.id : nil))
        } else {
            Task {
                do {
                    let recipe = try await store.create(valid.newFood()).value
                    if adding, let pick = try await store.pick(recipe.food.id) { onCreateAndAdd?(pick) }
                    finish(recipe)
                } catch {
                    LocalStore.log.error("Creating a recipe failed: \(String(describing: error))")
                    toasts.show("Couldn't save it")
                }
            }
        }
    }

    private func finish(_ recipe: FoundFood) {
        onSave?(recipe)
        DraftStore.clear(draftKey)
        dismiss()
    }

    /// No question asked: the toast on the screen underneath puts it back as it was last saved.
    private func delete() {
        if let editing { toasts.deleted(opened.name, store.archive(editing.food.id), in: store) }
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

/// What an editor's ingredient sheet shows: the logger for a section's Add, or Swap for the ingredient with this id.
enum IngredientSheet: Identifiable {
    case add(UUID)
    case swap(String, Food)

    var id: String {
        switch self {
        case let .add(section): "add-\(section)"
        case let .swap(id, _): id
        }
    }
}

/// The recipe editor's sheet for its ingredients, and the food editor's for its parts. `inside` is the food being edited,
/// which can't hold itself.
struct IngredientSheetView: View {
    let sheet: IngredientSheet
    @Binding var ingredients: [RecipeDraft.Ingredient]
    let inside: String?
    let update: (IngredientList, UUID) -> Void

    var body: some View {
        switch sheet {
        case let .add(section):
            LoggerSheet(start: LoggerStart(), destination: .ingredients(
                IngredientList(ingredients.map(\.listItem)), recipe: inside, update: { update($0, section) }
            ))
        case let .swap(id, food):
            IngredientSwap(recipeID: inside, swapping: food) { picked in
                guard let index = ingredients.firstIndex(where: { $0.id == id }) else { return }
                ingredients[index].replace(with: picked)
            }
        }
    }
}

/// An ingredient with its quantity typed in place and its unit picked from the food's. The quantity ends the name's
/// first line in a filled pill that reads as editable, and the unit's menu sits under it, right-aligned on the macros
/// line (owner, 2026-11-30), so the pills line up row to row and a long unit ("large - 3" diameter") never squeezes the
/// name.
struct IngredientRow<Field: Hashable>: View {
    @Binding var ingredient: RecipeDraft.Ingredient
    let focus: FocusState<Field?>.Binding
    let field: Field
    /// Marks one that can be left out, where the others can't. An extra, which is only in it when asked for, always is.
    var marksOptional = false
    @Environment(\.summaryNutrients) private var columns

    var body: some View {
        let helping = ingredient.helping
        HStack(spacing: 10) {
            FoodIcon(food: helping.food)
            VStack(alignment: .leading, spacing: 2) {
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    Text(helping.fullName)
                        .font(AppFont.rowTitle)
                        .foregroundStyle(Theme.textPrimary)
                        .lineLimit(2)
                        .frame(maxWidth: .infinity, alignment: .leading)
                    quantity(helping.food)
                }
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    Text(macroLine: helping.amounts, columns: columns)
                        .font(AppFont.rowDetail)
                        .foregroundStyle(Theme.textSecondary)
                        .lineLimit(1)
                        .fixedSize()
                    if let mark = ingredient.optional == .extra ? "extra" : marksOptional && ingredient.optional != nil ? "optional" : nil {
                        Text(mark).font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary).lineLimit(1).minimumScaleFactor(0.6)
                    }
                    Spacer(minLength: 0)
                    unitMenu(helping)
                }
            }
        }
        .feedback(self)
    }

    private func quantity(_ food: Food) -> some View {
        TextField("1", text: Binding { ingredient.quantity } set: { ingredient.type($0) })
            .keyboardType(.decimalPad)
            .quantityPill(width: 48)
            .focused(focus, equals: field)
            .accessibilityLabel("\(food.name) quantity")
    }

    private func unitMenu(_ helping: Helping) -> some View {
        Menu {
            Picker("\(helping.food.name) unit", selection: Binding { helping.amount.unit } set: { ingredient.switchUnit(to: $0) }) {
                ForEach(helping.units().all) { Text($0.name).tag($0.id) }
            }
        } label: {
            HStack(spacing: 3) {
                Text(helping.unitName).lineLimit(1)
                Image(systemName: "chevron.up.chevron.down").imageScale(.small)
            }
            .font(AppFont.rowDetail)
            .foregroundStyle(Theme.textPrimary)
        }
        .accessibilityLabel("\(helping.food.name) unit")
        .accessibilityValue(helping.unitName)
    }
}

extension IngredientRow where Field == RecipeDraft.Field {
    init(ingredient: Binding<RecipeDraft.Ingredient>, focus: FocusState<RecipeDraft.Field?>.Binding, marksOptional: Bool = false) {
        self.init(ingredient: ingredient, focus: focus, field: .ingredientQuantity(ingredient.wrappedValue.id), marksOptional: marksOptional)
    }
}

extension View {
    /// A number typed in a list row: the filled pill reads as editable.
    func quantityPill(width: CGFloat) -> some View {
        multilineTextAlignment(.center)
            .monospacedDigit()
            .frame(width: width)
            .padding(.vertical, 4)
            .padding(.horizontal, 4)
            .background(Theme.surfaceRaised, in: .rect(cornerRadius: 8))
    }

    /// What an ingredient's row does, by swipe and in its menu, in the recipe editor and for a food's parts. `optional`
    /// switches whether it can be left out.
    func ingredientActions(optional: Binding<Bool>? = nil, swap: @escaping () -> Void, delete: @escaping () -> Void) -> some View {
        swipeActions {
            Button("Delete", systemImage: "trash", action: delete).tint(Theme.destructive)
            Button("Swap", systemImage: "arrow.left.arrow.right", action: swap).tint(Theme.surfaceRaised)
        }
        .contextMenu {
            Button("Swap", systemImage: "arrow.left.arrow.right", action: swap)
            if let optional { Toggle("Optional", isOn: optional) }
            Button("Delete", systemImage: "trash", role: .destructive, action: delete)
        }
    }

    /// An editable ingredient's list row: no separators and tight insets, in the recipe editor and Alter alike (owner,
    /// 2026-11-30: "Remove separator between rows and reclaim").
    func ingredientListRow() -> some View {
        listRowSeparator(.hidden)
            .listRowInsets(EdgeInsets(top: 5, leading: Theme.margin, bottom: 5, trailing: Theme.margin))
    }
}
