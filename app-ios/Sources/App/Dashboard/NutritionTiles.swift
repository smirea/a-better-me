import Feedback
import SwiftUI

struct NutritionCardView: View {
    let card: NutritionCard
    private var values = DashboardValues()

    init(card: NutritionCard) { self.card = card }

    var body: some View {
        Group {
            if let id = card.nutrient, let nutrient = NutrientRegistry.nutrient(id) {
                let tile = values.nutrientTile(card)
                NavigationLink(value: DashboardRoute.nutrient(id)) {
                    DashboardCard(title: nutrient.name, period: "Today", value: tile.text, unit: tile.unit) {
                        TileBar(value: tile.consumed, range: tile.range, color: id.color)
                    }
                }
            } else if card.nutrient == nil {
                let macros = values.macrosCard
                NavigationLink(value: DashboardRoute.macros) {
                    DashboardCard(title: "Macros", period: "Last 7 Days", value: macros.text, unit: "cal avg") {
                        MiniStackedBars(days: macros.days, colors: [Theme.protein, Theme.fat, Theme.carbs])
                    }
                }
            }
        }
        .feedback(self)
    }
}

struct BodyMetricCardView: View {
    let card: BodyMetricCard
    private var values = DashboardValues()

    init(card: BodyMetricCard) { self.card = card }

    var body: some View {
        Group {
            if card == .scaleWeight {
                let entries = values.scaleWeightCard
                NavigationLink(value: DashboardRoute.scaleWeight) {
                    DashboardCard(title: "Scale Weight", period: "Last 7 Entries", value: entries.text, unit: values.context.unit.rawValue) {
                        MiniLine(values: entries.values, color: Theme.green, unit: values.context.unit.rawValue, entry: "Entry")
                    }
                }
            } else {
                let entries = values.bodyMetricCard(card)
                NavigationLink(value: DashboardRoute.bodyMetric(card)) {
                    DashboardCard(title: card.title, period: "Last 7 Entries", value: entries.text, unit: values.bodyMetricUnit(card)) {
                        MiniLine(values: entries.values, color: Theme.green, unit: values.bodyMetricUnit(card), entry: "Entry")
                    }
                }
            }
        }
        .feedback(self)
    }
}

/// The Food Log's nutrient bar, centered in a card's chart area; a nutrient without a target has none, as in the list.
private struct TileBar: View {
    let value: Double
    let range: NutrientRange
    let color: Color

    var body: some View {
        if let maximum = FoodLog.barMaximum(value: value, range: range) {
            NutrientBar(value: value, range: range, maximum: maximum, color: color)
                .frame(maxHeight: .infinity)
        }
    }
}

/// Calories from protein, fat, and carbs stacked per day, carbs at the bottom as MacroFactor draws them.
struct MiniStackedBars: View {
    @Environment(\.localToday) private var today
    let days: [[Double]]
    let colors: [Color]

    var body: some View {
        Canvas { context, size in
            guard !days.isEmpty else { return }
            let top = max(days.map { $0.reduce(0, +) }.max() ?? 0, 1)
            let band = size.width / CGFloat(days.count)
            for (index, parts) in days.enumerated() {
                var y = size.height
                for (part, color) in zip(parts, colors).reversed() where part > 0 {
                    let height = size.height * part / top
                    y -= height
                    context.fill(Rectangle().path(in: CGRect(x: band * (CGFloat(index) + 0.15), y: y, width: band * 0.7, height: height)), with: .color(color))
                }
            }
        }
        .scrubColumns(days.count) { index in
            .sample(index, count: days.count, entry: nil, today: today, value: "\(days[index].reduce(0, +).wholeText) cal", color: Theme.calories)
        }
        .accessibilityHidden(true)
    }
}

struct NutrientTodaySection: View {
    private struct ContributorsKey: Equatable {
        let entries: [LoggedFood]
        let nutrient: NutrientID
    }

    let summary: NutrientSummary
    @Observe private var entries: [LoggedFood]
    @State private var showingAbout = false
    @State private var cachedContributors = ViewMemo<ContributorsKey, [Contributor]>()

    init(summary: NutrientSummary) {
        self.summary = summary
        _entries = Observe(LoggedFood.on(summary.today))
    }

    var body: some View {
        let contributors = cachedContributors(ContributorsKey(entries: entries, nutrient: summary.nutrient)) {
            FoodLog.contributors(entries, of: summary.nutrient, limit: 3)
        }
        FlatSection("\(summary.name) Today", spacing: 12) {
            Button("About Nutrient Goals", systemImage: "info.circle") { showingAbout = true }
                .labelStyle(.iconOnly)
                .foregroundStyle(Theme.textSecondary)
        } content: {
            VStack(alignment: .leading, spacing: 10) {
                HStack(alignment: .firstTextBaseline) {
                    Text(amountText).font(AppFont.number(17))
                    Spacer()
                    if let target = summary.range.target, target > 0 {
                        Text("\((summary.consumedToday / target * 100).wholeText)%").font(AppFont.number(15)).foregroundStyle(Theme.textSecondary)
                    }
                }
                TileBar(value: summary.consumedToday, range: summary.range, color: summary.nutrient.color).frame(height: 16)
                if summary.range.floor != nil || summary.range.ceiling != nil {
                    HStack {
                        if let floor = summary.range.floor { Text("Floor \(floor.dashboardText) \(summary.unit)") }
                        Spacer()
                        if let ceiling = summary.range.ceiling { Text("Ceiling \(ceiling.dashboardText) \(summary.unit)") }
                    }
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
                }
                if !contributors.isEmpty {
                    Divider().overlay(Theme.separator)
                    ForEach(contributors) { item in
                        HStack(spacing: 10) {
                            FoodIcon(contributor: item, size: 24)
                            Text(item.name).font(AppFont.rowTitle).lineLimit(1)
                            Spacer(minLength: 8)
                            Text("\(item.amount.dashboardText) \(summary.unit)")
                                .font(AppFont.number(15))
                                .foregroundStyle(Theme.textSecondary)
                                .layoutPriority(1)
                        }
                        .accessibilityElement(children: .combine)
                    }
                }
            }
        }
        .sheet(isPresented: $showingAbout) { AboutNutrientGoalsSheet() }
        .feedback(self)
    }

    private var amountText: String {
        let consumed = summary.consumedToday.dashboardText
        guard let target = summary.range.target else { return "\(consumed) \(summary.unit)" }
        return "\(consumed) / \(target.dashboardText) \(summary.unit)"
    }
}

private struct AboutNutrientGoalsSheet: View {
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            List {
                ThemedSection {
                    LabeledContent("Floor", value: "A practical minimum: the lower threshold intake, below which nearly everyone falls short.")
                    LabeledContent("Target", value: "The recommended intake (RDA or AI), enough for about 98% of people.")
                    LabeledContent("Ceiling", value: "The tolerable upper intake level. Going over regularly may cause harm.")
                }
            }
            .flatList()
            .detailTitle("About Nutrient Goals")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) { dismiss() }
                }
            }
        }
        .presentationDetents([.medium])
        .feedback(self)
    }
}

struct MacroSplitList: View {
    struct Day: Identifiable {
        let date: Date
        let split: TileMetrics.MacroSplit
        var id: Date { date }
    }

    let days: [(date: Date, split: TileMetrics.MacroSplit)]

    var body: some View {
        let items = days.map { Day(date: $0.date, split: $0.split) }
        TruncatedList("Macro Split", items: items) { MacroSplitRow(day: $0) } destination: {
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 0) {
                    ForEach(Array(items.enumerated()), id: \.element.id) { index, day in
                        if index > 0 { Divider().overlay(Theme.separator) }
                        MacroSplitRow(day: day)
                    }
                }
                .padding(.horizontal, Theme.margin)
            }
            .background(Theme.background)
            .detailTitle("Macro Split")
        }
        .feedback("Macro Split", data: "\(days.count) days")
    }
}

private struct MacroSplitRow: View {
    let day: MacroSplitList.Day

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(day.date.formatted(.dateTime.weekday().month().day())).font(AppFont.rowTitle)
                Spacer()
                Text(day.split.text).font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary)
            }
            GeometryReader { proxy in
                HStack(spacing: 2) {
                    Theme.protein.frame(width: proxy.size.width * day.split.protein)
                    Theme.fat.frame(width: proxy.size.width * day.split.fat)
                    Theme.carbs
                }
                .clipShape(.capsule)
            }
            .frame(height: 6)
            .accessibilityHidden(true)
        }
        .padding(.vertical, 10)
        .accessibilityElement(children: .combine)
    }
}

struct AllNutritionView: View {
    @Observe(AppSettings.current) private var settings

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 30) {
                DashboardSectionView(title: "Calories & Macros") {
                    NutritionCardView(card: .macros)
                    ForEach(NutrientID.macros, id: \.self) { NutritionCardView(card: NutritionCard(nutrient: $0)) }
                }
                ForEach(NutrientGroup.allCases, id: \.self) { group in
                    let nutrients = NutrientRegistry.all.filter {
                        $0.group == group && !NutrientID.macros.contains($0.id) && settings.nutrition.shows($0.id)
                    }
                    if !nutrients.isEmpty {
                        DashboardSectionView(title: group.title) {
                            ForEach(nutrients) { NutritionCardView(card: NutritionCard(nutrient: $0.id)) }
                        }
                    }
                }
            }
            .padding(.vertical, 16)
        }
        .background(Theme.background)
        .detailTitle("Nutrition")
        .feedback(self)
    }
}

struct AllBodyMetricsView: View {
    @Observe(AppSettings.current) private var settings
    @State private var logging = false

    var body: some View {
        let cards = BodyMetricCard.available(visible: settings.nutrition.visibleBodyMetrics)
        let groups = Dictionary(grouping: cards, by: \.group)
        ScrollView {
            VStack(alignment: .leading, spacing: 30) {
                ForEach(BodyMetricGroup.allCases, id: \.self) { group in
                    if let cards = groups[group] {
                        DashboardSectionView(title: group.rawValue) {
                            ForEach(cards, id: \.self) { BodyMetricCardView(card: $0) }
                        }
                    }
                }
            }
            .padding(.vertical, 16)
        }
        .background(Theme.background)
        .detailTitle("Body Metrics")
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button("Log Measurements", systemImage: "plus") { logging = true }
            }
        }
        .sheet(isPresented: $logging) { BodyMetricsLogSheet() }
        .feedback(self)
    }
}

extension DashboardValues {
    func bodyMetricUnit(_ card: BodyMetricCard) -> String {
        card.unit(weight: context.unit, height: nutritionSettings.heightUnit)
    }
}
