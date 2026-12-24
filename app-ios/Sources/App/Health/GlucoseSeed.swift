#if DEBUG
import Foundation
import GRDB

/// Seeds 7 realistic days of 5-minute CGM blood glucose readings in Debug simulator builds when `health_glucose_days`
/// is empty, with post-meal rises aligned to `FoodLogSeed` and a morning walk dip aligned to `WhoopSeed`.
enum GlucoseSeed {
    static func insert(in db: Database, now: Date = .now, calendar: Calendar = .current) throws {
        let today = CalendarDay(now, in: calendar)
        for offset in 0..<7 {
            let day = today.adding(days: -offset)
            let dayStart = day.date(in: calendar)
            let points = series(dayStart: dayStart, offset: offset, now: now)
            guard !points.isEmpty else { continue }
            let sum = points.reduce(0.0) { $0 + $1.mgDl }
            let avg = ((sum / Double(points.count)) * 10).rounded() / 10
            let row = HealthGlucoseDay(
                id: day.description,
                sampleCount: points.count,
                avgMgDl: avg,
                minMgDl: points.map(\.mgDl).min(),
                maxMgDl: points.map(\.mgDl).max(),
                sources: ["Lingo"],
                readings: points
            )
            try row.save(db)
        }
    }

    static func series(dayStart: Date, offset: Int, now: Date) -> [GlucosePoint] {
        let isToday = offset == 0
        // Mirror Lingo/Stelo's 5-minute cadence; stop near `now` on today so the live curve looks current.
        let endTime = isToday
            ? max(dayStart.addingTimeInterval(2 * 3600), min(now, dayStart.addingTimeInterval(23 * 3600 + 55 * 60)))
            : dayStart.addingTimeInterval(23 * 3600 + 55 * 60)

        let baseline = 87.0 + Double((offset * 3) % 7) - 2.0
        // Meal response peaks (hours since midnight, amplitude mg/dL, width in hours).
        let meals: [(peakHour: Double, amp: Double, sigma: Double)] = [
            (8.4 + Double(offset % 3) * 0.2, 42.0 + Double((offset * 7) % 14), 0.72),
            (13.0 + Double(offset % 2) * 0.35, 58.0 + Double((offset * 11) % 18), 0.85),
            (16.25, 28.0 + Double((offset * 5) % 10), 0.65),
            (19.75, 48.0 + Double((offset * 9) % 16), 0.82),
        ]
        // Morning walk around 9:30–10:02 AM gently pulls glucose down.
        let walkDip: (hour: Double, amp: Double, sigma: Double) = (9.85, -14.0, 0.45)

        var points: [GlucosePoint] = []
        var t = dayStart
        var idx = 0
        while t <= endTime {
            let hour = t.timeIntervalSince(dayStart) / 3600.0
            var value = baseline
            // Gentle overnight dip + mild dawn phenomenon around 6:30 AM.
            if hour < 7.0 {
                value += -3.5 * sin(hour / 7.0 * .pi) + 4.0 * exp(-pow((hour - 6.3) / 1.1, 2))
            }
            for meal in meals {
                let d = (hour - meal.peakHour) / meal.sigma
                value += meal.amp * exp(-0.5 * d * d)
            }
            let wd = (hour - walkDip.hour) / walkDip.sigma
            value += walkDip.amp * exp(-0.5 * wd * wd)
            // Subtle physiological noise.
            value += sin(Double(idx) * 0.41 + Double(offset)) * 2.1 + cos(Double(idx) * 0.17) * 1.4

            let clamped = max(62.0, min(195.0, value.rounded()))
            points.append(GlucosePoint(epochSec: t.timeIntervalSince1970.rounded(), mgDl: clamped))
            t = t.addingTimeInterval(5 * 60)
            idx += 1
        }
        return points
    }
}
#endif
