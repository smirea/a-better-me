import Feedback
import SwiftUI

/// The sheet over the timeline: the entry's icon, full name, and meal rating and its calories and macros flat on the
/// sheet, then one card with its amount and its parts (`PartRows`), day and time, its section in the Sections display, and
/// Remove, Favorite, Duplicate, Alter, Edit, and Explode for a recipe, then where it was eaten, the share of the day's
/// targets it uses, what it is made of, and its nutrients. A quick add's name is a field and it has no amount, since its
/// one "serving" is all it is. Done saves what was eaten, a quick add's name, the day, time, section, and place; Edit
/// saves the food at once.
struct EntryEditor: View {
    let entry: LoggedFood

    @Environment(LocalStore.self) private var store
    @Environment(FoodLogState.self) private var state
    @Environment(\.dismiss) private var dismiss
    private var owner = OwnerTargets()
    /// What was eaten, at the last amount that could be read.
    @State private var helping: Helping
    @State private var parts: FoodParts
    @State private var quantity: String
    @State private var time: Date
    /// The section it is in; changing the time moves it to the section the new minute falls in.
    @State private var section: String?
    /// The favorite this sheet saved, which a second tap removes.
    @State private var favorite: UUID?
    /// A quick add's name as typed, empty for the default so the field shows "Quick Add" as its prompt.
    @State private var title: String
    @FocusState private var naming: Bool
    @State private var choosingIcon = false
    @State private var altering = false
    @State private var sheet: LibraryEditorSheet?
    @State private var placeID: UUID?

    init(entry: LoggedFood) {
        self.entry = entry
        _helping = State(initialValue: entry.helping)
        _parts = State(initialValue: FoodParts(entry.helping))
        _quantity = State(initialValue: NumberText.text(entry.helping.amount.quantity))
        _time = State(initialValue: entry.day.date(atMinute: entry.minute))
        _section = State(initialValue: entry.section)
        _placeID = State(initialValue: entry.placeID)
        _title = State(initialValue: entry.food.name == Food.quickAddName ? "" : entry.food.name)
    }

    private var food: Food { helping.food }
    private var isQuickAdd: Bool { food.kind == .quickAdd }

    /// What Favorite and Duplicate keep. A quick add under a name just typed is a new one.
    private var pick: LoggerPick {
        guard isQuickAdd, Food.quickAddName(title) != food.name else { return LoggerPick(helping) }
        return LoggerPick(.quickAdd(helping.amounts, name: title)) ?? LoggerPick(helping)
    }

    private var settings: AppSettings { owner.settings }

    var body: some View {
        let amounts = helping.amounts
        let units = helping.units().all
        let targets = owner.on(CalendarDay(time))
        let parts = parts.rows(of: helping)
        NavigationStack {
            Form {
                Section {
                    VStack(alignment: .leading, spacing: 14) {
                        identity(amounts)
                        MacroHeader(amounts: amounts)
                    }
                }
                .listRowBackground(Color.clear.feedback("Header"))
                .listRowInsets(EdgeInsets(top: 0, leading: Theme.margin, bottom: 0, trailing: Theme.margin))
                .listSectionSeparator(.hidden)
                ThemedSection {
                    if !isQuickAdd {
                        HStack {
                            TextField("Quantity", text: $quantity)
                                .keyboardType(.decimalPad)
                                .font(AppFont.number(20))
                                .onChange(of: quantity) { _, text in
                                    if let next = typed(text) { helping = next }
                                }
                            Picker("Unit", selection: Binding { helping.amount.unit } set: { unit in
                                if let next = helping.at(FoodAmount(helping.amount.quantity, unit)) { helping = next }
                            }) {
                                ForEach(units) { Text($0.name).tag($0.id) }
                                // One replaced since, which the food no longer offers.
                                if !units.contains(where: { $0.id == helping.amount.unit }) { Text(helping.unitName).tag(helping.amount.unit) }
                            }
                            .labelsHidden()
                        }
                        .listRowSeparator(parts.isEmpty ? .automatic : .hidden, edges: .bottom)
                        if !parts.isEmpty { PartRows(helping: helping, parts: parts) { helping = $0 } }
                    }
                    if settings.nutrition.timeline.display == .sections {
                        // The day, time, and section share a row while they fit, since each says which it is.
                        ViewThatFits(in: .horizontal) {
                            HStack {
                                when.labelsHidden()
                                Spacer(minLength: 8)
                                sectionPicker.labelsHidden()
                            }
                            VStack(spacing: 12) {
                                when
                                sectionPicker
                            }
                        }
                    } else {
                        when
                    }
                    actions.listRowInsets(EdgeInsets(top: 10, leading: Theme.margin, bottom: 8, trailing: Theme.margin))
                }
                ThemedSection { PlacePicker(selection: $placeID) }
                ImpactGauges(amounts: amounts, day: CalendarDay(time), excluding: entry.id).id(CalendarDay(time))
                if !helping.isAllParts { IngredientsSection(helping) }
                NutrientList(title: "Nutrients", amounts: amounts) { nutrient in
                    NutrientRow(nutrient: nutrient, value: amounts.amount(of: nutrient.id) ?? 0, range: targets.range(nutrient.id))
                }
            }
            .flatList()
            .nutrientTableList()
            .onChange(of: helping) { self.parts.follow(helping) }
            .onChange(of: minute) { _, minute in section = sections.section(at: minute).id }
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button(role: .close) { dismiss() } }
                ToolbarItem(placement: .confirmationAction) {
                    Button(role: .confirm) {
                        write()
                        dismiss()
                    }
                    .disabled(!isValid)
                }
            }
        }
        .presentationDetents([.large])
        .sheet(isPresented: $choosingIcon) {
            FoodIconPicker(selection: Binding { food.icon } set: { icon in
                helping = helping.with(icon: icon)
                store.setIcon(icon, of: food.id)
            })
        }
        .sheet(item: $sheet) { $0.editor }
        .sheet(isPresented: $altering) {
            AlterFood(helping, day: CalendarDay(time), replacing: entry.id) { helping = $0 }
        }
        .feedback(self)
    }

    /// The icon, which a tap re-icons, and the whole name, wrapped: the bar's inline title truncated long food names to
    /// one line. A quick add is no food, so it has no icon to edit, and its name belongs to the entry alone, so it is
    /// typed in place.
    @ViewBuilder private func identity(_ amounts: NutrientAmounts) -> some View {
        if isQuickAdd {
            HStack(spacing: 12) {
                FoodIcon(food: food, size: 36)
                TextField(Food.quickAddName, text: $title)
                    .font(AppFont.headline(18))
                    .submitLabel(.done)
                    .focused($naming)
                    .accessibilityLabel("Name")
                MealRatingBadge(title: Food.quickAddName(title), amounts: amounts)
            }
        } else {
            HStack(spacing: 12) {
                FoodIcon(food: food, size: 36).editsIcon { choosingIcon = true }
                Text(helping.name)
                    .font(AppFont.headline(18))
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .accessibilityAddTraits(.isHeader)
                MealRatingBadge(title: helping.name, amounts: amounts)
            }
        }
    }

    private var when: some View {
        DatePicker(
            "Date & Time", selection: $time,
            in: CalendarDay.today.adding(days: DayPaging.offsets.lowerBound).date...CalendarDay.today.adding(days: DayPaging.offsets.upperBound).date(atMinute: 24 * 60 - 1),
            displayedComponents: [.date, .hourAndMinute]
        )
    }

    private var sectionPicker: some View {
        Picker("Section", selection: Binding(get: { sections.section(of: section, minute: minute).id }, set: { section = $0 })) {
            ForEach(sections) { Text($0.name).tag($0.id) }
        }
    }

    private var actions: some View {
        // Six fit side by side until the text grows.
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 4) {
                keep
                change
            }
            VStack(spacing: 12) {
                HStack { keep }
                HStack { change }
            }
        }
        .buttonStyle(.borderless)
    }

    private var keep: some View {
        Group {
            action("Remove", systemImage: "minus.circle") {
                state.remove([entry], in: store)
                dismiss()
            }
            action(favorite != nil ? "Favorited" : "Favorite", systemImage: favorite != nil ? "heart.fill" : "heart", tint: favorite != nil ? Theme.favorite : nil) {
                if let favorite {
                    store.deleteFavorite(favorite)
                    self.favorite = nil
                } else {
                    let id = UUID()
                    let pick = pick
                    store.addFavorite(pick.helping.portion, keeping: pick.found, id: id)
                    favorite = id
                }
            }
            .disabled(!isValid && favorite == nil)
            action("Duplicate", systemImage: "plus.square.on.square") {
                state.expectAdditions()
                let pick = pick
                var copy = entry.entry.copy(day: CalendarDay(time), minute: minute, section: section)
                copy.portion = pick.helping.portion
                copy.placeID = placeID
                store.log([copy], keeping: [pick.found].compactMap(\.self))
                dismiss()
            }
            .disabled(!isValid)
        }
    }

    @ViewBuilder private var change: some View {
        if !isQuickAdd {
            action("Alter", systemImage: "slider.horizontal.3") { altering = true }
            action("Edit", systemImage: "pencil", run: edit)
        }
        if food.kind == .recipe {
            action("Explode", systemImage: "square.grid.3x3.square") {
                if isValid { write() }
                state.explode(entry.id, in: store)
                dismiss()
            }
        }
    }

    private func action(_ title: String, systemImage: String, tint: Color? = nil, run: @escaping () -> Void) -> some View {
        Button(action: run) { ActionLabel(title: title, systemImage: systemImage, tint: tint) }
    }

    private var minute: Int { time.minuteOfDay() }
    private var sections: [MealSection] { settings.nutrition.mealSections }

    /// The food at a typed quantity, nil when that has no answer.
    private func typed(_ text: String) -> Helping? {
        NumberText.parse(text).flatMap { helping.at(FoodAmount($0, helping.amount.unit)) }
    }

    private var isValid: Bool { typed(quantity) != nil }

    /// Edits the food as it is now. What was eaten then reads as the log has it, which a fix changes and "From Now On"
    /// doesn't.
    private func edit() {
        let id = food.id
        let logged = FoodEntry.filter(key: entry.entry.key)
        Task {
            guard let now = try? await store.read({ try Food.helpings($0, Food.filter(key: id)).first }) else { return }
            sheet = LibraryEditorSheet(.edit(now), saved: { _ in
                Task {
                    guard let eaten = try? await store.read({ try LoggedFood.read($0, logged).first })?.helping else { return }
                    helping = helping.edited(eaten)
                    if NumberText.parse(quantity) != helping.amount.quantity { quantity = NumberText.text(helping.amount.quantity) }
                }
            })
        }
    }

    private func write() {
        let portion = helping.portion
        let changed = portion != entry.helping.portion
        let day = CalendarDay(time)
        let minute = minute
        let section = section
        let placeID = placeID
        store.edit(FoodEntry.self, id: entry.id) {
            if changed { $0.portion = portion }
            $0.day = day
            $0.minute = minute
            $0.section = section
            $0.placeID = placeID
        }
        if isQuickAdd { store.editQuickAdd(entry.id, name: title) }
    }
}
