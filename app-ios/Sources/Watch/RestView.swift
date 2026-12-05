import SwiftUI

/// Rest: the set that follows as the set screen shows it, editable the same way, and −15 s, skip, and +15 s. The
/// countdown sits in the top corner (`MainPage`). Below the fold, the next exercise's rep loops full width, then the
/// sets just logged edit as on the set screen.
struct RestView: View {
    let workout: WatchWorkout

    @FocusState private var crownTarget: CrownTarget?

    var body: some View {
        let next = workout.currentRow.map { workout.set(at: $0) }
        let done = WatchModel.shared.logged.last
        ScrollView {
            VStack(spacing: 0) {
                VStack(spacing: SetMetrics.spacing) {
                    if let next { upNext(next) }
                    Spacer(minLength: 4)
                    buttons
                }
                .pageHeight()
                if let exerciseID = next?.catalogID ?? done.map({ workout.blocks[$0.block].exercises[$0.exercise].exerciseID }) {
                    RepUnderFold(exerciseID: exerciseID)
                }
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

    private func upNext(_ set: LiveSet) -> some View {
        UpNext(workout: workout, set: set, crownTarget: $crownTarget)
            // A new row means fresh values; the next set's own edits come back on the same row.
            .id(set.id)
    }
}

/// The set that follows, as the set screen shows it: its name, the same pills and RIR circle, and its plates. Tap a pill
/// or the circle and turn the crown to change what the set will log; the change goes out once the crown rests, as a
/// draft the set screen and the phone's set table both open with.
private struct UpNext: View {
    let workout: WatchWorkout
    let set: LiveSet
    var crownTarget: FocusState<CrownTarget?>.Binding

    @State private var values: LiveValues
    @State private var focus: LiveField

    init(workout: WatchWorkout, set: LiveSet, crownTarget: FocusState<CrownTarget?>.Binding) {
        self.workout = workout
        self.set = set
        self.crownTarget = crownTarget
        _values = State(initialValue: set.values)
        _focus = State(initialValue: set.editable.first ?? .reps)
    }

    var body: some View {
        VStack(spacing: SetMetrics.spacing) {
            VStack(spacing: 2) {
                Text("UP NEXT")
                    .font(AppFont.headline(10))
                    .foregroundStyle(Theme.lavender)
                Text(set.exerciseName)
                    .font(AppFont.headline(15))
                    .multilineTextAlignment(.center)
                    .lineLimit(SetMetrics.isCompact ? 1 : 2)
                    .minimumScaleFactor(SetMetrics.isCompact ? 0.7 : 0.8)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .accessibilityElement(children: .combine)
            .accessibilityLabel("Up next \(set.exerciseName)")
            EditablePills(
                set: set, values: $values, focus: $focus, unit: workout.unit,
                loadableKg: workout.exercise(set.catalogID).loadableWeightsKg, target: .upNext, crownTarget: crownTarget
            )
            if let plan = set.platePlan(values: values, unit: workout.unit), let plates = set.plates {
                PlatesRow(plan: plan, plates: plates, unit: workout.unit, togglesBase: false)
            }
        }
        // The phone's copy, which arrives after each log and whenever it types into the row: only the fields not
        // changed here follow it, so an edit waiting to go out isn't overwritten.
        .onChange(of: set.values) { old, typed in
            for field in set.editable where MetricScale.value(of: field, in: values) == MetricScale.value(of: field, in: old) {
                MetricScale.set(MetricScale.value(of: field, in: typed), of: field, in: &values)
            }
        }
        .task(id: values) {
            try? await Task.sleep(for: .seconds(0.8))
            guard !Task.isCancelled else { return }
            save()
        }
        // A rest that ends swaps the screen before the crown rests.
        .onDisappear { save() }
    }

    private func save() {
        guard values != set.values else { return }
        WatchModel.shared.act(.draft(rowID: set.id, values: values))
    }
}
