import Feedback
import SwiftUI

/// Full Blood Glucose detail view built on `DayTimelineDetailView`.
struct GlucoseDetailView: View {
    var openPing: (Ping) -> Void = { _ in }
    @Environment(HealthData.self) private var health

    var body: some View {
        DayTimelineDetailView(
            title: "Blood Glucose",
            emptyTitle: "No Glucose Data",
            emptyIcon: "drop.fill",
            emptyDescription: "Connect your sensor to Apple Health, then pull down to sync.",
            openPing: openPing,
            emptySnapshot: { .empty(for: $0) },
            query: { GlucoseDaySnapshot.query(for: $0) },
            isEmpty: { $0.readings.isEmpty },
            refresh: { await health.load() },
            pill: { shown, isSelected, action in
                GlucoseDayPill(day: shown, isSelected: isSelected, action: action)
            },
            chartHeader: { snapshot in
                HStack(alignment: .firstTextBaseline) {
                    StatView(
                        title: "Average",
                        value: snapshot.avgMgDl.map { "\(Int($0.rounded()))" } ?? "--",
                        unit: snapshot.avgMgDl == nil ? nil : "mg/dL"
                    )
                    .fixedSize()
                    if let lo = snapshot.minMgDl, let hi = snapshot.maxMgDl {
                        Text("\(Int(lo.rounded()))–\(Int(hi.rounded()))")
                            .font(AppFont.rowDetail)
                            .monospacedDigit()
                            .foregroundStyle(Theme.textSecondary)
                    }
                    Spacer()
                    if let latest = snapshot.latest, let zone = snapshot.latestZone {
                        Text("\(Int(latest.mgDl.rounded())) · \(zone.label)")
                            .font(AppFont.number(14))
                            .foregroundStyle(zone.color)
                    }
                }
            },
            chart: { snapshot in
                GlucoseTimelineChart(snapshot: snapshot, interactive: true)
                    .feedback(
                        "Glucose Chart",
                        data: (day: snapshot.day, avg: snapshot.avgMgDl, meals: snapshot.meals.count, activities: snapshot.activities.count, pings: snapshot.pings.count)
                    )
            },
            belowChart: { snapshot in
                zoneBreakdownBar(snapshot)
                if snapshot.totalCount > 0 {
                    metricsGrid(snapshot)
                }
            }
        )
    }

    private func zoneBreakdownBar(_ snapshot: GlucoseDaySnapshot) -> some View {
        let total = max(1, snapshot.totalCount)
        let lowPct = snapshot.totalCount > 0 ? Int((Double(snapshot.lowCount) / Double(total) * 100).rounded()) : 0
        let optPct = snapshot.totalCount > 0 ? Int((Double(snapshot.optimalCount) / Double(total) * 100).rounded()) : 0
        let aboveCount = snapshot.elevatedCount + snapshot.highCount
        let abovePct = snapshot.totalCount > 0 ? Int((Double(aboveCount) / Double(total) * 100).rounded()) : 0
        return VStack(spacing: 8) {
            GeometryReader { geo in
                HStack(spacing: 2) {
                    if snapshot.lowCount > 0 {
                        RoundedRectangle(cornerRadius: 3)
                            .fill(GlucoseZone.low.color)
                            .frame(width: geo.size.width * CGFloat(snapshot.lowCount) / CGFloat(total))
                    }
                    if snapshot.optimalCount > 0 {
                        RoundedRectangle(cornerRadius: 3)
                            .fill(GlucoseZone.optimal.color)
                            .frame(width: geo.size.width * CGFloat(snapshot.optimalCount) / CGFloat(total))
                    }
                    if snapshot.elevatedCount > 0 {
                        RoundedRectangle(cornerRadius: 3)
                            .fill(GlucoseZone.elevated.color)
                            .frame(width: geo.size.width * CGFloat(snapshot.elevatedCount) / CGFloat(total))
                    }
                    if snapshot.highCount > 0 {
                        RoundedRectangle(cornerRadius: 3)
                            .fill(GlucoseZone.high.color)
                            .frame(width: geo.size.width * CGFloat(snapshot.highCount) / CGFloat(total))
                    }
                }
            }
            .frame(height: 6)

            HStack {
                zoneStat("Low <70", lowPct, GlucoseZone.low.color)
                Spacer()
                zoneStat("Optimal 70–140", optPct, GlucoseZone.optimal.color)
                Spacer()
                zoneStat("High >140", abovePct, snapshot.highCount > 0 ? GlucoseZone.high.color : GlucoseZone.elevated.color)
            }
        }
        .feedback("Time in Range", data: (low: lowPct, optimal: optPct, high: abovePct))
    }

    private func zoneStat(_ title: String, _ percent: Int, _ color: Color) -> some View {
        HStack(spacing: 5) {
            Circle().fill(color).frame(width: 7, height: 7)
            Text(title).font(AppFont.caption()).foregroundStyle(Theme.textSecondary)
            Text("\(percent)%").font(AppFont.number(12))
        }
    }

    private func metricsGrid(_ snapshot: GlucoseDaySnapshot) -> some View {
        InsightTiles(tiles: [
            InsightTile(value: snapshot.timeInRangePercent.map { "\($0)" } ?? "--", unit: "%", title: "In Range"),
            InsightTile(value: snapshot.avgMgDl.map { "\(Int($0.rounded()))" } ?? "--", unit: "mg/dL", title: "Average"),
            InsightTile(value: snapshot.maxMgDl.map { "\(Int($0.rounded()))" } ?? "--", unit: "mg/dL", title: "Peak"),
            InsightTile(value: snapshot.minMgDl.map { "\(Int($0.rounded()))" } ?? "--", unit: "mg/dL", title: "Low"),
            InsightTile(value: snapshot.cvPercent.map { "\(Int($0.rounded()))" } ?? "--", unit: "%", title: "Variability"),
            InsightTile(value: snapshot.stdDevMgDl.map { "\(Int($0.rounded()))" } ?? "--", unit: "mg/dL", title: "Std Dev"),
        ])
    }
}

private struct GlucoseDayPill: View {
    let day: CalendarDay
    let isSelected: Bool
    let action: () -> Void

    @Observe private var summary: HealthGlucoseDay.DayRingSummary?

    init(day: CalendarDay, isSelected: Bool, action: @escaping () -> Void) {
        self.day = day
        self.isSelected = isSelected
        self.action = action
        _summary = Observe(HealthGlucoseDay.dayRingSummary(on: day))
    }

    var body: some View {
        DayPill(
            day: day,
            isSelected: isSelected,
            ring: summary.map {
                DayRing(
                    fraction: max(0.15, min(1, Double($0.sampleCount) / 288.0)),
                    color: GlucoseZone.of($0.avgMgDl).color
                )
            },
            action: action
        )
    }
}
