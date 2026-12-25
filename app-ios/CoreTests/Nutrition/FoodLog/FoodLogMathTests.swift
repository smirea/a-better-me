import Foundation
import Testing
@testable import Core

/// The Food Log's grouping, totals, remaining amounts, relocations, and labels.
struct FoodLogMathTests {
    let monday = calendarDay("2026-10-26")

    /// 300 kcal, 25 g protein, 10 g fat, 30 g carbs, and 6 g fiber per serving.
    let bowl = food("Bowl", kind: .dish, per: FoodAmount(servings: 1), [.energy: 300, .protein: 25, .fat: 10, .carbs: 30, .fiber: 6])

    func entry(_ food: FoundFood, minute: Int, quantity: Double = 1, day: CalendarDay? = nil, section: String? = nil, loggedAt seconds: TimeInterval = 0) -> LoggedFood {
        LoggedFood(food, food.portion(quantity), day: day ?? monday, minute: minute, section: section, at: Date(timeIntervalSince1970: 1_800_000_000 + seconds))
    }

    @Test func groupsEntriesByHourOverTheConfiguredRange() {
        let early = entry(yogurt, minute: 6 * 60 + 30)
        let first = entry(bowl, minute: 14 * 60 + 48, loggedAt: 1)
        let second = entry(yogurt, minute: 14 * 60 + 48, quantity: 2, loggedAt: 2)
        let third = entry(bowl, minute: 14 * 60 + 50, loggedAt: 0)
        let timeline = NutritionSettings.Timeline(firstHour: 12, lastHour: 15)

        let hours = FoodLog.hours([third, second, early, first], timeline: timeline)
        #expect(hours.map(\.slot) == [.hour(6), .hour(12), .hour(13), .hour(14), .hour(15)])
        #expect(hours[3].rows.map(\.entry.id) == [first.id, second.id, third.id])
        #expect(hours[3].rows.map(\.showsTime) == [true, false, true])
        #expect(hours[3].totals[.energy] == 960)
        #expect(hours[0].totals[.protein] == 15)
        #expect(hours[1].rows.isEmpty)

        var hidden = timeline
        hidden.hideEmptyHours = true
        #expect(FoodLog.hours([third, early], timeline: hidden).map(\.slot) == [.hour(6), .hour(14)])
    }

    @Test func hidingEmptyHoursAlwaysKeepsTodaysCurrentHour() {
        var settings = NutritionSettings()
        settings.timeline.firstHour = 8
        settings.timeline.lastHour = 21
        settings.timeline.hideEmptyHours = true

        let breakfast = entry(yogurt, minute: 8 * 60 + 26)
        let lunch = entry(bowl, minute: 13 * 60 + 2)
        let fourPM = monday.date(atMinute: 16 * 60, in: utc)
        let current = FoodLog.currentSlot(on: monday, sections: settings.mealSections, showsSections: false, now: fourPM, calendar: utc)
        #expect(current == .hour(16))

        let todayGroups = FoodLog.groups([breakfast, lunch], settings: settings, keeping: current)
        #expect(todayGroups.map(\.slot) == [.hour(8), .hour(13), .hour(16)])
        #expect(todayGroups[2].rows.isEmpty)

        // When the current hour already has food, it appears once.
        let snack = entry(yogurt, minute: 16 * 60 + 15)
        #expect(FoodLog.groups([breakfast, lunch, snack], settings: settings, keeping: current).map(\.slot) == [.hour(8), .hour(13), .hour(16)])

        // An empty today still keeps the current hour.
        #expect(FoodLog.groups([], settings: settings, keeping: current).map(\.slot) == [.hour(16)])

        // Outside the configured hour range, today's current hour stays visible whether Hide Empty Hours is on or off.
        let late = monday.date(atMinute: 23 * 60 + 10, in: utc)
        let lateSlot = FoodLog.currentSlot(on: monday, sections: settings.mealSections, showsSections: false, now: late, calendar: utc)
        #expect(FoodLog.groups([breakfast], settings: settings, keeping: lateSlot).map(\.slot) == [.hour(8), .hour(23)])
        var shown = settings
        shown.timeline.hideEmptyHours = false
        #expect(FoodLog.groups([breakfast], settings: shown, keeping: lateSlot).map(\.slot).last == .hour(23))

        // Past and future days have no current slot, so empty hours stay hidden.
        let yesterdaySlot = FoodLog.currentSlot(on: monday.adding(days: -1), sections: settings.mealSections, showsSections: false, now: fourPM, calendar: utc)
        #expect(yesterdaySlot == nil)
        #expect(FoodLog.groups([breakfast, lunch], settings: settings, keeping: yesterdaySlot).map(\.slot) == [.hour(8), .hour(13)])
        #expect(FoodLog.groups([], settings: settings, keeping: yesterdaySlot).isEmpty)
    }

    @Test func totalsAndSummarizesAgainstTheDaysTarget() {
        let entries = [entry(bowl, minute: 600), entry(yogurt, minute: 700, quantity: 2)]
        let totals = entries.totals
        #expect(totals[.energy] == 660)
        #expect(totals[.protein] == 55)
        #expect(totals.amount(of: .netCarbs) == 54)

        let target = DayTarget(energy: 2000, protein: 50, fat: 70, carbs: 200)
        let shown = FoodLog.summary(totals, targets: target.amounts, showOverages: true)
        #expect(shown.map(\.nutrient) == [.energy, .protein, .fat, .carbs])
        #expect(shown.map(\.consumed) == [660, 55, 22, 66])
        #expect(shown.map(\.remaining) == [1340, -5, 48, 134])
        #expect(shown.map { $0.fill(.eaten) } == [
            MacroLine.Fill(eaten: 0.33, plate: 0), MacroLine.Fill(eaten: 1, plate: 0),
            MacroLine.Fill(eaten: 22.0 / 70, plate: 0), MacroLine.Fill(eaten: 0.33, plate: 0),
        ])
        #expect(shown.map { $0.text(.eaten) } == ["660 / 2,000", "55 / 50", "22 / 70", "66 / 200"])
        #expect(shown.map { $0.text(.remaining) } == ["1,340 left", "-5 left", "48 left", "134 left"])

        let clamped = FoodLog.summary(totals, targets: target.amounts, showOverages: false)
        #expect(clamped.map(\.remaining) == [1340, 0, 48, 134])

        var edited = NutritionDay(id: monday)
        edited.override = [.energy: 1800, .protein: 120]
        let overridden = edited.totals(entries)
        #expect(overridden[.energy] == 1800)
        #expect(overridden[.protein] == 120)
        #expect(overridden[.fat] == 22)
        #expect(NutritionDay(id: monday).totals(entries) == totals)

        let untargeted = FoodLog.summary(totals, targets: [:], showOverages: true)
        #expect(untargeted.map(\.remaining) == [nil, nil, nil, nil])
        #expect(untargeted.map { $0.fill(.eaten) } == [nil, nil, nil, nil])
        #expect(untargeted.map { $0.text(.remaining) } == ["660", "55", "22", "66"])
    }

    @Test func averagesOnlyTheDaysTheAlgorithmCounts() {
        let tuesday = monday.adding(days: 1)
        let wednesday = monday.adding(days: 2)
        let thursday = monday.adding(days: 3)
        let friday = monday.adding(days: 4)
        let entries = [
            entry(bowl, minute: 600, day: monday),
            entry(bowl, minute: 600, quantity: 3, day: tuesday),
            entry(bowl, minute: 600, quantity: 5, day: thursday),
        ]
        var fasted = NutritionDay(id: wednesday)
        fasted.status = .fasted
        var partial = NutritionDay(id: thursday)
        partial.status = .partial

        let average = FoodLog.dailyAverage(entries, rows: [fasted, partial], days: [monday, tuesday, wednesday, thursday, friday])
        #expect(average[.energy] == 400)
        #expect(average[.protein] == 100.0 / 3)
        #expect(FoodLog.dailyAverage([], rows: [], days: [monday]) == [:])
    }

    /// A food's fiber never comes off another's carbs, in any order, on an edited day, or in an average.
    @Test func netCarbsAddUpTheSameEverywhere() {
        let seeds = entry(food("Seeds", per: FoodAmount(servings: 1), [.carbs: 10, .fiber: 15]), minute: 480)
        let oats = entry(food("Oats", per: FoodAmount(servings: 1), [.carbs: 20]), minute: 481)
        let bar = entry(food("Bar", per: FoodAmount(servings: 1), [.carbs: 10, .netCarbs: 5]), minute: 482)
        #expect([seeds, oats, bar].totals.amount(of: .netCarbs) == 25.0)
        #expect([bar, seeds, oats].totals.amount(of: .netCarbs) == 25.0)

        var day = NutritionDay(id: monday)
        let counted = NutritionDay.counted(day, [seeds, oats], plate: bar.amounts)
        #expect((counted.logged.amount(of: .netCarbs) ?? 0) + (counted.plate?.amount(of: .netCarbs) ?? 0) == 25.0)
        day.override = [.carbs: 100]
        #expect(day.totals([bar]).amount(of: .netCarbs) == 100.0)

        let tuesday = monday.adding(days: 1)
        let next = entry(food("Oats", per: FoodAmount(servings: 1), [.carbs: 20]), minute: 480, day: tuesday)
        #expect(FoodLog.dailyAverage([seeds, next], rows: [], days: [monday, tuesday]).amount(of: .netCarbs) == 10.0)
    }

    @Test func relocatesKeepingOrSettingTimes() {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "America/New_York")!
        let now = calendar.date(from: DateComponents(year: 2026, month: 10, day: 26, hour: 18, minute: 5))!
        let breakfast = entry(bowl, minute: 480, day: calendarDay("2026-10-20"))
        let coffee = entry(yogurt, minute: 480, day: calendarDay("2026-10-20"))
        let lunch = entry(bowl, minute: 750, day: calendarDay("2026-10-20"))
        let entries = [lunch, breakfast, coffee]

        #expect(FoodLog.relocations(entries, to: .now, now: now, calendar: calendar) == [
            Relocation(ids: [lunch.id, breakfast.id, coffee.id], day: monday, minute: 1085),
        ])
        #expect(FoodLog.relocations(entries, to: .today, now: now, calendar: calendar) == [
            Relocation(ids: [breakfast.id, coffee.id], day: monday, minute: 480, section: .keep),
            Relocation(ids: [lunch.id], day: monday, minute: 750, section: .keep),
        ])
        #expect(FoodLog.relocations([lunch], to: .hour(monday, hour: 15), now: now, calendar: calendar) == [
            Relocation(ids: [lunch.id], day: monday, minute: 900),
        ])
    }

    @Test func draftsARecipeFromTheSelectionAtItsLoggedAmounts() {
        let draft = FoodLog.recipeDraft([entry(bowl, minute: 600, quantity: 2), entry(yogurt, minute: 610, quantity: 0.5)])
        #expect(draft.name == "")
        #expect(draft.servings == "1")
        #expect(draft.valid == nil)
        #expect(draft.ingredients.map(\.helping.food.name) == ["Bowl", "Yogurt"])
        #expect(draft.ingredients.map(\.quantity) == ["2", "0.5"])
        #expect(draft.preview?.amounts[.energy] == 690)
    }

    @Test func replacesTheSelectionWithTheWholeRecipeAtItsEarliestEntry() throws {
        let selection = [entry(bowl, minute: 610, quantity: 2), entry(yogurt, minute: 600, quantity: 0.5, section: "breakfast"), entry(bowl, minute: 620)]
        var draft = FoodLog.recipeDraft(selection)
        draft.name = "Breakfast Bowl"

        for (servings, eaten) in [("1", 1.0), ("4", 4.0)] {
            draft.servings = servings
            let recipe = try #require(draft.valid).newFood()
            #expect(recipe.food.kind == .recipe)
            let replacement = try #require(FoodLog.replacement(for: selection, with: recipe))
            #expect(replacement.portion.amount == FoodAmount(servings: eaten))
            #expect(replacement.time == EntryTime(day: monday, minute: 600, section: "breakfast"))
            #expect(try book([bowl, yogurt, recipe]).helping(replacement.portion).amounts[.energy] == selection.totals[.energy])
        }
    }

    /// Half the dressing, twice the measured chicken, bacon added, and the croutons left off.
    @Test func aRecipeMadeFromEntriesWithChangesAddsUpToWhatWasEaten() throws {
        let leaves = food("Leaves", [.energy: 20, .protein: 1]), dressing = food("Dressing", [.energy: 400, .fat: 40])
        let chicken = food("Chicken", [.energy: 165, .protein: 31]), croutons = food("Croutons", [.energy: 450]), bacon = food("Bacon", [.energy: 540, .protein: 37])
        let parts = [leaves, dressing, chicken, croutons, bacon]
        let salad = recipe("Salad", servings: 2, grams: 420, [leaves.portion(200, "g"), dressing.portion(60, "g"), chicken.portion(100, "g"), croutons.portion(60, "g")])
        let changes: [FoodChange] = [
            .part(id: "line-1", 0.5), .amount(id: "line-2", FoodAmount(100, .g)), .part(id: "line-3", 0),
            .amount(id: "bacon", FoodAmount(15, .g), version: bacon.version.id),
        ]
        for amount in [FoodAmount(servings: 1), FoodAmount(servings: 2.5), FoodAmount(350, .g)] {
            let eaten = LoggedFood(salad, FoodPortion(version: salad.version.id, amount: amount, changes: changes), day: monday, minute: 720, made: parts)
            let made = try #require(FoodLog.mealRecipe("Lunch", from: [eaten, entry(yogurt, minute: 730)]))
            #expect(made.version.contents.components.map(\.portion.version) == [salad, bacon, yogurt].map(\.version.id))
            #expect(made.version.contents.components.allSatisfy { $0.portion.changes.allSatisfy(\.isPart) })
            let total = try book(parts + [salad, yogurt, made]).helping(of: made.food.id, FoodAmount(servings: 1)).amounts
            for nutrient in [NutrientID.energy, .protein, .fat] {
                let expected = (eaten.amounts[nutrient] ?? 0) + (yogurt.version.contents.nutrients?[nutrient] ?? 0) * 1.5
                #expect(abs((total[nutrient] ?? 0) - expected) < 1e-6 * expected, "\(nutrient) of \(amount)")
            }
        }
    }

    /// 100 g of a bowl that was all salad without its dressing, and 100 g of a salad that was all but a trace bacon.
    @Test func aRecipeMadeFromAPlateThatWasAllOfOneThingHoldsOnlyThat() throws {
        let leaves = food("Leaves", [.energy: 20]), dressing = food("Dressing", [.energy: 400]), bacon = food("Bacon", [.energy: 540])
        let salad = recipe("Salad", grams: 100, [leaves.portion(80, "g"), dressing.portion(20, "g")])
        let plain = FoodPortion(version: salad.version.id, amount: FoodAmount(100, .g), changes: [.part(id: "line-1", 0)])
        let bowl = recipe("Bowl", grams: 200, [plain, bacon.portion(100, "g")])
        for (food, change, line, calories) in [
            (bowl, FoodChange.amount(id: "line-0", FoodAmount(100, .g)), plain, 20.0),
            (salad, .amount(id: "bacon", FoodAmount(99.9999, .g), version: bacon.version.id), bacon.portion(99.9999, "g"), 539.99946),
        ] {
            let portion = FoodPortion(version: food.version.id, amount: FoodAmount(100, .g), changes: [change])
            let made = try #require(FoodLog.mealRecipe("Lunch", from: [LoggedFood(food, portion, day: monday, minute: 720, made: [leaves, dressing, bacon, salad])]))
            #expect(made.version.contents.components.map(\.portion) == [line])
            #expect(abs(try book([leaves, dressing, bacon, salad, made]).helping(of: made.food.id).amounts[.energy]! - calories) < 1e-6)
        }
    }

    /// Alter's list holds a food and an amount, so what was different becomes foods of their own.
    @Test func aChangedFoodAddedInAlterWeighsWhatWasPickedAndAnEmptiedOneAddsNothing() throws {
        let dressing = food("Dressing", [.energy: 400]), lettuce = food("Lettuce", [.energy: 15])
        let only = recipe("Just dressing", [dressing.portion(30, "g")])
        var salad = food("Deli salad", kind: .dish, [.energy: 200])
        salad.version.contents.components = [FoodComponent(id: "dressing", dressing.portion(30, "g"), optional: .included)]
        func added(_ food: FoundFood, _ amount: FoodAmount, _ changes: [FoodChange]) throws -> [Double?] {
            var list = IngredientList(holdsShares: false)
            list.add(LoggerPick(try book([dressing, lettuce, only, salad]).helping(FoodPortion(version: food.version.id, amount: amount, changes: changes))))
            return list.items.map(\.pick.helping.grams)
        }
        #expect(try added(only, FoodAmount(servings: 1), [.part(id: "line-0", 0)]) == [])
        #expect(try added(salad, FoodAmount(100, .g), [.part(id: "dressing", 0), .amount(id: "lettuce", FoodAmount(20, .g), version: lettuce.version.id)]) == [80, 20])
    }

    @Test func countsDaysBetweenCalendarDays() {
        #expect(calendarDay("2026-10-26").days(to: calendarDay("2027-01-01")) == 67)
        #expect(calendarDay("2026-10-26").days(to: calendarDay("2026-10-20")) == -6)
    }

    @Test func wrapsCompactIngredientsIntoTwoLinesWithExactOverflowCount() {
        let badge: (Int) -> Double = { hidden in hidden >= 10 ? 54 : 46 }

        // Fits cleanly across two lines with no overflow badge.
        let fits = FoodLog.packWrapped(itemWidths: [100, 100, 90], totalCount: 3, maxWidth: 250, spacing: 10, overflowWidth: badge)
        #expect(fits.overflow == nil)
        #expect(fits.lineCount == 2)
        #expect(fits.items.map(\.line) == [0, 0, 1])
        #expect(fits.items.map(\.x) == [0, 110, 0])

        // Overflow pops from line 2 until the updated badge width fits (here +9 widens to +10).
        let widens = FoodLog.packWrapped(
            itemWidths: [100, 100, 80, 110, 90], totalCount: 13, maxWidth: 240, spacing: 10, overflowWidth: badge
        )
        // Line 0: [100, 100]. Line 1: [80, 110] leaves 40 < 46 (+9), so pop 110 -> hidden=10 (badge 54) fits after 80.
        #expect(widens.items.map(\.index) == [0, 1, 2])
        #expect(widens.overflow == WrappedFlowPlacement.Overflow(hidden: 10, line: 1, x: 90, width: 54))
        #expect(widens.lineCount == 2)

        // When candidate items are capped below totalCount, overflow counts the unrendered tail too.
        let capped = FoodLog.packWrapped(itemWidths: [50, 50], totalCount: 20, maxWidth: 250, spacing: 10, overflowWidth: badge)
        #expect(capped.items.map(\.index) == [0, 1])
        #expect(capped.overflow == WrappedFlowPlacement.Overflow(hidden: 18, line: 0, x: 120, width: 54))
        #expect(capped.lineCount == 1)

        // A lone overflowing item on line 2 truncates beside the badge when enough room remains, rather than leaving an
        // orphan overflow line; at an extreme narrow width it drops to show the badge on line 2.
        let truncated = FoodLog.packWrapped(itemWidths: [220, 220, 50], totalCount: 3, maxWidth: 250, spacing: 10, overflowWidth: badge)
        #expect(truncated.items.count == 2)
        #expect(truncated.items[1] == WrappedFlowPlacement.Item(index: 1, line: 1, x: 0, width: 194))
        #expect(truncated.overflow == WrappedFlowPlacement.Overflow(hidden: 1, line: 1, x: 204, width: 46))

        let narrow = FoodLog.packWrapped(itemWidths: [90, 90, 90], totalCount: 3, maxWidth: 90, spacing: 10, overflowWidth: badge)
        #expect(narrow.items.map(\.index) == [0])
        #expect(narrow.overflow == WrappedFlowPlacement.Overflow(hidden: 2, line: 1, x: 0, width: 46))
    }

    @Test func ranksNutrientContributorsLargestFirstWithResolvedIconsAndPictures() {
        let photoID = UUID().uuidString.lowercased()
        func serving(_ name: String, _ kind: Food.Kind, _ nutrients: NutrientAmounts) -> FoundFood { food(name, kind: kind, per: FoodAmount(servings: 1), nutrients) }
        var chili = serving("Chilli", .recipe, [.energy: 520, .carbs: 55, .fiber: 17])
        chili.food.icon = "stew"
        var pancake = serving("Morning Pancake", .plain, [.energy: 500, .carbs: 38, .fiber: 6])
        pancake.food.image = photoID
        let gnocchi = serving("Potato Gnocchi", .product, [.energy: 320, .carbs: 41, .fiber: 2])
        let quickAdd = FoundFood.quickAdd([.energy: 100])

        let chiliEntry = entry(chili, minute: 720)
        let pancakeEntry = entry(pancake, minute: 480)
        let gnocchiEntry = entry(gnocchi, minute: 1080)
        let quickEntry = entry(quickAdd, minute: 900)
        let entries = [gnocchiEntry, quickEntry, pancakeEntry, chiliEntry]

        let topFiber = FoodLog.contributors(entries, of: .fiber, limit: 2)
        #expect(topFiber == [
            Contributor(entryID: chiliEntry.id, name: "Chilli", amount: 17, emoji: "🍲", kind: .recipe, image: nil),
            Contributor(entryID: pancakeEntry.id, name: "Morning Pancake", amount: 6, emoji: "🥞", kind: .plain, image: photoID),
        ])

        let allEnergy = FoodLog.contributors(entries, of: .energy)
        #expect(allEnergy.map(\.entryID) == [chiliEntry.id, pancakeEntry.id, gnocchiEntry.id, quickEntry.id])
        #expect(allEnergy[2].emoji == "🥔")
        #expect(allEnergy[2].kind == .product)
        #expect(allEnergy[3].emoji == nil)
        #expect(allEnergy[3].kind == .quickAdd)

        let table = FoodLog.contributors(entries, for: [.fiber, .netCarbs, .energy, .fiber], limit: 2)
        #expect(table[.fiber] == topFiber)
        #expect(table[.energy] == Array(allEnergy.prefix(2)))
    }
}
