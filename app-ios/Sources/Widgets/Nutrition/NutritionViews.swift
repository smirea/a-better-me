import SwiftUI
import WidgetKit

/// A day's goal as a ring: a faint track, the share of the goal reached, and a label inside.
struct ProgressRing<Label: View>: View {
    let fraction: Double
    let color: Color
    let track: Color
    var lineWidth: CGFloat = 8
    @ViewBuilder var label: Label

    var body: some View {
        ZStack {
            Circle().stroke(track, lineWidth: lineWidth)
            Circle()
                .trim(from: 0, to: fraction)
                .stroke(color, style: StrokeStyle(lineWidth: lineWidth, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .widgetAccentable()
            label.padding(lineWidth)
        }
        .padding(lineWidth / 2)
    }
}

extension ProgressRing {
    /// A nutrient's day, in its tint.
    init(progress: NutrientProgress, lineWidth: CGFloat = 8, @ViewBuilder label: () -> Label) {
        let color = progress.nutrient.tint.color
        self.init(fraction: progress.fraction, color: color, track: color.opacity(0.22), lineWidth: lineWidth, label: label)
    }
}

/// A nutrient's day as a thin bar under its name and totals.
struct NutrientBarRow: View {
    let progress: NutrientProgress

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(alignment: .firstTextBaseline) {
                Text(progress.nutrient.name)
                    .font(AppFont.medium(13))
                    .foregroundStyle(Theme.textPrimary)
                    .lineLimit(1)
                Spacer(minLength: 4)
                Text(progress.remainingLabel)
                    .font(AppFont.caption(12))
                    .foregroundStyle(progress.isOver ? Theme.destructive : Theme.textSecondary)
                    .monospacedDigit()
                    .lineLimit(1)
            }
            Gauge(value: progress.fraction) { EmptyView() }
                .gaugeStyle(.accessoryLinearCapacity)
                .tint(progress.nutrient.tint.color)
                .widgetAccentable()
        }
    }
}

/// What a widget shows when it has nothing to draw.
struct WidgetNotice: View {
    let symbol: String
    let message: String

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Image(systemName: symbol).foregroundStyle(Theme.accent)
            Text(message)
                .font(AppFont.caption(13))
                .foregroundStyle(Theme.textSecondary)
                .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

extension WidgetNotice {
    /// A nutrition widget with no day to draw.
    init(state: NutritionEntry.State) {
        let message = switch state {
        case .stale: "Open A Better Me to refresh today's targets."
        case .empty, .ready: "Open A Better Me to start tracking."
        }
        self.init(symbol: "fork.knife", message: message)
    }
}

extension View {
    func widgetChrome(opening action: QuickAction) -> some View {
        foregroundStyle(Theme.textPrimary)
            .containerBackground(Theme.background, for: .widget)
            .widgetURL(action.url)
    }
}

/// "P" for Protein: a summary column's letters, as the app's rows write them, else the name's first letter.
extension NutrientProgress {
    var initial: String { NutritionSnapshot.columnLetters(nutrient.id) ?? String(nutrient.name.prefix(1)) }
}
