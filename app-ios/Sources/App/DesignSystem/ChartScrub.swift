import Charts
import SwiftUI
import UIKit

struct ChartCallout {
    struct Line {
        var label: String?
        var value: String
        var color: Color
    }

    var title: String
    var lines: [Line]
}

enum ChartCalloutPlacement {
    /// Over whatever sits above the plot, as Apple Health does.
    case above
    /// Inside the plot, beside the rule, for a chart in a container that clips what is above it, such as a pager page.
    case beside
}

extension View {
    /// Pass x values in plotted order, centered on each bar. Linked previews leave taps to navigation.
    /// Only the overlay reads the selection so scrubbing doesn't rebuild the marks.
    func chartScrubbing<X: Plottable & Equatable>(
        _ xs: [X], scrolls: Bool = false, linked: Bool = false, placement: ChartCalloutPlacement = .above, callout: @escaping (Int) -> ChartCallout
    ) -> some View {
        modifier(ChartScrubbing(xs: xs, scrolls: scrolls, linked: linked, placement: placement, callout: callout))
    }
}

@Observable
private final class ScrubSelection {
    var index: Int?
    var dragX: CGFloat?
}

/// A quick swipe still scrolls history. Once the hold begins it owns the drag until release.
private struct ChartHold: UIGestureRecognizerRepresentable {
    let selection: ScrubSelection

    func makeUIGestureRecognizer(context: Context) -> UILongPressGestureRecognizer {
        let hold = UILongPressGestureRecognizer()
        hold.minimumPressDuration = 0.2
        return hold
    }

    func handleUIGestureRecognizerAction(_ hold: UILongPressGestureRecognizer, context: Context) {
        selection.dragX = hold.state == .began || hold.state == .changed ? context.converter.localLocation.x : nil
    }
}

private struct ChartScrubbing<X: Plottable & Equatable>: ViewModifier {
    let xs: [X]
    let scrolls: Bool
    let linked: Bool
    let placement: ChartCalloutPlacement
    let callout: (Int) -> ChartCallout

    @State private var selection = ScrubSelection()

    func body(content: Content) -> some View {
        let chart = Group {
            if linked {
                content
            } else {
                content.chartGesture { proxy in
                    SpatialTapGesture().onEnded { tap in
                        let index = Self.nearest(proxy, x: tap.location.x, xs: xs)
                        selection.index = index == selection.index ? nil : index
                    }
                }
            }
        }
        .chartOverlay { proxy in
            ChartScrubOverlay(proxy: proxy, xs: xs, placement: placement, selection: selection, callout: callout)
        }
        .onChange(of: xs) { selection.index = nil }
        .onDisappear { selection.index = nil }

        if scrolls {
            chart.gesture(ChartHold(selection: selection))
        } else {
            chart.gesture(HorizontalPan(changed: { _, point in selection.dragX = point.x }, ended: { _, _ in selection.dragX = nil }))
        }
    }

    static func nearest(_ proxy: ChartProxy, x: CGFloat, xs: [X]) -> Int? {
        guard !xs.isEmpty else { return nil }
        func position(_ index: Int) -> CGFloat { proxy.position(forX: xs[index]) ?? 0 }
        var low = 0
        var high = xs.count - 1
        while low < high {
            let middle = (low + high) / 2
            if position(middle) < x { low = middle + 1 } else { high = middle }
        }
        if low > 0, abs(position(low - 1) - x) < abs(position(low) - x) { return low - 1 }
        return low
    }
}

private struct ChartScrubOverlay<X: Plottable & Equatable>: View {
    let proxy: ChartProxy
    let xs: [X]
    let placement: ChartCalloutPlacement
    let selection: ScrubSelection
    let callout: (Int) -> ChartCallout

    @State private var calloutSize = CGSize.zero

    var body: some View {
        GeometryReader { geometry in
            let plot = proxy.plotFrame.map { geometry[$0] } ?? .zero
            Color.clear
                .overlay(alignment: .topLeading) {
                    if let selected = selection.index, selected < xs.count, let x = proxy.position(forX: xs[selected]) {
                        marker(callout(selected), x: plot.minX + x, plot: plot, width: geometry.size.width)
                        OutsideTouch { selection.index = nil }
                    }
                }
                .onChange(of: selection.dragX) { _, x in
                    guard let x else { return }
                    selection.index = ChartScrubbing.nearest(proxy, x: x - plot.minX, xs: xs)
                }
                // A scrollable chart's plot frame spans all its content, so it moves only when the chart scrolls.
                .onChange(of: plot.minX) { selection.index = nil }
        }
        .allowsHitTesting(false)
        .sensoryFeedback(.selection, trigger: selection.index) { _, new in new != nil }
    }

    private func marker(_ callout: ChartCallout, x: CGFloat, plot: CGRect, width: CGFloat) -> some View {
        let half = calloutSize.width / 2
        let center: CGPoint = switch placement {
        case .above: CGPoint(x: min(max(x, half), max(width - half, half)), y: plot.minY - calloutSize.height / 2 - 4)
        case .beside: CGPoint(x: x + half + 6 <= width - half ? x + half + 6 : x - half - 6, y: plot.minY + calloutSize.height / 2)
        }
        return ZStack(alignment: .topLeading) {
            Rectangle()
                .fill(Theme.textSecondary)
                .frame(width: 1, height: plot.height)
                .position(x: x, y: plot.midY)
            ChartCalloutView(callout: callout)
                .onGeometryChange(for: CGSize.self) { $0.size } action: { calloutSize = $0 }
                .opacity(calloutSize == .zero ? 0 : 1)
                .position(center)
        }
    }
}

private struct ChartCalloutView: View {
    let callout: ChartCallout

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(callout.title).font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary)
            ForEach(Array(callout.lines.enumerated()), id: \.offset) { _, line in
                HStack(spacing: 5) {
                    Circle().fill(line.color).frame(width: 7, height: 7)
                    if let label = line.label {
                        Text(label).font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary)
                    }
                    Text(line.value).font(AppFont.headline(14)).monospacedDigit()
                }
            }
        }
        .fixedSize()
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .background(Theme.surfaceRaised, in: .rect(cornerRadius: Theme.smallCornerRadius))
        .accessibilityElement(children: .combine)
    }
}

/// Dismiss on touch-down so starting a scrub on another chart clears this one too.
/// Reject every touch after observing it so navigation and scrolling keep their gestures.
struct OutsideTouch: UIViewRepresentable {
    let action: () -> Void

    func makeUIView(context: Context) -> Catcher {
        let view = Catcher()
        view.isUserInteractionEnabled = false
        return view
    }

    func updateUIView(_ view: Catcher, context: Context) { view.action = action }

    static func dismantleUIView(_ view: Catcher, coordinator: ()) { view.detach() }

    final class Catcher: UIView, UIGestureRecognizerDelegate {
        var action: () -> Void = {}
        private lazy var tap: UITapGestureRecognizer = {
            let tap = UITapGestureRecognizer()
            tap.delegate = self
            return tap
        }()

        override func didMoveToWindow() {
            super.didMoveToWindow()
            detach()
            window?.addGestureRecognizer(tap)
        }

        func detach() { tap.view?.removeGestureRecognizer(tap) }

        func gestureRecognizer(_ recognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
            if !bounds.contains(touch.location(in: self)) { action() }
            return false
        }
    }
}

extension View {
    /// Compact charts keep taps for the surrounding card or day button.
    func scrubColumns(_ count: Int, slots: Int? = nil, value: @escaping (Int) -> String) -> some View {
        overlay {
            ColumnScrubber(count: count, slots: slots ?? count, value: value)
        }
    }
}

private struct ColumnScrubber: View {
    let count: Int
    let slots: Int
    let value: (Int) -> String
    @State private var index: Int?

    var body: some View {
        GeometryReader { geo in
            let width = geo.size.width / CGFloat(max(1, slots, count))
            let offset = max(0, slots - count)
            Color.clear.contentShape(.rect)
                .onDisappear { index = nil }
                .gesture(HorizontalPan(changed: { _, point in
                    guard width > 0, count > 0 else { return }
                    index = min(count - 1, max(0, Int(point.x / width) - offset))
                }))
                .overlay(alignment: .top) {
                    if let index, index < count {
                        Rectangle().fill(Theme.textSecondary).frame(width: 1)
                            .position(x: (CGFloat(index + offset) + 0.5) * width, y: geo.size.height / 2)
                        OutsideTouch { self.index = nil }
                    }
                }
                .overlay(alignment: .top) {
                    if let index, index < count {
                        Text(value(index)).font(AppFont.headline(13)).monospacedDigit()
                            .padding(6)
                            .background(Theme.surfaceRaised, in: .rect(cornerRadius: Theme.smallCornerRadius))
                            .alignmentGuide(.top) { $0.height + 3 }
                            .allowsHitTesting(false)
                    }
                }
        }
    }
}
