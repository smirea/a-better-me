import Feedback
import SwiftUI

/// Full Strain & Stress detail view built on `DayTimelineDetailView`.
struct StrainDetailView: View {
    let initialDay: CalendarDay
    var openPing: (Ping) -> Void = { _ in }

    var body: some View {
        DayTimelineDetailView(
            title: "Strain & Stress",
            emptyTitle: "No WHOOP Data",
            emptyIcon: "waveform.path.ecg",
            emptyDescription: "Pull down to sync.",
            openPing: openPing,
            initialDay: initialDay,
            emptySnapshot: { .empty(for: $0) },
            query: { StrainDaySnapshot.query(for: $0) },
            isEmpty: { $0.whoop?.stressSeries.isEmpty ?? true },
            refresh: { await WhoopSync.shared.refreshIfStale(force: true) },
            pill: { shown, isSelected, action in
                StrainDayPill(day: shown, isSelected: isSelected, action: action)
            },
            chartHeader: { snapshot in
                HStack(alignment: .firstTextBaseline) {
                    NavigationLink(value: DashboardRoute.whoop(.strain)) {
                        StatView(title: "Day Strain", value: snapshot.whoop?.strain.map { $0.formatted(.number.precision(.fractionLength(1))) } ?? "--")
                            .fixedSize()
                            .contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                    if let target = snapshot.whoop?.strainTarget {
                        Text("target \(target.formatted(.number.precision(.fractionLength(1))))")
                            .font(AppFont.rowDetail)
                            .foregroundStyle(Theme.textSecondary)
                    }
                    Spacer()
                    StressLevelText(snapshot: snapshot)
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
        let zones = [
            (title: "Low", minutes: snapshot.lowMinutes, color: Color(hex: 0x46AEF0)),
            (title: "Medium", minutes: snapshot.mediumMinutes, color: Color(hex: 0x34D399)),
            (title: "High", minutes: snapshot.highMinutes, color: Color(hex: 0xF59E0B)),
        ]
        return ZoneBreakdown(
            segments: zones.map { ($0.minutes, $0.color) },
            stats: zones.map { ($0.title, "\($0.minutes / 60)h \($0.minutes % 60)m", $0.color) }
        )
    }

    private func biometricGrid(_ whoop: WhoopDay) -> some View {
        InsightTiles(tiles: [
            InsightTile(value: whoop.recoveryScore.map { "\($0)" } ?? "--", unit: "%", title: "Recovery", route: .whoop(.recovery)),
            InsightTile(value: whoop.restingHeartRate.map { "\($0)" } ?? "--", unit: "bpm", title: "Resting HR", route: .whoop(.restingHeartRate)),
            InsightTile(value: whoop.hrvMs.map { "\(Int($0.rounded()))" } ?? "--", unit: "ms", title: "HRV", route: .whoop(.heartRateVariability)),
            InsightTile(value: whoop.sleepSeconds.map { "\($0 / 3600)h \(($0 % 3600) / 60)m" } ?? "--", title: "Sleep", route: .whoop(.sleepDuration)),
            InsightTile(value: whoop.sleepScore.map { "\($0)" } ?? "--", unit: "%", title: "Sleep Perf", route: .whoop(.sleepPerformance)),
            InsightTile(value: whoop.respiratoryRate.map { $0.formatted(.number.precision(.fractionLength(1))) } ?? "--", unit: "rpm", title: "Resp Rate", route: .whoop(.respiratoryRate)),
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
