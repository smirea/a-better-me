import SwiftUI

/// The RIR circle every surface draws: the corner of a reps cell, the RIR picker, the Live Activity, and the watch.
/// Unknown reads "?" in gray.
struct RIRBadge: View {
    let rir: Int?
    var size: CGFloat = 18

    var body: some View {
        Text(rir.map(RIR.text) ?? "?")
            .font(AppFont.headline(size * 11 / 18))
            // White on the amber circle reads at about 2:1.
            .foregroundStyle(Theme.rir(rir) == Theme.amber ? Color.black : Theme.textPrimary)
            .frame(minWidth: size, minHeight: size)
            .background(Theme.rir(rir), in: Circle())
            .accessibilityLabel(rir.map { "\(RIR.text($0)) RIR" } ?? "RIR unknown")
    }
}
