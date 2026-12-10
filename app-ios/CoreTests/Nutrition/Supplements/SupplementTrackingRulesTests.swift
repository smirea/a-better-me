import Foundation
import GRDB
import Testing
@testable import Core

struct SupplementTrackingRulesTests {
    private func dailySupplement(_ name: String, start: String, timing: SupplementRegimen.Timing? = .morning, notify: Bool = false, notifyMinute: Int? = nil) -> Supplement {
        var supplement = Supplement(name: name)
        supplement.serving = Supplement.Serving(quantity: 1, unit: "capsule")
        supplement.regimens = [SupplementRegimen(start: calendarDay(start), plan: .init(schedule: .daily, timing: timing, count: 1))]
        supplement.notify = notify
        supplement.notifyMinute = notifyMinute
        return supplement
    }

    @Test func groupDoseAlterationsPreserveExcludedMembersOnToggleNormalizeWhenRestoredAndSkipWhenAllMembersAreRemoved() {
        var d3 = Supplement(name: "Vitamin D3")
        d3.serving = .init(quantity: 1, unit: "softgel")
        var mag = Supplement(name: "Magnesium")
        mag.serving = .init(quantity: 1, unit: "capsule")
        var stack = Supplement(name: "Morning Stack")
        stack.serving = .init(quantity: 1, unit: "dose")
        stack.members = [Supplement.Member(d3, count: 1), Supplement.Member(mag, count: 2)]
        let day = calendarDay("2026-12-09")

        let open = DaySupplement(supplement: stack, day: day, amount: 1, due: 1, timing: .morning, state: .open)
        let withoutMag = open.effectiveMembers.toggling(mag.id)
        #expect(withoutMag.activeCount == 1)
        #expect(open.withAlterations(withoutMag) == .put(.planned, amount: 1, alterations: withoutMag))

        let planned = DaySupplement(supplement: stack, day: day, amount: 1, due: 1, timing: .morning, state: .open, alterations: withoutMag)
        #expect(planned.toggled == .put(.taken, amount: 1, alterations: withoutMag))

        let taken = DaySupplement(supplement: stack, day: day, amount: 1, due: 1, timing: .morning, state: .taken, alterations: withoutMag)
        #expect(taken.toggled == .put(.planned, amount: 1, alterations: withoutMag))

        let restored = withoutMag.toggling(mag.id)
        #expect(restored.normalized == nil)
        #expect(planned.withAlterations(restored) == .clear)
        #expect(taken.withAlterations(restored) == .put(.taken, amount: 1, alterations: nil))

        let noneLeft = withoutMag.toggling(d3.id)
        #expect(taken.withAlterations(noneLeft) == .put(.skipped, amount: 1, alterations: nil))
    }

    @Test func checkInCollectsUnsettledPastAndReadyTodayDosesRespectsIntervalCadenceAndOnlyRePromptsWhenANewDoseAppears() {
        let morning = dailySupplement("Vitamin D3", start: "2026-12-01", timing: .morning)
        let evening = dailySupplement("BPC-157", start: "2026-12-08", timing: .evening)
        var shot = Supplement(name: "B12")
        shot.regimens = [SupplementRegimen(start: calendarDay("2026-12-01"), plan: .init(schedule: .interval(3), timing: .morning))]
        var asNeeded = Supplement(name: "Ibuprofen")
        asNeeded.regimens = [SupplementRegimen(start: calendarDay("2026-12-01"), plan: .init(schedule: .asNeeded))]
        var stopped = Supplement(name: "Old Pill")
        stopped.regimens = [SupplementRegimen(start: calendarDay("2026-12-01"), end: calendarDay("2026-12-09"))]

        let today = calendarDay("2026-12-10")
        let settings = NutritionSettings.Supplements(morningMinute: 9 * 60, afternoonMinute: 13 * 60, eveningMinute: 20 * 60, anyTimeMinute: 20 * 60)
        let doses = [
            SupplementDose(supplementID: morning.id, day: calendarDay("2026-12-08"), status: .taken, amount: 1),
            SupplementDose(supplementID: evening.id, day: calendarDay("2026-12-09"), status: .taken, amount: 1),
        ]

        // At 10:00 AM on Dec 10 with 2-day lookback (Dec 8..Dec 10):
        // - morning: Dec 8 taken, Dec 9 missing, Dec 10 ready (10 AM >= 9 AM)
        // - evening: Dec 8 missing, Dec 9 taken, Dec 10 not ready yet (10 AM < 8 PM)
        // - shot (every 3d, last before window Dec 6): due Dec 9 (past), not Dec 10
        // - asNeeded and stopped: never prompted
        let pending = SupplementCheckIn.pending(
            supplements: [morning, evening, shot, asNeeded, stopped],
            doses: doses,
            lastDosesBeforeWindow: [shot.id: calendarDay("2026-12-06")],
            today: today,
            nowMinute: 10 * 60,
            settings: settings,
            lookbackDays: 2
        )
        let byName = Dictionary(grouping: pending, by: \.supplement.name).mapValues { $0.map(\.day.description) }
        #expect(byName == [
            "Vitamin D3": ["2026-12-09", "2026-12-10"],
            "BPC-157": ["2026-12-08"],
            "B12": ["2026-12-09"],
        ])

        let dismissed = Set(pending.map(\.id))
        #expect(!SupplementCheckIn.shouldAutoPresent(pending: pending, dismissed: dismissed))

        // At 8:00 PM today, evening's Dec 10 dose becomes ready and re-triggers auto-present.
        let later = SupplementCheckIn.pending(
            supplements: [morning, evening, shot, asNeeded],
            doses: doses,
            lastDosesBeforeWindow: [shot.id: calendarDay("2026-12-06")],
            today: today,
            nowMinute: 20 * 60,
            settings: settings,
            lookbackDays: 2
        )
        #expect(SupplementCheckIn.shouldAutoPresent(pending: later, dismissed: dismissed))
    }

    @Test func notificationPlanSchedulesOnlyUnsettledDosesForEnabledSupplementsHonorsCustomTimesAndCapsPendingRequests() {
        let enabled = dailySupplement("Magnesium", start: "2026-12-01", timing: .evening, notify: true)
        let custom = dailySupplement("BPC-157", start: "2026-12-01", timing: .evening, notify: true, notifyMinute: 21 * 60 + 30)
        let disabled = dailySupplement("Vitamin D3", start: "2026-12-01", timing: .morning, notify: false)
        let today = calendarDay("2026-12-10")
        let settings = NutritionSettings.Supplements(notificationsEnabled: true, eveningMinute: 20 * 60)

        // Magnesium already taken today; at 8:05 PM today, custom's 9:30 PM is still ahead.
        let doses = [SupplementDose(supplementID: enabled.id, day: today, status: .taken, amount: 1)]
        let plan = SupplementNotificationPlan.upcoming(
            supplements: [enabled, custom, disabled],
            doses: doses,
            today: today,
            nowMinute: 20 * 60 + 5,
            settings: settings,
            horizonDays: 2,
            limit: 48
        )
        #expect(plan.map { "\($0.title)@\($0.day) \($0.hour):\($0.minute)" } == [
            "BPC-157@2026-12-10 21:30",
            "Magnesium@2026-12-11 20:0",
            "BPC-157@2026-12-11 21:30",
        ])

        let capped = SupplementNotificationPlan.upcoming(
            supplements: [enabled, custom],
            doses: [],
            today: today,
            nowMinute: 8 * 60,
            settings: settings,
            horizonDays: 14,
            limit: 5
        )
        #expect(capped.count == 5)

        var off = settings
        off.notificationsEnabled = false
        #expect(SupplementNotificationPlan.upcoming(supplements: [enabled], doses: [], today: today, nowMinute: 8 * 60, settings: off).isEmpty)
    }

    @Test func legacySupplementAndDoseRowsWithoutNewColumnsDecodeSafelyAndNewFieldsRoundTrip() throws {
        let queue = try DatabaseQueue()
        try queue.write { db in
            try db.execute(sql: """
                CREATE TABLE supplements (
                    id TEXT PRIMARY KEY, name TEXT NOT NULL, brand TEXT, url TEXT,
                    serving TEXT NOT NULL, components TEXT NOT NULL, regimens TEXT NOT NULL,
                    note TEXT NOT NULL, images TEXT NOT NULL, tags TEXT NOT NULL,
                    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
                );
                CREATE TABLE supplement_doses (
                    id TEXT PRIMARY KEY, supplement_id TEXT NOT NULL, day TEXT NOT NULL,
                    status TEXT NOT NULL, amount REAL NOT NULL,
                    created_at TEXT NOT NULL, updated_at TEXT NOT NULL
                );
            """)
            let id = UUID().uuidString.lowercased()
            let now = "2026-12-10T07:00:00.000Z"
            try db.execute(
                sql: "INSERT INTO supplements VALUES (?, 'Legacy', NULL, NULL, '{\"quantity\":1,\"unit\":\"mg\"}', '[]', '[]', '', '[]', '[]', ?, ?)",
                arguments: [id, now, now]
            )
            try db.execute(
                sql: "INSERT INTO supplement_doses VALUES (?, ?, '2026-12-09', 'taken', 1, ?, ?)",
                arguments: ["\(id)/2026-12-09", id, now, now]
            )
            let legacySup = try #require(try Supplement.fetchOne(db, key: id))
            #expect(legacySup.members.isEmpty)
            #expect(!legacySup.notify)
            #expect(legacySup.notifyMinute == nil)
            let legacyDose = try #require(try SupplementDose.fetchOne(db, key: "\(id)/2026-12-09"))
            #expect(legacyDose.alterations == nil)
        }
    }
}
