import Foundation

/// An entry on the timeline, and whether the gutter shows its time: only when it differs from the entry above it in
/// the same group, as MacroFactor writes "2:48" once over three foods logged together.
struct TimelineRow: Hashable, Identifiable {
    let entry: FoodEntry
    let showsTime: Bool

    var id: UUID { entry.id }
}

/// What a logged recipe's tile lists under its totals, with no nutrition, since the tile's totals are the point.
/// Single-total-serving recipes and generated meals (`.detailed`) list up to five vertical rows with amounts;
/// multi-serving recipes (`.compact`) carry every ingredient so the tile wraps icons and short names into two lines
/// with `+N more` overflow. An altered recipe always puts its alterations first.
struct RecipeTileIngredients: Hashable, Sendable {
    enum Style: Hashable, Sendable {
        case detailed
        case compact
    }

    struct Line: Hashable, Sendable {
        /// The amount eaten, short ("50 g", "1 scoop"); a removed ingredient's is what the recipe held.
        let amount: String
        let name: String
        /// `FoodIcon`'s emoji, resolved once in the query rather than per render.
        let emoji: String?
        let source: FoodSource
        var change = IngredientAlteration.Change.kept
    }

    let lines: [Line]
    let more: Int
    var isAltered = false
    var style = Style.detailed

    var spoken: String {
        let shown = style == .compact ? Array(lines.prefix(5)) : lines
        let extra = (lines.count - shown.count) + more
        let parts = shown.map { line in
            let food = style == .compact ? line.name : "\(line.amount) \(line.name)"
            return switch line.change {
            case .kept: food
            case .changed: style == .compact ? "changed \(food)" : "changed to \(food)"
            case .removed: "removed \(food)"
            case .added: "added \(food)"
            }
        }
        return (isAltered ? "Altered ingredients: " : "Ingredients: ") + (parts + (extra > 0 ? ["\(extra) more"] : [])).joined(separator: ", ")
    }
}

/// Packing result for variable-width items wrapped across at most `maxLines` lines, with a trailing `+<hidden> more`
/// badge when not all `totalCount` items fit. Kept in Core so overflow and truncation boundaries are tested directly.
struct WrappedFlowPlacement: Equatable, Sendable {
    struct Item: Equatable, Sendable {
        let index: Int
        let line: Int
        let x: Double
        let width: Double
    }

    struct Overflow: Equatable, Sendable {
        let hidden: Int
        let line: Int
        let x: Double
        let width: Double
    }

    let items: [Item]
    let overflow: Overflow?
    let lineCount: Int
}

/// What a tile line draws for a food, read in one query for a day's tiles: the stored short names by
/// `FoodShortName.rowID`, and the icons of foods whose snapshot has none (an alteration taken before the model's icon
/// landed), by food id.
struct IngredientLabels: Sendable {
    var shortNames: [String: String] = [:]
    var icons: [String: String] = [:]

    func line(_ line: IngredientAlteration) -> RecipeTileIngredients.Line {
        let food = line.food
        let icon = food.icon ?? food.foodID.flatMap { icons[$0] }
        return RecipeTileIngredients.Line(
            amount: (line.serving ?? line.original).map(NutritionFormat.shortServing) ?? "",
            name: shortNames[FoodShortName.rowID(for: food)] ?? FoodShortName.fallback(food),
            emoji: FoodIconChoice.emoji(icon: icon, name: food.name), source: food.source, change: line.change
        )
    }
}

/// What a timeline group stands for: an hour of the Time display, or a meal section of the Sections display.
enum TimelineSlot: Hashable {
    case hour(Int)
    case section(MealSection)

    var label: String {
        switch self {
        case let .hour(hour): NutritionFormat.hour(hour)
        case let .section(section): section.name
        }
    }
}

/// A pill and the entries under it.
struct TimelineGroup: Hashable, Identifiable {
    let slot: TimelineSlot
    let rows: [TimelineRow]
    /// The rows as the slot lists them: each on its own, except that the entries eaten at one place gather under it,
    /// where the first of them was.
    let items: [TimelineItem]

    /// Summed once here, since `DayPage` memoizes the groups and every render of the row reads them.
    let totals: NutrientAmounts
    /// A section's foods eaten at no place, as a meal, hashed once here for the same reason. An hour is no meal, and a
    /// place's order is its visit, never a recipe to save, so neither has one.
    let meal: MealComponents?
    /// What the meal line shows while the meal has neither a recipe nor a stored name.
    let mealFallbackName: String?
    /// The entries the meal line's Create turns into a recipe.
    let mealEntries: [FoodEntry]

    init(slot: TimelineSlot, rows: [TimelineRow]) {
        self.slot = slot
        self.rows = rows
        items = TimelineItem.items(rows, in: slot)
        totals = rows.map(\.entry).totals
        mealEntries = rows.map(\.entry).filter { $0.placeID == nil }
        meal = if case .section = slot { MealComponents(mealEntries.map(\.food)) } else { nil }
        mealFallbackName = meal == nil ? nil : MealComponents.fallbackName(mealEntries.map(\.portion))
    }

    var id: TimelineSlot { slot }
}

/// One row of a slot: an entry, or a place with the entries eaten there.
enum TimelineItem: Hashable, Identifiable {
    case entry(TimelineRow)
    case place(PlaceVisitRows)

    var id: String {
        switch self {
        case let .entry(row): row.id.uuidString
        case let .place(visit): "place/\(visit.place.uuidString)"
        }
    }

    static func items(_ rows: [TimelineRow], in slot: TimelineSlot) -> [TimelineItem] {
        let byPlace = Dictionary(grouping: rows.filter { $0.entry.placeID != nil }) { $0.entry.placeID! }
        var listed: Set<UUID> = []
        var items: [TimelineItem] = []
        for row in rows {
            guard let place = row.entry.placeID else {
                items.append(.entry(row))
                continue
            }
            guard listed.insert(place).inserted else { continue }
            items.append(.place(PlaceVisitRows(place: place, slot: slot, rows: byPlace[place] ?? [])))
        }
        return items
    }
}

/// A place's entries in one hour or section of a day, under its header.
struct PlaceVisitRows: Hashable {
    let place: UUID
    let slot: TimelineSlot
    let rows: [TimelineRow]
    let totals: NutrientAmounts

    init(place: UUID, slot: TimelineSlot, rows: [TimelineRow]) {
        self.place = place
        self.slot = slot
        self.rows = rows
        totals = rows.map(\.entry).totals
    }
}

/// One of the day's four summary columns: what was eaten, what the logger's plate adds on top (nil outside the logger),
/// and the day's target when there is one. `MacroTotalsBars` draws them on the Food Log and in the logger's banner.
struct MacroLine: Hashable, Identifiable {
    /// Eaten against the target, what is left, or only what the plate adds.
    enum Page: String { case eaten, remaining, plate }

    /// A bar's two segments as fractions of its track, eaten first and the plate after it.
    struct Fill: Hashable {
        var eaten: Double
        var plate: Double
    }

    let nutrient: NutrientID
    let consumed: Double
    var plate: Double?
    let target: Double?
    /// Target minus consumed and the plate, never below zero unless overages show.
    let remaining: Double?

    var id: NutrientID { nutrient }
    var total: Double { consumed + (plate ?? 0) }

    var spoken: String {
        let unit = nutrient == .energy ? "calories" : "grams"
        let eaten = target.map { "\(total.wholeText) of \($0.wholeText)" } ?? total.wholeText
        let plate = (plate ?? 0) > 0 ? ", \((plate ?? 0).wholeText) on the plate" : ""
        return "\(nutrient.title) \(eaten) \(unit)\(plate)"
    }

    /// Past the target by at least a whole unit, which only happens while overages show.
    var isOver: Bool { (remaining ?? 0).rounded() < 0 }

    /// "130 left" or "49 over", unsigned since the word says which: the Dashboard's Today rows. The Food Log keeps
    /// the signed "-49 left" of `text(.remaining)`, which the Show Overages setting describes as negative numbers.
    var leftOrOver: String? {
        remaining.map { "\(abs($0).wholeText) \(isOver ? "over" : "left")" }
    }

    /// "130 calories left", "49 grams net carbs over", or `spoken` without a target.
    var spokenLeftOrOver: String {
        guard let remaining else { return spoken }
        let amount = abs(remaining).wholeText
        let word = isOver ? "over" : "left"
        return nutrient == .energy ? "\(amount) calories \(word)" : "\(amount) grams \(nutrient.title.lowercased()) \(word)"
    }

    /// What the plate adds as a share of the target, or without one as a share of the day with the plate.
    var plateShare: Double? {
        let plate = plate ?? 0
        if let target, target > 0 { return plate / target }
        return total > 0 ? plate / total : nil
    }

    func text(_ page: Page) -> String {
        switch (page, target, remaining) {
        case (.plate, _, _): return "+\((plate ?? 0).wholeText)"
        case let (.remaining, _, remaining?): return "\(remaining.wholeText) left"
        case let (.eaten, target?, _): return "\(total.wholeText) / \(target.wholeText)"
        default: return total.wholeText
        }
    }

    /// Against the target when there is one. The remaining page fills what is left after the plate, with the part the
    /// plate takes beside it, and draws mirrored. Without a target the bar is the day with the plate, so the plate's
    /// share of the day shows; outside the logger there is no plate, so there is no bar, since an empty track reads
    /// as broken.
    func fill(_ page: Page) -> Fill? {
        let plate = max(0, plate ?? 0)
        if let target, target > 0 {
            let clamp = { (value: Double) in min(1, max(0, value / target)) }
            guard page == .remaining else {
                let eaten = clamp(consumed)
                return Fill(eaten: eaten, plate: min(1 - eaten, clamp(plate)))
            }
            let left = clamp(target - total)
            return Fill(eaten: left, plate: min(1 - left, clamp(min(plate, target - consumed))))
        }
        guard self.plate != nil else { return nil }
        guard total > 0 else { return Fill(eaten: 0, plate: 0) }
        return Fill(eaten: max(0, consumed) / total, plate: plate / total)
    }
}

/// Where a copy or move lands. `today` keeps each entry's own time and section; the rest set one time for all, and a
/// section's paste puts them all in it.
enum PasteTarget: Hashable {
    case now
    case today
    case hour(CalendarDay, hour: Int)
    case section(CalendarDay, MealSection, minute: Int)
}

/// Entries a copy or move lands at the same day and minute, and the meal section each ends up in.
struct Relocation: Hashable {
    enum Section: Hashable {
        /// Each entry keeps the section it has.
        case keep
        /// The section the new minute falls in.
        case fromMinute
        case chosen(String)
    }

    let ids: [UUID]
    let day: CalendarDay
    let minute: Int
    var section = Section.fromMinute

    func section(for entry: FoodEntry, in sections: [MealSection]) -> String {
        switch section {
        case .keep: entry.section ?? sections.section(at: entry.minute).id
        case .fromMinute: sections.section(at: minute).id
        case let .chosen(id): id
        }
    }
}

/// A food's share of a nutrient on the day.
struct Contributor: Hashable, Identifiable, Sendable {
    let entryID: UUID
    let name: String
    let amount: Double
    /// `FoodIcon`'s emoji, resolved once outside view `body`.
    let emoji: String?
    let source: FoodSource
    let image: String?

    var id: UUID { entryID }
}

/// The Food Log's arithmetic, kept out of the views so the suites can pin them.
enum FoodLog {
    /// The day's timeline in the owner's display: hours or meal sections. `keeping` (today's current slot from
    /// `currentSlot`) stays visible even when empty or outside the configured hour range.
    static func groups(_ entries: [FoodEntry], settings: NutritionSettings, keeping current: TimelineSlot? = nil) -> [TimelineGroup] {
        switch settings.timeline.display {
        case .time:
            let currentHour = if case let .hour(hour) = current { hour } else { nil as Int? }
            return hours(entries, timeline: settings.timeline, keeping: currentHour)
        case .sections:
            let currentSection = if case let .section(section) = current { section.id } else { nil as String? }
            return sections(entries, sections: settings.mealSections, hideEmpty: settings.timeline.hideEmptyHours, keeping: currentSection)
        }
    }

    /// The day's hours: the configured range, unless empty hours hide, plus every hour that has an entry and any kept
    /// hour (today's current hour).
    static func hours(_ entries: [FoodEntry], timeline: NutritionSettings.Timeline, keeping currentHour: Int? = nil) -> [TimelineGroup] {
        let byHour = Dictionary(grouping: entries, by: \.hour)
        var hours = Set(byHour.keys)
        if !timeline.hideEmptyHours, timeline.firstHour <= timeline.lastHour {
            hours.formUnion(timeline.firstHour...timeline.lastHour)
        }
        if let currentHour {
            hours.insert(currentHour)
        }
        return hours.sorted().map { TimelineGroup(slot: .hour($0), rows: rows(byHour[$0] ?? [])) }
    }

    /// The day's meal sections in order, each with the entries logged into it, or for an entry without one (or whose
    /// section was removed), the section its minute falls in. Empty sections hide with Hide Empty Hours, except any kept
    /// section (today's current section).
    static func sections(_ entries: [FoodEntry], sections: [MealSection], hideEmpty: Bool, keeping keptID: String? = nil) -> [TimelineGroup] {
        let bySection = Dictionary(grouping: entries) { sections.section(of: $0).id }
        return sections.compactMap { section in
            let entries = bySection[section.id] ?? []
            return hideEmpty && entries.isEmpty && section.id != keptID ? nil : TimelineGroup(slot: .section(section), rows: rows(entries))
        }
    }

    /// The pill that wears the current-time ring: the one the tab bar's + and the search field log into right now,
    /// asked of the logger's own `LogTime` so the two can't disagree. Only today has one.
    static func currentSlot(on day: CalendarDay, sections: [MealSection], showsSections: Bool, now: Date, calendar: Calendar = .current) -> TimelineSlot? {
        let time = LogTime.now(now, calendar: calendar)
        guard time.day == day else { return nil }
        return time.slot(in: sections, showsSections: showsSections, at: now, calendar: calendar)
    }

    private static func rows(_ entries: [FoodEntry]) -> [TimelineRow] {
        let entries = entries.sorted { ($0.minute, $0.createdAt) < ($1.minute, $1.createdAt) }
        return entries.enumerated().map { index, entry in
            TimelineRow(entry: entry, showsTime: index == 0 || entries[index - 1].minute != entry.minute)
        }
    }

    static func remaining(consumed: Double, target: Double, showOverages: Bool) -> Double {
        showOverages ? target - consumed : max(0, target - consumed)
    }

    /// A line per nutrient, against `targets` (`NutrientTargets.goals`). The logger passes its plate, which the lines
    /// count on top of the day.
    static func summary(
        _ amounts: NutrientAmounts, plate: NutrientAmounts? = nil, nutrients: [NutrientID] = NutrientID.macros,
        targets: NutrientAmounts, showOverages: Bool
    ) -> [MacroLine] {
        nutrients.map { id in
            let consumed = amounts.amount(of: id) ?? 0
            let added = plate.map { $0.amount(of: id) ?? 0 }
            let target = targets[id]
            return MacroLine(
                nutrient: id, consumed: consumed, plate: added, target: target,
                remaining: target.map { remaining(consumed: consumed + (added ?? 0), target: $0, showOverages: showOverages) }
            )
        }
    }

    /// Shows `nutrient` in column `index`. One already in another column trades places with the one it replaces, so
    /// no nutrient shows twice.
    static func choosing(_ nutrient: NutrientID, at index: Int, in columns: [NutrientID]) -> [NutrientID] {
        var columns = columns
        if let other = columns.firstIndex(of: nutrient) {
            columns.swapAt(index, other)
        } else {
            columns[index] = nutrient
        }
        return columns
    }

    /// The day's calories as a fraction of its target, for the ring around a day pill. A day with food and no target
    /// draws a full ring, so logged days still stand out.
    static func ringProgress(kcal: Double, target: Double?) -> Double {
        guard let target, target > 0 else { return kcal > 0 ? 1 : 0 }
        return min(1, kcal / target)
    }

    /// The nutrient's largest contributors on the day, largest first; foods without it are left out.
    static func contributors(_ entries: [FoodEntry], of nutrient: NutrientID, limit: Int? = nil) -> [Contributor] {
        let sorted = entries
            .compactMap { entry -> (entry: FoodEntry, amount: Double)? in
                guard let amount = entry.amounts.amount(of: nutrient), amount > 0 else { return nil }
                return (entry, amount)
            }
            .sorted { $0.amount > $1.amount }
        let shown = limit.map { Array(sorted.prefix($0)) } ?? sorted
        return shown.map {
            Contributor(
                entryID: $0.entry.id, name: $0.entry.food.name, amount: $0.amount,
                emoji: FoodIconChoice.emoji(icon: $0.entry.food.icon, name: $0.entry.food.name),
                source: $0.entry.food.source, image: $0.entry.food.image
            )
        }
    }

    /// Each nutrient's largest contributors on the day, resolving each entry's amounts and icon once across the table.
    static func contributors(_ entries: [FoodEntry], for nutrients: [NutrientID], limit: Int? = nil) -> [NutrientID: [Contributor]] {
        let prepared = entries.map { entry in
            (entry: entry, amounts: entry.amounts, emoji: FoodIconChoice.emoji(icon: entry.food.icon, name: entry.food.name))
        }
        var result: [NutrientID: [Contributor]] = [:]
        result.reserveCapacity(nutrients.count)
        for nutrient in nutrients where result[nutrient] == nil {
            let sorted = prepared
                .compactMap { item -> Contributor? in
                    guard let amount = item.amounts.amount(of: nutrient), amount > 0 else { return nil }
                    return Contributor(
                        entryID: item.entry.id, name: item.entry.food.name, amount: amount,
                        emoji: item.emoji, source: item.entry.food.source, image: item.entry.food.image
                    )
                }
                .sorted { $0.amount > $1.amount }
            result[nutrient] = limit.map { Array(sorted.prefix($0)) } ?? sorted
        }
        return result
    }

    /// The daily average over `days`, counting only days the expenditure algorithm counts (`DayIntake`): logged or
    /// fasted. A partial day and a day with nothing logged are skipped instead of dragging the average down.
    static func dailyAverage(_ entries: [FoodEntry], rows: [NutritionDay], days: [CalendarDay]) -> NutrientAmounts {
        let entriesByDay = Dictionary(grouping: entries, by: \.day)
        let rowsByDay = Dictionary(uniqueKeysWithValues: rows.map { ($0.id, $0) })
        var sum = NutrientAmounts()
        var counted = 0
        for day in days {
            switch DayIntake(entries: entriesByDay[day] ?? [], day: rowsByDay[day]) {
            case let .logged(amounts):
                sum = sum + amounts
                counted += 1
            case .fasted:
                counted += 1
            case .skipped:
                break
            }
        }
        guard counted > 0 else { return [:] }
        return sum.mapValues { $0 / Double(counted) }
    }

    /// Groups the entries into the store calls that land them at `target`, seen from `now`.
    static func relocations(_ entries: [FoodEntry], to target: PasteTarget, now: Date, calendar: Calendar = .current) -> [Relocation] {
        let today = CalendarDay(now, in: calendar)
        let ids = entries.map(\.id)
        switch target {
        case .now:
            return [Relocation(ids: ids, day: today, minute: now.minuteOfDay(in: calendar))]
        case .today:
            return Dictionary(grouping: entries, by: \.minute).keys.sorted().map { minute in
                Relocation(ids: entries.filter { $0.minute == minute }.map(\.id), day: today, minute: minute, section: .keep)
            }
        case let .hour(day, hour):
            return [Relocation(ids: ids, day: day, minute: hour * 60)]
        case let .section(day, section, minute):
            return [Relocation(ids: ids, day: day, minute: minute, section: .chosen(section.id))]
        }
    }

    static func confirmation(_ action: FoodLogState.Action, count: Int, to target: PasteTarget, now: Date = .now, calendar: Calendar = .current) -> String {
        let today = CalendarDay(now, in: calendar)
        let verb = action == .copy ? "Copied" : "Moved"
        let foods = count == 1 ? "1 food" : "\(count) foods"
        let place = switch target {
        case .now: "Today at \(NutritionFormat.moment(now.minuteOfDay(in: calendar)))"
        case .today: "Today"
        case let .hour(day, hour): "\(NutritionFormat.dayTitle(day, today: today)) at \(NutritionFormat.moment(hour * 60))"
        case let .section(day, section, _): "\(section.name), \(NutritionFormat.dayTitle(day, today: today))"
        }
        return "\(verb) \(foods) to \(place)"
    }

    /// A recipe logged at `serving`, as its ingredients at the amounts eaten: half a serving of a one-serving recipe
    /// halves every ingredient.
    static func ingredients(_ serving: Serving, of recipe: Recipe) -> [RecipeIngredient] {
        RecipeMath.scaled(recipe.ingredients, from: recipe.servings, to: serving.servings)
    }

    /// A logged recipe's ingredients at `serving`, as the tile, the entry editor, and Explode all read them: an altered
    /// entry's own alterations, else its recipe's ingredients as it is now, each kept. Empty when it has neither.
    static func ingredients(_ serving: Serving, of entry: FoodEntry, recipe: Recipe?) -> [IngredientAlteration] {
        if let alterations = entry.alterations {
            return alterations.map { $0.scaled(by: serving.servings) }
        }
        guard let recipe else { return [] }
        return ingredients(serving, of: recipe).map(IngredientAlteration.init(kept:))
    }

    static func exploded(_ serving: Serving, of recipe: Recipe) -> [FoodPortion] {
        ingredients(serving, of: recipe).map { FoodPortion($0.food, serving: $0.serving) }
    }

    /// Multi-serving recipes (`servings > 1`) wrap compact icon + short name items without servings; generated meals
    /// (`FoodLog.mealRecipe`, `servings == 1`), single-total-serving recipes, and altered entries whose recipe was
    /// deleted keep the detailed vertical list.
    static func tileStyle(for recipe: Recipe?) -> RecipeTileIngredients.Style {
        (recipe?.servings ?? 1) > 1 ? .compact : .detailed
    }

    /// A logged recipe's tile lines: its ingredients, most calories first at the amounts eaten. An altered recipe puts
    /// what changed, was removed, or was added above them, in the recipe's order with additions last, so a limit never
    /// hides an alteration. `.detailed` caps at `limit` rows and counts `more`; `.compact` keeps every line so the
    /// 2-line wrapped layout computes its exact `+N more` count at the available width.
    static func tileIngredients(
        _ ingredients: [IngredientAlteration],
        labels: IngredientLabels = IngredientLabels(),
        style: RecipeTileIngredients.Style = .detailed,
        limit: Int = 5
    ) -> RecipeTileIngredients {
        let alterations = ingredients.filter { $0.change != .kept }
        let kept = ingredients.filter { $0.change == .kept }
        let calories = kept.map { line in line.serving.flatMap { line.food.amounts($0)[.energy] } ?? 0 }
        let order = kept.indices.sorted { (calories[$1], $0) < (calories[$0], $1) }
        let lines = (alterations + order.map { kept[$0] }).map(labels.line)
        switch style {
        case .detailed:
            return RecipeTileIngredients(lines: Array(lines.prefix(limit)), more: max(lines.count - limit, 0), isAltered: !alterations.isEmpty, style: .detailed)
        case .compact:
            return RecipeTileIngredients(lines: lines, more: 0, isAltered: !alterations.isEmpty, style: .compact)
        }
    }

    /// Greedily packs `itemWidths` across at most `maxLines` lines within `maxWidth`. If all `totalCount` items fit,
    /// no overflow badge is placed; otherwise items are popped from the end until `+<hidden> more` fits after them
    /// (truncating a lone item on the last line when at least `minTruncatedWidth` remains instead of leaving the line
    /// holding only the overflow badge).
    static func packWrapped(
        itemWidths: [Double],
        totalCount: Int,
        maxWidth: Double,
        spacing: Double,
        maxLines: Int = 2,
        minTruncatedWidth: Double = 60,
        overflowWidth: (Int) -> Double
    ) -> WrappedFlowPlacement {
        guard totalCount > 0, maxLines > 0 else {
            return WrappedFlowPlacement(items: [], overflow: nil, lineCount: 0)
        }
        let available = max(maxWidth, 0)
        let tolerance = 1e-6
        var placed: [WrappedFlowPlacement.Item] = []
        var line = 0
        var x = 0.0
        var lineHasItem = false

        for (index, rawWidth) in itemWidths.enumerated() {
            let width = available.isFinite ? min(rawWidth, available) : rawWidth
            if !lineHasItem {
                placed.append(.init(index: index, line: line, x: 0, width: width))
                x = width
                lineHasItem = true
            } else if x + spacing + width <= available + tolerance {
                placed.append(.init(index: index, line: line, x: x + spacing, width: width))
                x += spacing + width
            } else if line + 1 < maxLines {
                line += 1
                placed.append(.init(index: index, line: line, x: 0, width: width))
                x = width
                lineHasItem = true
            } else {
                break
            }
        }

        if placed.count == totalCount {
            let lines = placed.last.map { $0.line + 1 } ?? 0
            return WrappedFlowPlacement(items: placed, overflow: nil, lineCount: lines)
        }

        while true {
            let hidden = totalCount - placed.count
            let badge = available.isFinite ? min(overflowWidth(hidden), available) : overflowWidth(hidden)

            guard let last = placed.last else {
                return WrappedFlowPlacement(
                    items: [],
                    overflow: .init(hidden: hidden, line: 0, x: 0, width: badge),
                    lineCount: 1
                )
            }

            let afterLast = last.x + last.width + spacing
            if afterLast + badge <= available + tolerance {
                return WrappedFlowPlacement(
                    items: placed,
                    overflow: .init(hidden: hidden, line: last.line, x: afterLast, width: badge),
                    lineCount: last.line + 1
                )
            }

            if last.line + 1 < maxLines {
                return WrappedFlowPlacement(
                    items: placed,
                    overflow: .init(hidden: hidden, line: last.line + 1, x: 0, width: badge),
                    lineCount: last.line + 2
                )
            }

            if last.x == 0, available.isFinite {
                let truncated = available - spacing - badge
                if truncated >= minTruncatedWidth {
                    placed[placed.count - 1] = .init(index: last.index, line: last.line, x: 0, width: truncated)
                    return WrappedFlowPlacement(
                        items: placed,
                        overflow: .init(hidden: hidden, line: last.line, x: truncated + spacing, width: badge),
                        lineCount: last.line + 1
                    )
                }
            }

            placed.removeLast()
        }
    }

    /// Create Recipe's starting draft: the selected entries as ingredients at their logged servings.
    static func recipeDraft(_ entries: [FoodEntry]) -> RecipeDraft {
        var draft = RecipeDraft()
        draft.ingredients = entries.map { .init(RecipeIngredient($0.portion)) }
        return draft
    }

    /// A meal line's Create: the section's foods as a recipe of one serving at the amounts logged, weighed as the
    /// recipe editor weighs a blank Total Weight. Quick adds stay out, as they stay out of the meal.
    static func mealRecipe(_ name: String, from entries: [FoodEntry]) -> Recipe {
        var recipe = Recipe(name: name)
        recipe.ingredients = entries.filter { $0.food.source != .quickAdd }.map { RecipeIngredient($0.portion) }
        let grams = RecipeMath.ingredientGrams(recipe.ingredients)
        recipe.cookedGrams = grams > 0 ? grams : nil
        return recipe
    }

    /// What saving Create Recipe logs in place of the selection: the whole batch, at the earliest selected entry's
    /// day, minute, and section. The selection was the whole recipe, so a recipe made to serve 4 logs 4 servings and
    /// the day's totals stay put; a recipe of 1 serving is the owner's "1 serving of the recipe".
    static func replacement(for entries: [FoodEntry], with recipe: Recipe) -> FoodEntry? {
        guard let first = entries.min(by: { ($0.day, $0.minute) < ($1.day, $1.minute) }) else { return nil }
        let measure = recipe.nutrition.measures[0]
        let batch = Serving(measure: measure, quantity: recipe.servings * measure.quantity / measure.servings)
        return FoodEntry(FoodPortion(recipe.snapshot, serving: batch), day: first.day, minute: first.minute, section: first.section)
    }

    /// The entry to bring into view after the day's entries changed: the last one in the timeline that was not there
    /// before. Nil when nothing was added.
    static func added(from old: [FoodEntry], to new: [FoodEntry]) -> UUID? {
        let before = Set(old.map(\.id))
        return new.last { !before.contains($0.id) }?.id
    }

    /// How many day pills the header row shows in `width`: as many as fit at `minPill` or wider, an odd count so the
    /// selected day has as many days on each side, and at least three.
    static func stripCount(width: Double, minPill: Double, spacing: Double) -> Int {
        let fit = Int((width + spacing) / (minPill + spacing))
        return max(3, fit.isMultiple(of: 2) ? fit - 1 : fit)
    }

    /// How far the header row has slid away on a page scrolled `offset` down, for a row `row` tall and `maxOffset` of
    /// scrolling. The row tracks the content 1:1, so it scrolls away as if it were the timeline's first row; the page
    /// keeps its top margin either way, so sliding never resizes anything mid-drag. A day too short to scroll the row
    /// all the way out keeps it, so the row never rests half hidden.
    static func headerSlide(offset: Double, row: Double, maxOffset: Double) -> Double {
        maxOffset < row ? 0 : min(max(offset, 0), row)
    }

    /// Where a scroll that would come to rest at `target` stops instead: never with the header row half slid away.
    static func headerSnap(target: Double, row: Double, maxOffset: Double) -> Double {
        guard maxOffset >= row, target > 0, target < row else { return target }
        return target < row / 2 ? 0 : row
    }

    /// The bar's full length for `value` against `range`: the target sits at 60% of the track, as MacroFactor draws
    /// its target tick, and an amount past the end stretches the track. A nutrient without a target has no bar, even
    /// with a floor or ceiling: an empty track under "No Target" read as broken (2026-11-18).
    static func barMaximum(value: Double, range: NutrientRange) -> Double? {
        guard let target = range.target, target > 0 else { return nil }
        return max(target / 0.6, value)
    }
}

extension NutrientTargets {
    /// The summary's lines for the day, the one way every screen that measures nutrients against the owner's targets
    /// gets them: the Food Log's summary, the logger's banner and plate, Impact on Targets, and the Dashboard's Today,
    /// Daily, and Weekly Nutrition. `columns` is `summaryNutrients`.
    func summary(_ amounts: NutrientAmounts, plate: NutrientAmounts? = nil, columns: [NutrientID], showOverages: Bool) -> [MacroLine] {
        FoodLog.summary(amounts, plate: plate, nutrients: columns, targets: goals(columns), showOverages: showOverages)
    }

    func summary(_ amounts: NutrientAmounts, plate: NutrientAmounts? = nil, settings: AppSettings) -> [MacroLine] {
        summary(amounts, plate: plate, columns: settings.nutrition.summaryNutrients, showOverages: settings.nutrition.showOverages)
    }
}
