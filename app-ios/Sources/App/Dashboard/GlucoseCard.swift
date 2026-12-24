import Feedback
import SwiftUI

/// Blood Glucose overview chart on the Dashboard, built on `DayTimelineDashboardCard`.
struct GlucoseDashboardCard: View {
    let day: CalendarDay

    var body: some View {
        DayTimelineDashboardCard(
            title: "Blood Glucose",
            accessibilityLabel: "Blood Glucose",
            route: .glucose,
            day: day,
            emptyIcon: "drop.fill",
            emptyMessage: "Waiting for today's Apple Health sync",
            initial: .empty(for: day),
            query: { GlucoseDaySnapshot.query(for: $0) },
            isEmpty: { $0.readings.isEmpty },
            headerMeta: { snapshot in
                if let latest = snapshot.latest {
                    HStack(alignment: .firstTextBaseline, spacing: 4) {
                        Image(systemName: "clock")
                        Text(latest.date.formatted(date: .omitted, time: .shortened))
                    }
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
                    .lineLimit(1)
                }
            },
            headerValue: { snapshot in
                if let latest = snapshot.latest {
                    HStack(alignment: .firstTextBaseline, spacing: 4) {
                        Text("\(Int(latest.mgDl.rounded()))")
                            .font(AppFont.number(20))
                            .foregroundStyle(Theme.textPrimary)
                        Text("mg/dL")
                            .font(AppFont.rowDetail)
                            .foregroundStyle(Theme.textSecondary)
                    }
                    .feedback("Latest Glucose", data: Int(latest.mgDl.rounded()))
                }
            },
            chart: { snapshot in
                GlucoseTimelineChart(snapshot: snapshot)
            }
        )
    }
}

/// Intraday mg/dL curve with 70–140 optimal band, threshold-accurate gradient, and meal markers over `DayTimelineChart`.
struct GlucoseTimelineChart: View {
    let snapshot: GlucoseDaySnapshot
    var interactive = false

    var body: some View {
        let bounds = snapshot.yBounds
        let points = snapshot.readings.map { DayTimelinePoint(epochSec: $0.epochSec, value: $0.mgDl) }
        let mealMarkers = snapshot.meals.map {
            DayTimelineExtraMarker(id: $0.id, at: $0.at, symbol: "fork.knife", color: Theme.coral, circled: true)
        }
        DayTimelineChart(
            day: snapshot.day,
            refreshTrigger: snapshot,
            windowStart: snapshot.windowStart,
            windowEnd: snapshot.windowEnd,
            points: points,
            yMin: bounds.min,
            yMax: bounds.max,
            yTicks: Self.yTicks(min: bounds.min, max: bounds.max),
            yBand: DayTimelineYBand(
                low: GlucoseZone.lowThreshold,
                high: GlucoseZone.optimalUpper,
                color: GlucoseZone.optimal.color.opacity(0.08)
            ),
            leftPad: 30,
            maxGap: 20 * 60,
            gradient: Self.curveGradient(min: bounds.min, max: bounds.max),
            pointColor: { GlucoseZone.of($0).color },
            highlightLatestDot: true,
            activities: snapshot.activities,
            pings: snapshot.pings,
            extraMarkers: mealMarkers,
            interactive: interactive,
            accessibilityLabelText: "Blood glucose chart",
            select: { x, width in snapshot.selection(atX: x, plotWidth: width) },
            tooltip: { selection, maxWidth in
                DayTimelineTooltipShell(
                    date: selection.date,
                    activities: selection.activities,
                    pings: selection.pings,
                    maxWidth: maxWidth
                ) {
                    if let reading = selection.reading {
                        let zone = GlucoseZone.of(reading.mgDl)
                        HStack(spacing: 4) {
                            Circle().fill(zone.color).frame(width: 7, height: 7)
                            Text("\(Int(reading.mgDl.rounded())) mg/dL")
                                .font(AppFont.headline(13))
                                .monospacedDigit()
                                .foregroundStyle(Theme.textPrimary)
                        }
                    }
                } extra: {
                    ForEach(selection.meals) { meal in
                        HStack(spacing: 5) {
                            Image(systemName: "fork.knife")
                                .font(.system(size: 10, weight: .semibold))
                                .foregroundStyle(Theme.coral)
                            Text(meal.title)
                                .font(AppFont.headline(12))
                                .foregroundStyle(Theme.textPrimary)
                                .lineLimit(1)
                            Text(meal.macroSummary)
                                .font(AppFont.caption())
                                .foregroundStyle(Theme.textSecondary)
                                .lineLimit(1)
                            Text(meal.at.formatted(date: .omitted, time: .shortened))
                                .font(AppFont.caption(10))
                                .foregroundStyle(Theme.textTertiary)
                                .fixedSize()
                        }
                    }
                }
            }
        )
    }

    private static func yTicks(min lo: Double, max hi: Double) -> [DayTimelineYTick] {
        var values: [Double] = [70, 140]
        if hi >= 180 { values.append(hi == 180 ? 180 : hi) }
        if hi > 220 { values.append(180) }
        if lo <= 50 { values.append(lo) }
        if !values.contains(100) && (hi - lo) <= 160 { values.append(105) }
        return Array(Set(values.filter { $0 >= lo && $0 <= hi })).sorted().map { value in
            let isBound = value == GlucoseZone.lowThreshold || value == GlucoseZone.optimalUpper
            return DayTimelineYTick(
                value: value,
                label: "\(Int(value))",
                dashedColor: isBound ? GlucoseZone.optimal.color.opacity(0.28) : nil,
                emphasizedLabel: isBound
            )
        }
    }

    private static func curveGradient(min lo: Double, max hi: Double) -> Gradient {
        let span = max(1, hi - lo)
        func loc(_ value: Double) -> CGFloat {
            CGFloat(min(1, max(0, (hi - value) / span)))
        }
        var stops: [Gradient.Stop] = []
        if hi > 180 {
            stops.append(.init(color: GlucoseZone.high.color, location: 0.0))
            stops.append(.init(color: GlucoseZone.high.color, location: max(0.0, loc(185))))
        }
        stops.append(.init(color: GlucoseZone.elevated.color, location: loc(175)))
        stops.append(.init(color: GlucoseZone.elevated.color, location: loc(145)))
        stops.append(.init(color: GlucoseZone.optimal.color, location: loc(135)))
        stops.append(.init(color: GlucoseZone.optimal.color, location: loc(74)))
        stops.append(.init(color: GlucoseZone.low.color, location: loc(66)))
        stops.append(.init(color: GlucoseZone.low.color, location: 1.0))
        stops.sort { $0.location < $1.location }
        return Gradient(stops: stops)
    }
}

extension GlucoseZone {
    var color: Color {
        switch self {
        case .low: Color(hex: 0x46AEF0)
        case .optimal: Color(hex: 0x34D399)
        case .elevated: Color(hex: 0xF59E0B)
        case .high: Theme.ratingRed
        }
    }
}
