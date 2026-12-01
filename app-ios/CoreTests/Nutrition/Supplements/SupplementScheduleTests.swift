import Foundation
import Testing
@testable import Core

struct SupplementScheduleTests {
    private func regimens(_ json: String) throws -> [SupplementRegimen] {
        try RowJSON.decoder.decode([SupplementRegimen].self, from: Data(json.utf8))
    }

    private func supplement(_ regimens: [SupplementRegimen]) -> Supplement {
        var supplement = Supplement(name: "Retatrutide")
        supplement.serving = Supplement.Serving(quantity: 1, unit: "mg")
        supplement.regimens = regimens
        return supplement
    }

    private func dueDays(_ supplement: Supplement, from: String, through: String, doses: [String] = []) -> [String] {
        let settled = Set(doses.map(calendarDay))
        var last: CalendarDay?
        var due: [String] = []
        var day = calendarDay(from)
        while day <= calendarDay(through) {
            if supplement.isDue(on: day, lastDose: last) { due.append(day.description) }
            if settled.contains(day) { last = day }
            day = day.adding(days: 1)
        }
        return due
    }

    @Test func regimensStoredBeforeSchedulesReadAsEveryDayOrTheirWeekdaysAndEveryScheduleRoundTrips() throws {
        let stored = try regimens("""
        [{"count":0.5,"end":"2026-05-10","start":"2026-05-04","timing":"morning","weekdays":[1]},
         {"count":1,"start":"2026-05-04","weekdays":[]},
         {"count":1,"start":"2026-05-04","weekdays":[1,2,3,4,5,6,7]},
         {"count":6,"end":"2026-11-28","pauses":[{"end":"2026-11-25","start":"2026-11-23"}],"start":"2026-11-16","timing":"evening","weekdays":[1]}]
        """)
        #expect(stored.map(\.schedule) == [.weekdays([1]), .daily, .daily, .weekdays([1])])
        #expect(stored[3].pauses == [SupplementRegimen.Pause(start: calendarDay("2026-11-23"), end: calendarDay("2026-11-25"))])
        var every = SupplementRegimen(start: calendarDay("2026-12-01"), plan: .init(schedule: .interval(3), count: 2))
        every.tags = [UUID()]
        let asNeeded = SupplementRegimen(start: calendarDay("2026-12-01"), plan: .init(schedule: .asNeeded, timing: .evening))
        let written = try RowJSON.text([every, asNeeded] + stored)
        #expect(try regimens(written) == [every, asNeeded] + stored)
        #expect(written.contains(#""asNeeded":true,"count":1,"start":"2026-12-01","timing":"evening","weekdays":[]"#))
    }

    @Test func aWeekdayScheduleIsDueOnItsWeekdaysOnlyWhateverWasTaken() {
        let reta = supplement([SupplementRegimen(start: calendarDay("2026-11-30"), plan: .init(schedule: .weekdays([1]), timing: .evening, count: 2.4))])
        #expect(dueDays(reta, from: "2026-11-28", through: "2026-12-15", doses: ["2026-12-01"]) == ["2026-11-30", "2026-12-07", "2026-12-14"])
        #expect(reta.nextDue(from: calendarDay("2026-11-30"), lastDose: nil, settled: [calendarDay("2026-11-30")]) == calendarDay("2026-12-07"))
        #expect(reta.nextDue(from: calendarDay("2026-12-01"), lastDose: calendarDay("2026-11-30"), settled: []) == calendarDay("2026-12-07"))
    }

    @Test func everyFewDaysCountsFromTheLastDoseTakenOrSkippedSoALateOrEarlyDoseMovesTheNextAndAnUnloggedOneKeepsTheRhythm() {
        let shot = supplement([SupplementRegimen(start: calendarDay("2026-12-01"), plan: .init(schedule: .interval(3)))])
        #expect(dueDays(shot, from: "2026-12-01", through: "2026-12-10") == ["2026-12-01", "2026-12-04", "2026-12-07", "2026-12-10"])
        // Taken a day late on the 5th: the next is the 8th.
        #expect(dueDays(shot, from: "2026-12-01", through: "2026-12-11", doses: ["2026-12-01", "2026-12-05"]) == ["2026-12-01", "2026-12-04", "2026-12-08", "2026-12-11"])
        // Taken a day early on the 3rd: the 4th is no longer due.
        #expect(dueDays(shot, from: "2026-12-01", through: "2026-12-07", doses: ["2026-12-01", "2026-12-03"]) == ["2026-12-01", "2026-12-06"])
        #expect(shot.nextDue(from: calendarDay("2026-12-05"), lastDose: calendarDay("2026-12-03"), settled: []) == calendarDay("2026-12-06"))
        #expect(shot.nextDue(from: calendarDay("2026-12-06"), lastDose: calendarDay("2026-12-03"), settled: [calendarDay("2026-12-06")]) == calendarDay("2026-12-09"))
    }

    @Test func aRegimenThatStartsRightAfterADoseKeepsItsRhythmAndOneStartedLongAfterStartsOnItsFirstDay() {
        let split = SupplementRegimen(start: calendarDay("2026-12-02"), plan: .init(schedule: .interval(3), count: 2))
        #expect(!split.isDue(on: calendarDay("2026-12-02"), lastDose: calendarDay("2026-12-01")))
        #expect(split.isDue(on: calendarDay("2026-12-04"), lastDose: calendarDay("2026-12-01")))
        #expect(split.isDue(on: calendarDay("2026-12-02"), lastDose: calendarDay("2026-11-01")))
    }

    @Test func nothingIsDueWhilePausedOrForOneTakenAsNeeded() {
        var daily = SupplementRegimen(start: calendarDay("2026-12-01"))
        daily.pauses = [SupplementRegimen.Pause(start: calendarDay("2026-12-03"), end: calendarDay("2026-12-04"))]
        #expect(dueDays(supplement([daily]), from: "2026-12-01", through: "2026-12-05") == ["2026-12-01", "2026-12-02", "2026-12-05"])
        var paused = supplement([daily])
        paused.pause(.indefinitely, on: calendarDay("2026-12-06"))
        #expect(paused.nextDue(from: calendarDay("2026-12-06"), lastDose: nil, settled: []) == nil)
        paused.resume(on: calendarDay("2026-12-09"))
        #expect(paused.nextDue(from: calendarDay("2026-12-09"), lastDose: nil, settled: []) == calendarDay("2026-12-09"))
        #expect(dueDays(paused, from: "2026-12-05", through: "2026-12-09") == ["2026-12-05", "2026-12-09"])
        let asNeeded = supplement([SupplementRegimen(start: calendarDay("2026-12-01"), plan: .init(schedule: .asNeeded))])
        #expect(dueDays(asNeeded, from: "2026-12-01", through: "2026-12-31").isEmpty)
    }

    @Test func aPlanChangeFromADayEndsTheRunningRegimenTheDayBeforeKeepsItAsHistoryAndChangesOneStartingThatDayInPlace() {
        var running = SupplementRegimen(start: calendarDay("2026-11-02"), plan: .init(schedule: .weekdays([1]), timing: .morning, count: 0.75))
        running.pauses = [SupplementRegimen.Pause(start: calendarDay("2026-11-28"))]
        var reta = supplement([running])
        let weekly = SupplementRegimen.Plan(schedule: .weekdays([1]), timing: .evening, count: 2.4)
        reta.setPlan(weekly, from: calendarDay("2026-11-30"))
        #expect(reta.regimens.count == 2)
        #expect(reta.regimens[0].end == calendarDay("2026-11-29"))
        #expect(reta.regimens[0].count == 0.75)
        #expect(reta.regimens[0].pauses == [SupplementRegimen.Pause(start: calendarDay("2026-11-28"), end: calendarDay("2026-11-29"))])
        #expect(reta.regimens[1].start == calendarDay("2026-11-30"))
        #expect(reta.regimens[1].plan == weekly)
        #expect(reta.regimens[1].pauses == [SupplementRegimen.Pause(start: calendarDay("2026-11-30"))])
        reta.setPlan(SupplementRegimen.Plan(schedule: .weekdays([1]), timing: .evening, count: 2.5), from: calendarDay("2026-11-30"))
        #expect(reta.regimens.count == 2)
        #expect(reta.regimens[1].count == 2.5)
        reta.stop(on: calendarDay("2026-12-02"))
        reta.setPlan(weekly, from: calendarDay("2026-12-10"))
        #expect(reta.regimens.map(\.start) == ["2026-11-02", "2026-11-30", "2026-12-10"].map(calendarDay))
        #expect(reta.regimens[1].end == calendarDay("2026-12-01"))
        #expect(reta.status(on: calendarDay("2026-12-10")) == .taking)
    }

    @Test func theRegimenRunningTodayIsCurrentOverALaterSplitAndAPlanChangeFoldsEveryRegimenFromItsDayWhileOneStillToStartKeepsItsStart() {
        var reta = supplement([SupplementRegimen(start: calendarDay("2026-11-30"), plan: .init(schedule: .weekdays([1]), count: 2.4))])
        reta.setPlan(.init(schedule: .weekdays([1]), count: 3), from: calendarDay("2026-12-14"))
        #expect(reta.currentRegimen(on: calendarDay("2026-12-01")) == 0)
        #expect(reta.status(on: calendarDay("2026-12-01")) == .taking)
        reta.setPlan(.init(schedule: .weekdays([1]), count: 2.5), from: calendarDay("2026-12-05"))
        #expect(reta.regimens.map(\.start) == ["2026-11-30", "2026-12-05"].map(calendarDay))
        #expect(reta.regimens.map(\.end) == [calendarDay("2026-12-04"), nil])
        #expect(reta.regimens[1].count == 2.5)
        var melatonin = supplement([SupplementRegimen(start: calendarDay("2026-12-10"), end: calendarDay("2026-12-20"))])
        melatonin.setPlan(.init(timing: .evening), from: calendarDay("2026-12-01"))
        #expect(melatonin.regimens.map(\.start) == [calendarDay("2026-12-10")])
        #expect(melatonin.regimens[0].end == calendarDay("2026-12-20"))
        #expect(melatonin.regimens[0].timing == .evening)
    }

    @Test func aDayListsEveryDoseDueAndEveryDoseLoggedWithTheLoggedAmountInTheOrderTheyAreTaken() {
        let today = calendarDay("2026-11-30")
        var vitamin = Supplement(name: "Vitamin D")
        vitamin.regimens = [SupplementRegimen(start: today, plan: .init(timing: .morning))]
        let reta = supplement([SupplementRegimen(start: today, plan: .init(schedule: .weekdays([1]), timing: .evening, count: 2.4))])
        var ibuprofen = Supplement(name: "Ibuprofen")
        ibuprofen.regimens = [SupplementRegimen(start: today, plan: .init(schedule: .asNeeded, count: 2))]
        var zinc = Supplement(name: "Zinc")
        zinc.regimens = [SupplementRegimen(start: today, plan: .init(schedule: .weekdays([3])))]
        let doses = [
            reta.id: SupplementDose(supplementID: reta.id, day: today, status: .taken, amount: 3),
            ibuprofen.id: SupplementDose(supplementID: ibuprofen.id, day: today, status: .taken, amount: 2),
        ]
        let day = [reta, ibuprofen, zinc, vitamin].on(today, doses: doses, lastDoses: [:])
        #expect(day.map(\.supplement.name) == ["Vitamin D", "Retatrutide", "Ibuprofen"])
        #expect(day.map(\.state) == [.open, .taken, .taken])
        #expect(day.map(\.amount) == [1, 3, 2])
        #expect(day.map(\.due) == [1, 2.4, nil])
    }

    @Test func aDayDoseChangeOrCheckWritesOnlyThatDaysRowAndGoesBackToThePlanWhenItMatchesIt() {
        let supplement = supplement([])
        let day = calendarDay("2026-12-07")
        func item(_ state: DaySupplement.State, amount: Double, due: Double?) -> DaySupplement {
            DaySupplement(supplement: supplement, day: day, amount: amount, due: due, timing: nil, state: state)
        }
        #expect(item(.open, amount: 2.4, due: 2.4).toggled == .put(.taken, amount: 2.4))
        #expect(item(.taken, amount: 2.4, due: 2.4).toggled == .clear)
        #expect(item(.taken, amount: 3, due: 2.4).toggled == .put(.planned, amount: 3))
        #expect(item(.taken, amount: 2, due: nil).toggled == .clear)
        #expect(item(.open, amount: 2.4, due: 2.4).withAmount(3) == .put(.planned, amount: 3))
        #expect(item(.open, amount: 3, due: 2.4).withAmount(2.4) == .clear)
        #expect(item(.taken, amount: 2.4, due: 2.4).withAmount(3) == .put(.taken, amount: 3))
        #expect(item(.open, amount: 2.4, due: 2.4).removed == .put(.skipped, amount: 2.4))
        #expect(item(.taken, amount: 2, due: nil).removed == .clear)
        #expect(item(.skipped, amount: 2.4, due: 2.4).unskipped == .clear)
    }
}
