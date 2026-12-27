import Charts
import Feedback
import SwiftUI

/// WHOOP's home screen as a Dashboard section: the three scores, the stress curve, its statistics against their 30-day
/// baselines, and the week's strain and recovery. Before the first sync only the stress card shows, since the screen it
/// opens is where a sync is asked for by hand.
struct WhoopSection: View {
    @Observe(WhoopDashboard.query, async: true) private var whoop
    @Environment(\.localToday) private var localToday

    var body: some View {
        if $whoop {
            let shown = whoop.flatMap { CalendarDay($0.latest.id) } ?? localToday
            VStack(alignment: .leading, spacing: 16) {
                SectionHeader(DashboardSection.whoop.title) {
                    HStack(spacing: 12) {
                        if let day = whoop?.latest.dayLabel(today: localToday) {
                            Text(day).font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary)
                        }
                        if let battery = WhoopStrap.shared.battery { WhoopBatteryLabel(battery: battery) }
                    }
                    .underline(false)
                }
                LazyVGrid(columns: [GridItem(.adaptive(minimum: Theme.columnWidth), spacing: 24, alignment: .top)], spacing: 28) {
                    if let whoop {
                        HStack(spacing: 16) {
                            ForEach(WhoopScore.allCases, id: \.self) { score in
                                NavigationLink(value: DashboardRoute.whoop(score.metric)) {
                                    WhoopScoreRing(score: score, whoop: whoop.latest, size: 92).contentShape(.rect)
                                }
                            }
                        }
                        .buttonStyle(.plain)
                    }
                    StrainDashboardCard(day: shown).id(shown)
                    if let whoop {
                        if !whoop.keyStats.isEmpty { WhoopKeyStats(stats: whoop.keyStats) }
                        if whoop.week.count > 1 {
                            NavigationLink(value: DashboardRoute.whoop(.strain)) {
                                WhoopWeekChart(week: whoop.week, end: shown).contentShape(.rect)
                            }
                            .buttonStyle(.plain)
                        }
                    }
                }
            }
            .padding(.horizontal, Theme.margin)
            .feedback(self)
        }
    }
}

private struct WhoopKeyStats: View {
    let stats: [WhoopKeyStat]

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(alignment: .firstTextBaseline, spacing: 8) {
                Text("Key Statistics").font(AppFont.headline(16))
                Text("vs 30-day average").font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary)
            }
            ForEach(stats) { stat in
                if stat != stats.first { Divider().overlay(Theme.separator) }
                NavigationLink(value: DashboardRoute.whoop(stat.metric)) {
                    WhoopKeyStatRow(stat: stat).contentShape(.rect)
                }
                .buttonStyle(.plain)
            }
        }
        .feedback(self)
    }
}

private struct WhoopKeyStatRow: View {
    let stat: WhoopKeyStat

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: symbol)
                .font(.subheadline)
                .foregroundStyle(Theme.textSecondary)
                .frame(width: 24)
                .accessibilityHidden(true)
            Text(stat.displayTitle).font(AppFont.rowTitle).lineLimit(1)
            Spacer(minLength: 8)
            VStack(alignment: .trailing, spacing: 0) {
                Text(stat.value).font(AppFont.number(17))
                if let baseline = stat.baseline {
                    Text(baseline).font(AppFont.rowDetail).monospacedDigit().foregroundStyle(Theme.textSecondary)
                }
            }
            trend.frame(width: 12)
            Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(Theme.textTertiary)
        }
        .padding(.vertical, 3)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(stat.displayTitle) \(stat.value), 30-day average \(stat.baseline ?? "unknown")")
    }

    @ViewBuilder
    private var trend: some View {
        switch stat.direction {
        case .higher: Image(systemName: "arrowtriangle.up.fill").font(.system(size: 9)).foregroundStyle(trendColor)
        case .lower: Image(systemName: "arrowtriangle.down.fill").font(.system(size: 9)).foregroundStyle(trendColor)
        case .equal: Circle().fill(Theme.textTertiary).frame(width: 5, height: 5)
        case nil: Color.clear.frame(height: 1)
        }
    }

    private var trendColor: Color {
        switch stat.judgment {
        case .good: Theme.green
        case .bad: Theme.amber
        case .neutral: Theme.textSecondary
        }
    }

    private var symbol: String {
        switch stat.key {
        case "VO2_MAX": "lungs"
        case "RHR": "heart"
        case "HRV": "waveform.path.ecg"
        case "STEPS": "shoeprints.fill"
        case "WEIGHT": "scalemass"
        case "BODY_COMPOSITION_LEAN": "figure.arms.open"
        case "SLEEP_NEED_FROM_SLEEP_DEBT_POST": "moon.zzz"
        case let key where key.contains("SLEEP"): "moon"
        default: "chart.line.uptrend.xyaxis"
        }
    }
}

/// Seven days of recovery over strain, on one plot: strain's 0 to 21 on the left fills the same height as recovery's
/// percent on the right.
private struct WhoopWeekChart: View {
    let week: [WhoopSnapshot]
    let end: CalendarDay

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("Strain & Recovery").font(AppFont.headline(16))
                Spacer()
                Image(systemName: "chevron.forward").font(.footnote.weight(.semibold)).foregroundStyle(Theme.textTertiary)
            }
            Chart {
                RectangleMark(x: .value("Day", end.description), width: .ratio(0.8))
                    .foregroundStyle(Theme.surfaceRaised)
                ForEach(week, id: \.id) { day in
                    let strainHeight = day.strain.map { $0 / WhoopSnapshot.maxStrain * 100 }
                    let recoveryOnTop = Double(day.recoveryScore ?? 100) >= strainHeight ?? 0
                    if let recovery = day.recoveryScore {
                        LineMark(x: .value("Day", day.id), y: .value("Recovery", Double(recovery)), series: .value("Series", "Recovery"))
                            .foregroundStyle(Theme.textTertiary)
                        point(day.id, Double(recovery), "\(recovery)%", WhoopColor.recovery(recovery), recoveryOnTop ? .top : .bottom)
                    }
                    if let height = strainHeight {
                        LineMark(x: .value("Day", day.id), y: .value("Strain", height), series: .value("Series", "Strain"))
                            .foregroundStyle(WhoopColor.strain.opacity(0.7))
                        point(day.id, height, day.strainText ?? "", WhoopColor.strain, recoveryOnTop ? .bottom : .top)
                    }
                }
            }
            .chartXScale(domain: (-6...0).map { end.adding(days: $0).description })
            .chartYScale(domain: 0...100, range: .plotDimension(startPadding: 14, endPadding: 14))
            .chartXAxis {
                AxisMarks { mark in
                    AxisValueLabel {
                        if let id = mark.as(String.self), let day = CalendarDay(id) {
                            VStack(spacing: 0) {
                                Text(day.date, format: .dateTime.weekday(.abbreviated))
                                Text(day.date, format: .dateTime.day())
                            }
                            .font(AppFont.rowDetail)
                            .foregroundStyle(day == end ? Theme.textPrimary : Theme.textSecondary)
                        }
                    }
                }
            }
            .chartYAxis {
                AxisMarks(position: .leading, values: Self.ticks) { mark in
                    AxisGridLine(stroke: StrokeStyle(lineWidth: 0.5, dash: [3, 3])).foregroundStyle(Theme.separator)
                    AxisValueLabel { Text("\(mark.index * 7)").font(AppFont.rowDetail).foregroundStyle(WhoopColor.strain) }
                }
                AxisMarks(position: .trailing, values: Self.ticks) { mark in
                    let percent = mark.index == 3 ? 100 : mark.index * 33
                    AxisValueLabel { Text("\(percent)%").font(AppFont.rowDetail).foregroundStyle(WhoopColor.recovery(percent)) }
                }
            }
            .chartScrubbing(week.map(\.id), linked: true, placement: .beside) { index in
                let day = week[index]
                var lines: [ChartCallout.Line] = []
                if let strain = day.strainText {
                    lines.append(.init(label: "Strain", value: strain, color: WhoopColor.strain))
                }
                if let recovery = day.recoveryScore {
                    lines.append(.init(label: "Recovery", value: "\(recovery)%", color: WhoopColor.recovery(recovery)))
                }
                return ChartCallout(title: CalendarDay(day.id)?.date.formatted(.dateTime.month().day()) ?? day.id, lines: lines)
            }
            .frame(height: 220)
            .accessibilityLabel("Strain and recovery, last 7 days")
        }
        .feedback("WHOOP Week", data: week.count)
    }

    /// Thirds of the height: strain's 0, 7, 14, 21, and recovery's zone edges.
    private static let ticks = [0, 100.0 / 3, 200.0 / 3, 100]

    /// A hollow dot with its value beyond it, away from the other line.
    private func point(_ day: String, _ value: Double, _ label: String, _ color: Color, _ side: AnnotationPosition) -> some ChartContent {
        PointMark(x: .value("Day", day), y: .value("Value", value))
            .symbol {
                Circle().fill(Theme.background).stroke(color, lineWidth: 1.5).frame(width: 7, height: 7)
            }
            .annotation(position: side, spacing: 3) {
                Text(label).font(AppFont.caption(11)).monospacedDigit().foregroundStyle(color)
            }
    }
}
