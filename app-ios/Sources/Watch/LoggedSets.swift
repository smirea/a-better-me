import SwiftUI

/// Under the fold of the set and rest screens: the exercise's sets logged this session, newest at the bottom. Tap a
/// pill or the RIR circle and turn the crown to correct one; the change goes out once the crown rests.
struct LoggedSets: View {
    let workout: WatchWorkout
    let block: Int
    let exercise: Int
    var crownTarget: FocusState<CrownTarget?>.Binding

    var body: some View {
        let rows = WatchModel.shared.logged.rows[ExerciseSlot(block: block, exercise: exercise)] ?? []
        if !rows.isEmpty {
            VStack(alignment: .leading, spacing: 8) {
                Text("LOGGED · \(workout.exercise(workout.blocks[block].exercises[exercise].exerciseID).name.uppercased())")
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
        // The phone corrected it, or this row's own edit came back. A row being edited takes only the fields it hasn't
        // changed, so the edit it sends doesn't put back the phone's older values.
        .onChange(of: row.values) { old, logged in
            guard crownTarget.wrappedValue == .logged(row.id) else { return values = logged }
            for field in row.editable where MetricScale.value(of: field, in: values) == MetricScale.value(of: field, in: old) {
                MetricScale.set(MetricScale.value(of: field, in: logged), of: field, in: &values)
            }
        }
        .task(id: values) {
            try? await Task.sleep(for: .seconds(0.8))
            guard !Task.isCancelled else { return }
            save()
        }
        // A rest that ends, or a set logged, swaps the screen before the crown rests.
        .onDisappear { save() }
    }

    private func save() {
        guard values != row.values, workout.blocks.log(at: path) != nil else { return }
        WatchModel.shared.act(.edit(rowID: row.id, values: values))
    }

    private func badge(_ item: BlockExercise) -> some View {
        let set = item.sets[path.set]
        let text = path.sub != nil ? (set.type.badge ?? "·") : set.type.badge ?? "\(item.sets.number(at: path.set))"
        return Text(text)
            .font(AppFont.headline(10))
            .frame(width: 18, height: 18)
            .background(Theme.accent, in: Circle())
            .accessibilityLabel(set.type.isWorking ? "Set \(item.sets.number(at: path.set))" : set.type.title)
    }
}

struct ExerciseSlot: Hashable {
    var block: Int
    var exercise: Int
}

/// The workout's logged rows by exercise, in order, and the latest one, which is the exercise a rest follows.
struct LoggedRows: Equatable {
    var rows: [ExerciseSlot: [RowPath]] = [:]
    var last: RowPath?

    init() {}

    init(_ workout: WatchWorkout?) {
        guard let blocks = workout?.blocks else { return }
        var latest: Date?
        for path in blocks.allRows {
            guard let log = blocks.log(at: path) else { continue }
            rows[ExerciseSlot(block: path.block, exercise: path.exercise), default: []].append(path)
            if latest.map({ log.completedAt > $0 }) ?? true {
                latest = log.completedAt
                last = path
            }
        }
    }
}
