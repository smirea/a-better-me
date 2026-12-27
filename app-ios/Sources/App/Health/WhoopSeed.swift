#if DEBUG
import Foundation
import GRDB

/// Seeds 7 realistic days of WHOOP telemetry in Debug simulator builds when `whoop_days` is empty.
enum WhoopSeed {
    private static let keyStats = [
        WhoopKeyStat(key: "RESTORATIVE_SLEEP_PERCENT", title: "RESTORATIVE SLEEP (%)", value: "45%", baseline: "50%", trend: "LOWER_NEGATIVE"),
        WhoopKeyStat(key: "VO2_MAX", title: "VO₂ MAX", value: "42", baseline: "42", trend: "EQUAL"),
        WhoopKeyStat(key: "RHR", title: "RESTING HEART RATE", value: "58", baseline: "60", trend: "LOWER_POSITIVE"),
        WhoopKeyStat(key: "HRV", title: "HEART RATE VARIABILITY", value: "44", baseline: "44", trend: "EQUAL"),
        WhoopKeyStat(key: "STEPS", title: "STEPS (BETA)", value: "8,420", baseline: "8,000", trend: "HIGHER_POSITIVE"),
        WhoopKeyStat(key: "SLEEP_NEED_FROM_SLEEP_DEBT_POST", title: "SLEEP DEBT", value: "0:50", baseline: "0:30", trend: "HIGHER_NEGATIVE"),
        WhoopKeyStat(key: "BODY_COMPOSITION_LEAN", title: "LEAN BODY MASS", value: "80.0%", baseline: "80.0%", trend: "EQUAL"),
        WhoopKeyStat(key: "WEIGHT", title: "WEIGHT", value: "180.0", baseline: "181.0", trend: "LOWER_NEUTRAL"),
        WhoopKeyStat(key: "IN_SLEEP_EFFICIENCY", title: "SLEEP EFFICIENCY", value: "96%", baseline: "94%", trend: "HIGHER_POSITIVE"),
        WhoopKeyStat(key: "SLEEP_CONSISTENCY", title: "SLEEP CONSISTENCY", value: "86%", baseline: "75%", trend: "HIGHER_POSITIVE"),
        WhoopKeyStat(key: "REM_SLEEP_DURATION", title: "RESTORATIVE SLEEP (HRS)", value: "3:15", baseline: "3:30", trend: "LOWER_NEGATIVE"),
    ]

    static func insert(in db: Database, now: Date = .now, calendar: Calendar = .current) throws {
        let today = CalendarDay(now, in: calendar)
        for offset in 0..<7 {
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
            while t <= endTime {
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
                keyStats: keyStats,
                syncedAt: now,
                settled: offset >= 2,
                stressSeries: stressSeries,
                heartRateSeries: hrSeries
            )
            try whoopDay.save(db)

            if walkEnd <= endTime {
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
