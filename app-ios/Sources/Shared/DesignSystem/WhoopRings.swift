import SwiftUI

/// WHOOP's own colors, so a score reads the same here as in its app.
enum WhoopColor {
    static let sleep = Color(hex: 0x86A0BB)
    static let strain = Color(hex: 0x4090E0)
    static let track = Color.white.opacity(0.14)

    /// Green from 67, yellow from 34, red below.
    static func recovery(_ score: Int) -> Color {
        switch score {
        case 67...: Color(hex: 0x6EE74A)
        case 34...: Color(hex: 0xFADF4B)
        default: Color(hex: 0xF0524A)
        }
    }
}

enum WhoopScore: String, CaseIterable {
    case sleep = "Sleep", recovery = "Recovery", strain = "Strain"
}

/// Sleep, recovery, and strain side by side, as WHOOP's home screen and widget open with them.
struct WhoopRingsRow: View {
    let whoop: WhoopSnapshot

    var body: some View {
        HStack(spacing: 16) {
            ForEach(WhoopScore.allCases, id: \.self) { WhoopScoreRing(score: $0, whoop: whoop) }
        }
    }
}

/// One of WHOOP's three scores as a ring over its name.
struct WhoopScoreRing: View {
    let score: WhoopScore
    let whoop: WhoopSnapshot
    /// Caps the ring where the row's height doesn't.
    var size: CGFloat = .infinity

    var body: some View {
        VStack(spacing: 6) {
            Group {
                switch score {
                case .sleep: percent(whoop.sleepScore, WhoopColor.sleep)
                case .recovery: percent(whoop.recoveryScore, WhoopColor.recovery(whoop.recoveryScore ?? 0))
                case .strain: WhoopStrainRing(whoop: whoop, lineWidth: 6) { value(whoop.strainText) }
                }
            }
            .aspectRatio(1, contentMode: .fit)
            .frame(maxWidth: size, maxHeight: size)
            Text(score.rawValue)
                .font(AppFont.medium(13))
                .foregroundStyle(Theme.textSecondary)
                .lineLimit(1)
        }
        .frame(maxWidth: .infinity)
        .accessibilityElement(children: .combine)
    }

    private func percent(_ percent: Int?, _ color: Color) -> some View {
        ProgressRing(fraction: Double(percent ?? 0) / 100, color: percent == nil ? .clear : color, track: WhoopColor.track, lineWidth: 6) {
            value(percent.map(String.init), unit: "%")
        }
    }

    private func value(_ text: String?, unit: String = "") -> some View {
        WhoopValue(text: text, unit: unit, size: 24).foregroundStyle(Theme.textPrimary)
    }
}

/// Strain out of 21, with the day's target range on the track.
struct WhoopStrainRing<Label: View>: View {
    let whoop: WhoopSnapshot
    let lineWidth: CGFloat
    @ViewBuilder var label: Label

    var body: some View {
        ProgressRing(
            fraction: min((whoop.strain ?? 0) / WhoopSnapshot.maxStrain, 1), color: whoop.strain == nil ? .clear : WhoopColor.strain,
            track: WhoopColor.track, lineWidth: lineWidth, target: target
        ) { label }
    }

    private var target: ProgressRing<Label>.Target? {
        guard let low = whoop.strainTargetLow, let high = whoop.strainTargetHigh, let mark = whoop.strainTarget, low <= high else { return nil }
        return .init(range: low / WhoopSnapshot.maxStrain...high / WhoopSnapshot.maxStrain, mark: mark / WhoopSnapshot.maxStrain)
    }
}

/// A score with its unit smaller, or a dash while WHOOP has none.
struct WhoopValue: View {
    let text: String?
    var unit = ""
    let size: CGFloat

    var body: some View {
        if let text {
            Text("\(Text(text).font(AppFont.number(size)))\(Text(unit).font(AppFont.number(size * 0.6)))")
                .lineLimit(1)
                .minimumScaleFactor(0.5)
        } else {
            Text("--").font(AppFont.number(size)).foregroundStyle(Theme.textTertiary)
        }
    }
}

/// The strap's charge. A row reads it as one line; the small widget's corner stacks it.
struct WhoopBatteryLabel: View {
    let battery: WhoopBattery
    var stacked = false

    var body: some View {
        let layout = stacked ? AnyLayout(VStackLayout(alignment: .trailing, spacing: 1)) : AnyLayout(HStackLayout(spacing: 4))
        layout {
            if stacked { icon }
            Text("\(battery.percent)%").font(AppFont.headline(13)).monospacedDigit()
            if !stacked { icon }
        }
        .foregroundStyle(battery.percent <= 20 ? Theme.destructive : Theme.textPrimary)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Strap battery \(battery.percent)%")
    }

    private var icon: some View {
        Image(systemName: symbol).font(.system(size: 15))
    }

    private var symbol: String {
        switch battery.percent {
        case 88...: "battery.100percent"
        case 63...: "battery.75percent"
        case 38...: "battery.50percent"
        case 13...: "battery.25percent"
        default: "battery.0percent"
        }
    }
}

extension WhoopSnapshot {
    var strainText: String? { strain.map { $0.formatted(.number.precision(.fractionLength(1))) } }
}
