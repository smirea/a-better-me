import Foundation
import GRDB
import Testing
@testable import Core

struct GlucoseMirrorAndSelectionTests {
    private let base = Date(timeIntervalSince1970: 1_700_000_000)

    @Test("Grouping glucose samples collapses identical seconds to the higher-ranked source and drops invalid readings")
    func groupingDeduplicatesAndComputesSummary() {
        let lingo = HealthSource(bundle: "com.abbott.lingo", name: "Lingo")
        let watch = HealthSource(bundle: "com.apple.health.watch", name: "Apple Watch")
        let t1 = day("2026-12-20", 8)
        let t2 = day("2026-12-20", 8).addingTimeInterval(300)
        let samples = [
            HealthGlucoseSample(id: UUID(), date: t1, mgDl: 95.24, source: lingo),
            HealthGlucoseSample(id: UUID(), date: t1, mgDl: 98.0, source: watch),
            HealthGlucoseSample(id: UUID(), date: t2, mgDl: 112.46, source: lingo),
            HealthGlucoseSample(id: UUID(), date: t2.addingTimeInterval(300), mgDl: 0, source: lingo),
        ]

        let days = HealthGlucoseDay.grouped(samples, calendar: utc)
        #expect(days.count == 1)
        let only = days[0]
        #expect(only.id == "2026-12-20")
        #expect(only.sampleCount == 2)
        // Apple Watch outranks third-party bundle ids on identical timestamps.
        #expect(only.readings.map(\.mgDl) == [98.0, 112.5])
        #expect(only.minMgDl == 98.0)
        #expect(only.maxMgDl == 112.5)
        #expect(only.avgMgDl == 105.3)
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

        func apply(_ read: HealthRead) async throws -> Int {
            try await store.write { db in
                try HealthMirror.apply(read, to: db, calendar: utc)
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
