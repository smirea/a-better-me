import Foundation

extension Supplement {
    /// The regimen whose range holds `day`, paused or not.
    func regimen(on day: CalendarDay) -> SupplementRegimen? {
        regimens.last { $0.spans(day) }
    }

    /// The regimen that is running or still to start as of `today`: the one a plan change edits and Stop ends.
    func currentRegimen(on today: CalendarDay) -> Int? {
        regimens.lastIndex { $0.end.map { $0 >= today } != false }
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

    /// Takes `plan` from `day` on. A regimen that starts on or after `day` changes in place; one already running ends the
    /// day before and a new one starts on `day` with its tags and the pauses still ahead, so the old dose stays in the
    /// history. A stopped supplement starts again on `day`.
    mutating func setPlan(_ plan: SupplementRegimen.Plan, from day: CalendarDay) {
        guard let index = currentRegimen(on: day) else {
            regimens.append(SupplementRegimen(start: day, plan: plan))
            return
        }
        var current = regimens[index]
        guard current.start < day else {
            current.plan = plan
            regimens[index] = current
            return
        }
        guard current.plan != plan else { return }
        var next = current
        next.start = day
        next.plan = plan
        let ahead = current.pauses?.from(day) ?? []
        next.pauses = ahead.isEmpty ? nil : ahead
        current.end = day.adding(days: -1)
        let behind = current.pauses?.before(day) ?? []
        current.pauses = behind.isEmpty ? nil : behind
        regimens[index] = current
        regimens.insert(next, at: index + 1)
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

    var id: UUID { supplement.id }
    var isAdded: Bool { due == nil }

    /// What a write leaves the day's row as. `clear` deletes it, leaving the day to the plan.
    enum Write: Hashable, Sendable {
        case put(SupplementDose.Status, amount: Double)
        case clear
    }

    /// The check's tap. Taking keeps a dose changed for the day; untaking one added removes it from the day, and one
    /// due goes back to due, still at the changed dose.
    var toggled: Write {
        switch state {
        case .open, .skipped: .put(.taken, amount: amount)
        case .taken: due.map { $0 == amount } != false ? .clear : .put(.planned, amount: amount)
        }
    }

    /// Skip for one due, which keeps it on the day as skipped; Remove for one added.
    var removed: Write {
        isAdded ? .clear : .put(.skipped, amount: amount)
    }

    /// Skipped back to due.
    var unskipped: Write {
        due == amount ? .clear : .put(.planned, amount: amount)
    }

    /// "Just this time": the day's dose at `servings`, the schedule untouched. Taken stays taken; one not taken yet is
    /// planned at it, or back to the plan when it matches.
    func withAmount(_ servings: Double) -> Write {
        switch state {
        case .taken: .put(.taken, amount: servings)
        case .open, .skipped: due == servings ? .clear : .put(.planned, amount: servings)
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
                timing: plan.timing, state: state
            )
        }
        .sorted { lhs, rhs in
            let order = (rank(lhs.timing), rank(rhs.timing))
            guard order.0 == order.1 else { return order.0 < order.1 }
            return lhs.supplement.name.localizedCaseInsensitiveCompare(rhs.supplement.name) == .orderedAscending
        }
    }
}
