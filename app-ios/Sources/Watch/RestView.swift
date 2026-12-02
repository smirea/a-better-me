import SwiftUI

/// Rest: the next exercise's rep looping, the set that follows as the set screen shows it, and −15 s, skip, and +15 s.
/// The countdown sits in the top corner (`MainPage`). Below the fold, the sets just logged edit as on the set screen.
struct RestView: View {
    let workout: WatchWorkout

    @FocusState private var crownTarget: CrownTarget?

    var body: some View {
        let next = workout.currentRow.map { workout.set(at: $0) }
        let done = WatchModel.shared.logged.last
        ScrollView {
            VStack(spacing: 0) {
                VStack(spacing: SetMetrics.spacing) {
                    if let exerciseID = next?.catalogID ?? done.map({ workout.blocks[$0.block].exercises[$0.exercise].exerciseID }) {
                        MotionLoop(exerciseID: exerciseID)
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                    } else {
                        Spacer(minLength: 0)
                    }
                    if let next { upNext(next) }
                    buttons
                }
                .pageHeight()
                if let done { LoggedSets(workout: workout, block: done.block, exercise: done.exercise, crownTarget: $crownTarget) }
            }
        }
        .scrollIndicators(.hidden)
    }

    private var buttons: some View {
        HStack(spacing: 6) {
            GlassButton(label: "Rest 15 seconds less", action: { adjust(-15) }) { adjustLabel("minus") }
            GlassButton(label: "Skip rest", tint: Theme.lavender, action: { WatchModel.shared.act(.skipRest) }) {
                Image(systemName: "forward.end.fill").font(.system(size: 15, weight: .bold))
            }
            GlassButton(label: "Rest 15 seconds more", action: { adjust(15) }) { adjustLabel("plus") }
        }
    }

    private func adjust(_ seconds: Int) {
        WatchModel.shared.act(.adjustRest(seconds: seconds))
    }

    private func adjustLabel(_ icon: String) -> some View {
        HStack(spacing: 1) {
            Image(systemName: icon).font(.system(size: 10, weight: .bold))
            Text("15").font(AppFont.headline(14))
        }
    }

    /// The set that follows, read-only: its name, the same pills and RIR circle as the set screen, and its plates.
    private func upNext(_ set: LiveSet) -> some View {
        VStack(spacing: 4) {
            Text("NEXT · \(set.exerciseName.uppercased())")
                .font(AppFont.headline(10))
                .foregroundStyle(Theme.lavender)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
            SetPills(set: set, values: set.values, unit: workout.unit, height: 32)
            if let plan = set.platePlan(unit: workout.unit), let plates = set.plates {
                PlatesRow(plan: plan, plates: plates, unit: workout.unit, size: 12, togglesBase: false)
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityLabel("Up next \(set.exerciseName)")
    }
}
