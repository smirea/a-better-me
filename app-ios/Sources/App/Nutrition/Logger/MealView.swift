import Feedback
import SwiftUI

/// The meal the logger adds to (`log-04-your-plate.jpg`): every food already logged in this day's section, or the
/// recipe's ingredients, each with its amount's chip, their nutrition alone or with the day's as four tiles, and every
/// nutrient on request. A row opens its food detail; its chip edits the amount in place with the quantity keypad, as
/// MacroFactor's does; a swipe left removes it, with Undo.
struct MealView: View {
    let session: LoggerSession
    let open: (IngredientList.Item) -> Void
    private var targets = OwnerTargets()
    @Observe<[LoggedFood]> private var entries: [LoggedFood]
    @Observe<NutritionDay> private var dayRow: NutritionDay
    @AppStorage("plate.withDay") private var withDay = false
    @AppStorage("plate.allNutrients") private var allNutrients = false
    @State private var editing: IngredientList.Item.ID?
    @Environment(\.summaryNutrients) private var columns
    private var settings: AppSettings { targets.settings }
    /// A recipe's ingredients are never logged, so they never count with the day.
    private var showsDay: Bool { withDay && !session.addsIngredients }

    init(session: LoggerSession, open: @escaping (IngredientList.Item) -> Void) {
        self.session = session
        self.open = open
        _entries = Observe(LoggedFood.on(session.time.day))
        _dayRow = Observe(NutritionDay.one(session.time.day))
    }

    /// The meal's foods: the section's entries in the order they were eaten, or the ingredients.
    private var items: [IngredientList.Item] {
        if session.addsIngredients { return session.ingredients.items }
        return session.meal(of: entries).map { entry in
            IngredientList.Item(id: entry.entry.key, pick: LoggerPick(entry.helping))
        }
    }

    var body: some View {
        let items = self.items
        let meal = items.map(\.pick.helping.amounts).total
        let ids = Set(items.map(\.id))
        let counted = showsDay ? NutritionDay.counted(dayRow, entries.filter { !ids.contains($0.entry.key) }, plate: meal) : (logged: [:], plate: meal)
        let lines = targets.on(session.time.day).summary(
            counted.logged, plate: counted.plate, columns: columns, showOverages: settings.nutrition.showOverages
        )
        List {
            Section {
                ForEach(items) { item in
                    row(item)
                        .swipeActions {
                            Button("Remove", systemImage: "trash") {
                                if editing == item.id { editing = nil }
                                session.remove(item.id, named: item.pick.helping.fullName)
                            }
                            .tint(Theme.destructive)
                        }
                }
            } header: {
                HStack {
                    Spacer()
                    MealRatingBadge(title: session.mealName, amounts: meal)
                }
                .listRowInsets(EdgeInsets(top: 8, leading: Theme.margin, bottom: 4, trailing: Theme.margin))
            }
            .listRowBackground(Theme.background.feedback("Meal Row"))
            .listRowInsets(EdgeInsets(top: 8, leading: Theme.margin, bottom: 8, trailing: Theme.margin))
            Section {
                Grid(horizontalSpacing: 8, verticalSpacing: 8) {
                    ForEach(Array(stride(from: 0, to: lines.count, by: 2)), id: \.self) { start in
                        GridRow {
                            ForEach(lines[start..<min(start + 2, lines.count)]) { tile($0) }
                        }
                    }
                }
                .listRowBackground(Color.clear)
                .listRowInsets(EdgeInsets(top: 0, leading: Theme.margin, bottom: 0, trailing: Theme.margin))
            } header: {
                HStack {
                    SectionTitle("Nutrition")
                    Spacer()
                    if !session.addsIngredients {
                        Picker("Nutrition", selection: $withDay) {
                            Text("Meal").tag(false)
                            Text("Day").tag(true)
                        }
                        .pickerStyle(.segmented)
                        .fixedSize()
                    }
                }
                .textCase(nil)
                .listRowInsets(EdgeInsets(top: 16, leading: Theme.margin, bottom: 8, trailing: Theme.margin))
            }
            ThemedSection {
                Toggle("All Nutrients", isOn: $allNutrients).tint(Theme.accent)
                if allNutrients {
                    let total = showsDay ? dayRow.totals(entries) : meal
                    ForEach(NutrientSection.allCases.flatMap(\.nutrients).filter { !columns.contains($0.id) && total.amount(of: $0.id) != nil }) { nutrient in
                        LabeledContent(nutrient.name, value: NutritionFormat.amount(total.amount(of: nutrient.id) ?? 0, nutrient.unit))
                    }
                }
            }
        }
        .flatList()
        .overlay {
            if items.isEmpty {
                if session.addsIngredients {
                    ContentUnavailableView("No ingredients yet", systemImage: "fork.knife", description: Text("Add foods from any tab."))
                } else {
                    ContentUnavailableView("Nothing in \(session.mealName) yet", systemImage: "fork.knife", description: Text("Foods you add from any tab are logged here."))
                }
            }
        }
        .safeAreaInset(edge: .bottom, spacing: 0) {
            if let editing, let item = items.first(where: { $0.id == editing }) {
                MealAmountEditor(session: session, item: item, done: { self.editing = nil })
                    .id(editing)
            }
        }
        .animation(.snappy, value: editing)
        .detailTitle(session.mealName)
        .feedback(self)
    }

    private func row(_ item: IngredientList.Item) -> some View {
        let helping = item.pick.helping
        return HStack(spacing: 12) {
            Button {
                editing = nil
                open(item)
            } label: {
                HStack(spacing: 12) {
                    FoodIcon(food: helping.food)
                    RowLabel(title: helping.name, detail: detail(helping))
                        .lineLimit(helping.differences == nil ? 2 : 4)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                .contentShape(.rect)
            }
            .buttonStyle(.plain)
            Button { editing = editing == item.id ? nil : item.id } label: {
                AmountChip(text: helping.amountText, isActive: editing == item.id)
            }
            .buttonStyle(.plain)
            .accessibilityLabel("\(helping.food.name) amount")
            .accessibilityValue(helping.amountText)
        }
    }

    /// The amount is the chip's, so what is different leads the numbers.
    private func detail(_ helping: Helping) -> Text {
        let macros = Text(macroLine: helping.amounts, columns: columns)
        return helping.differences.map { Text("\($0)\n\(macros)") } ?? macros
    }

    private func tile(_ line: MacroLine) -> some View {
        let unit = line.nutrient == .energy ? "cal" : "g"
        let caption = showsDay ? "\(line.text(.eaten)) \(unit) with the day" : "\(line.total.wholeText) \(unit)"
        return VStack(alignment: .leading, spacing: 6) {
            Text(line.nutrient.title).font(AppFont.rowTitle)
            Text(caption).font(AppFont.caption()).foregroundStyle(Theme.textSecondary).lineLimit(1).minimumScaleFactor(0.8)
            // The meal alone against no target would fill the whole track, so the track stays empty, as it did.
            TargetBar(fill: (showsDay || line.target != nil ? line.fill(.eaten) : nil) ?? MacroLine.Fill(eaten: 0, plate: 0), color: line.nutrient.color, dimsEaten: showsDay)
                .padding(.top, 6)
        }
        .padding(.vertical, 8)
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}

/// A meal row's amount, which edits it.
private struct AmountChip: View {
    let text: String
    let isActive: Bool

    var body: some View {
        Text(text)
            .font(AppFont.headline(14))
            .monospacedDigit()
            .multilineTextAlignment(.center)
            .lineLimit(2)
            .minimumScaleFactor(0.8)
            .foregroundStyle(isActive ? Theme.onPrimary : Theme.textPrimary)
            .padding(.horizontal, 10)
            .frame(minWidth: 62, maxWidth: 110, minHeight: 40)
            .background(isActive ? Theme.textPrimary : Theme.surfaceRaised, in: .rect(cornerRadius: Theme.smallCornerRadius))
    }
}

/// The quantity keypad over the meal for one food: Update sets its amount.
private struct MealAmountEditor: View {
    let session: LoggerSession
    let item: IngredientList.Item
    let done: () -> Void
    @State private var amount: TypedAmount

    init(session: LoggerSession, item: IngredientList.Item, done: @escaping () -> Void) {
        self.session = session
        self.item = item
        self.done = done
        _amount = State(initialValue: TypedAmount(item.pick.helping))
    }

    var body: some View {
        QuantityKeypad(amount: $amount, confirmTitle: "Update") { helping in
            session.set(helping, of: item.id)
            done()
        }
        .feedback(self)
    }
}

extension LoggerSession {
    /// The day's entries in the meal an add lands in, as the Food Log's sections gather and order them.
    func meal(of entries: [LoggedFood]) -> [LoggedFood] {
        entries.filter { sections.section(of: $0.entry).id == section.id }
    }
}
