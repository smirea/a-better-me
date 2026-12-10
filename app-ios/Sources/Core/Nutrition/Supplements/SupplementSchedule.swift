import Foundation

extension Supplement {
    /// The regimen whose range holds `day`, paused or not.
    func regimen(on day: CalendarDay) -> SupplementRegimen? {
        regimens.last { $0.spans(day) }
    }

    /// The regimen running on `today`, else the next one still to start: the one Pause pauses and the page shows.
    func currentRegimen(on today: CalendarDay) -> Int? {
        regimens.firstIndex { $0.end.map { $0 >= today } != false }
    }

    /// The plan an added or restarted dose takes: the one running, else the last one, else a serving a day.
    func plan(on day: CalendarDay) -> SupplementRegimen.Plan {
        (regimen(on: day) ?? currentRegimen(on: day).map { regimens[$0] } ?? regimens.last)?.plan ?? SupplementRegimen.Plan()
    }

    func status(on today: CalendarDay) -> Status {
        guard let index = currentRegimen(on: today) else { return .stopped }
        let regimen = regimens[index]
        if regimen.start > today { return .upcoming }
        return regimen.pauses?.current(on: today) != nil ? .paused : .taking
    }

    func isDue(on day: CalendarDay, lastDose: CalendarDay?) -> Bool {
        regimen(on: day)?.isDue(on: day, lastDose: lastDose) == true
    }

    /// Minutes since midnight when reminders and today's check-in trigger for this supplement.
    func effectiveReminderMinute(timing: SupplementRegimen.Timing?, settings: NutritionSettings.Supplements) -> Int {
        notifyMinute ?? settings.reminderMinute(for: timing)
    }

    /// Whether the supplement currently has a recurring cadence (daily, weekdays, or every N days).
    func hasCadence(on today: CalendarDay) -> Bool {
        guard let index = currentRegimen(on: today) else { return false }
        return regimens[index].schedule != .asNeeded
    }

    /// The first day from `today` with a dose due and not yet taken or skipped, within a year. `lastDose` is the last
    /// settled day before `today`, and `settled` the days from `today` on that are, which move every-few-days doses
    /// along as they would on those days. Nil when nothing is due: stopped, paused indefinitely, or as needed.
    func nextDue(from today: CalendarDay, lastDose: CalendarDay?, settled: Set<CalendarDay>) -> CalendarDay? {
        var last = lastDose
        for offset in 0..<366 {
            let day = today.adding(days: offset)
            if settled.contains(day) {
                last = day
            } else if isDue(on: day, lastDose: last) {
                return day
            }
        }
        return nil
    }

    /// Takes `plan` from `day` on: every regimen from `day` on becomes one with that plan. One running on `day` ends
    /// the day before, so its dose stays in the history, and the new one starts on `day` with its tags and the pauses
    /// still ahead; one still to start keeps its start. A later split (a dose changed from a future day) is folded in,
    /// since "from now on" covers it too. A stopped supplement starts again on `day`.
    mutating func setPlan(_ plan: SupplementRegimen.Plan, from day: CalendarDay) {
        guard let index = currentRegimen(on: day) else {
            regimens.append(SupplementRegimen(start: day, plan: plan))
            return
        }
        var head = regimens[index]
        let ahead = regimens[index...]
        guard !(ahead.count == 1 && head.plan == plan) else { return }
        var next = head
        next.plan = plan
        next.start = Swift.max(head.start, day)
        next.end = ahead.last?.end
        let pauses = ahead.flatMap { $0.pauses ?? [] }.from(next.start)
        next.pauses = pauses.isEmpty ? nil : pauses
        var kept = Array(regimens[..<index])
        if head.start < day {
            head.end = day.adding(days: -1)
            let behind = head.pauses?.before(day) ?? []
            head.pauses = behind.isEmpty ? nil : behind
            kept.append(head)
        }
        regimens = kept + [next]
    }

    /// Takes today off and the days `length` names after it, on the current regimen.
    mutating func pause(_ length: SupplementRegimen.PauseLength, on today: CalendarDay) {
        guard let index = currentRegimen(on: today), regimens[index].start <= today else { return }
        var pauses = regimens[index].pauses ?? []
        pauses.pause(length, on: today)
        regimens[index].pauses = pauses
    }

    mutating func resume(on today: CalendarDay) {
        guard let index = currentRegimen(on: today), var pauses = regimens[index].pauses else { return }
        pauses.resume(on: today)
        regimens[index].pauses = pauses.isEmpty ? nil : pauses
    }

    /// Ends every regimen that reaches `today`, so yesterday is the last day it shows. One that would not have run a
    /// day is dropped instead of kept as a range that covers nothing.
    mutating func stop(on today: CalendarDay) {
        let yesterday = today.adding(days: -1)
        regimens = regimens.compactMap { regimen in
            guard regimen.end.map({ $0 >= today }) != false else { return regimen }
            guard regimen.start <= yesterday else { return nil }
            var ended = regimen
            ended.end = yesterday
            let pauses = regimen.pauses?.before(today) ?? []
            ended.pauses = pauses.isEmpty ? nil : pauses
            return ended
        }
    }

    /// Takes it again from `today`, the way it was last taken. The new range takes no tags: the protocol the last one
    /// belonged to is not this one's until the owner says so.
    mutating func start(on today: CalendarDay) {
        guard currentRegimen(on: today) == nil else { return }
        regimens.append(SupplementRegimen(start: today, plan: regimens.last?.plan ?? SupplementRegimen.Plan()))
    }
}

/// A supplement on one day of the Food Log: due by its plan, logged, or both.
struct DaySupplement: Identifiable, Hashable, Sendable {
    enum State: Hashable, Sendable { case open, taken, skipped }

    let supplement: Supplement
    let day: CalendarDay
    /// Servings: the logged dose's, else the plan's.
    let amount: Double
    /// The plan's servings when a dose is due that day; nil for one added on a day it was not.
    let due: Double?
    let timing: SupplementRegimen.Timing?
    let state: State
    /// Per-member edits or removals for a group dose on this day; nil when taken as the group defines it.
    let alterations: [SupplementAlteration]?

    init(
        supplement: Supplement, day: CalendarDay, amount: Double, due: Double?,
        timing: SupplementRegimen.Timing?, state: State, alterations: [SupplementAlteration]? = nil
    ) {
        self.supplement = supplement
        self.day = day
        self.amount = amount
        self.due = due
        self.timing = timing
        self.state = state
        self.alterations = alterations
    }

    var id: UUID { supplement.id }
    var isAdded: Bool { due == nil }
    var isGroup: Bool { supplement.isGroup }
    var isAltered: Bool { alterations?.isAltered == true }

    /// The member lines for this day: the logged alterations when altered, else the group's current members.
    var effectiveMembers: [SupplementAlteration] {
        alterations ?? .unaltered(supplement.members)
    }

    var activeMemberCount: Int { effectiveMembers.activeCount }
    var totalMemberCount: Int { effectiveMembers.count }

    /// What a write leaves the day's row as. `clear` deletes it, leaving the day to the plan.
    enum Write: Hashable, Sendable {
        case put(SupplementDose.Status, amount: Double, alterations: [SupplementAlteration]? = nil)
        case clear
    }

    /// The check's tap. Taking keeps a dose or member alteration changed for the day; untaking one added removes it
    /// from the day, and one due goes back to due, keeping any one-off change as planned.
    var toggled: Write {
        switch state {
        case .open, .skipped: .put(.taken, amount: amount, alterations: alterations)
        case .taken:
            due.map { $0 == amount } != false && !isAltered ? .clear : .put(.planned, amount: amount, alterations: alterations)
        }
    }

    /// Skip for one due, which keeps it on the day as skipped; Remove for one added.
    var removed: Write {
        isAdded ? .clear : .put(.skipped, amount: amount, alterations: alterations)
    }

    /// Skipped back to due.
    var unskipped: Write {
        due == amount && !isAltered ? .clear : .put(.planned, amount: amount, alterations: alterations)
    }

    /// "Just this time": the day's dose at `servings`, the schedule untouched. Taken stays taken; one not taken yet is
    /// planned at it, or back to the plan when it matches.
    func withAmount(_ servings: Double) -> Write {
        switch state {
        case .taken: .put(.taken, amount: servings, alterations: alterations)
        case .open, .skipped:
            due == servings && !isAltered ? .clear : .put(.planned, amount: servings, alterations: alterations)
        }
    }

    /// Inline group alteration for this day: removing every member skips the group (or removes an added one);
    /// restoring every member back to the group's plan clears the alterations.
    func withAlterations(_ next: [SupplementAlteration]) -> Write {
        if next.activeCount == 0 {
            return isAdded ? .clear : .put(.skipped, amount: amount, alterations: nil)
        }
        let normalized = next.normalized
        switch state {
        case .taken:
            return .put(.taken, amount: amount, alterations: normalized)
        case .open, .skipped:
            return due == amount && normalized == nil ? .clear : .put(.planned, amount: amount, alterations: normalized)
        }
    }
}

extension [Supplement] {
    /// The day's supplements: every one due by its plan and every one logged, in the order they are taken (morning,
    /// afternoon, evening, then no set time), each by name. `doses` are the day's rows, and `lastDoses` the last settled
    /// day before it per supplement.
    func on(_ day: CalendarDay, doses: [UUID: SupplementDose], lastDoses: [UUID: CalendarDay]) -> [DaySupplement] {
        let timings = SupplementRegimen.Timing.allCases
        let rank = { (timing: SupplementRegimen.Timing?) in timing.flatMap(timings.firstIndex) ?? timings.count }
        return compactMap { supplement -> DaySupplement? in
            let dose = doses[supplement.id]
            let due = supplement.isDue(on: day, lastDose: lastDoses[supplement.id])
            guard due || dose != nil else { return nil }
            let plan = supplement.plan(on: day)
            let state: DaySupplement.State = switch dose?.status {
            case .taken: .taken
            case .skipped: .skipped
            case .planned, nil: .open
            }
            return DaySupplement(
                supplement: supplement, day: day, amount: dose?.amount ?? plan.count, due: due ? plan.count : nil,
                timing: plan.timing, state: state, alterations: dose?.alterations
            )
        }
        .sorted { lhs, rhs in
            let order = (rank(lhs.timing), rank(rhs.timing))
            guard order.0 == order.1 else { return order.0 < order.1 }
            return lhs.supplement.name.localizedCaseInsensitiveCompare(rhs.supplement.name) == .orderedAscending
        }
    }

    /// Combined Supplement Facts across a group's members (using `alterations` when viewing an altered day dose).
    func combinedComponents(for group: Supplement, alterations: [SupplementAlteration]? = nil) -> [Supplement.Component] {
        guard group.isGroup else { return group.components }
        let byID = Dictionary(uniqueKeysWithValues: map { ($0.id, $0) })
        let active: [(id: UUID, count: Double)] = if let alterations {
            alterations.compactMap { line in line.count.map { (line.supplementID, $0) } }
        } else {
            group.members.map { ($0.supplementID, $0.count) }
        }
        var order: [String] = []
        var totals: [String: Supplement.Component] = [:]
        var unmeasured: [Supplement.Component] = []
        for entry in active {
            guard let member = byID[entry.id] else { continue }
            for component in member.components {
                guard let amount = component.amount else {
                    unmeasured.append(component)
                    continue
                }
                let scaled = amount * entry.count
                let key = "\(component.name.lowercased())|\((component.unit ?? "").lowercased())"
                if var existing = totals[key] {
                    existing.amount = (existing.amount ?? 0) + scaled
                    totals[key] = existing
                } else {
                    order.append(key)
                    totals[key] = Supplement.Component(name: component.name, amount: scaled, unit: component.unit)
                }
            }
        }
        return order.compactMap { totals[$0] } + unmeasured
    }
}
