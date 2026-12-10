import Foundation

/// One due, unsettled scheduled supplement dose that the Food Log check-in drawer asks about.
struct SupplementCheckInItem: Identifiable, Hashable, Sendable {
    let supplement: Supplement
    let day: CalendarDay
    let amount: Double
    let timing: SupplementRegimen.Timing?
    let alterations: [SupplementAlteration]?

    var id: String { "\(supplement.key)/\(day)" }

    func daySupplement(dose: SupplementDose?) -> DaySupplement {
        let state: DaySupplement.State = switch dose?.status {
        case .taken: .taken
        case .skipped: .skipped
        case .planned, nil: .open
        }
        return DaySupplement(
            supplement: supplement, day: day, amount: dose?.amount ?? amount, due: amount,
            timing: timing, state: state, alterations: dose?.alterations ?? alterations
        )
    }
}

/// One supplement's due check-in days grouped together, oldest day first ("Mon, Tue, Wed").
struct SupplementCheckInGroup: Identifiable, Hashable, Sendable {
    let supplement: Supplement
    let timing: SupplementRegimen.Timing?
    let items: [SupplementCheckInItem]

    var id: UUID { supplement.id }
}

/// Pure rules for which scheduled supplement doses need a Food Log check-in prompt.
enum SupplementCheckIn {
    /// How many past calendar days before today the check-in drawer looks back over.
    static let lookbackDays = 7

    /// Every due, unsettled scheduled dose from `today - lookbackDays` through `today`.
    /// Past days are always included once due; today's doses are included once `nowMinute` reaches their reminder time
    /// so an evening supplement doesn't prompt in the morning. `lastDosesBeforeWindow` holds the latest settled day
    /// strictly before `today - lookbackDays` per supplement for every-N-days cadence accuracy.
    static func pending(
        supplements: [Supplement],
        doses: [SupplementDose],
        lastDosesBeforeWindow: [UUID: CalendarDay] = [:],
        today: CalendarDay,
        nowMinute: Int,
        settings: NutritionSettings.Supplements,
        lookbackDays: Int = lookbackDays
    ) -> [SupplementCheckInItem] {
        let start = today.adding(days: -max(0, lookbackDays))
        var byKey: [String: SupplementDose] = [:]
        var fallbackBefore = lastDosesBeforeWindow
        for dose in doses {
            byKey[dose.id] = dose
            if dose.settles, dose.day < start {
                if let existing = fallbackBefore[dose.supplementID] {
                    if dose.day > existing { fallbackBefore[dose.supplementID] = dose.day }
                } else {
                    fallbackBefore[dose.supplementID] = dose.day
                }
            }
        }
        var items: [SupplementCheckInItem] = []
        for supplement in supplements where supplement.status(on: today) != .stopped {
            var last = fallbackBefore[supplement.id]
            var day = start
            while day <= today {
                let dose = byKey[SupplementDose.id(supplement.id, on: day)]
                if let dose, dose.settles {
                    last = day
                    day = day.adding(days: 1)
                    continue
                }
                if supplement.isDue(on: day, lastDose: last) {
                    let plan = supplement.plan(on: day)
                    let ready = day < today || nowMinute >= supplement.effectiveReminderMinute(timing: plan.timing, settings: settings)
                    if ready {
                        items.append(SupplementCheckInItem(
                            supplement: supplement, day: day, amount: dose?.amount ?? plan.count,
                            timing: plan.timing, alterations: dose?.alterations
                        ))
                    }
                }
                day = day.adding(days: 1)
            }
        }
        return items
    }

    /// Groups pending items by supplement (ordered by timing then name), with each supplement's days oldest first.
    static func grouped(_ items: [SupplementCheckInItem]) -> [SupplementCheckInGroup] {
        let timings = SupplementRegimen.Timing.allCases
        let rank = { (timing: SupplementRegimen.Timing?) in timing.flatMap(timings.firstIndex) ?? timings.count }
        let bySupplement = Dictionary(grouping: items, by: \.supplement.id)
        return bySupplement.values.compactMap { groupItems -> SupplementCheckInGroup? in
            let sorted = groupItems.sorted { $0.day < $1.day }
            guard let first = sorted.first else { return nil }
            return SupplementCheckInGroup(supplement: first.supplement, timing: first.timing, items: sorted)
        }
        .sorted { lhs, rhs in
            let order = (rank(lhs.timing), rank(rhs.timing))
            guard order.0 == order.1 else { return order.0 < order.1 }
            return lhs.supplement.name.localizedCaseInsensitiveCompare(rhs.supplement.name) == .orderedAscending
        }
    }

    /// Auto-presents only when at least one pending item hasn't already been dismissed by the user.
    static func shouldAutoPresent(pending: [SupplementCheckInItem], dismissed: Set<String>) -> Bool {
        pending.contains { !dismissed.contains($0.id) }
    }

    /// Keeps only dismissed keys within the last `keepDays` so UserDefaults stays tiny.
    static func prunedDismissed(_ dismissed: Set<String>, today: CalendarDay, keepDays: Int = 14) -> Set<String> {
        let floor = today.adding(days: -keepDays)
        return dismissed.filter { key in
            guard let slash = key.lastIndex(of: "/"),
                  let day = CalendarDay(String(key[key.index(after: slash)...])) else { return false }
            return day >= floor
        }
    }
}
