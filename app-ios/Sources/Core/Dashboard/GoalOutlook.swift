import Foundation

extension NutritionMetrics {
    /// The Dashboard's Strategy chart: the trend since the goal began against the path the goal asks for, and when the
    /// trend reaches the target at its recent rate. See docs/decisions/nutrition.md "Dashboard".
    struct GoalOutlook: Equatable {
        enum Estimate: Equatable {
            case reached
            /// The day the trend reaches the target at its weekly change over the last three weeks.
            case on(Date)
            case away
            /// Flat, or further out than `stalledDays` at the recent rate.
            case stalled
            /// Under three weeks of trend.
            case unknown
            case maintaining
        }

        var goal: NutritionGoal
        /// One value per day from the goal's start through today, in kg.
        var trend: [DatedValue]
        /// The goal's rate compounding weekly from the trend on its start day until the target; empty for maintenance or a start already past the target.
        var plan: [DatedValue]
        var currentKg: Double
        var weeklyChangeKg: Double?
        var estimate: Estimate
    }

    /// Past two years a date reads as false precision: a slightly different week moves it by months.
    static let stalledDays = 730

    static func goalOutlook(trend: [DatedValue], goal: NutritionGoal, now: Date, calendar: Calendar) -> GoalOutlook? {
        let start = goal.startedOn.date(in: calendar)
        guard let startKg = value(trend, on: start), let insights = weightInsights(trend: trend, now: now, calendar: calendar) else { return nil }
        let current = insights.currentKg
        let weekly = insights.weeklyChangeKg
        let since = trend.filter { $0.date >= start }
        return GoalOutlook(
            goal: goal,
            trend: since.isEmpty ? [DatedValue(date: calendar.startOfDay(for: now), value: current)] : since,
            plan: plan(goal: goal, startKg: startKg, start: start, calendar: calendar),
            currentKg: current,
            weeklyChangeKg: weekly,
            estimate: estimate(goal: goal, currentKg: current, weeklyChangeKg: weekly, now: now, calendar: calendar)
        )
    }

    /// Weekly points, so the line bends as the rate shrinks with the weight, ending on the target the day the engine's
    /// `estimatedDays` puts it.
    static func plan(goal: NutritionGoal, startKg: Double, start: Date, calendar: Calendar) -> [DatedValue] {
        let engine = goal.engine
        // Zero days means the goal started at or past its target (an edit moved the target), so there is no path to draw.
        guard let target = goal.targetWeightKg, let days = NutritionEngine.Targets.estimatedDays(goal: engine, weightKg: startKg), days > 0 else { return [] }
        let factor = 1 + (goal.kind == .lose ? -1 : 1) * engine.ratePercentPerWeek / 100
        var points = stride(from: 0, to: days, by: 7).map { day in
            DatedValue(date: calendar.date(byAdding: .day, value: day, to: start)!, value: startKg * pow(factor, Double(day) / 7))
        }
        points.append(DatedValue(date: calendar.date(byAdding: .day, value: days, to: start)!, value: target))
        return points
    }

    static func estimate(goal: NutritionGoal, currentKg: Double, weeklyChangeKg: Double?, now: Date, calendar: Calendar) -> GoalOutlook.Estimate {
        guard goal.kind != .maintain, let target = goal.targetWeightKg else { return .maintaining }
        let remaining = target - currentKg
        if goal.kind == .lose ? remaining >= 0 : remaining <= 0 { return .reached }
        guard let weekly = weeklyChangeKg else { return .unknown }
        guard weekly != 0 else { return .stalled }
        guard (remaining < 0) == (weekly < 0) else { return .away }
        let days = Int((remaining / weekly * 7).rounded(.up))
        guard days <= stalledDays else { return .stalled }
        return .on(calendar.date(byAdding: .day, value: days, to: calendar.startOfDay(for: now))!)
    }
}
