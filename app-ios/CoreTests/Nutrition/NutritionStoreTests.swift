import Foundation
import GRDB
import Testing
@testable import Core

/// Every Nutrition write in `LocalStore`, over a fresh migrated database that never syncs.
@MainActor
struct NutritionStoreTests {
    let store: LocalStore
    let monday = calendarDay("2026-10-26")
    let tuesday = calendarDay("2026-10-27")

    init() throws {
        store = try LocalStore(unsyncedAt: FileManager.default.temporaryDirectory.appending(path: "nutrition-\(UUID().uuidString)/a.sqlite"))
    }

    func read<T>(_ query: DatabaseQuery<T>) throws -> T {
        try store.readBlocking(query.fetch)
    }

    func outbox() throws -> [String] {
        try store.readBlocking { db in
            try Row.fetchAll(db, sql: #"SELECT op, "table" AS tbl, col FROM _outbox ORDER BY seq"#).map {
                "\($0["op"] as String) \($0["tbl"] as String) \($0["col"] as String? ?? "-")"
            }
        }
    }

    @Test func aLogStoresTheSectionItLandsInAndKeepsItWhenTheSectionsChange() async throws {
        store.keep([yogurt])
        let legacy = FoodEntry(yogurt.portion(), day: monday, minute: 9 * 60 + 45)
        store.write { try legacy.insert($0) }
        store.log(yogurt, on: monday, minute: 9 * 60 + 30)
        store.log(yogurt, on: monday, minute: 9 * 60 + 30, section: "lunch")
        store.updateMealSections { MealSectionsEditing.renaming(0, to: "Morning", in: $0) }
        #expect(try await store.logged(on: monday).map(\.section) == ["breakfast", "lunch", nil])

        store.updateMealSections { MealSectionsEditing.settingStart(9 * 60, of: 1, in: $0) }
        store.log(yogurt, on: monday, minute: 9 * 60 + 30)
        let logged = try await store.logged(on: monday)
        #expect(logged.map(\.section) == ["breakfast", "lunch", "am-snack", "breakfast"])
        #expect(logged.last.map { Instant.text($0.entry.updatedAt) } == Instant.text(legacy.updatedAt))
        #expect(try read(AppSettings.current).nutrition.mealSections.map(\.name).first == "Morning")

        let night = FoodEntry(yogurt.portion(), day: monday, minute: 60)
        store.write { try night.insert($0) }
        store.updateMealSections { MealSectionsEditing.settingStart(0, of: 0, in: $0) }
        #expect(try await store.logged(on: monday).first?.section == "dinner")
    }

    @Test func aDayOpenedEmptyFollowsACorrectionOfWhatIsLoggedLater() async throws {
        nonisolated(unsafe) var shown: Double?
        let page = ValueObservation.trackingConstantRegion(LoggedFood.on(monday).fetch).start(
            in: store.database.pool, scheduling: .immediate, onError: { _ in }, onChange: { shown = $0.totals[.energy] }
        )
        defer { page.cancel() }
        store.log(yogurt, on: monday, minute: 8 * 60)
        // As a correction syncs in: the food itself is as it was.
        try await store.write { try $0.execute(sql: "UPDATE food_versions SET contents = json_set(contents, '$.nutrients.k', 200)") }.value
        for _ in 0..<200 where shown != 300 { try await Task.sleep(for: .milliseconds(10)) }
        #expect(shown == 300)
    }

    @Test func aRecipeReplacesItsSelectionUnlessTheSelectionChanged() async throws {
        store.log(yogurt, on: monday, minute: 8 * 60)
        store.log(yogurt, on: monday, minute: 8 * 60 + 30, section: "breakfast")
        let selection = try await store.logged(on: monday)
        let bowl = recipe("Yogurt Bowl", selection.map(\.entry.portion))
        let replacement = try #require(FoodLog.replacement(for: selection, with: bowl))

        #expect(try await store.replace(selection, with: replacement, saving: bowl).value)
        let replaced = try await store.logged(on: monday)
        #expect(replaced.map(\.food.name) == ["Yogurt Bowl"])
        #expect(replaced.map(\.minute) == [8 * 60])
        #expect(replaced.map(\.section) == ["breakfast"])
        #expect(replaced.map { $0.amounts[.energy] } == [360])

        store.undo(.unreplace(added: replacement.id, removed: selection))
        let restored = try await store.logged(on: monday)
        #expect(restored.map(\.food.name) == ["Yogurt", "Yogurt"])
        #expect(restored.map(\.minute) == [8 * 60, 8 * 60 + 30])

        store.edit(FoodEntry.self, id: restored[1].id) { $0.portion.amount.quantity = 2 }
        let stale = try #require(FoodLog.replacement(for: restored, with: bowl))
        #expect(try await store.replace(restored, with: stale).value == false)
        #expect(try await store.logged(on: monday).map { $0.amounts[.energy] } == [180, 360])
    }

    @Test func anEntryWhoseVersionIsMissingIsLeftOutAndTheRestStillAddUp() async throws {
        store.log(yogurt, on: monday, minute: 480)
        store.log([FoodEntry(FoodPortion(version: "not-here-yet", amount: FoodAmount(1, "scoop")), day: monday, minute: 490)])
        store.log([FoodEntry(yogurt.portion(1, "tbsp"), day: monday, minute: 500)])
        let logged = try await store.logged(on: monday)
        #expect(logged.map(\.minute) == [480])
        #expect(logged.totals[.energy] == 180)
    }

    @Test func aFullFavoritesListReplacesItsOldest() async throws {
        let start = Date(timeIntervalSince1970: 1_761_321_600)
        store.keep([yogurt])
        for index in 0..<FoodFavorite.limit {
            store.insert(FoodFavorite(yogurt.portion(Double(index + 1)), at: start.addingTimeInterval(Double(index))))
        }
        store.addFavorite(yogurt.portion(100))
        try await store.settled()

        let favorites = try read(FavoriteFood.all)
        #expect(favorites.count == 50)
        #expect(favorites.first?.helping.amount.quantity == 2)
        #expect(favorites.last?.helping.amount.quantity == 100)

        store.deleteFavorite(favorites[0].id)
        try await store.settled()
        #expect(try read(FavoriteFood.all).count == 49)
    }

    @Test func setsReplacesAndClearsABodyMetricPerDay() async throws {
        store.setBodyMetric(.waist, on: monday, value: 84)
        store.setBodyMetric(.waist, on: monday, value: 83.5)
        store.setBodyMetric(.visualBodyFat, on: monday, value: 17.5)
        store.setBodyMetric(.waist, on: tuesday, value: 83)
        try await store.settled()

        #expect(try read(BodyMetric.measurements).map(\.id) == ["2026-10-26/visual_body_fat", "2026-10-26/waist", "2026-10-27/waist"])
        #expect(try read(BodyMetric.measurements).map(\.value) == [17.5, 83.5, 83])

        store.setBodyMetric(.waist, on: monday, value: nil)
        try await store.settled()
        #expect(try read(BodyMetric.measurements).map(\.id) == ["2026-10-26/visual_body_fat", "2026-10-27/waist"])
    }

    @Test func aPlanOnTheSameDayReplacesTheEarlierOne() async throws {
        let goal = NutritionGoal(kind: .lose, targetWeightKg: 75, ratePercentPerWeek: -0.5, startedOn: monday)
        let setup = NutritionPlan(from: monday, kind: .setup, goal: goal, coaching: CoachingProgram(), targets: WeekTargets(every: DayTarget(energy: 2200, protein: 160, fat: 70, carbs: 230)))
        var checkIn = NutritionPlan(from: monday.adding(days: 7), kind: .checkIn, goal: goal, coaching: CoachingProgram(), targets: WeekTargets(every: DayTarget(energy: 2100, protein: 160, fat: 65, carbs: 220)))
        checkIn.expenditureKcal = 2650
        checkIn.trendWeightKg = 81.2
        store.savePlan(setup)
        var editedSetup = setup
        editedSetup.kind = .edit
        store.savePlan(editedSetup)
        store.savePlan(checkIn)
        var redo = checkIn
        redo.targets = WeekTargets(every: DayTarget(energy: 2050, protein: 160, fat: 65, carbs: 210))
        store.savePlan(redo)
        try await store.settled()

        let plans = try read(NutritionPlan.all)
        #expect(plans.map(\.id.description) == ["2026-10-26", "2026-11-02"])
        #expect(plans[1].target(on: monday.adding(days: 9)).energy == 2050)
        #expect(plans[1].expenditureKcal == 2650)
        #expect(plans[1].kind == .checkIn)
        #expect(plans[0].kind == .setup)

        store.delete(NutritionPlan.self, id: monday)
        try await store.settled()
        #expect(try read(NutritionPlan.all).map(\.kind) == [.checkIn])

        var edit = NutritionPlan(from: monday.adding(days: 7), kind: .edit, goal: goal, coaching: CoachingProgram(), targets: WeekTargets(every: DayTarget(energy: 1900, protein: 170, fat: 60, carbs: 190)))
        edit.goal.targetWeightKg = 72
        store.savePlan(edit)
        try await store.settled()
        let edited = try read(NutritionPlan.all)
        #expect(edited.map(\.kind) == [.checkIn])
        #expect(edited[0].goal.targetWeightKg == 72)
        #expect(edited[0].target(on: monday.adding(days: 9)).energy == 1900)
        #expect(edited[0].expenditureKcal == 2650)
        #expect(edited[0].trendWeightKg == 81.2)
    }

    @Test func nutritionSettingsPatchTheirOwnColumn() async throws {
        store.updateSettings { $0.workout.rest.enabled = false }
        store.updateSettings { $0.nutrition.energyUnit = .kj }
        try await store.settled()

        let settings = try #require(try store.readBlocking { try AppSettings.fetchOne($0, key: AppSettings.rowID) })
        #expect(settings.nutrition.energyUnit == .kj)
        #expect(settings.nutrition.summaryNutrients == [.energy, .protein, .fat, .carbs])
        #expect(try outbox() == ["insert settings -", "update settings nutrition"])
    }
}
