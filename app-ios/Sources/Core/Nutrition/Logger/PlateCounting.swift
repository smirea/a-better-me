import Foundation

extension NutritionDay {
    /// The day without the plate, and the plate, as the bars draw them: together always what the day holds once the plate
    /// is logged. An edited day's totals win over what is logged, so a plate changes none of the nutrients they cover:
    /// there the plate is drawn as part of the edited total, at most all of it, instead of on top of it. `adding` is what
    /// else is about to be logged.
    static func counted(
        _ day: NutritionDay, _ entries: [LoggedFood], adding: NutrientAmounts = [:], plate: NutrientAmounts?
    ) -> (logged: NutrientAmounts, plate: NutrientAmounts?) {
        let rest = entries.map(\.amounts) + (adding.isEmpty ? [] : [adding])
        var logged = day.totals(rest)
        guard var plate else { return (logged, nil) }
        let whole = day.totals(rest + [plate])
        // Net carbs too, which can follow from the edited carbs.
        for id in Set((day.override ?? [:]).keys).union([.netCarbs]) {
            guard let value = whole.amount(of: id) else { continue }
            let share = min(plate.amount(of: id) ?? 0, value)
            (plate[id], logged[id]) = (share, value - share)
        }
        return (logged, plate)
    }
}
