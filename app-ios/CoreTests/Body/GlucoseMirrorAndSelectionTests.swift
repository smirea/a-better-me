import Foundation
import GRDB
import Testing
@testable import Core

struct GlucoseMirrorAndSelectionTests {
    private let base = Date(timeIntervalSince1970: 1_700_000_000)

    private func sampleFood(_ name: String, kcal: Double, carbs: Double) -> FoodSnapshot {
        FoodSnapshot(
            source: .custom,
            name: name,
            nutrition: FoodNutrition(
                nutrients: [.energy: kcal, .carbs: carbs, .protein: 20, .fat: 10],
                measures: [Measure(name: "serving", quantity: 1, servings: 1)]
            )
        )
    }

    @Test("Grouping glucose suppresses overlapping secondary sources within 5 minutes while keeping non-overlapping sensor handoffs")
    func groupingSuppressesCrossSourceOverlapAndKeepsHandoffs() {
        let lingo = HealthSource(bundle: "com.abbott.lingo", name: "Lingo")
        let stelo = HealthSource(bundle: "com.dexcom.stelo", name: "Stelo")
        let t0 = day("2026-12-20", 8)
        let samples = [
            // Lingo has 3 readings (8:00, 8:05, 8:10); Stelo overlaps at 8:02 and 8:07 (within 5 min -> dropped),
            // then takes over cleanly at 8:30 after Lingo stops (>5 min gap -> kept).
            HealthGlucoseSample(id: UUID(), date: t0, mgDl: 95.24, source: lingo),
            HealthGlucoseSample(id: UUID(), date: t0.addingTimeInterval(2 * 60), mgDl: 104.0, source: stelo),
            HealthGlucoseSample(id: UUID(), date: t0.addingTimeInterval(5 * 60), mgDl: 98.0, source: lingo),
            HealthGlucoseSample(id: UUID(), date: t0.addingTimeInterval(7 * 60), mgDl: 109.0, source: stelo),
            HealthGlucoseSample(id: UUID(), date: t0.addingTimeInterval(10 * 60), mgDl: 101.0, source: lingo),
            HealthGlucoseSample(id: UUID(), date: t0.addingTimeInterval(30 * 60), mgDl: 112.46, source: stelo),
            HealthGlucoseSample(id: UUID(), date: t0.addingTimeInterval(35 * 60), mgDl: 0, source: stelo),
        ]

        let days = HealthGlucoseDay.grouped(samples, calendar: utc)
        #expect(days.count == 1)
        let only = days[0]
        #expect(only.id == "2026-12-20")
        #expect(only.sampleCount == 4)
        #expect(only.readings.map(\.mgDl) == [95.2, 98.0, 101.0, 112.5])
        #expect(only.sources == ["Lingo", "Stelo"])
        #expect(only.minMgDl == 95.2)
        #expect(only.maxMgDl == 112.5)
    }

    @MainActor
    @Test("Mirroring glucose writes nothing on an unchanged read and deletes dropped days only when Health answered non-empty")
    func mirrorIdempotencyAndEmptyReadSafety() async throws {
        let store = try LocalStore(unsyncedAt: FileManager.default.temporaryDirectory.appending(path: "glucose-\(UUID().uuidString)/a.sqlite"))
        let lingo = HealthSource(bundle: "com.abbott.lingo", name: "Lingo")
        let from = day("2026-12-18")
        let initial = HealthRead(
            weights: [],
            days: [:],
            glucose: HealthRead.Window(
                samples: [
                    HealthGlucoseSample(id: UUID(), date: day("2026-12-19", 9), mgDl: 102, source: lingo),
                    HealthGlucoseSample(id: UUID(), date: day("2026-12-20", 9), mgDl: 118, source: lingo),
                ],
                from: from
            )
        )

        func apply(_ read: HealthRead, calendar: Calendar = utc) async throws -> Int {
            try await store.write { db in
                try HealthMirror.apply(read, to: db, calendar: calendar)
                return try Int.fetchOne(db, sql: "SELECT count(*) FROM _outbox") ?? 0
            }.value
        }

        let first = try await apply(initial)
        #expect(first == 2)
        #expect(try await apply(initial) == first)

        // Empty read (e.g. HealthKit read denied) deletes nothing.
        let denied = HealthRead(weights: [], days: [:], glucose: HealthRead.Window(samples: [], from: from))
        _ = try await apply(denied)
        let afterDenied = try store.readBlocking { try HealthGlucoseDay.fetchAll($0).map(\.id).sorted() }
        #expect(afterDenied == ["2026-12-19", "2026-12-20"])

        // Non-empty read missing 2026-12-19 deletes that day from the window.
        let trimmed = HealthRead(
            weights: [],
            days: [:],
            glucose: HealthRead.Window(
                samples: [HealthGlucoseSample(id: UUID(), date: day("2026-12-20", 9), mgDl: 118, source: lingo)],
                from: from
            )
        )
        _ = try await apply(trimmed)
        let afterTrim = try store.readBlocking { try HealthGlucoseDay.fetchAll($0).map(\.id).sorted() }
        #expect(afterTrim == ["2026-12-20"])
    }

    @MainActor
    @Test("A westward time-zone change at the 30-day cutoff preserves boundary readings by merging them into the prior day")
    func timezoneShiftPreservesBoundaryReadings() async throws {
        let store = try LocalStore(unsyncedAt: FileManager.default.temporaryDirectory.appending(path: "glucose-tz-\(UUID().uuidString)/a.sqlite"))
        let chicago: Calendar = {
            var cal = Calendar(identifier: .gregorian)
            cal.timeZone = TimeZone(identifier: "America/Chicago")!
            return cal
        }()
        let la: Calendar = {
            var cal = Calendar(identifier: .gregorian)
            cal.timeZone = TimeZone(identifier: "America/Los_Angeles")!
            return cal
        }()
        let lingo = HealthSource(bundle: "com.abbott.lingo", name: "Lingo")

        // Nov 22 00:30 CST (06:30Z), Nov 23 00:30 CST (06:30Z -> Nov 22 22:30 PST!), Nov 23 09:00 CST (15:00Z -> Nov 23 07:00 PST).
        let nov22Early = Date(timeIntervalSince1970: 1_795_329_000) // 2026-11-22T06:30:00Z
        let boundaryShifted = Date(timeIntervalSince1970: 1_795_415_400) // 2026-11-23T06:30:00Z
        let nov23Morning = Date(timeIntervalSince1970: 1_795_446_000) // 2026-11-23T15:00:00Z
        let allSamples = [
            HealthGlucoseSample(id: UUID(), date: nov22Early, mgDl: 88, source: lingo),
            HealthGlucoseSample(id: UUID(), date: boundaryShifted, mgDl: 94, source: lingo),
            HealthGlucoseSample(id: UUID(), date: nov23Morning, mgDl: 110, source: lingo),
        ]

        // Initial full sync in Chicago puts boundaryShifted on 2026-11-23.
        let chicagoFrom = calendarDay("2026-11-20").date(in: chicago)
        try await store.write { db in
            try HealthMirror.apply(
                HealthRead(weights: [], days: [:], glucose: HealthRead.Window(samples: allSamples, from: chicagoFrom)),
                to: db, calendar: chicago
            )
        }.value

        // Later 30-day sync in LA starts cutoff at 2026-11-23 midnight PST, reading 1 extra day back (2026-11-22 00:00 PST = 08:00Z).
        let laCutoff = calendarDay("2026-11-23").date(in: la)
        let laFetchStart = laCutoff.addingTimeInterval(-86_400)
        let laSamples = allSamples.filter { $0.date >= laFetchStart }
        try await store.write { db in
            try HealthMirror.apply(
                HealthRead(weights: [], days: [:], glucose: HealthRead.Window(samples: laSamples, from: laCutoff)),
                to: db, calendar: la
            )
        }.value

        let rows = try store.readBlocking { try HealthGlucoseDay.fetchAll($0) }
        let allEpochs = Set(rows.flatMap(\.readings).map(\.epochSec))
        #expect(allEpochs.contains(nov22Early.timeIntervalSince1970))
        #expect(allEpochs.contains(boundaryShifted.timeIntervalSince1970))
        #expect(allEpochs.contains(nov23Morning.timeIntervalSince1970))
    }

    @Test("Meal markers cluster by eating time so separate meals in one section and late-night snacks keep their real times")
    func mealMarkersClusterByTimeNotSection() {
        let dayValue = calendarDay("2026-12-23")
        func entry(minute: Int, name: String, kcal: Double, carbs: Double, section: String) -> FoodEntry {
            var e = FoodEntry(
                FoodPortion(sampleFood(name, kcal: kcal, carbs: carbs), serving: Serving(measure: Measure(name: "serving", quantity: 1, servings: 1), quantity: 1)),
                day: dayValue, minute: minute, at: dayValue.date(atMinute: minute, in: utc)
            )
            e.section = section
            return e
        }

        let entries = [
            // 00:30 late snack (in Dinner section by wrap-around) must NOT merge with 19:00 Dinner.
            entry(minute: 30, name: "Crackers", kcal: 150, carbs: 24, section: "dinner"),
            // 12:00 Lunch (2 foods 15 min apart) merges into one marker at 12:00.
            entry(minute: 12 * 60, name: "Chicken", kcal: 300, carbs: 0, section: "lunch"),
            entry(minute: 12 * 60 + 15, name: "Rice", kcal: 220, carbs: 45, section: "lunch"),
            // 14:30 afternoon bite also in Lunch section becomes a distinct marker at 14:30.
            entry(minute: 14 * 60 + 30, name: "Apple", kcal: 95, carbs: 25, section: "lunch"),
            // 19:00 Dinner stays at 19:00.
            entry(minute: 19 * 60, name: "Salmon", kcal: 420, carbs: 10, section: "dinner"),
        ]

        let marks = GlucoseDaySnapshot.clusterMeals(entries, on: dayValue, sections: MealSection.defaults, calendar: utc)
        #expect(marks.map(\.at) == [
            dayValue.date(atMinute: 30, in: utc),
            dayValue.date(atMinute: 12 * 60, in: utc),
            dayValue.date(atMinute: 14 * 60 + 30, in: utc),
            dayValue.date(atMinute: 19 * 60, in: utc),
        ])
        #expect(marks[0].title == "Crackers")
        #expect(marks[1].title == "Lunch")
        #expect(marks[1].calories == 520)
        #expect(marks[2].title == "Apple")
        #expect(marks[3].title == "Dinner")
    }

    @MainActor
    @Test("Pre-logged meals after today's current chart window are omitted instead of clamped onto the right edge")
    func futureMealsExcludedFromTodayWindow() async throws {
        let store = try LocalStore(unsyncedAt: FileManager.default.temporaryDirectory.appending(path: "glucose-future-\(UUID().uuidString)/a.sqlite"))
        let today = CalendarDay.today
        let nowMin = Date.now.minuteOfDay()
        let pastMin = max(0, nowMin - 60)
        let futureMin = min(23 * 60 + 55, nowMin + 120)
        // Skip assertion only in the last 2 hours of the local day when +120m wraps past 23:55.
        guard futureMin > nowMin + 5 else { return }

        try await store.write { db in
            let past = FoodEntry(
                FoodPortion(sampleFood("Past Meal", kcal: 400, carbs: 40), serving: Serving(measure: Measure(name: "serving", quantity: 1, servings: 1), quantity: 1)),
                day: today, minute: pastMin, at: today.date(atMinute: pastMin)
            )
            let future = FoodEntry(
                FoodPortion(sampleFood("Future Dinner", kcal: 700, carbs: 60), serving: Serving(measure: Measure(name: "serving", quantity: 1, servings: 1), quantity: 1)),
                day: today, minute: futureMin, at: today.date(atMinute: futureMin)
            )
            try past.insert(db)
            try future.insert(db)
        }.value

        let snap = try store.readBlocking { try GlucoseDaySnapshot.query(for: today).fetch($0) }
        #expect(snap.meals.allSatisfy { $0.at <= snap.windowEnd })
        #expect(snap.meals.count == 1)
    }

    @Test("Tapping the glucose chart returns the nearest reading within 20 minutes and nearby meals, activities, and pings")
    func chartSelectionMatchesImpacts() {
        let dayValue = CalendarDay(base, in: utc)
        let lunchAt = base.addingTimeInterval(12 * 3600)
        let walkStart = base.addingTimeInterval(12 * 3600 + 25 * 60)
        let walkEnd = base.addingTimeInterval(12 * 3600 + 55 * 60)
        let pingAt = base.addingTimeInterval(12 * 3600 + 10 * 60)

        let snap = GlucoseDaySnapshot(
            day: dayValue,
            readings: [
                GlucosePoint(epochSec: lunchAt.timeIntervalSince1970, mgDl: 96),
                GlucosePoint(epochSec: lunchAt.addingTimeInterval(30 * 60).timeIntervalSince1970, mgDl: 138),
            ],
            meals: [
                GlucoseDaySnapshot.MealMark(
                    id: "meal-lunch", at: lunchAt, title: "Lunch",
                    calories: 620, carbs: 54, protein: 42, fat: 22, fiber: 8, foodCount: 3
                ),
            ],
            activities: [
                StrainDaySnapshot.ActivityBand(
                    id: "walk", title: "Walk", kind: .walk,
                    start: walkStart, end: walkEnd, detail: "30m", strain: nil
                ),
            ],
            pings: [
                StrainDaySnapshot.PingMark(
                    id: UUID(), at: pingAt, name: "Coffee", icon: "cup.and.saucer.fill",
                    color: .orange, valueText: nil, note: ""
                ),
            ],
            windowStart: base,
            windowEnd: base.addingTimeInterval(24 * 3600)
        )

        // 24h across 240 pt => 10 pt/hour. 12:00 = 120 pt.
        let atLunch = snap.selection(atX: 120, plotWidth: 240)
        #expect(atLunch.reading?.mgDl == 96)
        #expect(atLunch.meals.map(\.title) == ["Lunch"])
        #expect(atLunch.pings.map(\.name) == ["Coffee"])
        #expect(atLunch.activities.map(\.title) == ["Walk"])

        // 16:00 = 160 pt is > 20m from readings and far from markers.
        let empty = snap.selection(atX: 160, plotWidth: 240)
        #expect(empty.reading == nil)
        #expect(empty.meals.isEmpty)
        #expect(empty.activities.isEmpty)
        #expect(empty.pings.isEmpty)
    }
}
