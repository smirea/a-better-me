import Feedback
import SwiftUI

/// The food detail (`log-03-food-detail.jpg`): a card with the icon a tap re-icons, the name, Favorite, the amount's
/// calories and macros with each macro's share of calories, then the impact on the day's targets, every nutrient the
/// food reports, and the quantity keypad pinned under them. A stored food adds Edit, and a recipe Prepare and Duplicate
/// as the library's recipe page does. What it is made of, at the typed amount, and a printed ingredients statement sit
/// above the nutrients. A food of the meal opens here too, with Update and Remove. The logger's banner stays above it
/// with its Back button, so the detail has no navigation bar of its own; a Ramble row's detail, which has no banner,
/// keeps the system one. Prepare pushes onto the logger's stack, so the banner's Back pops it too.
struct FoodDetailView: View {
    let session: LoggerSession
    /// The logged entry or ingredient being edited, nil for a food not yet added.
    let editing: IngredientList.Item.ID?
    let pick: LoggerPick
    let prepare: (Helping) -> Void
    /// A Ramble row: Update hands the amount back instead of logging.
    var ramble: RambleEdit?
    @Environment(\.dismiss) private var dismiss
    @State private var amount: TypedAmount
    /// The favorite this sheet saved, which a second tap on the heart removes.
    @State private var favorite: UUID?
    /// The food as it is stored now; nil for one never logged, once deleted, and for a quick add.
    @Observe private var stored: Helping?
    @State private var sheet: LibraryEditorSheet?
    @State private var choosingIcon = false

    init(session: LoggerSession, editing: IngredientList.Item.ID?, pick: LoggerPick, prepare: @escaping (Helping) -> Void, ramble: RambleEdit? = nil) {
        self.session = session
        self.editing = editing
        self.pick = pick
        self.prepare = prepare
        self.ramble = ramble
        _amount = State(initialValue: TypedAmount(pick.helping))
        _stored = Observe(pick.helping.food.kind == .quickAdd ? DatabaseQuery(nil) { _ in nil } : Food.one(pick.helping.food.id))
    }

    var body: some View {
        let helping = amount.helping
        let shown = helping ?? amount.base
        let amounts = helping?.amounts ?? [:]
        List {
            ThemedSection {
                header(helping, amounts)
            }
            if !session.addsIngredients {
                let day = ramble?.day ?? session.time.day
                ImpactGauges(amounts: amounts, day: day, adding: ramble?.others ?? [:], excluding: editing.flatMap(UUID.init(uuidString:))).id(day)
            }
            IngredientsSection(shown)
            if let ingredients = shown.version.ingredients {
                ThemedSection("Ingredients") {
                    Text(ingredients).font(AppFont.body(15)).foregroundStyle(Theme.textSecondary).textSelection(.enabled)
                }
            }
            NutrientList(title: "Nutrients", amounts: amounts) { nutrient in
                LabeledContent(nutrient.name, value: NutritionFormat.amount(amounts.amount(of: nutrient.id) ?? 0, nutrient.unit))
            }
            FoodHistoryRow(food: shown.food.id)
        }
        .flatList()
        .nutrientTableList()
        .contentMargins(.top, ramble == nil ? 8 : 0, for: .scrollContent)
        .contentMargins(.bottom, 12, for: .scrollContent)
        .toolbar(ramble == nil ? .hidden : .automatic, for: .navigationBar)
        .safeAreaInset(edge: .bottom, spacing: 0) {
            QuantityKeypad(amount: $amount, confirmTitle: editing == nil && ramble == nil ? "Add" : "Update") { helping in
                confirm(helping)
                dismiss()
            }
        }
        .onAppear { preview(helping) }
        .onChange(of: helping) { preview(helping) }
        .onChange(of: stored) { old, new in if old != nil, let new { edited(new) } }
        .onDisappear { session.pending = nil }
        .sheet(item: $sheet) { $0.editor }
        .sheet(isPresented: $choosingIcon) {
            FoodIconPicker(selection: Binding { amount.base.food.icon } set: { icon in
                amount.base = amount.base.with(icon: icon)
                Task { await session.setIcon(icon, of: pick.helping.food.id, found: pick.found) }
            })
        }
        .feedback(self)
    }

    /// The food was edited: it goes on at the same amount, with what was left out of it. A logged one follows only a fix of
    /// its own version.
    private func edited(_ now: Helping) {
        guard editing == nil || now.version.id == amount.base.version.id else { return }
        let same = now.with(amount.base.portion.changes) ?? now.with(amount.base.portion.changes.filter(\.isPart)) ?? now
        amount.base = same.at(amount.base.amount) ?? same
    }

    /// Edits the food as this page shows it: a package just scanned, or the version a logged entry ate, which it then
    /// shows as it was saved.
    private func edit() {
        let (logged, portion) = (editing != nil, amount.base.portion)
        sheet = LibraryEditorSheet(logged ? .logged(amount.base) : .edit(amount.base, found: stored == nil ? pick.found : nil), saved: { food in
            Task {
                let now = try? await session.store.read { db in
                    logged ? try FoodBook.of([portion], in: db).helping(portion) : try Food.helpings(db, Food.filter(key: food.food.id)).first
                }
                if logged, let now { amount.base = now } else if let now { edited(now) }
            }
        })
    }

    private func header(_ helping: Helping?, _ amounts: NutrientAmounts) -> some View {
        let food = amount.base.food
        let isRecipe = food.kind == .recipe
        return VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 12) {
                if food.kind == .quickAdd {
                    FoodIcon(food: food, size: 36)
                } else {
                    FoodIcon(food: food, size: 36).editsIcon { choosingIcon = true }
                }
                Text(amount.base.name)
                    .font(AppFont.headline(18))
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .accessibilityAddTraits(.isHeader)
                if isRecipe {
                    MealRatingBadge(title: food.name, amounts: amounts)
                }
                RoundIconButton(
                    favorite != nil ? "Saved" : "Favorite", systemImage: favorite != nil ? "heart.fill" : "heart",
                    size: .small, tint: favorite != nil ? Theme.favorite : nil
                ) {
                    if let favorite {
                        self.favorite = nil
                        Task { await session.unfavorite(favorite) }
                    } else if let helping {
                        let id = UUID()
                        favorite = id
                        Task { await session.favorite(LoggerPick(helping, found: pick.found), id: id) }
                    }
                }
                .disabled(helping == nil && favorite == nil)
                .sensoryFeedback(.success, trigger: favorite) { _, new in new != nil }
            }
            MacroHeader(amounts: amounts)
            if food.kind != .quickAdd || editing != nil {
                FlowLayout {
                    if isRecipe, let stored { Button("Prepare", systemImage: "frying.pan") { prepare(stored) } }
                    if food.kind != .quickAdd { Button("Edit", systemImage: "pencil", action: edit) }
                    if isRecipe, let stored {
                        // Its Create & Add logs the copy.
                        Button("Duplicate", systemImage: "plus.square.on.square") {
                            sheet = LibraryEditorSheet(LibraryEditorSheet.duplicate(stored), add: { session.add($0) })
                        }
                    }
                    if let editing {
                        Button("Remove", systemImage: "trash") {
                            session.remove(editing, named: amount.base.name)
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

    /// A food not yet added shows in the banner as if it were.
    private func preview(_ helping: Helping?) {
        if editing == nil, ramble == nil { session.pending = helping }
    }

    private func confirm(_ helping: Helping) {
        session.pending = nil
        if let ramble {
            _ = ramble.update(helping.amount)
        } else if let editing {
            session.set(helping, of: editing)
        } else {
            var pick = pick
            pick.helping = helping
            session.add(pick)
        }
    }
}

struct RambleEdit {
    /// False when the row's food changed since the detail opened, so the edit was dropped.
    let update: (FoodAmount) -> Bool
    /// The row's day, and what the ramble's other rows log there, for the impact gauges.
    let day: CalendarDay
    let others: NutrientAmounts
}

/// A food at the amount being typed: the quantity as text, and the food in the unit chosen for it.
struct TypedAmount {
    /// The food at the last amount that could be read.
    var base: Helping
    var quantity: QuantityText

    init(_ helping: Helping) {
        base = helping
        quantity = QuantityText(helping.amount.quantity)
    }

    /// Nil while the quantity is none.
    var helping: Helping? { quantity.value.flatMap { base.at(FoodAmount($0, base.amount.unit)) } }

    /// The same number of another unit.
    mutating func choose(_ unit: String) {
        if let next = base.at(FoodAmount(quantity.value.flatMap { $0 > 0 ? $0 : nil } ?? base.amount.quantity, unit)) { base = next }
    }
}

/// MacroFactor's quantity keypad: the quantity and its unit, the unit chips, and keys for digits, a point, a fraction
/// slash, and the space of a mixed number, beside the hide key and Add. The system keyboard has no "/" or " 1/2". The
/// hide key folds it into a glass button with the quantity, which brings it back, so the nutrients under it can be read.
struct QuantityKeypad: View {
    @Binding var amount: TypedAmount
    let confirmTitle: String
    let confirm: (Helping) -> Void
    @Observe(AppSettings.current) private var settings
    @State private var hidden = false

    private static let keyHeight: CGFloat = 46

    private var quantity: QuantityText { amount.quantity }

    var body: some View {
        let helping = amount.helping
        Group {
            if hidden {
                Button { withAnimation(.snappy) { hidden = false } } label: {
                    Label(helping?.amountText ?? "No amount", systemImage: "keyboard")
                        .font(AppFont.headline(16))
                        .monospacedDigit()
                }
                .buttonStyle(.glass)
                .buttonBorderShape(.capsule)
                .controlSize(.large)
                .accessibilityLabel("Show keypad, \(helping?.amountText ?? "no amount")")
                .frame(maxWidth: .infinity, alignment: .trailing)
                .padding(.horizontal, Theme.margin)
                .padding(.bottom, 8)
                .transition(.scale(0.6, anchor: .bottomTrailing).combined(with: .opacity))
            } else {
                pad(helping).transition(.move(edge: .bottom))
            }
        }
        .feedback(self)
    }

    private func pad(_ helping: Helping?) -> some View {
        let choices = amount.base.units(favorites: settings.nutrition.favoriteMeasures)
        return VStack(spacing: 10) {
            HStack {
                Text(quantity.text.isEmpty ? " " : quantity.text)
                    .font(AppFont.number(20))
                    .foregroundStyle(quantity.value == nil ? Theme.textSecondary : Theme.textPrimary)
                    .accessibilityLabel("Quantity")
                    .accessibilityValue(quantity.text)
                Spacer()
                Text((helping ?? amount.base).unitText).font(AppFont.caption()).foregroundStyle(Theme.textSecondary).lineLimit(1)
            }
            .padding(.horizontal, 14)
            .frame(height: 44)
            .background(Theme.surfaceRaised, in: RoundedRectangle(cornerRadius: Theme.smallCornerRadius))
            .overlay { RoundedRectangle(cornerRadius: Theme.smallCornerRadius).strokeBorder(Theme.textSecondary.opacity(0.6)) }
            ScrollView(.horizontal) {
                HStack(spacing: 6) {
                    ForEach(choices.measures) { chip($0) }
                    if !choices.measures.isEmpty, !choices.sizes.isEmpty {
                        Divider().frame(height: 24).overlay(Theme.separator)
                    }
                    ForEach(choices.sizes) { chip($0) }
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
                    confirmButton(helping)
                }
            }
            .font(AppFont.sectionTitle)
        }
        .frame(maxWidth: Theme.actionWidth)
        .padding(.horizontal, 12)
        .frame(maxWidth: .infinity)
        .padding(.top, 10)
        .padding(.bottom, 4)
        .background(Theme.header)
    }

    private func chip(_ unit: FoodUnit) -> some View {
        let selected = unit.id == amount.base.amount.unit
        return Button { amount.choose(unit.id) } label: {
            Chip(title: unit.name, isActive: selected)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func digit(_ value: Int) -> some View {
        key(.digit(value), "\(value)") { Text("\(value)") }
    }

    private func key(_ key: QuantityText.Key, _ label: String, @ViewBuilder content: () -> some View) -> some View {
        keyButton(label, action: { amount.quantity.type(key) }, content: content)
    }

    private func keyButton(_ label: String, action: @escaping () -> Void, @ViewBuilder content: () -> some View) -> some View {
        Button(action: action, label: content)
            .buttonStyle(.keypadKey(cornerRadius: Theme.tinyCornerRadius))
            .frame(height: Self.keyHeight)
            .accessibilityLabel(label)
    }

    private func confirmButton(_ helping: Helping?) -> some View {
        Button { if let helping { confirm(helping) } } label: {
            Text(confirmTitle).font(AppFont.headline(15))
        }
        .buttonStyle(.keypadKey(Theme.textPrimary, cornerRadius: Theme.tinyCornerRadius))
        .frame(height: Self.keyHeight)
        .disabled(helping == nil)
    }
}
