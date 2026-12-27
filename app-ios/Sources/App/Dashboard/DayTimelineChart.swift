import Feedback
import GRDB
import SwiftUI

struct DayTimelinePoint: Equatable, Sendable {
    var epochSec: Double
    var value: Double
}

struct DayTimelineYTick: Sendable {
    var value: Double
    var label: String
    var dashedColor: Color?
    var emphasizedLabel = false
}

struct DayTimelineYBand: Sendable {
    var low: Double
    var high: Double
    var color: Color
}

struct DayTimelineExtraMarker: Identifiable, Sendable {
    var id: String
    var at: Date
    var symbol: String
    var color: Color
    var circled = false
}

/// Shared Dashboard overview block for flat intraday timeline charts (Strain & Stress, Blood Glucose).
/// Observes the day's snapshot off the main thread and navigates to the full detail screen on tap.
struct DayTimelineDashboardCard<Snapshot: Equatable & Sendable, HeaderMeta: View, HeaderValue: View, Chart: View>: View {
    @Environment(LocalStore.self) private var store

    let title: String
    let accessibilityLabelText: String
    let route: DashboardRoute
    let day: CalendarDay
    let emptyIcon: String
    let emptyMessage: String
    let initialSnapshot: Snapshot
    let query: (CalendarDay) -> DatabaseQuery<Snapshot>
    let isEmpty: (Snapshot) -> Bool
    @ViewBuilder let headerMeta: (Snapshot) -> HeaderMeta
    @ViewBuilder let headerValue: (Snapshot) -> HeaderValue
    @ViewBuilder let chart: (Snapshot) -> Chart

    @State private var snapshot: Snapshot

    init(
        title: String,
        accessibilityLabel: String,
        route: DashboardRoute,
        day: CalendarDay,
        emptyIcon: String,
        emptyMessage: String,
        initial: Snapshot,
        query: @escaping (CalendarDay) -> DatabaseQuery<Snapshot>,
        isEmpty: @escaping (Snapshot) -> Bool,
        @ViewBuilder headerMeta: @escaping (Snapshot) -> HeaderMeta,
        @ViewBuilder headerValue: @escaping (Snapshot) -> HeaderValue,
        @ViewBuilder chart: @escaping (Snapshot) -> Chart
    ) {
        self.title = title
        accessibilityLabelText = accessibilityLabel
        self.route = route
        self.day = day
        self.emptyIcon = emptyIcon
        self.emptyMessage = emptyMessage
        initialSnapshot = initial
        self.query = query
        self.isEmpty = isEmpty
        self.headerMeta = headerMeta
        self.headerValue = headerValue
        self.chart = chart
        _snapshot = State(initialValue: initial)
    }

    var body: some View {
        NavigationLink(value: route) {
            VStack(alignment: .leading, spacing: 10) {
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    Text(title)
                        .font(AppFont.headline(16))
                        .foregroundStyle(Theme.textPrimary)
                    headerMeta(snapshot)
                    Spacer(minLength: 0)
                    headerValue(snapshot)
                    Image(systemName: "chevron.forward")
                        .font(.footnote.weight(.semibold))
                        .foregroundStyle(Theme.textTertiary)
                        .padding(.leading, 4)
                }

                if isEmpty(snapshot) {
                    HStack(spacing: 8) {
                        Image(systemName: emptyIcon)
                            .foregroundStyle(Theme.textTertiary)
                        Text(emptyMessage)
                            .font(AppFont.rowDetail)
                            .foregroundStyle(Theme.textSecondary)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .frame(height: 96)
                } else {
                    chart(snapshot)
                        .frame(height: 210)
                }
            }
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityElement(children: .combine)
        .accessibilityLabel(accessibilityLabelText)
        .task(id: day) {
            let observation = ValueObservation.trackingConstantRegion(query(day).fetch).removeDuplicates()
            do {
                for try await next in observation.values(in: store.database.pool) {
                    guard !Task.isCancelled else { break }
                    snapshot = next
                }
            } catch {}
        }
        .feedback(title, data: day)
    }
}

/// Shared day-browsable detail scaffold for intraday timeline metrics (Strain & Stress, Blood Glucose).
/// Owns `DayHeaderRow`, `DayStrip`, off-main snapshot observation, pull-to-refresh, and `EmbeddedPingTimeline`.
struct DayTimelineDetailView<
    Snapshot: Equatable & Sendable,
    Pill: View,
    ChartHeader: View,
    Chart: View,
    BelowChart: View
>: View {
    let title: String
    let emptyTitle: String
    let emptyIcon: String
    let emptyDescription: String
    let openPing: (Ping) -> Void
    /// The day it opens on, which the card that led here was showing.
    var initialDay = CalendarDay.today
    let emptySnapshot: (CalendarDay) -> Snapshot
    let query: (CalendarDay) -> DatabaseQuery<Snapshot>
    let isEmpty: (Snapshot) -> Bool
    let refresh: () async -> Void
    @ViewBuilder let pill: (CalendarDay, Bool, @escaping () -> Void) -> Pill
    @ViewBuilder let chartHeader: (Snapshot) -> ChartHeader
    @ViewBuilder let chart: (Snapshot) -> Chart
    @ViewBuilder let belowChart: (Snapshot) -> BelowChart

    @Environment(\.dismiss) private var dismiss
    @Environment(\.dayReset) private var dayReset
    @State private var picked: CalendarDay?

    private var day: CalendarDay { picked ?? initialDay }

    var body: some View {
        DayTimelineDetailBody(
            day: day,
            emptyTitle: emptyTitle,
            emptyIcon: emptyIcon,
            emptyDescription: emptyDescription,
            openPing: openPing,
            emptySnapshot: emptySnapshot,
            query: query,
            isEmpty: isEmpty,
            refresh: refresh,
            chartHeader: chartHeader,
            chart: chart,
            belowChart: belowChart
        )
        .background(Theme.background)
        .safeAreaInset(edge: .top, spacing: 0) {
            DayHeaderRow(day: Binding(get: { day }, set: { picked = $0 })) {
                Button("Back", systemImage: "chevron.backward", action: dismiss.callAsFunction)
            } strip: {
                DayStrip(selected: day) { shown in
                    pill(shown, shown == day) { picked = shown }
                }
            }
            .padding(.bottom, 6)
            .background(Theme.background)
            .feedback("\(title) Header", data: day)
        }
        .onChange(of: dayReset) { picked = .today }
        .navigationTitle(title)
        .toolbarVisibility(.hidden, for: .navigationBar)
        .feedback(title, data: day)
    }
}

private struct DayTimelineDetailBody<
    Snapshot: Equatable & Sendable,
    ChartHeader: View,
    Chart: View,
    BelowChart: View
>: View {
    @Environment(LocalStore.self) private var store

    let day: CalendarDay
    let emptyTitle: String
    let emptyIcon: String
    let emptyDescription: String
    let openPing: (Ping) -> Void
    let emptySnapshot: (CalendarDay) -> Snapshot
    let query: (CalendarDay) -> DatabaseQuery<Snapshot>
    let isEmpty: (Snapshot) -> Bool
    let refresh: () async -> Void
    @ViewBuilder let chartHeader: (Snapshot) -> ChartHeader
    @ViewBuilder let chart: (Snapshot) -> Chart
    @ViewBuilder let belowChart: (Snapshot) -> BelowChart

    @State private var snapshot: Snapshot
    @State private var loadedDay: CalendarDay?

    init(
        day: CalendarDay,
        emptyTitle: String,
        emptyIcon: String,
        emptyDescription: String,
        openPing: @escaping (Ping) -> Void,
        emptySnapshot: @escaping (CalendarDay) -> Snapshot,
        query: @escaping (CalendarDay) -> DatabaseQuery<Snapshot>,
        isEmpty: @escaping (Snapshot) -> Bool,
        refresh: @escaping () async -> Void,
        @ViewBuilder chartHeader: @escaping (Snapshot) -> ChartHeader,
        @ViewBuilder chart: @escaping (Snapshot) -> Chart,
        @ViewBuilder belowChart: @escaping (Snapshot) -> BelowChart
    ) {
        self.day = day
        self.emptyTitle = emptyTitle
        self.emptyIcon = emptyIcon
        self.emptyDescription = emptyDescription
        self.openPing = openPing
        self.emptySnapshot = emptySnapshot
        self.query = query
        self.isEmpty = isEmpty
        self.refresh = refresh
        self.chartHeader = chartHeader
        self.chart = chart
        self.belowChart = belowChart
        _snapshot = State(initialValue: emptySnapshot(day))
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                VStack(alignment: .leading, spacing: 12) {
                    chartHeader(snapshot)

                    if loadedDay != day {
                        ProgressView()
                            .frame(maxWidth: .infinity)
                            .frame(height: 230)
                    } else if isEmpty(snapshot) {
                        ContentUnavailableView(
                            emptyTitle,
                            systemImage: emptyIcon,
                            description: Text(emptyDescription)
                        )
                        .frame(height: 180)
                    } else {
                        chart(snapshot)
                            .frame(height: 230)
                    }
                }

                belowChart(snapshot)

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
                snapshot = emptySnapshot(target)
            }
            let observation = ValueObservation.trackingConstantRegion(query(target).fetch).removeDuplicates()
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
            await refresh()
        }
    }
}

/// Shared high-performance single-pass `Canvas` intraday timeline chart. Draws the continuous curve (plus dots for
/// isolated single-point readings), optional target band, Y gridlines, sleep & activity bands on the top rail,
/// pings and optional extra markers (such as meals) on the bottom rail, time ticks, and an interactive tap tooltip.
struct DayTimelineChart<Selection: Equatable, Trigger: Equatable, Tooltip: View>: View {
    let day: CalendarDay
    let refreshTrigger: Trigger
    let windowStart: Date
    let windowEnd: Date
    let points: [DayTimelinePoint]
    let yMin: Double
    let yMax: Double
    let yTicks: [DayTimelineYTick]
    var yBand: DayTimelineYBand?
    var leftPad: CGFloat = 26
    let maxGap: TimeInterval
    let gradient: Gradient
    let pointColor: (Double) -> Color
    var highlightLatestDot = false
    let activities: [StrainDaySnapshot.ActivityBand]
    let pings: [StrainDaySnapshot.PingMark]
    var extraMarkers: [DayTimelineExtraMarker] = []
    var interactive = false
    let accessibilityLabelText: String
    let select: (Double, Double) -> Selection
    @ViewBuilder let tooltip: (Selection, CGFloat) -> Tooltip

    @State private var selectedX: CGFloat?
    @State private var selection: Selection?
    @State private var tooltipSize = CGSize.zero

    private nonisolated static var rightPad: CGFloat { 6 }
    private nonisolated static var topPad: CGFloat { 20 }
    private nonisolated static var bottomPad: CGFloat { 34 }

    var body: some View {
        let start = windowStart.timeIntervalSince1970
        let end = max(start + 3600, windowEnd.timeIntervalSince1970)
        let span = end - start
        let ySpan = max(1, yMax - yMin)

        GeometryReader { geo in
            let plotW = max(1, geo.size.width - leftPad - Self.rightPad)
            let plotH = max(1, geo.size.height - Self.topPad - Self.bottomPad)

            ZStack(alignment: .topLeading) {
                Canvas { context, size in
                    let plotW = max(1, size.width - leftPad - Self.rightPad)
                    let plotH = max(1, size.height - Self.topPad - Self.bottomPad)

                    func xOf(_ epoch: Double) -> CGFloat {
                        leftPad + CGFloat(min(1, max(0, (epoch - start) / span))) * plotW
                    }
                    func yOf(_ value: Double) -> CGFloat {
                        let clamped = min(yMax, max(yMin, value))
                        return Self.topPad + CGFloat(1 - (clamped - yMin) / ySpan) * plotH
                    }

                    // Optional target band (e.g. 70–140 mg/dL optimal glucose range)
                    if let yBand {
                        let bandTop = yOf(yBand.high)
                        let bandBottom = yOf(yBand.low)
                        let rect = CGRect(x: leftPad, y: bandTop, width: plotW, height: max(0, bandBottom - bandTop))
                        context.fill(Path(rect), with: .color(yBand.color))
                    }

                    // Horizontal gridlines and labels
                    for tick in yTicks {
                        let y = yOf(tick.value)
                        var grid = Path()
                        grid.move(to: CGPoint(x: leftPad, y: y))
                        grid.addLine(to: CGPoint(x: size.width - Self.rightPad, y: y))
                        if let dashed = tick.dashedColor {
                            context.stroke(grid, with: .color(dashed), style: StrokeStyle(lineWidth: 0.75, dash: [3, 3]))
                        } else {
                            context.stroke(grid, with: .color(Theme.separator.opacity(0.6)), lineWidth: 0.75)
                        }

                        let label = Text(tick.label)
                            .font(.system(size: 9, weight: .medium, design: .rounded))
                            .monospacedDigit()
                            .foregroundStyle(tick.emphasizedLabel ? Theme.textSecondary : Theme.textTertiary)
                        context.draw(label, at: CGPoint(x: leftPad / 2 - 2, y: y), anchor: .center)
                    }

                    // Activity & sleep bands
                    for band in activities {
                        let x1 = xOf(band.start.timeIntervalSince1970)
                        let x2 = max(x1 + 3, xOf(band.end.timeIntervalSince1970))
                        let fill: Color = band.kind == .sleep ? Color(hex: 0x94A3B8) : Color(hex: 0x3B82F6)
                        let rect = CGRect(x: x1, y: Self.topPad, width: x2 - x1, height: plotH)
                        context.fill(Path(rect), with: .color(fill.opacity(band.kind == .sleep ? 0.12 : 0.18)))

                        var cap = Path()
                        cap.move(to: CGPoint(x: x1, y: Self.topPad))
                        cap.addLine(to: CGPoint(x: x2, y: Self.topPad))
                        context.stroke(cap, with: .color(fill), style: StrokeStyle(lineWidth: 2.5, lineCap: .round))
                    }

                    // Extra marker vertical dashed lines (e.g. meals)
                    for marker in extraMarkers {
                        let x = xOf(marker.at.timeIntervalSince1970)
                        var line = Path()
                        line.move(to: CGPoint(x: x, y: Self.topPad + 2))
                        line.addLine(to: CGPoint(x: x, y: Self.topPad + plotH))
                        context.stroke(line, with: .color(marker.color.opacity(0.6)), style: StrokeStyle(lineWidth: 1, dash: [2, 2]))
                    }

                    // Ping vertical dashed lines
                    for ping in pings {
                        let x = xOf(ping.at.timeIntervalSince1970)
                        var line = Path()
                        line.move(to: CGPoint(x: x, y: Self.topPad + 2))
                        line.addLine(to: CGPoint(x: x, y: Self.topPad + plotH))
                        context.stroke(line, with: .color(ping.color.swatch.opacity(0.55)), style: StrokeStyle(lineWidth: 1, dash: [2, 2]))
                    }

                    // Curve segments and isolated single-point dots
                    if !points.isEmpty {
                        var curve = Path()
                        var hasLineSegment = false
                        var isolatedDots: [DayTimelinePoint] = []

                        for i in points.indices {
                            let pt = points[i]
                            let p = CGPoint(x: xOf(pt.epochSec), y: yOf(pt.value))
                            let connectedPrev = i > 0 && (pt.epochSec - points[i - 1].epochSec) <= maxGap
                            let connectedNext = i + 1 < points.count && (points[i + 1].epochSec - pt.epochSec) <= maxGap
                            if connectedPrev {
                                curve.addLine(to: p)
                                hasLineSegment = true
                            } else if connectedNext {
                                curve.move(to: p)
                            } else {
                                isolatedDots.append(pt)
                            }
                        }

                        if hasLineSegment {
                            context.stroke(
                                curve,
                                with: .linearGradient(
                                    gradient,
                                    startPoint: CGPoint(x: 0, y: Self.topPad),
                                    endPoint: CGPoint(x: 0, y: Self.topPad + plotH)
                                ),
                                style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round)
                            )
                        }

                        for pt in isolatedDots {
                            let p = CGPoint(x: xOf(pt.epochSec), y: yOf(pt.value))
                            let dot = Path(ellipseIn: CGRect(x: p.x - 3, y: p.y - 3, width: 6, height: 6))
                            context.fill(dot, with: .color(pointColor(pt.value)))
                        }

                        if highlightLatestDot, let last = points.last {
                            let p = CGPoint(x: xOf(last.epochSec), y: yOf(last.value))
                            let dot = Path(ellipseIn: CGRect(x: p.x - 3, y: p.y - 3, width: 6, height: 6))
                            context.fill(dot, with: .color(pointColor(last.value)))
                        }
                    }

                    // Time ticks along bottom
                    for i in 0...3 {
                        let frac = Double(i) / 3.0
                        let epoch = start + frac * span
                        let x = xOf(epoch)
                        let text = Date(timeIntervalSince1970: epoch).formatted(.dateTime.hour().minute())
                        let anchor: UnitPoint = i == 0 ? .leading : (i == 3 ? .trailing : .center)
                        context.draw(
                            Text(text).font(.system(size: 9, weight: .medium)).foregroundStyle(Theme.textTertiary),
                            at: CGPoint(x: x, y: size.height - 6),
                            anchor: anchor
                        )
                    }

                    // Tap cursor
                    if let selectedX {
                        let x = leftPad + min(plotW, max(0, selectedX))
                        var cursor = Path()
                        cursor.move(to: CGPoint(x: x, y: Self.topPad))
                        cursor.addLine(to: CGPoint(x: x, y: Self.topPad + plotH))
                        context.stroke(cursor, with: .color(Theme.textPrimary.opacity(0.85)), lineWidth: 1.2)
                    }
                }

                // Activity & sleep icons along top rail
                ForEach(activities) { band in
                    let mid = (band.start.timeIntervalSince1970 + band.end.timeIntervalSince1970) / 2
                    let frac = min(1, max(0, (mid - start) / span))
                    Image(systemName: band.symbol)
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(band.kind == .sleep ? Color(hex: 0xCBD5E1) : Color(hex: 0x60A5FA))
                        .position(x: leftPad + CGFloat(frac) * plotW, y: 9)
                }
                .allowsHitTesting(false)
                .accessibilityHidden(true)

                // Ping icons along bottom rail
                ForEach(pings) { ping in
                    let frac = min(1, max(0, (ping.at.timeIntervalSince1970 - start) / span))
                    Image(systemName: ping.icon)
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(ping.color.swatch)
                        .frame(width: 14, height: 14)
                        .background(Theme.background, in: .circle)
                        .position(x: leftPad + CGFloat(frac) * plotW, y: Self.topPad + plotH + 10)
                }
                .allowsHitTesting(false)
                .accessibilityHidden(true)

                // Extra markers (e.g. meals) drawn above pings on the bottom rail
                ForEach(extraMarkers) { marker in
                    let frac = min(1, max(0, (marker.at.timeIntervalSince1970 - start) / span))
                    Image(systemName: marker.symbol)
                        .font(.system(size: marker.circled ? 9 : 10, weight: marker.circled ? .bold : .semibold))
                        .foregroundStyle(marker.color)
                        .frame(width: marker.circled ? 15 : 14, height: marker.circled ? 15 : 14)
                        .background(Theme.background, in: .circle)
                        .overlay {
                            if marker.circled {
                                Circle().strokeBorder(marker.color.opacity(0.5), lineWidth: 0.75)
                            }
                        }
                        .position(x: leftPad + CGFloat(frac) * plotW, y: Self.topPad + plotH + 10)
                }
                .allowsHitTesting(false)
                .accessibilityHidden(true)

                if interactive, let selection, let selectedX {
                    let cursorX = leftPad + min(plotW, max(0, selectedX))
                    let halfW = tooltipSize.width / 2
                    let preferredX = cursorX + halfW + 8 <= geo.size.width ? cursorX + halfW + 8 : cursorX - halfW - 8
                    let clampedX = min(max(preferredX, halfW), max(geo.size.width - halfW, halfW))
                    let clampedY = max(tooltipSize.height / 2, Self.topPad + tooltipSize.height / 2 + 4)

                    tooltip(selection, max(120, geo.size.width - 16))
                        .onGeometryChange(for: CGSize.self) { $0.size } action: { tooltipSize = $0 }
                        .opacity(tooltipSize == .zero ? 0 : 1)
                        .position(x: clampedX, y: clampedY)
                        .allowsHitTesting(false)

                    OutsideTap {
                        self.selectedX = nil
                        self.selection = nil
                    }
                    .allowsHitTesting(false)
                }
            }
            .contentShape(.rect)
            .gesture(
                SpatialTapGesture().onEnded { tap in
                    guard interactive else { return }
                    let x = min(plotW, max(0, tap.location.x - leftPad))
                    if let current = selectedX, abs(current - x) <= 8 {
                        selectedX = nil
                        selection = nil
                    } else {
                        selectedX = x
                        selection = select(Double(x), Double(plotW))
                    }
                },
                isEnabled: interactive
            )
            .onChange(of: day) {
                selectedX = nil
                selection = nil
            }
            .onChange(of: refreshTrigger) {
                if let x = selectedX {
                    selection = select(Double(x), Double(plotW))
                }
            }
        }
        .accessibilityLabel(accessibilityLabelText)
        .sensoryFeedback(.selection, trigger: selection) { _, new in new != nil }
    }
}

/// Shared tooltip container + activity/sleep and ping rows used by both Strain & Stress and Blood Glucose charts.
struct DayTimelineTooltipShell<Header: View, Extra: View>: View {
    let date: Date
    let activities: [StrainDaySnapshot.ActivityBand]
    let pings: [StrainDaySnapshot.PingMark]
    let maxWidth: CGFloat
    @ViewBuilder let header: () -> Header
    @ViewBuilder let extra: () -> Extra

    init(
        date: Date,
        activities: [StrainDaySnapshot.ActivityBand],
        pings: [StrainDaySnapshot.PingMark],
        maxWidth: CGFloat,
        @ViewBuilder header: @escaping () -> Header,
        @ViewBuilder extra: @escaping () -> Extra = { EmptyView() }
    ) {
        self.date = date
        self.activities = activities
        self.pings = pings
        self.maxWidth = maxWidth
        self.header = header
        self.extra = extra
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 8) {
                Text(date.formatted(date: .omitted, time: .shortened))
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
                header()
            }

            extra()

            ForEach(activities) { band in
                HStack(spacing: 5) {
                    Image(systemName: band.symbol)
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(band.kind == .sleep ? Color(hex: 0xCBD5E1) : Color(hex: 0x60A5FA))
                    Text(band.title)
                        .font(AppFont.headline(12))
                        .foregroundStyle(Theme.textPrimary)
                        .lineLimit(1)
                    if !band.detail.isEmpty {
                        Text(band.detail)
                            .font(AppFont.caption())
                            .foregroundStyle(Theme.textSecondary)
                            .lineLimit(1)
                    }
                }
            }

            ForEach(pings) { ping in
                HStack(spacing: 5) {
                    Image(systemName: ping.icon)
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(ping.color.swatch)
                    Text(ping.name)
                        .font(AppFont.headline(12))
                        .foregroundStyle(Theme.textPrimary)
                        .lineLimit(1)
                    if let value = ping.valueText {
                        Text(value)
                            .font(AppFont.caption())
                            .foregroundStyle(Theme.textSecondary)
                            .lineLimit(1)
                    } else if !ping.note.isEmpty {
                        Text(ping.note)
                            .font(AppFont.caption())
                            .foregroundStyle(Theme.textSecondary)
                            .lineLimit(1)
                    }
                    Text(ping.at.formatted(date: .omitted, time: .shortened))
                        .font(AppFont.caption(10))
                        .foregroundStyle(Theme.textTertiary)
                        .fixedSize()
                }
            }
        }
        .fixedSize(horizontal: false, vertical: true)
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .frame(maxWidth: maxWidth, alignment: .leading)
        .background(Theme.surfaceRaised, in: .rect(cornerRadius: Theme.smallCornerRadius))
        .shadow(color: .black.opacity(0.35), radius: 8, y: 2)
        .accessibilityElement(children: .combine)
    }
}
