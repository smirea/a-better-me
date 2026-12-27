import SwiftUI
import WidgetKit

/// A day's goal as a ring: a faint track, the share of the goal reached, and a label inside. A target lightens its
/// range, over the progress too so passing it shows, with a tick at the exact aim.
struct ProgressRing<Label: View>: View {
    struct Target {
        let range: ClosedRange<Double>
        let mark: Double
    }

    let fraction: Double
    let color: Color
    let track: Color
    var lineWidth: CGFloat = 8
    var target: Target?
    @ViewBuilder var label: Label

    var body: some View {
        ZStack {
            Circle().stroke(track, lineWidth: lineWidth)
            Circle()
                .trim(from: 0, to: fraction)
                .stroke(color, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .widgetAccentable()
            if let target {
                arc(target.range.lowerBound, target.range.upperBound, .white.opacity(0.28))
                arc(target.mark - 0.006, target.mark + 0.006, .white)
            }
            label.padding(lineWidth)
        }
        .padding(lineWidth / 2)
    }

    private func arc(_ from: Double, _ to: Double, _ color: Color) -> some View {
        Circle()
            .trim(from: max(from, 0), to: min(to, 1))
            .stroke(color, lineWidth: lineWidth)
            .rotationEffect(.degrees(-90))
    }
}
