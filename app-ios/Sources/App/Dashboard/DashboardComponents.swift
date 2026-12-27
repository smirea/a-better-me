import Charts
import Feedback
import SwiftUI

/// Chart series colors with no other meaning in the app.
extension Theme {
    static let weightTrend = Color(hex: 0xA99BF0)
    static let scaleOnTrend = Color(hex: 0x6E5BB8)
    static let exercise = Color(hex: 0x8EC9E8)
    static let goalTowards = Color(hex: 0x1F5A3A)
}

/// Names a chart's series. One series needs no legend, so it draws nothing below two.
struct ChartLegend: View {
    struct Item {
        var title: String
        var symbol: String
        var color: Color
    }

    let items: [Item]

    var body: some View {
        if items.count > 1 {
            HStack(spacing: 16) {
                ForEach(items, id: \.title) { item in
                    Label { Text(item.title) } icon: { Image(systemName: item.symbol).foregroundStyle(item.color) }
                }
            }
            .font(AppFont.chip)
            .foregroundStyle(Theme.textSecondary)
            .frame(maxWidth: .infinity, alignment: .leading)
            .feedback(self)
        }
    }
}

extension View {
    func themedYAxis(goal: Double? = nil) -> some View {
        modifier(ThemedYAxis(goal: goal))
    }
}

private struct ThemedYAxis: ViewModifier {
    let goal: Double?
    @ScaledMetric(relativeTo: .caption2) private var labelHeight = 20.0
    @State private var clearance = 0.0

    func body(content: Content) -> some View {
        content.chartYAxis {
            AxisMarks(position: .trailing) { tick in
                if let value = tick.as(Double.self), goal.map({ abs(value - $0) > clearance }) ?? true {
                    AxisGridLine(stroke: StrokeStyle(lineWidth: 0.5, dash: [3, 3])).foregroundStyle(Theme.separator)
                    AxisValueLabel().foregroundStyle(Theme.textSecondary)
                }
            }
            if let goal {
                AxisMarks(position: .trailing, values: [goal]) {
                    AxisValueLabel(goal.dashboardText, collisionResolution: .disabled, horizontalSpacing: 8)
                        .foregroundStyle(Theme.textPrimary)
                }
            }
        }
        .chartBackground { proxy in
            if goal != nil, let top = proxy.value(atY: 0, as: Double.self),
               let next = proxy.value(atY: labelHeight, as: Double.self) {
                Color.clear.onChange(of: abs(top - next), initial: true) { _, span in clearance = span }
            }
        }
    }
}

extension View {
    /// A linked chart can have samples on different days for each series.
    func dashboardScrubbing(_ series: [(String, Color, [DatedValue])], centered: Bool = false, format: @escaping (Double) -> String) -> some View {
        let dates = Set(series.flatMap { $0.2.map(\.date) }).sorted()
        let positions = centered ? dates.map { $0.addingTimeInterval(12 * 3600) } : dates
        return chartScrubbing(positions, linked: true) { index in
            let date = dates[index]
            let lines = series.compactMap { label, color, points -> ChartCallout.Line? in
                guard let point = points.first(where: { $0.date == date }) else { return nil }
                return .init(label: label, value: format(point.value), color: color)
            }
            return ChartCallout(title: date.formatted(.dateTime.month().day()), lines: lines)
        }
    }
}
