import Foundation

/// One scheduled Time Sensitive local notification for an upcoming unsettled supplement dose.
struct ScheduledSupplementReminder: Equatable, Hashable, Sendable {
    let identifier: String
    let supplementID: UUID
    let day: CalendarDay
    let title: String
    let body: String
    let hour: Int
    let minute: Int
    let imageID: UUID?
    let amount: Double
}

/// Pure planner for per-supplement Time Sensitive notifications: schedules only unsettled future doses ("notify if
/// necessary") and caps total requests inside iOS's 64-notification pending limit.
enum SupplementNotificationPlan {
    static let identifierPrefix = "supplement."
    static let horizonDays = 14
    /// Leaves headroom inside iOS's 64-notification limit for the workout rest timer and other alerts.
    static let maxPending = 48

    static func upcoming(
        supplements: [Supplement],
        doses: [SupplementDose],
        lastDosesBeforeToday: [UUID: CalendarDay] = [:],
        today: CalendarDay,
        nowMinute: Int,
        settings: NutritionSettings.Supplements,
        horizonDays: Int = horizonDays,
        limit: Int = maxPending
    ) -> [ScheduledSupplementReminder] {
        guard settings.notificationsEnabled, horizonDays > 0, limit > 0 else { return [] }
        var byKey: [String: SupplementDose] = [:]
        var fallbackBefore = lastDosesBeforeToday
        for dose in doses {
            byKey[dose.id] = dose
            if dose.settles, dose.day < today {
                if let existing = fallbackBefore[dose.supplementID] {
                    if dose.day > existing { fallbackBefore[dose.supplementID] = dose.day }
                } else {
                    fallbackBefore[dose.supplementID] = dose.day
                }
            }
        }
        let end = today.adding(days: horizonDays - 1)
        var planned: [ScheduledSupplementReminder] = []
        for supplement in supplements where supplement.notify {
            var last = fallbackBefore[supplement.id]
            var day = today
            while day <= end {
                let dose = byKey[SupplementDose.id(supplement.id, on: day)]
                if let dose, dose.settles {
                    last = day
                    day = day.adding(days: 1)
                    continue
                }
                if supplement.isDue(on: day, lastDose: last) {
                    let plan = supplement.plan(on: day)
                    let fireMinute = supplement.effectiveReminderMinute(timing: plan.timing, settings: settings)
                    if day > today || fireMinute > nowMinute {
                        let amount = dose?.amount ?? plan.count
                        let body = notificationBody(for: supplement, amount: amount, timing: plan.timing, alterations: dose?.alterations)
                        planned.append(ScheduledSupplementReminder(
                            identifier: "\(identifierPrefix)\(supplement.key).\(day)",
                            supplementID: supplement.id,
                            day: day,
                            title: supplement.name,
                            body: body,
                            hour: fireMinute / 60,
                            minute: fireMinute % 60,
                            imageID: supplement.images.first,
                            amount: amount
                        ))
                    }
                }
                day = day.adding(days: 1)
            }
        }
        return Array(
            planned.sorted { lhs, rhs in
                if lhs.day != rhs.day { return lhs.day < rhs.day }
                let lm = lhs.hour * 60 + lhs.minute
                let rm = rhs.hour * 60 + rhs.minute
                if lm != rm { return lm < rm }
                return lhs.title.localizedCaseInsensitiveCompare(rhs.title) == .orderedAscending
            }.prefix(limit)
        )
    }

    private static func notificationBody(
        for supplement: Supplement, amount: Double, timing: SupplementRegimen.Timing?, alterations: [SupplementAlteration]?
    ) -> String {
        if supplement.isGroup {
            let names = (alterations?.filter { !$0.isRemoved }.map(\.name)) ?? supplement.members.map(\.name)
            let listed = names.prefix(3).joined(separator: ", ") + (names.count > 3 ? " +\(names.count - 3) more" : "")
            return [timing?.title, listed.isEmpty ? SupplementFormat.groupSummary(supplement, alterations: alterations) : listed]
                .compactMap(\.self).joined(separator: " · ")
        }
        return SupplementFormat.dose(amount, timing: timing, of: supplement.serving)
    }
}
