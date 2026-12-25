import Foundation
import Testing
@testable import Core

/// The meal sections: which section a time falls in, where food added to one lands, the editor's rules, and the
/// Sections display's grouping.
struct MealSectionTests {
    let sections = MealSection.defaults
    let monday = calendarDay("2026-10-26")

    func entry(minute: Int, section: String? = nil, loggedAt seconds: TimeInterval = 0) -> LoggedFood {
        LoggedFood(yogurt, day: monday, minute: minute, section: section, at: Date(timeIntervalSince1970: 1_800_000_000 + seconds))
    }

    @Test func aMinuteFallsInTheLastSectionStartedByThenAndBeforeTheFirstInTheLast() {
        #expect([0, 299, 300, 599, 600, 719, 720, 1019, 1020, 1439].map { sections.section(at: $0).id } == [
            "dinner", "dinner", "breakfast", "breakfast", "am-snack", "am-snack", "lunch", "pm-snack", "dinner", "dinner",
        ])
        #expect(sections.range(of: sections[0]) == 300..<600)
        #expect(sections.range(of: sections[4]) == 1020..<1440)
    }

    @Test func aStoredSectionWinsOverTheMinuteWhileItExists() {
        #expect(sections.section(of: "lunch", minute: 11 * 60 + 50).id == "lunch")
        #expect(sections.section(of: nil, minute: 11 * 60 + 50).id == "am-snack")
        #expect(sections.section(of: "brunch", minute: 11 * 60 + 50).id == "am-snack")
    }

    @Test func foodAddedToASectionLandsNowWhenTheClockIsInsideItElseAtItsTypicalTime() {
        #expect(sections.map { sections.typicalMinute(of: $0) } == [480, 660, 810, 960, 1140])
        let noon = monday.date(atMinute: 12 * 60 + 40, in: utc)
        #expect(sections.logMinute(for: sections[2], on: monday, now: noon, calendar: utc) == 12 * 60 + 40)
        #expect(sections.logMinute(for: sections[0], on: monday, now: noon, calendar: utc) == 480)
        #expect(sections.logMinute(for: sections[2], on: monday.adding(days: -1), now: noon, calendar: utc) == 810)
        let night = monday.date(atMinute: 2 * 60, in: utc)
        #expect(sections.logMinute(for: sections[4], on: monday, now: night, calendar: utc) == 2 * 60)
        #expect(sections.logMinute(for: sections[0], on: monday, now: night, calendar: utc) == 480)
        let one = [MealSection(id: "all", name: "All Day", start: 0)]
        #expect(one.typicalMinute(of: one[0]) == 720)
    }

    @Test func aSectionsTimeEndsWhenTheNextOneStartsTodayAndEveryPastDaysHasEnded() {
        let one = monday.date(atMinute: 13 * 60, in: utc)
        #expect(sections.map { sections.hasEnded($0, on: monday, now: one, calendar: utc) } == [true, true, false, false, false])
        let late = monday.date(atMinute: 23 * 60 + 59, in: utc)
        #expect(sections.map { sections.hasEnded($0, on: monday, now: late, calendar: utc) } == [true, true, true, true, false])
        #expect(sections.allSatisfy { sections.hasEnded($0, on: monday.adding(days: -1), now: one, calendar: utc) })
        #expect(!sections.contains { sections.hasEnded($0, on: monday.adding(days: 1), now: late, calendar: utc) })
    }

    @Test func movingABoundaryStaysBetweenItsNeighbors() {
        #expect(MealSectionsEditing.settingStart(11 * 60, of: 2, in: sections)[2].start == 11 * 60)
        #expect(MealSectionsEditing.settingStart(8 * 60, of: 2, in: sections)[2].start == 601)
        #expect(MealSectionsEditing.settingStart(23 * 60, of: 4, in: sections)[4].start == 23 * 60)
        #expect(MealSectionsEditing.settingStart(6 * 60, of: 0, in: sections)[0].start == 6 * 60)
        #expect(MealSectionsEditing.settingStart(11 * 60, of: 0, in: sections)[0].start == 599)
        #expect(MealSectionsEditing.startBounds(of: 0, in: sections) == 0...599)
        #expect(MealSectionsEditing.startBounds(of: 4, in: sections) == 901...1439)
    }

    @Test func editingKeepsEachStartAfterTheOneBefore() {
        let renamed = MealSectionsEditing.renaming(2, to: "  Midday ", in: sections)
        #expect(renamed[2] == MealSection(id: "lunch", name: "Midday", start: 720))
        #expect(MealSectionsEditing.renaming(2, to: " ", in: sections) == sections)

        let added = try! #require(MealSectionsEditing.adding("Late Snack", id: "late", to: sections))
        #expect(added.last == MealSection(id: "late", name: "Late Snack", start: 1230))
        #expect(MealSectionsEditing.newName(in: sections) == "Section 6")
        #expect(MealSectionsEditing.adding("X", to: [MealSection(id: "a", name: "A", start: 0), MealSection(id: "b", name: "B", start: 1439)]) == nil)

        let withoutBreakfast = MealSectionsEditing.removing(0, from: sections)
        #expect(withoutBreakfast.map(\.id) == ["am-snack", "lunch", "pm-snack", "dinner"])
        #expect(withoutBreakfast[0].start == 600)
        #expect(MealSectionsEditing.removing(2, from: sections).map(\.start) == [300, 600, 900, 1020])
        #expect(MealSectionsEditing.removing(0, from: [sections[0]]) == [sections[0]])

        let moved = MealSectionsEditing.moving(2, by: -1, in: sections)
        #expect(moved.map(\.id) == ["breakfast", "lunch", "am-snack", "pm-snack", "dinner"])
        #expect(moved.map(\.start) == sections.map(\.start))
        #expect(MealSectionsEditing.moving(0, by: -1, in: sections) == sections)
    }

    @Test func theSectionsDisplayGroupsEntriesByTheSectionTheyWereLoggedInto() {
        let toast = entry(minute: 8 * 60, section: "breakfast")
        let early = entry(minute: 11 * 60 + 50, section: "lunch", loggedAt: 2)
        let salad = entry(minute: 13 * 60, loggedAt: 1)
        let old = entry(minute: 10 * 60 + 15)
        let gone = entry(minute: 19 * 60, section: "brunch")
        let groups = FoodLog.sections([gone, salad, old, early, toast], sections: sections, hideEmpty: false)

        #expect(groups.map(\.slot) == sections.map { .section($0) })
        #expect(groups.map { $0.rows.map(\.entry.id) } == [[toast.id], [old.id], [early.id, salad.id], [], [gone.id]])
        #expect(groups[2].slot.label == "Lunch")
        #expect(FoodLog.sections([toast], sections: sections, hideEmpty: true).map(\.slot) == [.section(sections[0])])

        var settings = NutritionSettings()
        #expect(FoodLog.groups([toast], settings: settings).first?.slot == .hour(8))
        settings.timeline.display = .sections
        #expect(FoodLog.groups([toast], settings: settings).count == 5)
    }

    @Test func hidingEmptySectionsAlwaysKeepsTodaysCurrentSection() {
        var settings = NutritionSettings()
        settings.timeline.display = .sections
        settings.timeline.hideEmptyHours = true

        let breakfast = entry(minute: 8 * 60, section: "breakfast")
        let lunch = entry(minute: 13 * 60, section: "lunch")
        let fourPM = monday.date(atMinute: 16 * 60, in: utc)
        let current = FoodLog.currentSlot(on: monday, sections: sections, showsSections: true, now: fourPM, calendar: utc)
        #expect(current == .section(sections[3]))

        let todayGroups = FoodLog.groups([breakfast, lunch], settings: settings, keeping: current)
        #expect(todayGroups.map(\.slot) == [.section(sections[0]), .section(sections[2]), .section(sections[3])])
        #expect(todayGroups[2].rows.isEmpty)

        // Late-night minutes before Breakfast belong to Dinner and keep Dinner visible when empty.
        let oneAM = monday.date(atMinute: 1 * 60, in: utc)
        let lateSlot = FoodLog.currentSlot(on: monday, sections: sections, showsSections: true, now: oneAM, calendar: utc)
        #expect(FoodLog.groups([breakfast], settings: settings, keeping: lateSlot).map(\.slot) == [.section(sections[0]), .section(sections[4])])

        // When the current section already has food, it appears once.
        let snack = entry(minute: 16 * 60 + 5, section: "pm-snack")
        #expect(FoodLog.groups([breakfast, snack], settings: settings, keeping: current).map(\.slot) == [.section(sections[0]), .section(sections[3])])

        // Past and future days have no current slot, and callers without `keeping` (like PingTimeline) stay empty-free.
        let tomorrowSlot = FoodLog.currentSlot(on: monday.adding(days: 1), sections: sections, showsSections: true, now: fourPM, calendar: utc)
        #expect(tomorrowSlot == nil)
        #expect(FoodLog.groups([breakfast, lunch], settings: settings, keeping: tomorrowSlot).map(\.slot) == [.section(sections[0]), .section(sections[2])])
        #expect(FoodLog.sections([breakfast], sections: sections, hideEmpty: true).map(\.slot) == [.section(sections[0])])
    }

    @Test func aCopyOrMoveKeepsTakesOrPicksItsSection() {
        let now = monday.date(atMinute: 18 * 60 + 5, in: utc)
        let early = entry(minute: 11 * 60 + 50, section: "lunch")
        let old = entry(minute: 11 * 60 + 50)

        let today = FoodLog.relocations([early, old], to: .today, now: now, calendar: utc)
        #expect(today.flatMap { relocation in [early, old].map { relocation.section(for: $0.entry, in: sections) } } == ["lunch", "am-snack"])
        let atNine = FoodLog.relocations([early], to: .hour(monday, hour: 9), now: now, calendar: utc)
        #expect(atNine.map { $0.section(for: early.entry, in: sections) } == ["breakfast"])
        let toLunch = FoodLog.relocations([old], to: .section(monday, sections[2], minute: 810), now: now, calendar: utc)
        #expect(toLunch == [Relocation(ids: [old.id], day: monday, minute: 810, section: .chosen("lunch"))])
        #expect(FoodLog.confirmation(.move, count: 2, to: .section(monday, sections[2], minute: 810), now: now, calendar: utc) == "Moved 2 foods to Lunch, Today")
    }
}
