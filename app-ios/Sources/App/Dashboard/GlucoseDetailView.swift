import Feedback
import GRDB
import SwiftUI

/// Full Blood Glucose detail view with the shared day-strip header (Back left, Calendar / Go to Today right),
/// cardless interactive glucose curve with meal/workout/sleep/ping impact markers, Time-in-Range breakdown,
/// daily metabolic stats, and the standard Pings timeline below.
struct GlucoseDetailView: View {
    var openPing: (Ping) -> Void = { _ in }

    @Environment(\.dismiss) private var dismiss
    @Environment(\.dayReset) private var dayReset
    @State private var day = CalendarDay.today

    var body: some View {
        GlucoseDayDetailBody(day: day, openPing: openPing)
            .background(Theme.background)
            .safeAreaInset(edge: .top, spacing: 0) {
                GlucoseDayHeader(day: $day, back: dismiss.callAsFunction)
            }
            .onChange(of: dayReset) { day = .today }
            .navigationTitle("Blood Glucose")
            .toolbarVisibility(.hidden, for: .navigationBar)
            .feedback(self)
    }
}

private struct GlucoseDayHeader: View {
    @Binding var day: CalendarDay
    let back: () -> Void

    var body: some View {
        DayHeaderRow(day: $day) {
            Button("Back", systemImage: "chevron.backward", action: back)
        } strip: {
            DayStrip(selected: day) { shown in
                GlucoseDayPill(day: shown, isSelected: shown == day) { day = shown }
            }
        }
        .padding(.bottom, 6)
        .background(Theme.background)
        .feedback(self)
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

private struct GlucoseDayDetailBody: View {
    @Environment(LocalStore.self) private var store
    @Environment(HealthData.self) private var health
    let day: CalendarDay
    let openPing: (Ping) -> Void

    @State private var snapshot: GlucoseDaySnapshot
    @State private var loadedDay: CalendarDay?

    init(day: CalendarDay, openPing: @escaping (Ping) -> Void) {
        self.day = day
        self.openPing = openPing
        _snapshot = State(initialValue: .empty(for: day))
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                VStack(alignment: .leading, spacing: 12) {
                    chartHeader

                    if loadedDay != day {
                        ProgressView()
                            .frame(maxWidth: .infinity)
                            .frame(height: 230)
                    } else if snapshot.readings.isEmpty {
                        ContentUnavailableView(
                            "No Glucose Data",
                            systemImage: "drop.fill",
                            description: Text("Connect your sensor to Apple Health, then pull down to sync.")
                        )
                        .frame(height: 180)
                    } else {
                        GlucoseTimelineChart(snapshot: snapshot, interactive: true)
                            .frame(height: 230)
                            .feedback(
                                "Glucose Chart",
                                data: (day: day, avg: snapshot.avgMgDl, meals: snapshot.meals.count, activities: snapshot.activities.count, pings: snapshot.pings.count)
                            )
                    }

                    zoneBreakdownBar
                }

                if snapshot.totalCount > 0 {
                    metricsGrid
                }

                EmbeddedPingTimeline(day: day, history: openPing)
            }
            .padding(.horizontal, Theme.margin)
            .padding(.top, 8)
            .padding(.bottom, 30)
        }
        .scrollDismissesKeyboard(.interactively)
        .task(id: day) {
            let target = day
            if loadedDay != target {
                snapshot = .empty(for: target)
            }
            let query = GlucoseDaySnapshot.query(for: target)
            let observation = ValueObservation.trackingConstantRegion(query.fetch).removeDuplicates()
            do {
                for try await next in observation.values(in: store.database.pool) {
                    guard !Task.isCancelled else { break }
                    snapshot = next
                    loadedDay = target
                }
            } catch {
                if !Task.isCancelled { loadedDay = target }
            }
        }
        .refreshable {
            await health.load()
        }
    }

    private var chartHeader: some View {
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
    }

    private var zoneBreakdownBar: some View {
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

    private var metricsGrid: some View {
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
