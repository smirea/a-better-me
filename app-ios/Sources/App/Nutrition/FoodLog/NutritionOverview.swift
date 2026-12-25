import Feedback
import SwiftUI

/// Every visible nutrient against its target for the day, or as a daily average over the week, month, three months,
/// or year that ends on it. Today can list each nutrient's top three contributors.
struct NutritionOverview: View {
    enum Period: Int, CaseIterable, Identifiable {
        case today = 1, week = 7, month = 30, quarter = 90, year = 365

        var id: Self { self }

        /// Short, as the Dashboard's range picker writes them, so the five fit one segmented control.
        var title: String {
            switch self {
            case .today: "Day"
            case .week: "1W"
            case .month: "1M"
            case .quarter: "3M"
            case .year: "1Y"
            }
        }

        var accessibilityTitle: String {
            switch self {
            case .today: "Today"
            case .week: "1 Week"
            case .month: "1 Month"
            case .quarter: "3 Months"
            case .year: "1 Year"
            }
        }
    }

    let day: CalendarDay

    @State private var period = Period.today
    @State private var contributors = false

    var body: some View {
        OverviewList(day: day, period: period, contributors: period == .today && contributors)
            .id(period)
            .id(day)
            .safeAreaBar(edge: .top) {
                Picker("Period", selection: $period) {
                    ForEach(Period.allCases) { Text($0.title).accessibilityLabel($0.accessibilityTitle).tag($0) }
                }
                .pickerStyle(.segmented)
                .padding(.horizontal, Theme.margin)
                .padding(.bottom, 8)
            }
            .detailTitle("Nutrition Overview")
            .toolbar {
                // Contributors are listed for a single day only.
                ToolbarItem {
                    Toggle("Contributors", systemImage: "list.bullet.indent", isOn: $contributors)
                        .toggleStyle(.button)
                        .disabled(period != .today)
                }
            }
        .feedback(self)
    }
}

private struct OverviewList: View {
    private struct AmountsKey: Equatable {
        let day: CalendarDay
        let period: NutritionOverview.Period
        let entries: [LoggedFood]
        let rows: [NutritionDay]
    }

    private struct ContributorsKey: Equatable {
        let entries: [LoggedFood]
        let hideAdditional: Bool
    }

    let day: CalendarDay
    let period: NutritionOverview.Period
    let contributors: Bool

    private var owner = OwnerTargets()
    @Observe private var entries: [LoggedFood]
    @Observe private var rows: [NutritionDay]
    @State private var cachedAmounts = ViewMemo<AmountsKey, NutrientAmounts>()
    @State private var cachedContributors = ViewMemo<ContributorsKey, [NutrientID: [Contributor]]>()

    init(day: CalendarDay, period: NutritionOverview.Period, contributors: Bool) {
        self.day = day
        self.period = period
        self.contributors = contributors
        let start = day.adding(days: 1 - period.rawValue)
        // A day is read before the first frame; a year of them would hold it up.
        _entries = Observe(LoggedFood.between(start, day), async: period != .today)
        _rows = Observe(NutritionDay.between(start, day), async: period != .today)
    }

    var body: some View {
        let amounts = cachedAmounts(AmountsKey(day: day, period: period, entries: entries, rows: rows)) {
            if period == .today {
                return (rows.first { $0.id == day } ?? NutritionDay(id: day)).totals(entries)
            }
            let days = (0..<period.rawValue).map { day.adding(days: -$0) }
            return FoodLog.dailyAverage(entries, rows: rows, days: days)
        }
        let hideAdditional = owner.settings.nutrition.hideAdditionalNutrients
        let listRows = hideAdditional ? NutrientListRow.macros : NutrientListRow.all
        let contributorsByNutrient: [NutrientID: [Contributor]]? = contributors
            ? cachedContributors(ContributorsKey(entries: entries, hideAdditional: hideAdditional)) {
                let ids = listRows.compactMap { row -> NutrientID? in
                    if case let .nutrient(nutrient, _, _) = row { nutrient.id } else { nil }
                }
                return FoodLog.contributors(entries, for: ids, limit: 3)
            }
            : nil
        let targets = owner.on(day)
        List {
            NutrientList(rows: listRows) { nutrient in
                let row = NutrientRow(
                    nutrient: nutrient, value: amounts.amount(of: nutrient.id) ?? 0, range: targets.range(nutrient.id),
                    contributors: contributorsByNutrient.map { $0[nutrient.id] ?? [] }
                )
                if contributors {
                    NavigationLink(value: FoodLogRoute.contributors(nutrient.id)) { row }
                } else {
                    row
                }
            }
        }
        .flatList()
        .nutrientTableList()
    }
}

/// Every food that gave the day some of a nutrient, largest first.
struct ContributorsView: View {
    private struct Key: Equatable {
        let entries: [LoggedFood]
        let nutrient: NutrientID
    }

    let day: CalendarDay
    let nutrient: NutrientID

    @Observe private var entries: [LoggedFood]
    @State private var cached = ViewMemo<Key, [Contributor]>()

    init(day: CalendarDay, nutrient: NutrientID) {
        self.day = day
        self.nutrient = nutrient
        _entries = Observe(LoggedFood.on(day))
    }

    var body: some View {
        let info = NutrientRegistry.nutrient(nutrient)
        let contributors = cached(Key(entries: entries, nutrient: nutrient)) {
            FoodLog.contributors(entries, of: nutrient)
        }
        List {
            ThemedSection {
                ForEach(contributors) { contributor in
                    LabeledContent {
                        Text(info.map { NutritionFormat.amount(contributor.amount, $0.unit) } ?? NutritionFormat.amount(contributor.amount))
                            .monospacedDigit()
                    } label: {
                        HStack(spacing: 12) {
                            FoodIcon(contributor: contributor)
                            Text(contributor.name)
                        }
                    }
                    .accessibilityElement(children: .combine)
                }
            }
        }
        .flatList()
        .overlay {
            if contributors.isEmpty {
                ContentUnavailableView("No Contributors", systemImage: "fork.knife")
            }
        }
        .detailTitle(info?.name ?? "Contributors")
        .feedback(self)
    }
}
