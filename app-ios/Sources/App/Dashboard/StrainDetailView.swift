import Feedback
import SwiftUI

/// Full Strain & Stress detail view built on `DayTimelineDetailView`.
struct StrainDetailView: View {
    var openPing: (Ping) -> Void = { _ in }

    var body: some View {
        DayTimelineDetailView(
            title: "Strain & Stress",
            emptyTitle: "No WHOOP Data",
            emptyIcon: "waveform.path.ecg",
            emptyDescription: "Pull down to sync.",
            openPing: openPing,
            emptySnapshot: { .empty(for: $0) },
            query: { StrainDaySnapshot.query(for: $0) },
            isEmpty: { $0.whoop?.stressSeries.isEmpty ?? true },
            refresh: { await WhoopSync.shared.refreshIfStale(force: true) },
            pill: { shown, isSelected, action in
                StrainDayPill(day: shown, isSelected: isSelected, action: action)
            },
            chartHeader: { snapshot in
                HStack(alignment: .firstTextBaseline) {
                    StatView(title: "Day Strain", value: snapshot.whoop?.strain.map { $0.formatted(.number.precision(.fractionLength(1))) } ?? "--")
                        .fixedSize()
                    if let target = snapshot.whoop?.strainTarget {
                        Text("target \(target.formatted(.number.precision(.fractionLength(1))))")
                            .font(AppFont.rowDetail)
                            .foregroundStyle(Theme.textSecondary)
                    }
                    Spacer()
                    if let latest = snapshot.latestStress, let label = snapshot.stressLevelLabel {
                        Text("\(latest.formatted(.number.precision(.fractionLength(1)))) · \(label)")
                            .font(AppFont.number(14))
                            .foregroundStyle(stressColor(latest))
                    }
                }
            },
            chart: { snapshot in
                StrainTimelineChart(snapshot: snapshot, interactive: true)
                    .feedback(
                        "Strain Chart",
                        data: (day: snapshot.day, strain: snapshot.whoop?.strain, activities: snapshot.activities.count, pings: snapshot.pings.count)
                    )
            },
            belowChart: { snapshot in
                stressZoneBar(snapshot)
                if let whoop = snapshot.whoop {
                    biometricGrid(whoop)
                }
            }
        )
    }

    private func stressZoneBar(_ snapshot: StrainDaySnapshot) -> some View {
        let total = max(1, snapshot.lowMinutes + snapshot.mediumMinutes + snapshot.highMinutes)
        return VStack(spacing: 8) {
            GeometryReader { geo in
                HStack(spacing: 2) {
                    if snapshot.lowMinutes > 0 {
                        RoundedRectangle(cornerRadius: 3)
                            .fill(Color(hex: 0x46AEF0))
                            .frame(width: geo.size.width * CGFloat(snapshot.lowMinutes) / CGFloat(total))
                    }
                    if snapshot.mediumMinutes > 0 {
                        RoundedRectangle(cornerRadius: 3)
                            .fill(Color(hex: 0x34D399))
                            .frame(width: geo.size.width * CGFloat(snapshot.mediumMinutes) / CGFloat(total))
                    }
                    if snapshot.highMinutes > 0 {
                        RoundedRectangle(cornerRadius: 3)
                            .fill(Color(hex: 0xF59E0B))
                            .frame(width: geo.size.width * CGFloat(snapshot.highMinutes) / CGFloat(total))
                    }
                }
            }
            .frame(height: 6)

            HStack {
                zoneStat("Low", snapshot.lowMinutes, Color(hex: 0x46AEF0))
                Spacer()
                zoneStat("Medium", snapshot.mediumMinutes, Color(hex: 0x34D399))
                Spacer()
                zoneStat("High", snapshot.highMinutes, Color(hex: 0xF59E0B))
            }
        }
    }

    private func zoneStat(_ title: String, _ minutes: Int, _ color: Color) -> some View {
        HStack(spacing: 5) {
            Circle().fill(color).frame(width: 7, height: 7)
            Text(title).font(AppFont.caption()).foregroundStyle(Theme.textSecondary)
            Text("\(minutes / 60)h \(minutes % 60)m").font(AppFont.number(12))
        }
    }

    private func biometricGrid(_ whoop: WhoopDay) -> some View {
        InsightTiles(tiles: [
            InsightTile(value: whoop.recoveryScore.map { "\($0)" } ?? "--", unit: "%", title: "Recovery"),
            InsightTile(value: whoop.restingHeartRate.map { "\($0)" } ?? "--", unit: "bpm", title: "Resting HR"),
            InsightTile(value: whoop.hrvMs.map { "\(Int($0.rounded()))" } ?? "--", unit: "ms", title: "HRV"),
            InsightTile(value: whoop.sleepSeconds.map { "\($0 / 3600)h \(($0 % 3600) / 60)m" } ?? "--", title: "Sleep"),
            InsightTile(value: whoop.sleepScore.map { "\($0)" } ?? "--", unit: "%", title: "Sleep Perf"),
            InsightTile(value: whoop.respiratoryRate.map { $0.formatted(.number.precision(.fractionLength(1))) } ?? "--", unit: "rpm", title: "Resp Rate"),
        ])
    }
}

private struct StrainDayPill: View {
    let day: CalendarDay
    let isSelected: Bool
    let action: () -> Void

    @Observe private var strain: Double?

    init(day: CalendarDay, isSelected: Bool, action: @escaping () -> Void) {
        self.day = day
        self.isSelected = isSelected
        self.action = action
        _strain = Observe(WhoopDay.strain(on: day))
    }

    var body: some View {
        DayPill(
            day: day,
            isSelected: isSelected,
            ring: strain.map { DayRing(fraction: max(0.05, min(1, $0 / 21.0)), color: Theme.accent) },
            action: action
        )
    }
}
