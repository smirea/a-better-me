import Charts
import Feedback
import SwiftUI

/// The Dashboard's Strategy section: the trend since the goal began against the dashed path the goal asks for, and the
/// day the trend reaches the target at its recent rate. Without a goal it draws nothing, as an empty section does.
struct StrategyDashboardChart: View {
    private var values = DashboardValues()

    var body: some View {
        if let outlook = values.goalOutlook {
            let unit = values.context.unit
            NavigationLink(value: SettingsRoute.strategy) {
                VStack(alignment: .leading, spacing: 12) {
                    SectionHeader(DashboardSection.strategy.title) {
                        Image(systemName: "chevron.forward")
                            .font(.footnote.weight(.semibold))
                            .foregroundStyle(Theme.textTertiary)
                    }
                    HStack(alignment: .top) {
                        StatView(title: trendCaption(outlook, unit), value: unit.fromKg(outlook.currentKg).dashboardText, unit: unit.rawValue)
                        StatView(title: "Goal", value: outlook.goal.targetWeightKg.map { unit.fromKg($0).dashboardText } ?? "--", unit: unit.rawValue)
                        estimateStat(outlook, unit)
                    }
                    StrategyChart(outlook: outlook, unit: unit, today: values.context.today)
                        .frame(height: 180)
                    ChartLegend(items: legend(outlook))
                }
                .contentShape(.rect)
            }
            .buttonStyle(.plain)
            .padding(.horizontal, Theme.margin)
            .accessibilityLabel("Strategy")
            .feedback(self)
        }
    }

    private func trendCaption(_ outlook: NutritionMetrics.GoalOutlook, _ unit: WeightUnit) -> String {
        guard let weekly = outlook.weeklyChangeKg else { return "Trend" }
        return "Trend · \(StrategyFormat.signed(unit.fromKg(weekly), digits: 1...1)) \(unit.rawValue)/wk"
    }

    @ViewBuilder
    private func estimateStat(_ outlook: NutritionMetrics.GoalOutlook, _ unit: WeightUnit) -> some View {
        switch outlook.estimate {
        case let .on(date):
            StatView(title: pace(date, plan: outlook.plan.last?.date), value: "~\(date.formatted(.dateTime.month(.abbreviated).day()))", unit: year(date))
        case .reached: StatView(title: "Target Date", value: "Reached")
        case .away: StatView(title: "Target Date", value: "Moving away")
        case .stalled: StatView(title: "Target Date", value: "2+ years")
        case .unknown: StatView(title: "Target Date", value: "--")
        case .maintaining:
            let offset = outlook.goal.targetWeightKg.map { outlook.currentKg - $0 }
            StatView(title: "From Goal", value: offset.map { StrategyFormat.signed(unit.fromKg($0), digits: 1...1) } ?? "--", unit: unit.rawValue)
        }
    }

    private func legend(_ outlook: NutritionMetrics.GoalOutlook) -> [ChartLegend.Item] {
        var items = [ChartLegend.Item(title: "Trend", symbol: "line.diagonal", color: Theme.weightTrend)]
        if !outlook.plan.isEmpty { items.append(ChartLegend.Item(title: "Plan", symbol: "line.diagonal", color: Theme.goal)) }
        if case .on = outlook.estimate { items.append(ChartLegend.Item(title: "At current rate", symbol: "circle.fill", color: Theme.textPrimary)) }
        return items
    }

    /// The year only when it is not this one, so a date next year never reads as this year's.
    private func year(_ date: Date) -> String? {
        Calendar.current.isDate(date, equalTo: values.context.today, toGranularity: .year) ? nil : date.formatted(.dateTime.year())
    }

    /// How the estimate compares with the day the plan reaches the target, in whole weeks.
    private func pace(_ date: Date, plan: Date?) -> String {
        guard let plan else { return "Target Date" }
        let weeks = Int((date.timeIntervalSince(plan) / (7 * 86400)).rounded())
        return weeks == 0 ? "On plan" : "\(abs(weeks)) wk \(weeks > 0 ? "behind" : "ahead of") plan"
    }
}

private struct StrategyChart: View {
    let outlook: NutritionMetrics.GoalOutlook
    let unit: WeightUnit
    let today: Date
    @ScaledMetric(relativeTo: .caption2) private var labelWidth = 50.0
    @State private var clearance: TimeInterval = 0

    private var projection: Date? {
        guard case let .on(date) = outlook.estimate else { return nil }
        return date
    }

    private func anchor(for date: Date) -> UnitPoint {
        let end = max(today, outlook.plan.last?.date ?? today)
        if end.timeIntervalSince(date) <= clearance / 2 { return .topTrailing }
        let start = outlook.plan.first?.date ?? outlook.trend.first?.date ?? today
        return date.timeIntervalSince(start) <= clearance / 2 ? .topLeading : .top
    }

    private func fitsBesideProjection(_ date: Date) -> Bool {
        guard let projection else { return true }
        // An inward-facing edge label occupies a full width on one side, plus half the centered tick.
        let widths = anchor(for: projection) == .top ? 1.0 : 1.5
        return abs(date.timeIntervalSince(projection)) > clearance * widths
    }

    var body: some View {
        Chart {
            if let target = outlook.goal.targetWeightKg {
                RuleMark(y: .value("Goal", unit.fromKg(target)))
                    .foregroundStyle(Theme.textTertiary)
                    .lineStyle(StrokeStyle(lineWidth: 0.75, dash: [2, 3]))
            }
            ForEach(outlook.plan, id: \.date) { point in
                LineMark(x: .value("Day", point.date), y: .value("Weight", unit.fromKg(point.value)), series: .value("Series", "Plan"))
                    .foregroundStyle(Theme.goal)
                    .lineStyle(StrokeStyle(lineWidth: 1.5, dash: [5, 4]))
            }
            ForEach(outlook.trend, id: \.date) { point in
                LineMark(x: .value("Day", point.date), y: .value("Weight", unit.fromKg(point.value)), series: .value("Series", "Trend"))
                    .foregroundStyle(Theme.weightTrend)
                    .lineStyle(StrokeStyle(lineWidth: 2))
                    .interpolationMethod(.monotone)
            }
            if let date = projection, let target = outlook.goal.targetWeightKg {
                ForEach([(today, outlook.currentKg), (date, target)], id: \.0) { day, kg in
                    LineMark(x: .value("Day", day), y: .value("Weight", unit.fromKg(kg)), series: .value("Series", "Projection"))
                        .foregroundStyle(Theme.weightTrend.opacity(0.6))
                        .lineStyle(StrokeStyle(lineWidth: 1.5, dash: [1, 3]))
                }
                PointMark(x: .value("Day", date), y: .value("Weight", unit.fromKg(target)))
                    .foregroundStyle(Theme.textPrimary)
                    .symbolSize(36)
            }
        }
        .chartYScale(domain: .automatic(includesZero: false))
        .chartXAxis {
            AxisMarks(values: .automatic(desiredCount: 4)) { tick in
                if let date = tick.as(Date.self), fitsBesideProjection(date) {
                    AxisValueLabel(format: .dateTime.month(.abbreviated).day(), centered: false, anchor: .top)
                        .foregroundStyle(Theme.textSecondary)
                }
            }
            if let projection {
                AxisMarks(values: [projection]) {
                    AxisValueLabel(centered: false, anchor: anchor(for: projection), collisionResolution: .disabled) {
                        Text(projection, format: .dateTime.month(.abbreviated).day())
                    }
                    .foregroundStyle(Theme.textPrimary)
                }
            }
        }
        .chartBackground { proxy in
            if projection != nil, let left = proxy.value(atX: 0, as: Date.self),
               let next = proxy.value(atX: labelWidth, as: Date.self) {
                Color.clear.onChange(of: abs(next.timeIntervalSince(left)), initial: true) { _, span in clearance = span }
            }
        }
        .themedYAxis(goal: outlook.goal.targetWeightKg.map(unit.fromKg))
        .dashboardScrubbing([
            ("Trend", Theme.weightTrend, outlook.trend),
            ("Plan", Theme.goal, outlook.plan),
            ("At current rate", Theme.textPrimary, projection.flatMap { date in
                outlook.goal.targetWeightKg.map { [DatedValue(date: date, value: $0)] }
            } ?? []),
        ]) { "\(unit.fromKg($0).dashboardText) \(unit.rawValue)" }
        .accessibilityLabel("Trend weight against the goal's plan")
        .feedback("Strategy Chart", data: outlook.trend.count)
    }
}
