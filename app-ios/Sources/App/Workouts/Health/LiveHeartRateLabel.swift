import SwiftUI

/// The live workout's heart rate, or nothing while no sensor reports one. Its own view, so a new reading redraws only it.
struct LiveHeartRateLabel: View {
    var body: some View {
        if let bpm = WorkoutHealth.shared.heartRate {
            HStack(spacing: 4) {
                Image(systemName: "heart.fill").font(.footnote).foregroundStyle(Theme.destructive).symbolEffect(.pulse)
                Text(bpm.wholeText).font(AppFont.number(17)).fixedSize()
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Heart Rate")
            .accessibilityValue("\(bpm.wholeText) beats per minute")
        }
    }
}
