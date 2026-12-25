import Feedback
import SwiftUI

/// One day's timeline: a pill per hour, or per meal section in the Sections display, with its + and totals, and the
/// entries under it, those eaten at a place gathered under the place.
struct DayPage: View {
    let day: CalendarDay

    @Environment(FoodLogState.self) private var state
    @Environment(MealCatalog.self) private var meals
    @Observe(AppSettings.current) private var settings
    @Observe private var logged: LoggedDay
    @Observe(Place.byID) private var places
    /// One width for every hour pill, so "8 AM" and "12 PM" line up; it scales with the text.
    @ScaledMetric private var hourPillWidth: CGFloat = 60
    /// Section pills share one width, which fits "Breakfast" with little padding.
    @ScaledMetric private var sectionPillWidth: CGFloat = 72
    @State private var groups = ViewMemo<GroupsKey, [TimelineGroup]>()
    @State private var tiles = ViewMemo<[LoggedFood], [UUID: TileIngredients]>()
    /// Updated by `CurrentSlotWatch` only when `day`'s current slot changes (an hour or section boundary, or
    /// midnight), so `DayPage` stays fresh without re-rendering every minute or on past/future pages.
    @State private var clock = Date.now
    /// The page's height above the bottom bars. Less the header, it is what a day of Sections too short to scroll
    /// fills. Read from the page's frame, since a scroll geometry change never reports the first height.
    @State private var pageHeight: CGFloat = 0

    init(day: CalendarDay) {
        self.day = day
        _logged = Observe(LoggedDay.on(day))
    }

    private var entries: [LoggedFood] { logged.entries }

    private var timeline: NutritionSettings.Timeline { settings.nutrition.timeline }
    private var isSections: Bool { timeline.display == .sections }
    private var column: TimelineColumn {
        isSections
            ? TimelineColumn(pillWidth: sectionPillWidth, tileInset: EntryRow.circleSize / 2, hasLine: false)
            : TimelineColumn(pillWidth: hourPillWidth, tileInset: hourPillWidth + SlotRow.spacing, hasLine: true)
    }

    private struct GroupsKey: Equatable {
        let entries: [LoggedFood]
        let timeline: NutritionSettings.Timeline
        let sections: [MealSection]
        let currentSlot: TimelineSlot?
    }

    private static let bottomPadding: CGFloat = 8

    var body: some View {
        // TimelineView can fire milliseconds before `Date.now` crosses a boundary, so honor `clock` when slightly ahead
        // while still reading fresh `.now` whenever settings or entries re-render this page.
        let now = clock.timeIntervalSinceNow > 0 && clock.timeIntervalSinceNow < 5 ? clock : .now
        let currentSlot = FoodLog.currentSlot(on: day, sections: settings.nutrition.mealSections, showsSections: isSections, now: now)
        let groups = self.groups(GroupsKey(entries: entries, timeline: timeline, sections: settings.nutrition.mealSections, currentSlot: currentSlot)) {
            FoodLog.groups(entries, settings: settings.nutrition, keeping: currentSlot)
        }
        ScrollViewReader { proxy in
            ScrollView {
                let column = self.column
                FillHeight(minHeight: isSections ? pageHeight - state.header.height - Self.bottomPadding : 0) {
                    VStack(alignment: .leading, spacing: 0) {
                        ForEach(groups) { group in
                            SlotRow(
                                day: day, group: group, sections: settings.nutrition.mealSections, pillWidth: column.pillWidth,
                                isCurrent: group.slot == currentSlot, showsTotals: timeline.hourlyTotals, rating: settings.nutrition.mealRating,
                                addsOnLongPress: timeline.addFoodsToHour == .longPress, premove: timeline.premove
                            )
                            ForEach(group.items) { item in
                                switch item {
                                case let .entry(row): entryRow(row, column: column)
                                case let .place(visit):
                                    PlaceVisitHeader(visit: visit, place: places[visit.place], showsTotals: visit.rows.count < group.rows.count)
                                        .padding(.leading, column.tileInset)
                                    ForEach(visit.rows) { row in entryRow(row, column: column, indent: PlaceVisitHeader.indent) }
                                }
                            }
                            if let meal = group.meal, let fallback = group.mealFallbackName {
                                MealLineRow(meal: meal, fallback: fallback, entries: group.mealEntries)
                                    .padding(.leading, column.tileInset)
                            }
                        }
                        DaySupplementsRow(day: day)
                        if logged.unread > 0 {
                            Text("\(logged.unread == 1 ? "1 food" : "\(logged.unread) foods") can't be read yet")
                                .font(AppFont.rowDetail)
                                .foregroundStyle(Theme.textSecondary)
                                .padding(.leading, column.tileInset)
                                .padding(.top, 12)
                        }
                    }
                }
                .background(alignment: .leading) {
                    if column.hasLine {
                        Rectangle().fill(Theme.separator).frame(width: 1).padding(.leading, column.pillWidth / 2)
                    }
                }
                .padding(.horizontal, Theme.margin)
                .padding(.bottom, Self.bottomPadding)
            }
            .scrollIndicators(.hidden)
            .scrollsToTopOnTabReselect(day: day)
            .contentMargins(.top, state.header.height, for: .scrollContent)
            .scrollTargetBehavior(HeaderSnap(row: state.header.row))
            .onChange(of: entries) { old, new in
                guard Date.now < state.revealsAdditionsUntil, let added = FoodLog.added(from: old, to: new) else { return }
                withAnimation { proxy.scrollTo(added, anchor: .center) }
            }
        }
        .onScrollGeometryChange(for: PageScroll.self) { PageScroll($0) } action: { _, scroll in
            state.setScrolled(FoodLog.headerSlide(offset: scroll.offset, row: state.header.row, maxOffset: scroll.maxOffset), on: day)
        }
        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { pageHeight = $0 }
        .task(id: groups.compactMap(\.meal)) {
            for group in groups {
                if let meal = group.meal { meals.suggest(meal, from: group.mealEntries) }
            }
        }
        .background {
            CurrentSlotWatch(day: day, sections: settings.nutrition.mealSections, showsSections: isSections, current: currentSlot, clock: $clock)
        }
        .feedback(self)
    }

    private func ingredients(_ id: UUID) -> TileIngredients? {
        tiles(entries) {
            Dictionary(uniqueKeysWithValues: entries.compactMap { food in FoodLog.tileIngredients(food.helping).map { (food.id, $0) } })
        }[id]
    }

    private func entryRow(_ row: TimelineRow, column: TimelineColumn, indent: CGFloat = 0) -> some View {
        EntryRow(
            row: row, ingredients: ingredients(row.id), column: column, indent: indent,
            showsTime: timeline.foodTimestamps && !isSections, hidesDetails: timeline.hideFoodDetails
        )
        .id(row.id)
    }
}

/// The line over the foods eaten at a place in one hour or section: its logo and name, and its subtotal when the slot
/// holds other foods too (alone, it would repeat the slot's totals). Tapping it opens the place, or in select mode takes
/// its foods into the selection or out of it; holding it selects them.
private struct PlaceVisitHeader: View {
    /// How far the place's tiles sit in from the slot's other tiles: enough to read as nested without costing a tile's
    /// amount its room (14 cut "3 taco" short).
    static let indent: CGFloat = 8

    let visit: PlaceVisitRows
    let place: Place?
    let showsTotals: Bool

    @Environment(FoodLogState.self) private var state

    var body: some View {
        let entries = visit.rows.map(\.entry)
        let name = place?.name ?? "Unknown Place"
        HStack(spacing: 8) {
            PlaceIcon(place, size: 22)
            Text(name).font(AppFont.rowTitle).foregroundStyle(Theme.textPrimary).lineLimit(1)
            if !state.selecting {
                Image(systemName: "chevron.right").font(.system(size: 10, weight: .semibold)).foregroundStyle(Theme.textSecondary)
            }
            Spacer(minLength: 8)
            // Calories only: the name needs the room, and the slot's header above already carries every column.
            if showsTotals { HourTotals(amounts: visit.totals, limit: 1).fixedSize() }
        }
        .frame(minHeight: 32)
        .contentShape(.rect)
        .gesture(LongPressGesture(minimumDuration: 0.35).exclusively(before: TapGesture()).onEnded { gesture in
            switch gesture {
            case .first: state.select(entries)
            case .second:
                if state.selecting { state.selectHour(entries) } else if place != nil { state.path.append(FoodLogRoute.place(visit.place)) }
            }
        })
        .padding(.bottom, 4)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(name), \(entries.count) \(entries.count == 1 ? "food" : "foods")")
        .accessibilityAddTraits(.isButton)
        .accessibilityHint(state.selecting ? "Selects these foods" : "Opens the place")
        .accessibilityAction { if state.selecting { state.selectHour(entries) } else if place != nil { state.path.append(FoodLogRoute.place(visit.place)) } }
        .accessibilityAction(named: "Select") { state.select(entries) }
        .feedback(self)
    }
}

/// Watches the clock and updates `clock` only when `day`'s current slot changes (an hour or section boundary, or
/// midnight), so `DayPage` stays fresh without re-rendering every minute or on past/future pages.
private struct CurrentSlotWatch: View {
    let day: CalendarDay
    let sections: [MealSection]
    let showsSections: Bool
    let current: TimelineSlot?
    @Binding var clock: Date

    var body: some View {
        TimelineView(.everyMinute) { context in
            let next = FoodLog.currentSlot(on: day, sections: sections, showsSections: showsSections, now: context.date)
            Color.clear
                .onChange(of: next, initial: true) { _, slot in
                    if slot != current { clock = context.date }
                }
        }
    }
}

/// The line under a section's foods once they make a meal: the recipe it was saved as and how many times it was
/// logged, which opens the recipe, or the name the model suggested (`MealComponents.fallbackName` until it does, or
/// where it can't) and Create, which saves it as one and logs it in place of the foods.
/// It reads the index itself, so a change to it re-renders only the meal lines.
private struct MealLineRow: View {
    let meal: MealComponents
    let fallback: String
    let entries: [LoggedFood]

    @Environment(MealCatalog.self) private var meals
    @Environment(FoodLogState.self) private var state
    @Environment(LocalStore.self) private var store

    var body: some View {
        row(meals.index.line(for: meal, fallback: fallback))
    }

    private func row(_ line: MealIndex.Line) -> some View {
        Group {
            switch line {
            case let .saved(recipe, count):
                Button { state.path.append(FoodLogRoute.recipe(recipe.id)) } label: {
                    HStack(spacing: 8) {
                        Image(systemName: "frying.pan").foregroundStyle(Theme.textSecondary)
                        Text(recipe.name).lineLimit(1)
                        Spacer(minLength: 8)
                        Text("Logged \(count)×").foregroundStyle(Theme.textSecondary).monospacedDigit()
                        Image(systemName: "chevron.right").font(.system(size: 11, weight: .semibold)).foregroundStyle(Theme.textSecondary)
                    }
                    .frame(minHeight: 36)
                    .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .disabled(state.selecting)
                .accessibilityLabel("\(recipe.name), logged \(count) \(count == 1 ? "time" : "times")")
                .accessibilityHint("Opens the recipe")
            case let .suggested(name):
                HStack(spacing: 8) {
                    Image(systemName: "sparkles").foregroundStyle(Theme.textSecondary)
                    Text(name).lineLimit(1).foregroundStyle(Theme.textSecondary)
                        .accessibilityLabel("Suggested meal name, \(name)")
                    Spacer(minLength: 8)
                    Button("Create") { state.createMeal(name, from: entries, in: store) }
                        .chipButton()
                        .disabled(state.selecting)
                        .accessibilityLabel("Create \(name)")
                }
                .frame(minHeight: 36)
            }
        }
        .font(AppFont.chip)
        .foregroundStyle(Theme.textPrimary)
        .padding(.leading, 12)
        .padding(.bottom, 6)
        .feedback(self)
    }
}

private struct PageScroll: Equatable {
    let offset: Double
    let maxOffset: Double

    init(_ geometry: ScrollGeometry) {
        offset = geometry.contentOffset.y + geometry.contentInsets.top
        maxOffset = geometry.contentSize.height - geometry.containerSize.height
    }
}

/// Lets a page come to rest only with the header row fully shown or fully slid away.
private struct HeaderSnap: ScrollTargetBehavior {
    let row: Double

    /// The target counts from the content's top, and the container's size already leaves out the insets.
    func updateTarget(_ target: inout ScrollTarget, context: TargetContext) {
        let maxOffset = context.contentSize.height - context.containerSize.height
        target.rect.origin.y = FoodLog.headerSnap(target: target.rect.origin.y, row: row, maxOffset: maxOffset)
    }
}

/// Offers its content at least `minHeight`, so a short day's empty sections share what the page leaves around their
/// Log buttons; a day that scrolls is taller, so they get only the buttons' height. `.frame(minHeight:)` sized
/// itself to the height but still laid the stack out at its ideal height, leaving the sections bunched at the top.
private struct FillHeight: Layout {
    let minHeight: CGFloat

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard let content = subviews.first else { return .zero }
        let ideal = content.sizeThatFits(ProposedViewSize(width: proposal.width, height: nil))
        guard ideal.height < minHeight else { return ideal }
        return content.sizeThatFits(ProposedViewSize(width: proposal.width, height: minHeight))
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        subviews.first?.place(at: bounds.origin, proposal: ProposedViewSize(bounds.size))
    }
}

/// Where the tiles start, and whether a line runs down the pills. Time centers the line on the hour pills, with each
/// tile's time on it in the gutter. Sections has no line and nests the tiles under the pill, indented by half a check
/// circle, so select mode's circles, centered on the tiles' left edges, line up with the pills' left edges.
private struct TimelineColumn {
    let pillWidth: CGFloat
    let tileInset: CGFloat
    let hasLine: Bool
}

/// The hour's or section's pill, its + (a paste arrow while a Copy or Move is pending, a move arrow under Premove), and its
/// Meal Rating tag, and its macro totals. Tapping the pill selects its entries; under the long-press setting, holding it
/// adds food there. An empty section also takes a share of the page's leftover height under its pill, with a big "Log
/// <section>" button centered in it that does what the + does.
private struct SlotRow: View {
    static let spacing: CGFloat = 6

    let day: CalendarDay
    let group: TimelineGroup
    let sections: [MealSection]
    let pillWidth: CGFloat
    let isCurrent: Bool
    let showsTotals: Bool
    let rating: MealRating
    let addsOnLongPress: Bool
    let premove: Bool

    @Environment(FoodLogState.self) private var state
    @Environment(LocalStore.self) private var store
    @State private var explainsRating = false

    var body: some View {
        VStack(spacing: 0) {
            slotRow
            if case let .section(section) = group.slot, group.rows.isEmpty {
                emptySection(section)
            }
        }
        .feedback(self)
    }

    private var slotRow: some View {
        Group {
            let label = group.slot.label
            if let action = state.action {
                Button { state.paste(action, to: target, in: store) } label: {
                    let arrow = Image(systemName: "arrow.left").hourIcon(isPrimary: true).frame(width: 32, height: 40)
                    row(pill: pill(label, isActive: false), control: arrow).contentShape(.rect)
                }
                .buttonStyle(.plain)
                .accessibilityLabel("\(action.title) to \(label)")
            } else {
                row(pill: interactivePill(label), control: control(label))
            }
        }
    }

    /// Mirrors the +: it pastes while a Copy or Move is pending, moves the selection under Premove, and is disabled in
    /// select mode otherwise. It is gone once the section's time has passed (`hasEnded`), pending or not, leaving the
    /// pill and its arrow; the clock is read here each minute, so crossing a section's end re-renders only this button.
    private func emptySection(_ section: MealSection) -> some View {
        TimelineView(.everyMinute) { context in
            if !sections.hasEnded(section, on: day, now: context.date) {
                emptySectionButton(section.name)
            }
        }
    }

    private func emptySectionButton(_ label: String) -> some View {
        Group {
            if let action = state.action {
                Button { state.paste(action, to: target, in: store) } label: {
                    widestLabel(Label("\(action.title) Here", systemImage: "arrow.down"))
                }
                .accessibilityLabel("\(action.title) into \(label)")
            } else if premove, state.selecting {
                Button { state.paste(.move, to: target, in: store) } label: {
                    widestLabel(Label("Move Here", systemImage: "arrow.down"))
                }
                .accessibilityLabel("Move into \(label)")
            } else {
                Button { requestLog() } label: { widestLabel(Text("Log \(label)")) }
                    .disabled(state.selecting)
            }
        }
        .buttonStyle(.glass)
        .font(AppFont.headline())
        .foregroundStyle(Theme.textPrimary)
        .lineLimit(1)
        .padding(.vertical, 4)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    /// Every section's button is as wide as the widest "Log <section>", so they line up down the page whichever are
    /// empty.
    private func widestLabel(_ label: some View) -> some View {
        ZStack {
            ForEach(sections) { Text("Log \($0.name)").hidden() }
            label
        }
    }

    /// The minute food added here lands at: the hour's start, or for a section now when today's clock is inside it,
    /// else its typical minute.
    private var minute: Int {
        switch group.slot {
        case let .hour(hour): hour * 60
        case let .section(section): sections.logMinute(for: section, on: day, now: .now)
        }
    }

    private var target: PasteTarget {
        switch group.slot {
        case let .hour(hour): .hour(day, hour: hour)
        case let .section(section): .section(day, section, minute: minute)
        }
    }

    private func requestLog() {
        if case let .section(section) = group.slot {
            state.requestLog(minute: minute, section: section)
        } else {
            state.requestLog(minute: minute)
        }
    }

    private func row(pill: some View, control: some View) -> some View {
        let totals = group.totals
        let score = rating.enabled ? rating.formula.score(totals) : nil
        return HStack(spacing: Self.spacing) {
            pill
            control
            if let score {
                // Where the row runs out of width (larger text, a wide section pill) the tag shrinks to a dot of its
                // color, so the totals never truncate.
                ViewThatFits(in: .horizontal) {
                    trailing(totals, tag: ratingTag(score, showsText: true))
                    trailing(totals, tag: ratingTag(score, showsText: false))
                }
            } else {
                trailing(totals, tag: EmptyView())
            }
        }
        .frame(height: 40)
        .sheet(isPresented: $explainsRating) {
            MealRatingSheet(meal: group.slot.label, amounts: totals)
        }
    }

    private func trailing(_ totals: NutrientAmounts, tag: some View) -> some View {
        HStack(spacing: 0) {
            tag
            Spacer(minLength: 8)
            if showsTotals, !group.rows.isEmpty {
                HourTotals(amounts: totals)
            }
        }
    }

    /// A pending Copy or Move turns the whole row into the paste button, so there the tag is not a button of its own.
    @ViewBuilder
    private func ratingTag(_ score: MealRating.Score, showsText: Bool) -> some View {
        if state.action != nil {
            MealRatingTag(score, showsText: showsText)
        } else {
            MealRatingButton(title: group.slot.label, score: score, formula: rating.formula, showsText: showsText) { explainsRating = true }
        }
    }

    private func pill(_ label: String, isActive: Bool) -> some View {
        Chip(title: label, isActive: isActive, size: .small, width: pillWidth)
            // A ring standing off the pill, drawn behind it so the pills keep one width; selection fills the pill instead.
            .background {
                if isCurrent { Capsule().strokeBorder(Theme.textPrimary, lineWidth: 1.5).padding(-3) }
            }
    }

    private func interactivePill(_ label: String) -> some View {
        let entries = group.rows.map(\.entry)
        let isSelected = !entries.isEmpty && entries.allSatisfy { state.isSelected($0.id) }
        let addsHere = addsOnLongPress && !state.selecting
        return pill(label, isActive: isSelected)
            .frame(height: 40)
            .contentShape(.rect)
            .gesture(LongPressGesture(minimumDuration: 0.35).exclusively(before: TapGesture()).onEnded { gesture in
                if case .first = gesture, addsHere { requestLog() } else { state.selectHour(entries) }
            })
            .accessibilityElement()
            .accessibilityLabel(label)
            .accessibilityValue(entries.isEmpty ? "No foods" : "\(entries.count) \(entries.count == 1 ? "food" : "foods")")
            .accessibilityAddTraits(isSelected ? [.isButton, .isSelected] : .isButton)
            .accessibilityHint(entries.isEmpty ? "" : "Selects these foods")
            .accessibilityAction { state.selectHour(entries) }
            .accessibilityActions {
                if addsHere {
                    Button("Add food at \(label)") { requestLog() }
                }
            }
    }

    @ViewBuilder
    private func control(_ label: String) -> some View {
        if premove, state.selecting {
            Button("Move to \(label)", systemImage: "arrow.left") { state.paste(.move, to: target, in: store) }
                .buttonStyle(HourIconStyle(isPrimary: true))
        } else if !addsOnLongPress {
            Button("Add food at \(label)", systemImage: "plus") { requestLog() }
                .buttonStyle(HourIconStyle(isPrimary: false))
                .disabled(state.selecting)
        }
    }
}

private extension View {
    func hourIcon(isPrimary: Bool) -> some View {
        font(.system(size: 10, weight: .bold))
            .frame(width: 22, height: 22)
            .background(isPrimary ? Theme.textPrimary : Theme.surfaceRaised, in: Circle())
            .foregroundStyle(isPrimary ? Theme.onPrimary : Theme.textPrimary)
    }
}

private struct HourIconStyle: ButtonStyle {
    let isPrimary: Bool

    @Environment(\.isEnabled) private var isEnabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .labelStyle(.iconOnly)
            .hourIcon(isPrimary: isPrimary)
            .opacity(configuration.isPressed || !isEnabled ? 0.5 : 1)
            .frame(width: 32, height: 40)
            .contentShape(.rect)
    }
}

/// "510 ઠ 33 P 18 Fa 56 C" in the summary's columns, each amount followed by its letter badge.
private struct HourTotals: View {
    let amounts: NutrientAmounts
    var limit: Int?
    @Environment(\.summaryNutrients) private var summaryNutrients

    private var columns: [NutrientID] { limit.map { Array(summaryNutrients.prefix($0)) } ?? summaryNutrients }

    var body: some View {
        HStack(spacing: 10) {
            ForEach(columns, id: \.self) { id in
                HStack(spacing: 4) {
                    Text(NutritionFormat.column(id, amounts)).font(AppFont.medium(12)).monospacedDigit()
                    id.columnLabel
                        .font(.system(size: 8, weight: .heavy))
                        .padding(.horizontal, id.columnLetters.count > 1 ? 2.5 : 0)
                        .frame(minWidth: 15, minHeight: 15)
                        .background(Theme.surfaceRaised, in: Capsule())
                }
            }
        }
        .foregroundStyle(Theme.textPrimary)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(NutritionFormat.spoken(amounts, columns))
    }
}

/// A food tile with its time on the timeline's line, and in select mode a check circle floating half over its left
/// edge, on every day, since a selection gathers foods from any. Tapping the tile opens its editor, or toggles it in
/// select mode. A long press selects it: the bar holds the selection's actions, so there is no context menu. Swiping a
/// tile left reveals Remove and Copy, as MacroFactor's does; it has no full swipe, because a left swipe that misses
/// the blank space was meant to page. Swiping one made of others right reveals Alter.
private struct EntryRow: View {
    let row: TimelineRow
    /// What a logged recipe or dish is made of, which its tile lists under its totals.
    let ingredients: TileIngredients?
    let column: TimelineColumn
    /// Past the gutter: a place's tiles sit in under its header.
    var indent: CGFloat = 0
    let showsTime: Bool
    let hidesDetails: Bool

    static let circleSize = SelectionCircle.size

    @Environment(FoodLogState.self) private var state
    @Environment(LocalStore.self) private var store

    var body: some View {
        let entry = row.entry
        let isSelected = state.isSelected(entry.id)
        let showsCircle = state.selecting
        HStack(spacing: 0) {
            Color.clear.frame(width: column.tileInset + indent).overlay(alignment: .leading) {
                if showsTime, row.showsTime {
                    Text(NutritionFormat.time(entry.minute)).font(AppFont.caption(11)).foregroundStyle(Theme.textSecondary)
                        .frame(width: column.pillWidth)
                }
            }
            VStack(alignment: .leading, spacing: 6) {
                FoodRow(helping: entry.helping, showsDetail: !hidesDetails, showsDifferences: ingredients == nil)
                if let ingredients {
                    IngredientLines(ingredients: ingredients)
                        // Under the name, past the 28 pt icon and the row's 12 pt spacing.
                        .padding(.leading, 40)
                }
            }
            // One element, so VoiceOver reads the ingredients with the food and the actions below land on the tile.
            .accessibilityElement(children: .combine)
            // The circle covers the tile's first half circle, so the icon steps right to clear it.
            .padding(.leading, showsCircle ? 12 + Self.circleSize / 2 : 12)
            .padding(.trailing, 12)
            .padding(.vertical, 8)
            .background(Theme.surface, in: .rect(cornerRadius: Theme.smallCornerRadius))
            .overlay {
                if isSelected {
                    RoundedRectangle(cornerRadius: Theme.smallCornerRadius).strokeBorder(Theme.textSecondary, lineWidth: 1)
                }
            }
            .rowSwipeActions(
                // Only a food with ingredients to alter takes a right swipe; every other tile still pages the day.
                leading: state.selecting || ingredients == nil ? [] : [
                    SwipeAction(title: "Alter", systemImage: "slider.horizontal.3") { state.altering = entry },
                ],
                trailing: state.selecting ? [] : [
                    .destructive("Remove") { state.remove([entry], in: store) },
                    SwipeAction(title: "Copy", systemImage: "doc.on.doc") { state.copy([entry]) },
                ]
            )
            .accessibilityAddTraits(isSelected ? .isSelected : [])
            .accessibilityAction { state.tap(entry) }
            .accessibilityAction(named: isSelected ? "Deselect" : "Select") { state.toggle(entry) }
            .accessibilityAction(named: "Edit") { state.editing = entry }
            .accessibilityActions {
                if ingredients != nil {
                    Button("Alter") { state.altering = entry }
                }
            }
        }
        // On the row rather than the tile, whose swipe clips it.
        .overlay(alignment: .leading) {
            if showsCircle {
                SelectionCircle(isSelected: isSelected)
                    .background(Theme.background, in: .circle)
                    .padding(.leading, column.tileInset + indent - Self.circleSize / 2)
            }
        }
        // The gutter's clear color would otherwise take a share of the height a short day of Sections spreads.
        .fixedSize(horizontal: false, vertical: true)
        .contentShape(.rect)
        .animation(.snappy, value: showsCircle)
        // A tap gesture recognizes on release however long the hold, so separate tap and long-press gestures both fired.
        .gesture(LongPressGesture(minimumDuration: 0.35).exclusively(before: TapGesture()).onEnded { gesture in
            switch gesture {
            case .first: state.select([entry])
            case .second: state.tap(entry)
            }
        })
        .padding(.bottom, 6)
        .feedback(self)
    }
}

/// A logged recipe's ingredients under its tile's name, with no nutrition since the tile's totals above are what
/// counts. Single-total-serving recipes and generated meals (`.detailed`) show one row each (amount capped at 30%,
/// tiny icon, short name, up to 5 + `+N more`); multi-serving recipes (`.compact`) omit servings and wrap icon + short
/// name across up to two lines with `+N more` overflow. One with changes lists them first and colors what
/// changed: yellow for changed, green with `+` for added, and red struck through for removed.
private struct IngredientLines: View {
    let ingredients: TileIngredients

    var body: some View {
        Group {
            switch ingredients.style {
            case .detailed:
                detailed
            case .compact:
                CompactIngredientLines(ingredients: ingredients)
            }
        }
        .lineLimit(1)
        .font(AppFont.rowDetail)
        .foregroundStyle(Theme.textSecondary)
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(ingredients.spoken)
    }

    private var detailed: some View {
        IngredientColumns {
            ForEach(Array(ingredients.lines.enumerated()), id: \.offset) { _, line in
                Group {
                    Text(line.amount)
                        .foregroundStyle(Self.changeColor(line.change))
                    FoodIcon(emoji: line.emoji, kind: line.kind, size: 14)
                    Text(line.change == .added ? "+ \(line.name)" : line.name)
                        .foregroundStyle(line.change == .changed ? Theme.textSecondary : Self.changeColor(line.change))
                }
                .strikethrough(line.change == .removed)
            }
            if ingredients.more > 0 {
                Color.clear.frame(width: 0, height: 0)
                Color.clear.frame(width: 0, height: 0)
                Text("+\(ingredients.more) more")
            }
        }
    }

    static func changeColor(_ change: HelpingLine.Change) -> Color {
        switch change {
        case .added: Theme.ratingGreen
        case .changed: Theme.ratingYellow
        case .removed: Theme.ratingRed
        case .kept, .off: Theme.textSecondary
        }
    }
}

/// Compact wrapped ingredient chips (`icon + short name`) for multi-serving recipe tiles, capped at two lines with
/// dynamic `+N more` overflow computed from the measured subview widths.
private struct CompactIngredientLines: View {
    /// Two lines on an iPhone fit at most ~12 short names; capping candidates bounds subviews even on large recipes
    /// while `totalCount` still computes the exact `+N more` overflow.
    static let maxCandidates = 16

    let ingredients: TileIngredients

    var body: some View {
        let candidates = Array(ingredients.lines.prefix(Self.maxCandidates))
        let total = ingredients.lines.count + ingredients.more
        let minHidden = max(total - candidates.count, 1)
        CompactIngredientFlow(itemCount: candidates.count, totalCount: total, minHidden: minHidden) {
            ForEach(Array(candidates.enumerated()), id: \.offset) { _, line in
                Hideable {
                    HStack(spacing: 4) {
                        FoodIcon(emoji: line.emoji, kind: line.kind, size: 14)
                        Text(line.change == .added ? "+ \(line.name)" : line.name)
                            .foregroundStyle(IngredientLines.changeColor(line.change))
                            .strikethrough(line.change == .removed)
                    }
                    .lineLimit(1)
                }
                .clipped()
            }
            if total > 0, minHidden <= total {
                ForEach(minHidden...total, id: \.self) { hidden in
                    Hideable {
                        Text("+\(hidden) more")
                            .foregroundStyle(Theme.textTertiary)
                            .lineLimit(1)
                    }
                    .clipped()
                }
            }
        }
    }
}

/// Collapses a subview to zero size when placed with `.zero` so `CompactIngredientFlow` can hide unused items and
/// overflow badges cleanly inside `.clipped()` instead of letting SwiftUI center unplaced subviews.
private struct Hideable: Layout {
    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard proposal.width != 0, proposal.height != 0, let subview = subviews.first else { return .zero }
        return subview.sizeThatFits(proposal)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        guard let subview = subviews.first else { return }
        if bounds.width == 0 || bounds.height == 0 {
            subview.place(at: bounds.origin, proposal: .zero)
        } else {
            subview.place(at: bounds.origin, proposal: proposal)
        }
    }
}

/// Places compact ingredient items across at most two horizontal lines and appends the exact `+<hidden> more` badge
/// when not all ingredients fit. Uses `FoodLog.packWrapped` for the line-breaking and overflow math.
private struct CompactIngredientFlow: Layout {
    static let spacing: CGFloat = 10
    static let rowSpacing: CGFloat = 3

    let itemCount: Int
    let totalCount: Int
    let minHidden: Int

    struct Cache {
        var itemSizes: [CGSize]
        var overflowSizes: [CGSize]
    }

    func makeCache(subviews: Subviews) -> Cache {
        let split = min(itemCount, subviews.count)
        let items = (0..<split).map { subviews[$0].sizeThatFits(.unspecified) }
        let overflows = (split..<subviews.count).map { subviews[$0].sizeThatFits(.unspecified) }
        return Cache(itemSizes: items, overflowSizes: overflows)
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout Cache) -> CGSize {
        let layout = pack(width: proposal.width ?? .infinity, cache: cache)
        guard layout.lineCount > 0 else { return .zero }
        let heights = lineHeights(for: layout, cache: cache)
        let height = heights.reduce(0, +) + Self.rowSpacing * CGFloat(max(heights.count - 1, 0))
        if let proposed = proposal.width, proposed.isFinite {
            return CGSize(width: proposed, height: height)
        }
        let usedWidth = max(
            layout.items.map { CGFloat($0.x + $0.width) }.max() ?? 0,
            layout.overflow.map { CGFloat($0.x + $0.width) } ?? 0
        )
        return CGSize(width: ceil(usedWidth), height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout Cache) {
        let layout = pack(width: bounds.width, cache: cache)
        let heights = lineHeights(for: layout, cache: cache)
        var lineY: [CGFloat] = []
        var y = bounds.minY
        for height in heights {
            lineY.append(y + height / 2)
            y += height + Self.rowSpacing
        }

        var placedIndices = Set<Int>()
        for item in layout.items where item.index < subviews.count && item.index < cache.itemSizes.count {
            placedIndices.insert(item.index)
            let ideal = cache.itemSizes[item.index].width
            let childProposal: ProposedViewSize = item.width >= Double(ideal) - 1e-6
                ? .unspecified
                : ProposedViewSize(width: CGFloat(item.width), height: nil)
            subviews[item.index].place(
                at: CGPoint(x: bounds.minX + CGFloat(item.x), y: lineY[item.line]),
                anchor: .leading,
                proposal: childProposal
            )
        }

        if let overflow = layout.overflow {
            let offset = overflow.hidden - minHidden
            let index = itemCount + offset
            if offset >= 0, offset < cache.overflowSizes.count, index < subviews.count {
                placedIndices.insert(index)
                let ideal = cache.overflowSizes[offset].width
                let childProposal: ProposedViewSize = overflow.width >= Double(ideal) - 1e-6
                    ? .unspecified
                    : ProposedViewSize(width: CGFloat(overflow.width), height: nil)
                subviews[index].place(
                    at: CGPoint(x: bounds.minX + CGFloat(overflow.x), y: lineY[overflow.line]),
                    anchor: .leading,
                    proposal: childProposal
                )
            }
        }

        for index in subviews.indices where !placedIndices.contains(index) {
            subviews[index].place(at: bounds.origin, proposal: .zero)
        }
    }

    private func pack(width: CGFloat, cache: Cache) -> WrappedFlowPlacement {
        FoodLog.packWrapped(
            itemWidths: cache.itemSizes.map { Double($0.width) },
            totalCount: totalCount,
            maxWidth: Double(width),
            spacing: Double(Self.spacing)
        ) { hidden in
            let offset = hidden - minHidden
            guard offset >= 0, offset < cache.overflowSizes.count else { return 0 }
            return Double(cache.overflowSizes[offset].width)
        }
    }

    private func lineHeights(for layout: WrappedFlowPlacement, cache: Cache) -> [CGFloat] {
        var heights = Array(repeating: CGFloat(0), count: layout.lineCount)
        for item in layout.items where item.index < cache.itemSizes.count {
            heights[item.line] = max(heights[item.line], cache.itemSizes[item.index].height)
        }
        if let overflow = layout.overflow {
            let offset = overflow.hidden - minHidden
            if offset >= 0, offset < cache.overflowSizes.count {
                heights[overflow.line] = max(heights[overflow.line], cache.overflowSizes[offset].height)
            }
        }
        return heights
    }
}

/// The ingredient lines' three columns, from subviews in threes (amount, icon, name): the amounts trailing-aligned at
/// their widest but never past `amountShare` of the width (design.md's width budget for amount text), the icons, then
/// the names in what is left. A `Grid` sizes a column to its widest fixed cell, so a long amount squeezed the names.
private struct IngredientColumns: Layout {
    static let amountShare: CGFloat = 0.3
    static let spacing: CGFloat = 6
    static let rowSpacing: CGFloat = 2

    private struct Columns {
        var amount: CGFloat
        var icon: CGFloat
        var name: CGFloat
        var heights: [CGFloat]
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let columns = columns(width: proposal.width, subviews: subviews)
        let width = columns.amount + columns.icon + columns.name + 2 * Self.spacing
        let height = columns.heights.reduce(0, +) + Self.rowSpacing * CGFloat(max(columns.heights.count - 1, 0))
        return CGSize(width: width, height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let columns = columns(width: bounds.width, subviews: subviews)
        let iconX = bounds.minX + columns.amount + Self.spacing
        let nameX = iconX + columns.icon + Self.spacing
        var y = bounds.minY
        for (row, height) in columns.heights.enumerated() {
            let midY = y + height / 2
            let cells = row * 3
            subviews[cells].place(
                at: CGPoint(x: bounds.minX + columns.amount, y: midY), anchor: .trailing,
                proposal: ProposedViewSize(width: columns.amount, height: nil)
            )
            if cells + 1 < subviews.count {
                subviews[cells + 1].place(at: CGPoint(x: iconX, y: midY), anchor: .leading, proposal: .unspecified)
            }
            if cells + 2 < subviews.count {
                subviews[cells + 2].place(
                    at: CGPoint(x: nameX, y: midY), anchor: .leading,
                    proposal: ProposedViewSize(width: columns.name, height: nil)
                )
            }
            y += height + Self.rowSpacing
        }
    }

    private func columns(width: CGFloat?, subviews: Subviews) -> Columns {
        let rows = stride(from: 0, to: subviews.count, by: 3).map { Array(subviews[$0..<min($0 + 3, subviews.count)]) }
        func widest(_ column: Int) -> CGFloat {
            rows.compactMap { $0.count > column ? $0[column].sizeThatFits(.unspecified).width : nil }.max() ?? 0
        }
        let icon = widest(1)
        var amount = widest(0)
        var name = widest(2)
        if let width, width.isFinite {
            amount = min(amount, (width * Self.amountShare).rounded(.down))
            name = max(width - amount - icon - 2 * Self.spacing, 0)
        }
        let heights: [CGFloat] = rows.map { cells -> CGFloat in
            cells.enumerated().map { column, cell in
                let cellWidth: CGFloat? = column == 0 ? amount : column == 2 ? name : nil
                return cell.sizeThatFits(ProposedViewSize(width: cellWidth, height: nil)).height
            }.max() ?? 0
        }
        return Columns(amount: amount, icon: icon, name: name, heights: heights)
    }
}
