import Foundation
import Testing
@testable import Core

struct NutritionModelTests {
    @Test func calendarDaysParseStrictlyAndCountInIsoWeekdays() {
        #expect(CalendarDay("2026-02-30") == nil)
        #expect(CalendarDay("2026-1-05") == nil)
        #expect(CalendarDay("2026-10-26T00:00") == nil)
        #expect(calendarDay("2026-10-26").weekday == 1)
        #expect(calendarDay("2026-11-01").weekday == 7)
        #expect(calendarDay("2026-12-31").adding(days: 1).description == "2027-01-01")
        #expect(calendarDay("2026-03-01").adding(days: -1).description == "2026-02-28")
        #expect(calendarDay("2026-09-30") < calendarDay("2026-10-01"))
    }

    @Test func aNutrientTableListsEveryNutrientOnce() {
        let listed = NutrientListRow.all.compactMap { row -> NutrientID? in
            if case let .nutrient(nutrient, _, _) = row { nutrient.id } else { nil }
        }
        #expect(listed.count == Set(listed).count)
        #expect(Set(listed) == Set(NutrientRegistry.all.map(\.id)))
    }

    @Test func aFoodsTableHidesAmountsUnderPointTwoOfAUnitOrTwoPercentOfAVitaminsTargetUntilAskedForAll() {
        let amounts: NutrientAmounts = [.energy: 0, .fat: 0, "621": 0.1, "606": 0.2, "601": 0.1, "312": 0.1, "301": 0.1, "418": 0.1]
        func listed(_ rows: [NutrientListRow]) -> Set<NutrientID> {
            Set(rows.compactMap { if case let .nutrient(nutrient, _, _) = $0 { nutrient.id } else { nil } })
        }
        let significant = NutrientListRow.rows(for: amounts, all: false, listsUnreported: false)
        #expect(listed(significant.rows) == [.energy, .fat, "606", "312", "418"])
        #expect(significant.hidden == 3)
        #expect(listed(NutrientListRow.rows(for: amounts, all: true, listsUnreported: false).rows) == Set(amounts.keys))
        let recipe = NutrientListRow.rows(for: amounts, all: false, listsUnreported: true)
        #expect(recipe.hidden == NutrientRegistry.all.count - 5)
        #expect(listed(NutrientListRow.rows(for: amounts, all: true, listsUnreported: true).rows).count == NutrientRegistry.all.count)
    }

    @Test func netCarbsAreDerivedUnlessReported() {
        #expect(yogurt.version.contents.nutrients!.amount(of: .netCarbs) == 10)
        #expect(([.carbs: 12, .fiber: 2, .netCarbs: 7] as NutrientAmounts).amount(of: .netCarbs) == 7)
        #expect(([.fiber: 2] as NutrientAmounts).amount(of: .netCarbs) == nil)
        let mixed = ([.carbs: 12, .fiber: 2, .netCarbs: 7] as NutrientAmounts) + [.carbs: 20, .fiber: 5]
        #expect(mixed.amount(of: .netCarbs) == 22)
        #expect((yogurt.version.contents.nutrients! + yogurt.version.contents.nutrients!)[.netCarbs] == nil)
    }

    @Test func derivedNetCarbsLeaveOutSugarAlcoholsAndAllulose() {
        #expect(([.carbs: 8, .sugarAlcohols: 8] as NutrientAmounts).amount(of: .netCarbs) == 0)
        #expect(([.carbs: 20, .fiber: 2, .sugarAlcohols: 5, "er": 9, .allulose: 3] as NutrientAmounts).amount(of: .netCarbs) == 10)
        #expect(([.carbs: 20, "er": 4, "ma": 6] as NutrientAmounts).amount(of: .netCarbs) == 10)
        let summed = ([.carbs: 20, .sugarAlcohols: 10] as NutrientAmounts) + [.carbs: 20, "er": 10]
        #expect(summed.amount(of: .netCarbs) == 20)
    }

    @Test func sugarAlcoholsAndAlluloseSupplyNoCarbCaloriesInTheMacroShares() {
        #expect(([.carbs: 8, .sugarAlcohols: 8] as NutrientAmounts).macroShare(.carbs) == nil)
        let sweetened: NutrientAmounts = [.protein: 10, .carbs: 30, "er": 15, .allulose: 5]
        #expect(sweetened.kcal(from: .carbs) == 40)
        #expect(sweetened.macroShare(.carbs) == 0.5)
    }

    @Test func aDayCountsAsLoggedFastedOrSkipped() {
        let day = calendarDay("2026-10-26")
        let entry = LoggedFood(yogurt, day: day, minute: 8 * 60)
        var marked = NutritionDay(id: day)

        #expect(DayIntake(entries: [entry], day: nil).energy == 180)
        #expect(DayIntake(entries: [], day: nil) == .skipped)
        marked.status = .fasted
        #expect(DayIntake(entries: [], day: marked).energy == 0)
        #expect(DayIntake(entries: [entry], day: marked).energy == 180)
        marked.status = .partial
        #expect(DayIntake(entries: [entry], day: marked) == .skipped)
        marked.override = [.energy: 2100]
        #expect(DayIntake(entries: [entry], day: marked) == .logged([.energy: 2100, .protein: 15, .fat: 6, .carbs: 18, .fiber: 3]))
    }

    @Test func aDayTakesTheLatestPlanStartingOnOrBeforeIt() {
        let goal = NutritionGoal(kind: .lose, targetWeightKg: 75, ratePercentPerWeek: -0.5, startedOn: calendarDay("2026-10-05"))
        var week = WeekTargets(every: DayTarget(energy: 2200, protein: 160, fat: 70, carbs: 230))
        week[6] = DayTarget(energy: 2600, protein: 160, fat: 80, carbs: 300)
        let first = NutritionPlan(from: calendarDay("2026-10-05"), kind: .setup, goal: goal, coaching: CoachingProgram(), targets: week)
        let second = NutritionPlan(
            from: calendarDay("2026-10-19"), kind: .checkIn, goal: goal, coaching: CoachingProgram(),
            targets: WeekTargets(every: DayTarget(energy: 2100, protein: 160, fat: 65, carbs: 220))
        )

        #expect(NutritionPlan.effective(on: calendarDay("2026-10-04"), in: [first, second]) == nil)
        let saturday = calendarDay("2026-10-17")
        #expect(NutritionPlan.effective(on: saturday, in: [second, first])?.target(on: saturday).energy == 2600)
        #expect(NutritionPlan.effective(on: calendarDay("2026-10-19"), in: [first, second])?.id == second.id)
    }

    @Test func aNutrientGoalFallsBackToTheRegistryDefaults() {
        let vitaminC: NutrientID = "401"
        let custom = NutrientGoal(vitaminC, from: calendarDay("2026-10-10"), mode: .custom(NutrientRange(floor: 60, target: 200, ceiling: nil)))
        let backToAuto = NutrientGoal(vitaminC, from: calendarDay("2026-10-20"), mode: .auto)
        let goals = [custom, backToAuto]

        #expect(NutrientGoal.range(vitaminC, on: calendarDay("2026-10-09"), goals: goals, sex: .male, weightKg: nil) == NutrientRange(target: 90, ceiling: 2000))
        #expect(NutrientGoal.range(vitaminC, on: calendarDay("2026-10-15"), goals: goals, sex: .male, weightKg: nil) == NutrientRange(floor: 60, target: 200))
        #expect(NutrientGoal.range(vitaminC, on: calendarDay("2026-10-20"), goals: goals, sex: .female, weightKg: nil) == NutrientRange(target: 75, ceiling: 2000))
        let lysine = NutrientGoal.range("505", on: calendarDay("2026-10-20"), goals: [], sex: .male, weightKg: 80)
        #expect(lysine == NutrientRange(target: 3.04))
    }

    @Test func theRegistryNamesEachNutrientOnce() {
        let all = NutrientRegistry.all
        #expect(Set(all.map(\.id)).count == all.count)
    }

    /// The same text is the fixture `shared/db/schema.test.ts` runs the server's validators over.
    @Test func dataColumnsEncodeAsTheServerValidatorsExpect() throws {
        #expect(try RowJSON.text(yogurt.version.contents) == #"{"nutrients":{"291":2,"c":12,"f":4,"k":120,"p":10},"per":{"quantity":100,"unit":"g"}}"#)
        #expect(try RowJSON.text(yogurt.food.sizes) == #"[{"grams":150,"id":"container","name":"container"}]"#)
        let salad = FoodContents(per: FoodAmount(servings: 2), components: [FoodComponent(id: "dressing", yogurt.portion(30, "g"), optional: .included)], grams: 400)
        #expect(try RowJSON.text(salad) == #"{"components":[{"amount":{"quantity":30,"unit":"g"},"id":"dressing","optional":"included","version":"usda-171304-v1"}],"grams":400,"per":{"quantity":2,"unit":"serving"}}"#)
        let eaten = FoodPortion(version: "salad-v1", product: "00017077001328", amount: FoodAmount(servings: 1), changes: [
            .part(id: "dressing", 0), .amount(id: "bacon", FoodAmount(15, .g), version: "bacon-v1"),
        ])
        #expect(try RowJSON.text(eaten) == #"{"amount":{"quantity":1,"unit":"serving"},"changes":[{"id":"dressing","part":0},{"amount":{"quantity":15,"unit":"g"},"id":"bacon","version":"bacon-v1"}],"product":"00017077001328","version":"salad-v1"}"#)
        #expect(try RowJSON.text(WeekTargets(every: DayTarget(energy: 2000, protein: 150, fat: 70, carbs: 200))).hasPrefix(#"[{"carbs":200,"energy":2000,"fat":70,"protein":150},"#))
        let goal = NutritionGoal(kind: .gain, ratePercentPerWeek: 0.25, startedOn: calendarDay("2026-10-26"))
        #expect(try RowJSON.text(goal) == #"{"kind":"gain","ratePercentPerWeek":0.25,"startedOn":"2026-10-26"}"#)
        #expect(try RowJSON.text(CoachingProgram()) == #"{"diet":"balanced","floor":"standard","highDays":[],"protein":"moderate","style":"coached","training":"lifting"}"#)
    }
}
