import Foundation
import Testing
@testable import Core

private func start(_ text: String) -> Date { utc.startOfDay(for: day(text)) }

private func goal(to target: Double?, from text: String = "2026-10-01", kind: NutritionGoal.Kind = .lose) -> NutritionGoal {
    NutritionGoal(kind: kind, targetWeightKg: target, ratePercentPerWeek: kind == .gain ? 0.5 : -0.5, startedOn: CalendarDay(text)!)
}

/// One value a day from 2026-10-01, `perDay` apart; binary-exact steps keep the dates exact.
private func trend(from kg: Double, perDay: Double, days: Int) -> [DatedValue] {
    (0..<days).map { DatedValue(date: utc.date(byAdding: .day, value: $0, to: start("2026-10-01"))!, value: kg + perDay * Double($0)) }
}

struct GoalOutlookTests {
    @Test func thePlanCompoundsTheGoalRateFromTheStartWeightUntilTheTargetAndIsEmptyWithoutADistance() {
        let plan = NutritionMetrics.plan(goal: goal(to: 95), startKg: 100, start: start("2026-10-01"), calendar: utc)
        #expect(plan.count == 12)
        #expect(plan.first == DatedValue(date: start("2026-10-01"), value: 100))
        #expect(abs(plan[1].value - 99.5) < 1e-9)
        #expect(abs(plan[2].value - 99.0025) < 1e-9)
        // The engine's estimate: ln(0.95) / ln(0.995) weeks, 72 days.
        #expect(plan.last == DatedValue(date: start("2026-12-12"), value: 95))
        #expect(NutritionMetrics.plan(goal: goal(to: 95, kind: .maintain), startKg: 100, start: start("2026-10-01"), calendar: utc).isEmpty)
        #expect(NutritionMetrics.plan(goal: goal(to: 101), startKg: 100, start: start("2026-10-01"), calendar: utc).isEmpty)
    }

    @Test func theTargetDateProjectsTheLastThreeWeeksOfTrendFromToday() throws {
        let points = trend(from: 100, perDay: -0.125, days: 30)
        let outlook = try #require(NutritionMetrics.goalOutlook(trend: points, goal: goal(to: 94.625, from: "2026-10-10"), now: day("2026-10-30"), calendar: utc))
        #expect(outlook.currentKg == 96.375)
        #expect(outlook.weeklyChangeKg == -0.875)
        #expect(outlook.estimate == .on(start("2026-11-13")))
        #expect(outlook.trend.first?.date == start("2026-10-10"))
        #expect(outlook.plan.first?.value == 98.875)
    }

    @Test func aTrendThatIsThereAwayFlatTooSlowOrTooShortGetsNoDate() {
        func estimate(_ goal: NutritionGoal, _ current: Double, _ weekly: Double?) -> NutritionMetrics.GoalOutlook.Estimate {
            NutritionMetrics.estimate(goal: goal, currentKg: current, weeklyChangeKg: weekly, now: day("2026-10-30"), calendar: utc)
        }
        #expect(estimate(goal(to: 97), 96.5, -0.5) == .reached)
        #expect(estimate(goal(to: 90, kind: .gain), 96.5, 0.5) == .reached)
        #expect(estimate(goal(to: 90), 96.5, 0.5) == .away)
        #expect(estimate(goal(to: 100, kind: .gain), 96.5, -0.5) == .away)
        #expect(estimate(goal(to: 90), 96.5, 0) == .stalled)
        #expect(estimate(goal(to: 90), 96.5, -0.05) == .stalled)
        #expect(estimate(goal(to: 90), 96.5, nil) == .unknown)
        #expect(estimate(goal(to: 90, kind: .maintain), 96.5, -0.5) == .maintaining)
        #expect(estimate(goal(to: 100, kind: .gain), 96.5, 0.5) == .on(start("2026-12-18")))
    }
}
