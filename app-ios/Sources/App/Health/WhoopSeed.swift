#if DEBUG
import Foundation
import GRDB

/// Seeds invented WHOOP telemetry in Debug simulator builds when `whoop_days` is empty: 7 full days, and the scores and
/// statistics of the 200 before them for the history charts.
enum WhoopSeed {
    /// The statistics `offset` days ago, wandering around the ones shown today.
    private static func keyStats(_ offset: Int) -> [WhoopKeyStat] {
        let wave = offset == 0 ? 0 : sin(Double(offset) * 0.9) * 0.6 + sin(Double(offset) * 0.07) * 0.8
        func whole(_ base: Double, _ spread: Double) -> String { Int((base + wave * spread).rounded()).formatted(.number.locale(Locale(identifier: "en_US"))) }
        func decimal(_ base: Double, _ spread: Double) -> String { String(format: "%.1f", base + wave * spread) }
        func clock(_ minutes: Double, _ spread: Double) -> String {
            let total = Int(max(minutes + wave * spread, 0))
            return String(format: "%d:%02d", total / 60, total % 60)
        }
        return [
            WhoopKeyStat(key: "RESTORATIVE_SLEEP_PERCENT", title: "RESTORATIVE SLEEP (%)", value: whole(45, 6) + "%", baseline: "50%", trend: "LOWER_NEGATIVE"),
            WhoopKeyStat(key: "VO2_MAX", title: "VO₂ MAX", value: whole(42, 1), baseline: "42", trend: "EQUAL"),
            WhoopKeyStat(key: "RHR", title: "RESTING HEART RATE", value: whole(58, 3), baseline: "60", trend: "LOWER_POSITIVE"),
            WhoopKeyStat(key: "HRV", title: "HEART RATE VARIABILITY", value: whole(44, 8), baseline: "44", trend: "EQUAL"),
            WhoopKeyStat(key: "STEPS", title: "STEPS (BETA)", value: whole(8420, 2600), baseline: "8,000", trend: "HIGHER_POSITIVE"),
            WhoopKeyStat(key: "SLEEP_NEED_FROM_SLEEP_DEBT_POST", title: "SLEEP DEBT", value: clock(50, 25), baseline: "0:30", trend: "HIGHER_NEGATIVE"),
            WhoopKeyStat(key: "BODY_COMPOSITION_LEAN", title: "LEAN BODY MASS", value: decimal(80, 0.8) + "%", baseline: "80.0%", trend: "EQUAL"),
            WhoopKeyStat(key: "WEIGHT", title: "WEIGHT", value: decimal(180, 1.5), baseline: "181.0", trend: "LOWER_NEUTRAL"),
            WhoopKeyStat(key: "IN_SLEEP_EFFICIENCY", title: "SLEEP EFFICIENCY", value: whole(94, 3) + "%", baseline: "94%", trend: "HIGHER_POSITIVE"),
            WhoopKeyStat(key: "SLEEP_CONSISTENCY", title: "SLEEP CONSISTENCY", value: whole(80, 9) + "%", baseline: "75%", trend: "HIGHER_POSITIVE"),
            WhoopKeyStat(key: "REM_SLEEP_DURATION", title: "RESTORATIVE SLEEP (HRS)", value: clock(195, 30), baseline: "3:30", trend: "LOWER_NEGATIVE"),
        ]
    }

    static func insert(in db: Database, now: Date = .now, calendar: Calendar = .current) throws {
        let today = CalendarDay(now, in: calendar)
        for offset in 0..<207 {
            let day = today.adding(days: -offset)
            let dayStart = day.date(in: calendar)
            let sleepStart = dayStart.addingTimeInterval(20 * 60)
            let sleepEnd = dayStart.addingTimeInterval(7 * 3600 + 18 * 60)
            let isToday = offset == 0
            let endTime = isToday
                ? max(sleepEnd.addingTimeInterval(3600), min(now, dayStart.addingTimeInterval(23 * 3600)))
                : dayStart.addingTimeInterval(23 * 3600 + 30 * 60)

            let walkStart = dayStart.addingTimeInterval(9 * 3600 + 30 * 60)
            let walkEnd = walkStart.addingTimeInterval(32 * 60)

            var stressSeries: [WhoopSeriesPoint] = []
            var hrSeries: [WhoopSeriesPoint] = []

            var t = dayStart
            var idx = 0
            while offset < 7, t <= endTime {
                let sec = t.timeIntervalSince1970
                let inSleep = t >= sleepStart && t <= sleepEnd
                let inWalk = t >= walkStart && t <= walkEnd
                let wave = sin(Double(idx) * 0.35 + Double(offset)) * 0.25 + cos(Double(idx) * 0.13) * 0.18

                let stress: Double
                let bpm: Double
                if inSleep {
                    stress = max(0.25, min(0.95, 0.48 + wave * 0.35))
                    bpm = 58 + wave * 6
                } else if inWalk {
                    stress = max(1.85, min(2.65, 2.25 + wave * 0.3))
                    bpm = 116 + wave * 12
                } else {
                    let hour = calendar.component(.hour, from: t)
                    let afternoonBump = hour >= 15 ? 0.32 : 0.0
                    stress = max(0.55, min(2.55, 1.28 + afternoonBump + wave * 0.75))
                    bpm = 76 + afternoonBump * 18 + wave * 10
                }

                stressSeries.append(WhoopSeriesPoint(epochSec: sec, value: (stress * 100).rounded() / 100))
                hrSeries.append(WhoopSeriesPoint(epochSec: sec, value: bpm.rounded()))
                t = t.addingTimeInterval(3 * 60)
                idx += 1
            }

            let whoopDay = WhoopDay(
                id: day.description,
                cycleId: 2_000_000_000 - offset,
                startedAt: sleepStart,
                endedAt: isToday ? nil : endTime,
                dataState: isToday ? "pending" : "complete",
                timezoneOffset: "-0600",
                strain: ((8.4 + Double(offset % 5) * 1.3) * 10).rounded() / 10,
                rawDayStrain: 0.0024,
                strainTarget: 10.5,
                strainTargetLow: 8.5,
                strainTargetHigh: 12.5,
                kilojoules: 8_420 + Double(offset * 140),
                avgHeartRate: 78 + (offset % 5),
                maxHeartRate: 138 + (offset % 9),
                recoveryScore: 76 - (offset % 14),
                restingHeartRate: 58 + (offset % 4),
                hrvMs: Double(44 + (offset % 9)),
                spo2Avg: 97.2,
                skinTempC: 34.1,
                respiratoryRate: 14.4,
                sleepScore: 84 - (offset % 9),
                sleepStartAt: sleepStart,
                sleepEndAt: sleepEnd,
                sleepSeconds: Int(sleepEnd.timeIntervalSince(sleepStart)) - 900,
                deepSeconds: 5_400,
                lightSeconds: 13_200,
                remSeconds: 6_300,
                awakeSeconds: 900,
                sleepEfficiency: 96.4,
                sleepConsistency: 86,
                steps: 8_420 + offset * 310,
                keyStats: keyStats(offset),
                syncedAt: now,
                settled: offset >= 2,
                stressSeries: stressSeries,
                heartRateSeries: hrSeries
            )
            try whoopDay.save(db)

            if offset < 7, walkEnd <= endTime {
                let act = WhoopActivity(
                    id: "seed-\(day.description)-walk",
                    cycleId: 2_000_000_000 - offset,
                    day: day.description,
                    name: "Walking",
                    activityType: "walking",
                    sportId: 63,
                    startedAt: walkStart,
                    endedAt: walkEnd,
                    durationSeconds: walkEnd.timeIntervalSince(walkStart),
                    strain: 4.5,
                    calories: 142,
                    kilojoules: 594,
                    averageHeartRate: 114,
                    maxHeartRate: 128
                )
                try act.save(db)
            }
        }
    }
}
#endif
