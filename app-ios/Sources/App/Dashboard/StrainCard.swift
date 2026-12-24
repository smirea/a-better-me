import Feedback
import SwiftUI

/// Strain & Stress chart in the Dashboard's Today overview, built on `DayTimelineDashboardCard`.
struct StrainDashboardCard: View {
    let day: CalendarDay

    var body: some View {
        DayTimelineDashboardCard(
            title: "Strain & Stress",
            accessibilityLabel: "Strain and Stress",
            route: .strain,
            day: day,
            emptyIcon: "waveform.path.ecg",
            emptyMessage: "Waiting for today's WHOOP sync",
            initial: .empty(for: day),
            query: { StrainDaySnapshot.query(for: $0) },
            isEmpty: { $0.whoop?.stressSeries.isEmpty ?? true },
            headerMeta: { snapshot in
                if let whoop = snapshot.whoop {
                    HStack(alignment: .firstTextBaseline, spacing: 4) {
                        Image(systemName: "arrow.triangle.2.circlepath")
                        Text(whoop.syncedAt.formatted(date: .omitted, time: .shortened))
                    }
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
                    .lineLimit(1)
                }
            },
            headerValue: { snapshot in
                if let strain = snapshot.whoop?.strain {
                    HStack(alignment: .firstTextBaseline, spacing: 4) {
                        Text(strain.formatted(.number.precision(.fractionLength(1))))
                            .font(AppFont.number(20))
                            .foregroundStyle(Theme.textPrimary)
                        Text("strain")
                            .font(AppFont.rowDetail)
                            .foregroundStyle(Theme.textSecondary)
                    }
                }
            },
            chart: { snapshot in
                StrainTimelineChart(snapshot: snapshot)
            }
        )
    }
}

/// WHOOP 0.0–3.0 stress curve configured over `DayTimelineChart`.
struct StrainTimelineChart: View {
    let snapshot: StrainDaySnapshot
    var interactive = false

    private static let stressGradient = Gradient(stops: [
        .init(color: Color(hex: 0xF59E0B), location: 0.0),
        .init(color: Color(hex: 0xA3E635), location: 0.28),
        .init(color: Color(hex: 0x34D399), location: 0.58),
        .init(color: Color(hex: 0x46AEF0), location: 1.0),
    ])

    private static let ticks: [DayTimelineYTick] = (0...3).map {
        DayTimelineYTick(value: Double($0), label: "\($0).0")
    }

    var body: some View {
        let points = (snapshot.whoop?.stressSeries ?? []).map { DayTimelinePoint(epochSec: $0.epochSec, value: $0.value) }
        DayTimelineChart(
            day: snapshot.day,
            refreshTrigger: snapshot,
            windowStart: snapshot.windowStart,
            windowEnd: snapshot.windowEnd,
            points: points,
            yMin: 0,
            yMax: 3,
            yTicks: Self.ticks,
            leftPad: 26,
            maxGap: 15 * 60,
            gradient: Self.stressGradient,
            pointColor: stressColor,
            activities: snapshot.activities,
            pings: snapshot.pings,
            interactive: interactive,
            accessibilityLabelText: "Strain and stress chart",
            select: { x, width in snapshot.selection(atX: x, plotWidth: width) },
            tooltip: { selection, maxWidth in
                DayTimelineTooltipShell(
                    date: selection.date,
                    activities: selection.activities,
                    pings: selection.pings,
                    maxWidth: maxWidth
                ) {
                    if let stress = selection.stress {
                        HStack(spacing: 4) {
                            Circle().fill(stressColor(stress.value)).frame(width: 7, height: 7)
                            Text(stress.value.formatted(.number.precision(.fractionLength(1))))
                                .font(AppFont.headline(13))
                                .monospacedDigit()
                        }
                    }
                    if let hr = selection.heartRate {
                        Text("\(Int(hr.value.rounded())) bpm")
                            .font(AppFont.headline(13))
                            .monospacedDigit()
                            .foregroundStyle(Theme.textPrimary)
                    }
                }
            }
        )
    }
}

func stressColor(_ value: Double) -> Color {
    if value < 1.0 { return Color(hex: 0x46AEF0) }
    if value < 2.0 { return Color(hex: 0x34D399) }
    return Color(hex: 0xF59E0B)
}
