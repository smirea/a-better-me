import SwiftUI

/// Under the fold of the set and rest screens: the exercise's sets logged this session, newest at the bottom. Tap a
/// pill or the RIR circle and turn the crown to correct one; the change goes out once the crown rests.
struct LoggedSets: View {
    let workout: WatchWorkout
    let block: Int
    let exercise: Int
    var crownTarget: FocusState<CrownTarget?>.Binding

    var body: some View {
        let blocks = workout.blocks
        let rows = blocks.rows(block: block, exercise: exercise).filter { blocks.log(at: $0) != nil }
        if !rows.isEmpty {
            VStack(alignment: .leading, spacing: 8) {
                Text("LOGGED · \(workout.exercise(blocks[block].exercises[exercise].exerciseID).name.uppercased())")
                    .font(AppFont.headline(10))
                    .foregroundStyle(Theme.textSecondary)
                    .lineLimit(1)
                ForEach(rows, id: \.self) { path in
                    LoggedSetRow(workout: workout, path: path, crownTarget: crownTarget)
                }
            }
            // Clear of the page dots, so the list starts under the fold.
            .padding(.top, 30)
            .padding(.bottom, 8)
        }
    }
}

private struct LoggedSetRow: View {
    let workout: WatchWorkout
    let path: RowPath
    var crownTarget: FocusState<CrownTarget?>.Binding

    @State private var values: LiveValues
    @State private var focus = LiveField.weight

    init(workout: WatchWorkout, path: RowPath, crownTarget: FocusState<CrownTarget?>.Binding) {
        self.workout = workout
        self.path = path
        self.crownTarget = crownTarget
        _values = State(initialValue: workout.set(at: path).values)
    }

    private var row: LiveSet { workout.set(at: path) }

    var body: some View {
        let item = workout.blocks[path.block].exercises[path.exercise]
        HStack(spacing: 6) {
            badge(item)
            EditablePills(
                set: row, values: $values, focus: $focus, unit: workout.unit,
                loadableKg: workout.exercise(item.exerciseID).loadableWeightsKg, target: .logged(row.id), crownTarget: crownTarget,
                height: 34
            )
        }
        // The phone corrected it, or this row's own edit came back; only an idle row takes it.
        .onChange(of: row.values) { _, logged in
            if crownTarget.wrappedValue != .logged(row.id) { values = logged }
        }
        .task(id: values) {
            guard values != row.values else { return }
            try? await Task.sleep(for: .seconds(0.8))
            guard !Task.isCancelled, values != row.values else { return }
            WatchModel.shared.act(.edit(rowID: row.id, values: values))
        }
    }

    private func badge(_ item: BlockExercise) -> some View {
        let set = item.sets[path.set]
        let text = path.sub != nil ? (set.type.badge ?? "·") : set.type.badge ?? "\(item.sets.number(at: path.set))"
        return Text(text)
            .font(AppFont.headline(10))
            .frame(width: 18, height: 18)
            .background(Theme.accent, in: Circle())
            .accessibilityLabel("Set \(item.sets.number(at: path.set))")
    }
}

extension WatchWorkout {
    /// Where the latest logged set is, the exercise a rest follows.
    var lastLogged: RowPath? {
        blocks.allRows
            .compactMap { path in blocks.log(at: path).map { (path, $0.completedAt) } }
            .max { $0.1 < $1.1 }?.0
    }
}
