import Foundation
import GRDB

/// Nutrition's writes: the log, the day, and the body. `FoodStore` changes foods.
extension LocalStore {
    /// Logs new entries, storing the foods found for them first. Each keeps the meal section it lands in: the one the owner
    /// picked, else the one its minute falls in as the sections stand now, so moving a boundary later never moves it.
    /// `placing` is a fresh log, where a place's menu item is eaten at the place; a copy keeps its own.
    func log(_ entries: [FoodEntry], keeping found: [FoundFood] = [], placing: Bool = false) {
        write { db in
            for food in found { try Self.keep(food, in: db) }
            let sections = try MealSection.current(db)
            for var entry in entries {
                if placing, entry.placeID == nil {
                    let place = "SELECT place_id FROM foods WHERE id = (SELECT food_id FROM food_versions WHERE id = ?)"
                    entry.placeID = try Row.fetchOne(db, sql: place, arguments: [entry.portion.version])?.optionalUUID("place_id")
                }
                entry.section = entry.section ?? sections.section(at: entry.minute).id
                try entry.insert(db)
            }
        }
    }

    func deleteEntries(_ ids: [UUID]) {
        write { db in
            _ = try FoodEntry.deleteAll(db, keys: ids.map(FoodEntry.key))
        }
    }

    func updateDay(_ day: CalendarDay, _ change: @escaping @Sendable (inout NutritionDay) -> Void) {
        modify(NutritionDay.self, id: day, orInsert: { NutritionDay(id: day) }, change)
    }

    /// Sets the day's value of `kind`, replacing any earlier one; nil clears it.
    func setBodyMetric(_ kind: BodyMetricKind, on day: CalendarDay, value: Double?) {
        guard let value else {
            delete(BodyMetric.self, id: BodyMetric.id(kind, on: day))
            return
        }
        put(BodyMetric(kind, on: day, value: value))
    }

    /// Saves the plan from its day on, replacing a plan that starts the same day.
    /// One plan per day, so a goal or program edited on a setup's or check-in's day replaces that row. It keeps its
    /// kind, and the expenditure and trend weight it froze when the edit froze none, or the history would lose that week.
    func savePlan(_ plan: NutritionPlan) {
        write { db in
            var plan = plan
            if let existing = try NutritionPlan.fetchOne(db, key: plan.key), existing.kind != .edit, plan.kind == .edit {
                plan.kind = existing.kind
                plan.expenditureKcal = plan.expenditureKcal ?? existing.expenditureKcal
                plan.trendWeightKg = plan.trendWeightKg ?? existing.trendWeightKg
            }
            try Self.put(plan, in: db)
        }
    }

    /// Sets a nutrient's goal from `day` on, replacing one set the same day.
    func setNutrientGoal(_ nutrient: NutrientID, from day: CalendarDay, _ mode: NutrientGoal.Mode) {
        put(NutrientGoal(nutrient, from: day, mode: mode))
    }

    @discardableResult
    func deleteNutrientGoal(_ nutrient: NutrientID, from day: CalendarDay) -> RestorePoint {
        delete(NutrientGoal.self, id: NutrientGoal.id(nutrient, from: day))
    }
}

extension LocalStore {
    /// Changes the meal sections. When a change moves time between sections (a boundary, a removal, a reorder), every
    /// entry without a section of its own (logged before sections existed, or into a section since removed) first gets
    /// the one its minute falls in as the sections stand, in the same transaction, so the change moves no entry already
    /// logged. A rename moves nothing, so it stamps nothing. The stamp keeps `updated_at`, which orders Latest.
    func updateMealSections(_ change: @escaping @Sendable ([MealSection]) -> [MealSection]) {
        write { db in
            let current = try AppSettings.fetchOne(db, key: AppSettings.key(AppSettings.rowID))
            let sections = current?.nutrition.mealSections ?? MealSection.defaults
            let changed = change(sections)
            guard changed != sections else { return }
            if changed.map(\.id) != sections.map(\.id) || changed.map(\.start) != sections.map(\.start) {
                try Self.stampSections(sections, in: db)
            }
            guard let current else {
                var fresh = AppSettings()
                fresh.nutrition.mealSections = changed
                return try fresh.insert(db)
            }
            var updated = current
            updated.nutrition.mealSections = changed
            try updated.updateChanges(db, from: current)
        }
    }

    nonisolated static func stampSections(_ sections: [MealSection], in db: Database) throws {
        let ids = sections.map(\.id)
        let cases = sections.reversed().map { _ in "WHEN minute >= ? THEN ?" }.joined(separator: " ")
        var arguments: [any DatabaseValueConvertible] = sections.reversed().flatMap { [$0.start, $0.id] as [any DatabaseValueConvertible] }
        arguments.append(sections[sections.count - 1].id)
        arguments += ids
        try db.execute(
            sql: """
                UPDATE food_entries SET section = CASE \(cases) ELSE ? END
                WHERE section IS NULL OR section NOT IN (\(databaseQuestionMarks(count: ids.count)))
                """,
            arguments: StatementArguments(arguments)
        )
    }
}
