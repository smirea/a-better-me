import Foundation

enum SupplementFormat {
    static let weekdayShort = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

    /// "2 capsules" for `count` servings.
    static func amount(_ serving: Supplement.Serving, count: Double = 1) -> String {
        let quantity = serving.quantity * count
        return "\(NumberText.plain(quantity)) \(unit(serving.unit, for: quantity))"
    }

    /// The unit as typed, inflected to match `quantity` when it ends in an English word: pluralized above 1 (1 capsule
    /// -> "2 capsules", 2 of "Veggie Capsule" -> "2 Veggie Capsules") and singularized for 0 < quantity <= 1 (1 of
    /// "capsules" -> "1 capsule", 1 of "gummies" -> "1 gummy"). Abbreviations ("g", "ml", "CFU") stay as typed.
    static func unit(_ unit: String, for quantity: Double) -> String {
        guard let last = unit.split(separator: " ").last, last.count >= 4, last.allSatisfy(\.isLetter),
              last.dropFirst() == last.dropFirst().lowercased() else { return unit }
        if quantity > 1 {
            guard last.last != "s" else { return unit }
            if last.hasSuffix("y"), let before = last.dropLast().last, !"aeiou".contains(before) { return unit.dropLast() + "ies" }
            return unit + (["ch", "sh", "x"].contains { last.hasSuffix($0) } ? "es" : "s")
        }
        if quantity > 0, quantity <= 1, last.last == "s",
           !last.hasSuffix("ss"), !last.hasSuffix("us"), !last.hasSuffix("is") {
            if last.hasSuffix("ies"), last.count >= 5 { return unit.dropLast(3) + "y" }
            if ["ches", "shes", "xes"].contains(where: { last.hasSuffix($0) }), last.count >= 5 { return String(unit.dropLast(2)) }
            return String(unit.dropLast())
        }
        return unit
    }

    /// "Every day", "Every Monday", "Mon, Wed, Fri", "Weekdays", "Every 3 days", "As needed".
    static func schedule(_ schedule: SupplementRegimen.Schedule) -> String {
        switch schedule {
        case .daily: "Every day"
        case let .weekdays(days) where days.count == 1: "Every \(StrategyFormat.weekdayNames[days[0] - 1])"
        case .weekdays([1, 2, 3, 4, 5]): "Weekdays"
        case .weekdays([6, 7]): "Weekends"
        case let .weekdays(days): days.map { weekdayShort[$0 - 1] }.joined(separator: ", ")
        case let .interval(n): "Every \(n) days"
        case .asNeeded: "As needed"
        }
    }

    /// "Every Monday · Evening · 2.4 mg": how often, when, and how much. For a group, shows its member count instead
    /// of the synthetic serving ("Every day · Morning · 5 supplements").
    static func plan(_ plan: SupplementRegimen.Plan, of supplement: Supplement) -> String {
        let trailing = supplement.isGroup ? groupSummary(supplement) : amount(supplement.serving, count: plan.count)
        return ([schedule(plan.schedule), plan.timing?.title].compactMap(\.self) + [trailing]).joined(separator: " · ")
    }

    /// "Every Monday · Evening · 2.4 mg": how often, when, and how much.
    static func plan(_ plan: SupplementRegimen.Plan, of serving: Supplement.Serving) -> String {
        ([schedule(plan.schedule), plan.timing?.title].compactMap(\.self) + [amount(serving, count: plan.count)]).joined(separator: " · ")
    }

    /// "5 supplements" when unaltered, "4 of 5" when members were removed, or "5 adjusted" when only doses changed.
    static func groupSummary(_ supplement: Supplement, alterations: [SupplementAlteration]? = nil) -> String {
        if let alterations, alterations.isAltered {
            if alterations.activeCount < alterations.count {
                return "\(alterations.activeCount) of \(alterations.count)"
            }
            return "\(alterations.count) adjusted"
        }
        let count = supplement.members.count
        return "\(count) \(count == 1 ? "supplement" : "supplements")"
    }

    /// "5 supplements" or "4 of 5 (skipped Magnesium)" for a group's Doses history row.
    static func groupDoseDetail(_ supplement: Supplement, alterations: [SupplementAlteration]?) -> String {
        guard let alterations, alterations.isAltered else { return groupSummary(supplement) }
        let removed = alterations.filter(\.isRemoved).map(\.name)
        let base = "\(alterations.activeCount) of \(alterations.count)"
        guard !removed.isEmpty else { return "\(base) adjusted" }
        let names = removed.prefix(2).joined(separator: ", ") + (removed.count > 2 ? " +\(removed.count - 2)" : "")
        return "\(base) · skipped \(names)"
    }

    /// "Today", "Yesterday", or "Mon, Dec 7" for check-in rows.
    static func checkInDay(_ day: CalendarDay, on today: CalendarDay) -> String {
        switch today.days(to: day) {
        case 0: "Today"
        case -1: "Yesterday"
        default: "\(weekdayShort[day.weekday - 1]), \(self.day(day, on: today))"
        }
    }

    /// "8 PM" or "8:30 PM".
    static func reminderTime(_ minute: Int) -> String {
        NutritionFormat.moment(minute)
    }

    /// A day's line: the amount and when, without how often, since the row is already on a day.
    static func dose(_ amount: Double, timing: SupplementRegimen.Timing?, of serving: Supplement.Serving) -> String {
        ([self.amount(serving, count: amount)] + [timing?.title].compactMap(\.self)).joined(separator: " · ")
    }

    /// "Paused until Dec 1", naming the day it is back on.
    static func paused(_ pause: SupplementRegimen.Pause, on today: CalendarDay) -> String {
        pause.end.map { "Paused until \(day($0.adding(days: 1), on: today))" } ?? "Paused"
    }

    /// The page's state line under the plan: when the next dose is, or why there is none.
    static func state(_ supplement: Supplement, nextDue: CalendarDay?, on today: CalendarDay) -> String {
        guard let index = supplement.currentRegimen(on: today) else {
            return supplement.regimens.last?.end.map { "Stopped \(day($0, on: today))" } ?? "Not taking"
        }
        let regimen = supplement.regimens[index]
        if regimen.start > today { return "Starts \(day(regimen.start, on: today))" }
        if let pause = regimen.pauses?.current(on: today) { return paused(pause, on: today) }
        if regimen.schedule == .asNeeded { return "Log a dose when you take one" }
        guard let nextDue else { return regimen.end.map { "Ends \(day($0, on: today))" } ?? "Nothing due" }
        return "Next dose \(due(nextDue, on: today))"
    }

    /// "Today", "Tomorrow", or "Mon, Dec 7".
    static func due(_ due: CalendarDay, on today: CalendarDay) -> String {
        switch today.days(to: due) {
        case 0: "today"
        case 1: "tomorrow"
        default: "\(weekdayShort[due.weekday - 1]), \(day(due, on: today))"
        }
    }

    /// The library's line: the dates of the current regimen, or of the last one when none is current, since that is
    /// when it was last taken. Nil for one never taken.
    static func range(_ supplement: Supplement, on today: CalendarDay) -> String? {
        (supplement.currentRegimen(on: today).map { supplement.regimens[$0] } ?? supplement.regimens.last).map { span($0, on: today) }
    }

    /// A regimen's dates: "Since Nov 3", "Starts Dec 1", "Sep 1 – Sep 25", or one date for a single day, naming a year
    /// only when it is not this one.
    static func span(_ regimen: SupplementRegimen, on today: CalendarDay) -> String {
        guard let end = regimen.end else { return "\(regimen.start > today ? "Starts" : "Since") \(day(regimen.start, on: today))" }
        if end == regimen.start { return day(end, on: today) }
        // The start names its year only when it differs from the end's, so a range in a past year names it once.
        return "\(StrategyFormat.day(regimen.start, year: regimen.start.year != end.year)) – \(day(end, on: today))"
    }

    static func day(_ day: CalendarDay, on today: CalendarDay) -> String {
        StrategyFormat.day(day, year: day.year != today.year)
    }

    static func component(_ component: Supplement.Component, count: Double = 1) -> String? {
        guard let amount = component.amount else { return nil }
        return [NumberText.plain(amount * count), component.unit].compactMap(\.self).joined(separator: " ")
    }
}
