import Foundation
import Testing
@testable import Core

struct HourPicksTests {
    let today = calendarDay("2026-10-27")

    func entry(_ name: String, daysAgo: Int, _ hour: Int, _ minute: Int, quantity: Double = 1, written: String = "") -> HourPicks.Entry {
        HourPicks.Entry(
            portion: FoodPortion(version: "\(name)-v1", amount: FoodAmount(servings: quantity)), food: name,
            day: today.adding(days: -daysAgo), minute: hour * 60 + minute, written: written
        )
    }

    func names(_ picks: [FoodPortion]?) -> [String]? { picks?.map { String($0.version.dropLast(3)) } }

    @Test func theHoursMostFrequentFoodsAsLastEatenThere() {
        let picks = HourPicks.picks([
            entry("Oats", daysAgo: 5, 7, 40, quantity: 1),
            entry("Oats", daysAgo: 1, 7, 45, quantity: 1.5),
            entry("Oats", daysAgo: 2, 7, 10, quantity: 2),
            entry("Oats", daysAgo: 1, 19, 0, quantity: 3),
            entry("Banana", daysAgo: 0, 7, 10),
            entry("Banana", daysAgo: 1, 7, 50),
            entry("Toast", daysAgo: 4, 7, 0),
            entry("Toast", daysAgo: 4, 7, 20),
            entry("Yogurt", daysAgo: 3, 7, 30),
            entry("Coffee", daysAgo: 30, 7, 5),
            entry("Coffee", daysAgo: 31, 7, 5),
            entry("Eggs", daysAgo: -1, 7, 15),
            entry("Eggs", daysAgo: -2, 7, 15),
            entry("Salmon", daysAgo: 1, 19, 30),
        ], today: today, by: { $0.minute / 60 })

        #expect(names(picks[7]) == ["Oats", "Banana", "Yogurt"])
        #expect(picks[7]?.first?.amount.quantity == 1.5)
        #expect(names(picks[19]) == ["Salmon", "Oats"])
        #expect(picks[19]?.last?.amount.quantity == 3)
        #expect(picks[8] == nil)
    }

    @Test func aMonthBackCountsAndTheDayBeforeDoesNot() {
        let picks = HourPicks.picks([entry("Coffee", daysAgo: 29, 6, 0), entry("Tea", daysAgo: 30, 6, 0)], today: today, by: { $0.minute / 60 })
        #expect(names(picks[6]) == ["Coffee"])
    }

    @Test func aHiddenFoodLeavesOnlyItsHourAndTheNextOneMovesUp() {
        let entries = [
            entry("Oats", daysAgo: 1, 7, 0), entry("Oats", daysAgo: 2, 7, 0), entry("Oats", daysAgo: 3, 7, 0),
            entry("Banana", daysAgo: 1, 7, 5), entry("Banana", daysAgo: 2, 7, 5),
            entry("Toast", daysAgo: 1, 7, 10), entry("Yogurt", daysAgo: 2, 7, 15),
            entry("Oats", daysAgo: 1, 19, 0),
        ]
        let picks = HourPicks.picks(entries, today: today, by: { $0.minute / 60 }, hidden: [7: ["Oats"]])
        #expect(names(picks[7]) == ["Banana", "Toast", "Yogurt"])
        #expect(names(picks[19]) == ["Oats"])
    }

    @Test func aSectionsPicksCountTheSectionEachFoodWasLoggedInto() {
        var early = entry("Oats", daysAgo: 1, 11, 50)
        early.section = "lunch"
        let entries = [early, entry("Oats", daysAgo: 2, 12, 30), entry("Toast", daysAgo: 1, 8, 0), entry("Nuts", daysAgo: 1, 11, 0)]
        let sections = MealSection.defaults
        let picks = HourPicks.picks(entries, today: today, by: { sections.section(of: $0.section, minute: $0.minute).id }, hidden: ["breakfast": ["Toast"]])
        #expect(names(picks["lunch"]) == ["Oats"])
        #expect(names(picks["am-snack"]) == ["Nuts"])
        #expect(picks["breakfast"] == nil)
    }

    @Test func theLaterWriteWinsWithinOneMinuteWhateverTheOrder() {
        let first = entry("Oats", daysAgo: 0, 8, 0, quantity: 1, written: "2026-10-27T08:00:01.000Z")
        let second = entry("Oats", daysAgo: 0, 8, 0, quantity: 2, written: "2026-10-27T08:00:02.000Z")
        #expect(HourPicks.picks([first, second], today: today, by: { $0.minute / 60 })[8]?.first?.amount.quantity == 2)
        #expect(HourPicks.picks([second, first], today: today, by: { $0.minute / 60 })[8]?.first?.amount.quantity == 2)
    }
}
