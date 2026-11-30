import Feedback
import SwiftUI

/// The food detail (`log-03-food-detail.jpg`): a card with the icon, the name, Favorite, the serving's calories and
/// macros with each macro's share of calories, the icon a tap re-icons, then the impact on the day's targets, every nutrient the
/// food reports, and the quantity keypad pinned under them. A recipe adds Prepare, Edit, and Duplicate, as the
/// library's recipe page does, and its ingredients at the typed amount above the nutrients. The owner's own food adds Edit,
/// which opens Edit Food, and a food with a printed ingredients statement shows it above the nutrients. A food of the meal opens here too, with Update and Remove. The logger's banner stays above it with its Back button, so the
/// detail has no navigation bar of its own; a Ramble row's detail, which has no banner, keeps the system one. Prepare
/// pushes onto the logger's stack, so the banner's Back pops it too.
struct FoodDetailView: View {
    let session: LoggerSession
    /// The logged entry or ingredient being edited, nil for a food not yet added.
    let editing: UUID?
    let pick: LoggerPick
    let prepare: (Recipe) -> Void
    /// A Ramble row: Update hands the serving back instead of logging.
    var ramble: RambleEdit?
    @Environment(\.dismiss) private var dismiss
    @Observe(AppSettings.current) private var settings
    @State private var measure: Measure
    @State private var quantity: QuantityText
    /// The favorite this sheet saved, which a second tap on the heart removes.
    @State private var favorite: UUID?
    /// The pick's food, until the owner edits the recipe it is from here.
    @State private var food: FoodSnapshot
    /// The recipe the pick is from, as it is now; nil for any other food, or once deleted.
    @Observe private var recipe: Recipe?
    /// The stored food the pick is, as it is now: its ingredients, and Edit for the owner's own.
    @Observe private var stored: Food?
    @State private var editingFood: Food?
    @State private var recipeSheet: LibraryEditorSheet?
    @State private var choosingIcon = false

    init(session: LoggerSession, editing: UUID?, pick: LoggerPick, prepare: @escaping (Recipe) -> Void, ramble: RambleEdit? = nil) {
        self.session = session
        self.editing = editing
        self.pick = pick
        self.prepare = prepare
        self.ramble = ramble
        _measure = State(initialValue: pick.portion.serving.measure)
        _quantity = State(initialValue: QuantityText(pick.portion.serving.quantity))
        _food = State(initialValue: pick.portion.food)
        // Observed for an altered recipe too, whose lines fall under its sections; its actions stay off
        // (`actionsRecipe`), since the recipe as stored is the one it was not eaten as.
        let recipeID = pick.portion.food.source == .recipe ? pick.portion.food.foodID.flatMap(UUID.init(uuidString:)) : nil
        _recipe = Observe(recipeID.map(Recipe.one) ?? DatabaseQuery(nil) { _ in nil })
        let foodID = [.custom, .usda, .openFoodFacts].contains(pick.portion.food.source) ? pick.portion.food.foodID : nil
        _stored = Observe(foodID.map(Food.one) ?? DatabaseQuery(nil) { _ in nil })
    }

    /// The owner's food the pick is, which Edit opens. USDA and Open Food Facts foods are corrected with Update instead.
    private var ownFood: Food? { stored?.source == .custom ? stored : nil }

    private var ingredients: String? { (stored ?? pick.uncached)?.ingredients }

    private var serving: Serving { Serving(measure: measure, quantity: quantity.value ?? 0) }
    private var portion: FoodPortion { FoodPortion(food, serving: serving) }
    private var amounts: NutrientAmounts { portion.amounts }

    var body: some View {
        let amounts = self.amounts
        List {
            ThemedSection {
                header
            }
            if !session.addsIngredients {
                let day = ramble?.day ?? session.time.day
                ImpactGauges(amounts: amounts, day: day, adding: ramble?.others ?? [:], excluding: editing).id(day)
            }
            if let alterations = pick.alterations {
                IngredientsSection(alterations.map { $0.scaled(by: serving.servings) }, of: recipe)
            } else if let recipe {
                IngredientsSection(FoodLog.ingredients(serving, of: recipe), sections: recipe.sections)
            }
            if let ingredients {
                ThemedSection("Ingredients") {
                    Text(ingredients).font(AppFont.body(15)).foregroundStyle(Theme.textSecondary).textSelection(.enabled)
                }
            }
            NutrientList(title: "Nutrients", amounts: amounts) { nutrient in
                LabeledContent(nutrient.name, value: NutritionFormat.amount(amounts.amount(of: nutrient.id) ?? 0, nutrient.unit))
            }
        }
        .flatList()
        .nutrientTableList()
        .contentMargins(.top, ramble == nil ? 8 : 0, for: .scrollContent)
        .contentMargins(.bottom, 12, for: .scrollContent)
        .toolbar(ramble == nil ? .hidden : .automatic, for: .navigationBar)
        .safeAreaInset(edge: .bottom, spacing: 0) {
            QuantityKeypad(
                quantity: $quantity, measure: measure,
                detail: ServingChoices.detail(serving, food.nutrition),
                choices: ServingChoices(food.nutrition, favorites: settings.nutrition.favoriteMeasures, current: measure),
                confirmTitle: editing == nil && ramble == nil ? "Add" : "Update",
                choose: { measure = $0 }, confirm: confirm
            )
        }
        .onAppear(perform: preview)
        .onChange(of: portion, preview)
        .onDisappear { session.pending = nil }
        .sheet(item: $recipeSheet) { $0.editor }
        .sheet(item: $editingFood) { FoodEditor(food: $0, onSave: foodEdited) }
        .sheet(isPresented: $choosingIcon) {
            FoodIconPicker(selection: Binding(get: { food.icon }, set: setIcon))
        }
        .feedback(self)
    }

    /// The edited food at the same unit, whose grams per serving may have changed. A logged food keeps the snapshot it
    /// took, as an edit never reaches the log.
    private func foodEdited(_ saved: Food) {
        guard editing == nil else { return }
        food = saved.snapshot
        measure = saved.nutrition.allMeasures.first { $0.name == measure.name } ?? saved.nutrition.measures[0]
    }

    /// The recipe whose Prepare, Edit, and Duplicate the detail offers: none for an altered one.
    private var actionsRecipe: Recipe? { pick.alterations == nil ? recipe : nil }

    /// The same unit of the edited recipe, whose grams per serving may have changed, at the typed quantity.
    private func recipeEdited(_ snapshot: FoodSnapshot) {
        guard editing == nil else { return }
        food = snapshot
        measure = snapshot.nutrition.allMeasures.first { $0.name == measure.name } ?? snapshot.nutrition.measures[0]
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 12) {
                if food.source == .quickAdd {
                    FoodIcon(food: food, size: 36)
                } else {
                    FoodIcon(food: food, size: 36).editsIcon { choosingIcon = true }
                }
                VStack(alignment: .leading, spacing: 2) {
                    Text(food.name).font(AppFont.headline(18)).fixedSize(horizontal: false, vertical: true)
                    if let brand = food.brand, !brand.isEmpty {
                        Text(brand).font(AppFont.caption()).foregroundStyle(Theme.textSecondary).lineLimit(1)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityAddTraits(.isHeader)
                if food.source == .recipe {
                    MealRatingBadge(title: food.name, amounts: amounts)
                }
                RoundIconButton(
                    favorite != nil ? "Saved" : "Favorite", systemImage: favorite != nil ? "heart.fill" : "heart",
                    size: .small, tint: favorite != nil ? Theme.favorite : nil
                ) {
                    if let favorite {
                        self.favorite = nil
                        Task { await session.unfavorite(favorite) }
                    } else {
                        let id = UUID()
                        favorite = id
                        Task { await session.favorite(portion, alterations: pick.alterations, id: id, uncached: pick.uncached) }
                    }
                }
                .disabled(serving.quantity <= 0 && favorite == nil)
                .sensoryFeedback(.success, trigger: favorite) { _, new in new != nil }
            }
            MacroHeader(amounts: amounts)
            if actionsRecipe != nil || ownFood != nil || editing != nil {
                FlowLayout {
                    if let ownFood {
                        Button("Edit", systemImage: "pencil") { editingFood = ownFood }
                    }
                    if let recipe = actionsRecipe {
                        RecipeActions(recipe: recipe, session: session, prepare: prepare, present: { recipeSheet = $0 }, edited: recipeEdited)
                    }
                    if let editing {
                        Button("Remove", systemImage: "trash") {
                            session.remove(editing, named: food.displayName)
                            dismiss()
                        }
                    }
                }
                .chipButton()
                .controlSize(.small)
            }
        }
        .padding(.vertical, 4)
    }

    private func setIcon(_ icon: String?) {
        food.icon = icon
        Task { await session.setIcon(icon, of: food, uncached: pick.uncached) }
    }

    private func confirm() {
        add()
        dismiss()
    }

    /// A food not yet added shows in the banner as if it were.
    private func preview() {
        if editing == nil, ramble == nil { session.pending = portion }
    }

    private func add() {
        session.pending = nil
        if let ramble {
            _ = ramble.update(serving)
        } else if let editing {
            session.setServing(serving, of: editing)
        } else {
            session.add(LoggerPick(portion, uncached: pick.uncached, alterations: pick.alterations))
        }
    }
}

struct RambleEdit {
    /// False when the row's food changed since the detail opened, so the edit was dropped.
    let update: (Serving) -> Bool
    /// The row's day, and what the ramble's other rows log there, for the impact gauges.
    let day: CalendarDay
    let others: NutrientAmounts
}

/// A recipe's Prepare, Edit, and Duplicate in the logger. Duplicate offers Create & Add, which logs it, and an edit
/// hands the detail the recipe's new snapshot. The detail presents what they open, outside its list.
private struct RecipeActions: View {
    let recipe: Recipe
    let session: LoggerSession
    let prepare: (Recipe) -> Void
    let present: (LibraryEditorSheet) -> Void
    let edited: (FoodSnapshot) -> Void

    var body: some View {
        Button("Prepare", systemImage: "frying.pan") { prepare(recipe) }
        Button("Edit", systemImage: "pencil") { present(LibraryEditorSheet(.editRecipe(recipe))) }
            .onChange(of: recipe.updatedAt) { edited(recipe.snapshot) }
        Button("Duplicate", systemImage: "plus.square.on.square") {
            present(LibraryEditorSheet(.newRecipe(RecipeDraft(recipe).duplicate()), add: { session.add(LoggerPick($0)) }))
        }
    }
}

/// MacroFactor's quantity keypad: the quantity and its unit, the unit chips, and keys for digits, a point, a fraction
/// slash, and the space of a mixed number, beside the hide key and Add. The system keyboard has no "/" or " 1/2". The
/// hide key folds it into a glass button with the quantity, which brings it back, so the nutrients under it can be read.
struct QuantityKeypad: View {
    @Binding var quantity: QuantityText
    let measure: Measure
    let detail: String
    let choices: ServingChoices
    let confirmTitle: String
    let choose: (Measure) -> Void
    let confirm: () -> Void
    @State private var hidden = false

    private static let keyHeight: CGFloat = 46

    var body: some View {
        Group {
            if hidden {
                Button { withAnimation(.snappy) { hidden = false } } label: {
                    Label("\(quantity.text.isEmpty ? "0" : quantity.text) \(measure.name)", systemImage: "keyboard")
                        .font(AppFont.headline(16))
                        .monospacedDigit()
                }
                .buttonStyle(.glass)
                .buttonBorderShape(.capsule)
                .controlSize(.large)
                .accessibilityLabel("Show keypad, \(quantity.text) \(measure.name)")
                .frame(maxWidth: .infinity, alignment: .trailing)
                .padding(.horizontal, Theme.margin)
                .padding(.bottom, 8)
                .transition(.scale(0.6, anchor: .bottomTrailing).combined(with: .opacity))
            } else {
                pad.transition(.move(edge: .bottom))
            }
        }
        .feedback(self)
    }

    private var pad: some View {
        VStack(spacing: 10) {
            HStack {
                Text(quantity.text.isEmpty ? " " : quantity.text)
                    .font(AppFont.number(20))
                    .foregroundStyle(quantity.value == nil ? Theme.textSecondary : Theme.textPrimary)
                    .accessibilityLabel("Quantity")
                    .accessibilityValue(quantity.text)
                Spacer()
                Text(detail).font(AppFont.caption()).foregroundStyle(Theme.textSecondary).lineLimit(1)
            }
            .padding(.horizontal, 14)
            .frame(height: 44)
            .background(Theme.surfaceRaised, in: RoundedRectangle(cornerRadius: Theme.smallCornerRadius))
            .overlay { RoundedRectangle(cornerRadius: Theme.smallCornerRadius).strokeBorder(Theme.textSecondary.opacity(0.6)) }
            ScrollView(.horizontal) {
                HStack(spacing: 6) {
                    ForEach(choices.units, id: \.self) { chip($0) }
                    if !choices.units.isEmpty, !choices.servings.isEmpty {
                        Divider().frame(height: 24).overlay(Theme.separator)
                    }
                    ForEach(choices.servings, id: \.self) { chip($0) }
                }
            }
            .scrollIndicators(.hidden)
            Grid(horizontalSpacing: 6, verticalSpacing: 6) {
                GridRow { digit(1); digit(2); digit(3); key(.slash, "Fraction") { Text("/") } }
                GridRow { digit(4); digit(5); digit(6); key(.space, "Space") { Image(systemName: "space") } }
                GridRow { digit(7); digit(8); digit(9); key(.backspace, "Delete") { Image(systemName: "delete.left") } }
                GridRow {
                    key(.point, "Point") { Text(".") }
                    digit(0)
                    keyButton("Hide keypad", action: { withAnimation(.snappy) { hidden = true } }) {
                        Image(systemName: "keyboard.chevron.compact.down")
                    }
                    confirmButton
                }
            }
            .font(AppFont.sectionTitle)
        }
        .padding(.horizontal, 12)
        .padding(.top, 10)
        .padding(.bottom, 4)
        .background(Theme.header)
    }

    private func chip(_ option: Measure) -> some View {
        let selected = option == measure
        return Button { choose(option) } label: {
            Chip(title: option.name, isActive: selected)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func digit(_ value: Int) -> some View {
        key(.digit(value), "\(value)") { Text("\(value)") }
    }

    private func key(_ key: QuantityText.Key, _ label: String, @ViewBuilder content: () -> some View) -> some View {
        keyButton(label, action: { quantity.type(key) }, content: content)
    }

    private func keyButton(_ label: String, action: @escaping () -> Void, @ViewBuilder content: () -> some View) -> some View {
        Button(action: action) {
            content()
                .frame(maxWidth: .infinity)
                .frame(height: Self.keyHeight)
                .background(Theme.surfaceRaised, in: RoundedRectangle(cornerRadius: Theme.tinyCornerRadius))
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(label)
    }

    private var confirmButton: some View {
        Button(action: confirm) {
            Text(confirmTitle)
                .font(AppFont.headline(15))
                .frame(maxWidth: .infinity)
                .frame(height: Self.keyHeight)
                .foregroundStyle(Theme.onPrimary)
                .background(Theme.textPrimary, in: RoundedRectangle(cornerRadius: Theme.tinyCornerRadius))
        }
        .buttonStyle(.plain)
        .disabled(quantity.value.map { $0 <= 0 } ?? true)
    }
}
