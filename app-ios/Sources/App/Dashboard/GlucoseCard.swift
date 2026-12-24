import Feedback
import GRDB
import SwiftUI

/// Blood Glucose overview chart on the Dashboard, drawn flat at content width like Strain & Stress.
/// Uses a single `Canvas` pass with optimal-range shading, meal/activity/sleep/ping markers, and latest reading.
struct GlucoseDashboardCard: View {
    @Environment(LocalStore.self) private var store
    let day: CalendarDay
    @State private var snapshot: GlucoseDaySnapshot

    init(day: CalendarDay) {
        self.day = day
        _snapshot = State(initialValue: .empty(for: day))
    }

    var body: some View {
        NavigationLink(value: DashboardRoute.glucose) {
            VStack(alignment: .leading, spacing: 10) {
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    Text("Blood Glucose")
                        .font(AppFont.headline(16))
                        .foregroundStyle(Theme.textPrimary)
                    if let latest = snapshot.latest {
                        HStack(alignment: .firstTextBaseline, spacing: 4) {
                            Image(systemName: "clock")
                            Text(latest.date.formatted(date: .omitted, time: .shortened))
                        }
                        .font(AppFont.rowDetail)
                        .foregroundStyle(Theme.textSecondary)
                        .lineLimit(1)
                    }
                    Spacer(minLength: 0)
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
                    Image(systemName: "chevron.forward")
                        .font(.footnote.weight(.semibold))
                        .foregroundStyle(Theme.textTertiary)
                        .padding(.leading, 4)
                }

                if snapshot.readings.isEmpty {
                    HStack(spacing: 8) {
                        Image(systemName: "drop.fill")
                            .foregroundStyle(Theme.textTertiary)
                        Text("Waiting for today's Apple Health sync")
                            .font(AppFont.rowDetail)
                            .foregroundStyle(Theme.textSecondary)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .frame(height: 96)
                } else {
                    GlucoseTimelineChart(snapshot: snapshot)
                        .frame(height: 210)
                }
            }
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Blood Glucose")
        .task(id: day) {
            let query = GlucoseDaySnapshot.query(for: day)
            let observation = ValueObservation.trackingConstantRegion(query.fetch).removeDuplicates()
            do {
                for try await next in observation.values(in: store.database.pool) {
                    guard !Task.isCancelled else { break }
                    snapshot = next
                }
            } catch {}
        }
        .feedback(self)
    }
}

/// Shared high-performance `Canvas` chart for both the Dashboard overview and the interactive Blood Glucose detail
/// view. Draws the intraday mg/dL curve colored by metabolic zone, a subtle 70–140 mg/dL optimal band, sleep and
/// exercise bands on the top rail, meal and ping markers on the bottom rail, and an interactive tap tooltip.
struct GlucoseTimelineChart: View {
    let snapshot: GlucoseDaySnapshot
    var interactive = false

    @State private var selectedX: CGFloat?
    @State private var selection: GlucoseChartSelection?
    @State private var tooltipSize = CGSize.zero

    private static let leftPad: CGFloat = 30
    private static let rightPad: CGFloat = 6
    private static let topPad: CGFloat = 20
    private static let bottomPad: CGFloat = 34

    var body: some View {
        let points = snapshot.readings
        let start = snapshot.windowStart.timeIntervalSince1970
        let end = max(start + 3600, snapshot.windowEnd.timeIntervalSince1970)
        let span = end - start
        let bounds = snapshot.yBounds
        let ySpan = max(1, bounds.max - bounds.min)

        GeometryReader { geo in
            let plotW = max(1, geo.size.width - Self.leftPad - Self.rightPad)
            let plotH = max(1, geo.size.height - Self.topPad - Self.bottomPad)

            ZStack(alignment: .topLeading) {
                Canvas { context, size in
                    let leftPad = Self.leftPad
                    let rightPad = Self.rightPad
                    let topPad = Self.topPad
                    let plotW = max(1, size.width - leftPad - rightPad)
                    let plotH = max(1, size.height - topPad - Self.bottomPad)

                    func xOf(_ epoch: Double) -> CGFloat {
                        leftPad + CGFloat(min(1, max(0, (epoch - start) / span))) * plotW
                    }
                    func yOf(_ mgDl: Double) -> CGFloat {
                        let clamped = min(bounds.max, max(bounds.min, mgDl))
                        return topPad + CGFloat(1 - (clamped - bounds.min) / ySpan) * plotH
                    }

                    // Optimal target band (70–140 mg/dL)
                    let optTop = yOf(GlucoseZone.optimalUpper)
                    let optBottom = yOf(GlucoseZone.lowThreshold)
                    let bandRect = CGRect(x: leftPad, y: optTop, width: plotW, height: max(0, optBottom - optTop))
                    context.fill(Path(bandRect), with: .color(GlucoseZone.optimal.color.opacity(0.08)))

                    // Horizontal gridlines: always label 70 & 140 plus evenly spaced outer bounds
                    let ticks = Self.yTicks(min: bounds.min, max: bounds.max)
                    for value in ticks {
                        let y = yOf(value)
                        let isBound = value == GlucoseZone.lowThreshold || value == GlucoseZone.optimalUpper
                        var grid = Path()
                        grid.move(to: CGPoint(x: leftPad, y: y))
                        grid.addLine(to: CGPoint(x: size.width - rightPad, y: y))
                        if isBound {
                            context.stroke(
                                grid,
                                with: .color(GlucoseZone.optimal.color.opacity(0.28)),
                                style: StrokeStyle(lineWidth: 0.75, dash: [3, 3])
                            )
                        } else {
                            context.stroke(grid, with: .color(Theme.separator.opacity(0.55)), lineWidth: 0.75)
                        }

                        let label = Text("\(Int(value))")
                            .font(.system(size: 9, weight: .medium, design: .rounded))
                            .monospacedDigit()
                            .foregroundStyle(isBound ? Theme.textSecondary : Theme.textTertiary)
                        context.draw(label, at: CGPoint(x: 13, y: y), anchor: .center)
                    }

                    // Activity & sleep bands
                    for band in snapshot.activities {
                        let x1 = xOf(band.start.timeIntervalSince1970)
                        let x2 = max(x1 + 3, xOf(band.end.timeIntervalSince1970))
                        let fill: Color = band.kind == .sleep ? Color(hex: 0x94A3B8) : Color(hex: 0x3B82F6)
                        let rect = CGRect(x: x1, y: topPad, width: x2 - x1, height: plotH)
                        context.fill(Path(rect), with: .color(fill.opacity(band.kind == .sleep ? 0.12 : 0.18)))

                        var cap = Path()
                        cap.move(to: CGPoint(x: x1, y: topPad))
                        cap.addLine(to: CGPoint(x: x2, y: topPad))
                        context.stroke(cap, with: .color(fill), style: StrokeStyle(lineWidth: 2.5, lineCap: .round))
                    }

                    // Meal vertical dashed lines
                    for meal in snapshot.meals {
                        let x = xOf(meal.at.timeIntervalSince1970)
                        var line = Path()
                        line.move(to: CGPoint(x: x, y: topPad + 2))
                        line.addLine(to: CGPoint(x: x, y: topPad + plotH))
                        context.stroke(line, with: .color(Theme.coral.opacity(0.6)), style: StrokeStyle(lineWidth: 1, dash: [2, 2]))
                    }

                    // Ping vertical dashed lines
                    for ping in snapshot.pings {
                        let x = xOf(ping.at.timeIntervalSince1970)
                        let color = ping.color.swatch
                        var line = Path()
                        line.move(to: CGPoint(x: x, y: topPad + 2))
                        line.addLine(to: CGPoint(x: x, y: topPad + plotH))
                        context.stroke(line, with: .color(color.opacity(0.5)), style: StrokeStyle(lineWidth: 1, dash: [2, 2]))
                    }

                    // Glucose curve with threshold-accurate vertical gradient (blue <70, emerald 70–140, amber 140–180, red >180)
                    let gradient = Self.curveGradient(min: bounds.min, max: bounds.max)
                    let shading = GraphicsContext.Shading.linearGradient(
                        gradient,
                        startPoint: CGPoint(x: 0, y: topPad),
                        endPoint: CGPoint(x: 0, y: topPad + plotH)
                    )

                    if points.count >= 2 {
                        var curve = Path()
                        var prevEpoch: Double?
                        for pt in points {
                            let p = CGPoint(x: xOf(pt.epochSec), y: yOf(pt.mgDl))
                            if let prev = prevEpoch, pt.epochSec - prev <= 20 * 60 {
                                curve.addLine(to: p)
                            } else {
                                curve.move(to: p)
                            }
                            prevEpoch = pt.epochSec
                        }
                        context.stroke(
                            curve,
                            with: shading,
                            style: StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round)
                        )
                    }

                    // Highlight the latest reading with a small crisp dot
                    if let last = points.last {
                        let p = CGPoint(x: xOf(last.epochSec), y: yOf(last.mgDl))
                        let dot = Path(ellipseIn: CGRect(x: p.x - 3, y: p.y - 3, width: 6, height: 6))
                        context.fill(dot, with: .color(GlucoseZone.of(last.mgDl).color))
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
                        cursor.move(to: CGPoint(x: x, y: topPad))
                        cursor.addLine(to: CGPoint(x: x, y: topPad + plotH))
                        context.stroke(cursor, with: .color(Theme.textPrimary.opacity(0.85)), lineWidth: 1.2)
                    }
                }

                // Activity & sleep icons along the top rail
                ForEach(snapshot.activities) { band in
                    let mid = (band.start.timeIntervalSince1970 + band.end.timeIntervalSince1970) / 2
                    let frac = min(1, max(0, (mid - start) / span))
                    Image(systemName: band.symbol)
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(band.kind == .sleep ? Color(hex: 0xCBD5E1) : Color(hex: 0x60A5FA))
                        .position(x: Self.leftPad + CGFloat(frac) * plotW, y: 9)
                }
                .allowsHitTesting(false)
                .accessibilityHidden(true)

                // Ping icons along the bottom rail
                ForEach(snapshot.pings) { ping in
                    let frac = min(1, max(0, (ping.at.timeIntervalSince1970 - start) / span))
                    Image(systemName: ping.icon)
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(ping.color.swatch)
                        .frame(width: 14, height: 14)
                        .background(Theme.background, in: .circle)
                        .position(x: Self.leftPad + CGFloat(frac) * plotW, y: Self.topPad + plotH + 10)
                }
                .allowsHitTesting(false)
                .accessibilityHidden(true)

                // Meal icons along the bottom rail (drawn above pings so primary glucose drivers stay visible)
                ForEach(snapshot.meals) { meal in
                    let frac = min(1, max(0, (meal.at.timeIntervalSince1970 - start) / span))
                    Image(systemName: "fork.knife")
                        .font(.system(size: 9, weight: .bold))
                        .foregroundStyle(Theme.coral)
                        .frame(width: 15, height: 15)
                        .background(Theme.background, in: .circle)
                        .overlay { Circle().strokeBorder(Theme.coral.opacity(0.5), lineWidth: 0.75) }
                        .position(x: Self.leftPad + CGFloat(frac) * plotW, y: Self.topPad + plotH + 10)
                }
                .allowsHitTesting(false)
                .accessibilityHidden(true)

                if interactive, let selection, let selectedX {
                    let cursorX = Self.leftPad + min(plotW, max(0, selectedX))
                    let halfW = tooltipSize.width / 2
                    let preferredX = cursorX + halfW + 8 <= geo.size.width ? cursorX + halfW + 8 : cursorX - halfW - 8
                    let clampedX = min(max(preferredX, halfW), max(geo.size.width - halfW, halfW))
                    let clampedY = max(tooltipSize.height / 2, Self.topPad + tooltipSize.height / 2 + 4)

                    GlucoseChartTooltip(selection: selection, maxWidth: max(140, geo.size.width - 16))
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
                    let x = min(plotW, max(0, tap.location.x - Self.leftPad))
                    if let current = selectedX, abs(current - x) <= 8 {
                        selectedX = nil
                        selection = nil
                    } else {
                        selectedX = x
                        selection = snapshot.selection(atX: Double(x), plotWidth: Double(plotW))
                    }
                },
                isEnabled: interactive
            )
            .onChange(of: snapshot.day) {
                selectedX = nil
                selection = nil
            }
            .onChange(of: snapshot) { _, next in
                if let x = selectedX {
                    selection = next.selection(atX: Double(x), plotWidth: Double(plotW))
                }
            }
        }
        .accessibilityLabel("Blood glucose chart")
        .sensoryFeedback(.selection, trigger: selection) { _, new in new != nil }
    }

    private static func yTicks(min lo: Double, max hi: Double) -> [Double] {
        var ticks: [Double] = [70, 140]
        if hi >= 180 { ticks.append(hi == 180 ? 180 : hi) }
        if hi > 220 { ticks.append(180) }
        if lo <= 50 { ticks.append(lo) }
        if !ticks.contains(100) && (hi - lo) <= 160 { ticks.append(105) }
        return Array(Set(ticks.filter { $0 >= lo && $0 <= hi })).sorted()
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

private struct GlucoseChartTooltip: View {
    let selection: GlucoseChartSelection
    let maxWidth: CGFloat

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 8) {
                Text(selection.date.formatted(date: .omitted, time: .shortened))
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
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
            }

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

            ForEach(selection.activities) { band in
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

            ForEach(selection.pings) { ping in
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
