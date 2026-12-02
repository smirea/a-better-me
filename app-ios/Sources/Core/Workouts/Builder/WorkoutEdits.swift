import Foundation

enum Neighbor {
    case previous, next
}

/// What `removeCapturingUndo(_:)` took out, so Undo reinserts only the removed exercise without reverting
/// intervening reorders or edits.
struct RemovedExercise: Equatable {
    var item: BlockExercise
    var blockID: WorkoutBlock.ID
    var blockIndex: Int
    var itemIndex: Int
    var wasOnlyInBlock: Bool
}

/// What `removeBlockCapturingUndo(_:)` took out, so Undo reinserts only the removed block without reverting
/// intervening reorders or edits.
struct RemovedBlock: Equatable {
    var block: WorkoutBlock
    var index: Int
}

/// Every structural edit the builder's menus make to a workout. Rows find their exercise by ID, because a reorder can
/// land between opening a menu and choosing an item.
extension [WorkoutBlock] {
    var exerciseCount: Int { reduce(0) { $0 + $1.exercises.count } }

    mutating func add(_ pick: ExercisePick) {
        let items = pick.exerciseIDs.map(BlockExercise.init(adding:))
        if pick.asSuperset, items.count > 1 {
            append(WorkoutBlock(exercises: items))
        } else {
            append(contentsOf: items.map { WorkoutBlock(exercises: [$0]) })
        }
    }

    mutating func add(_ exerciseIDs: [ExerciseID], toBlock blockID: WorkoutBlock.ID) {
        guard let index = firstIndex(where: { $0.id == blockID }) else { return }
        self[index].exercises += exerciseIDs.map(BlockExercise.init(adding:))
    }

    /// Keeps the sets and targets, as MF's Swap does: only the movement changes.
    mutating func swap(_ id: BlockExercise.ID, to exerciseID: ExerciseID) {
        guard let at = locate(id) else { return }
        self[at.block].exercises[at.item].exerciseID = exerciseID
    }

    mutating func remove(_ id: BlockExercise.ID) {
        _ = removeCapturingUndo(id)
    }

    mutating func removeCapturingUndo(_ id: BlockExercise.ID) -> RemovedExercise? {
        guard let at = locate(id) else { return nil }
        let blockID = self[at.block].id
        let item = self[at.block].exercises.remove(at: at.item)
        let wasOnly = self[at.block].exercises.isEmpty
        if wasOnly { remove(at: at.block) }
        return RemovedExercise(item: item, blockID: blockID, blockIndex: at.block, itemIndex: at.item, wasOnlyInBlock: wasOnly)
    }

    mutating func restore(_ removed: RemovedExercise) {
        guard locate(removed.item.id) == nil else { return }
        if !removed.wasOnlyInBlock, let index = firstIndex(where: { $0.id == removed.blockID }) {
            let at = Swift.min(removed.itemIndex, self[index].exercises.count)
            self[index].exercises.insert(removed.item, at: at)
        } else {
            let at = Swift.min(removed.blockIndex, count)
            insert(WorkoutBlock(id: removed.blockID, exercises: [removed.item]), at: at)
        }
    }

    /// The copy lands right after the original: inside its superset, or as its own block when it stands alone. A
    /// program exercise's copy keeps its week targets.
    mutating func duplicate(_ id: BlockExercise.ID) {
        guard let at = locate(id) else { return }
        let original = self[at.block].exercises[at.item]
        let copy = original.copyingCycleTargets()
        if self[at.block].isSuperset {
            self[at.block].exercises.insert(copy, at: at.item + 1)
        } else {
            insert(WorkoutBlock(exercises: [copy]), at: at.block + 1)
        }
    }

    func canSuperset(_ id: BlockExercise.ID, with neighbor: Neighbor) -> Bool {
        guard let at = locate(id), !self[at.block].isSuperset else { return false }
        return indices.contains(neighbor == .previous ? at.block - 1 : at.block + 1)
    }

    mutating func superset(_ id: BlockExercise.ID, with neighbor: Neighbor) {
        guard canSuperset(id, with: neighbor), let at = locate(id) else { return }
        let item = self[at.block].exercises[0]
        switch neighbor {
        case .previous: self[at.block - 1].exercises.append(item)
        case .next: self[at.block + 1].exercises.insert(item, at: 0)
        }
        remove(at: at.block)
    }

    mutating func detach(_ id: BlockExercise.ID) {
        guard let at = locate(id), self[at.block].isSuperset else { return }
        let item = self[at.block].exercises.remove(at: at.item)
        insert(WorkoutBlock(exercises: [item]), at: at.block + 1)
    }

    mutating func ungroup(_ blockID: WorkoutBlock.ID) {
        guard let index = firstIndex(where: { $0.id == blockID }) else { return }
        let singles = self[index].exercises.map { WorkoutBlock(exercises: [$0]) }
        replaceSubrange(index...index, with: singles)
    }

    mutating func removeBlock(_ blockID: WorkoutBlock.ID) {
        _ = removeBlockCapturingUndo(blockID)
    }

    mutating func removeBlockCapturingUndo(_ blockID: WorkoutBlock.ID) -> RemovedBlock? {
        guard let index = firstIndex(where: { $0.id == blockID }) else { return nil }
        return RemovedBlock(block: remove(at: index), index: index)
    }

    mutating func restore(_ removed: RemovedBlock) {
        guard !contains(where: { $0.id == removed.block.id }) else { return }
        let existingIDs = Set(flatMap(\.exercises).map(\.id))
        let exercises = removed.block.exercises.filter { !existingIDs.contains($0.id) }
        guard !exercises.isEmpty else { return }
        let at = Swift.min(removed.index, count)
        insert(WorkoutBlock(id: removed.block.id, exercises: exercises), at: at)
    }

    func copy() -> [WorkoutBlock] {
        map { WorkoutBlock(exercises: $0.exercises.map { $0.copy() }) }
    }
}

extension BlockExercise {
    /// A freshly added exercise has one set with no target, as in the reference.
    init(adding exerciseID: ExerciseID) {
        self.init(exerciseID: exerciseID, sets: [WorkoutSet()])
    }

    func copy() -> BlockExercise {
        BlockExercise(exerciseID: exerciseID, sets: sets.map { $0.copyingTargets() }, restSeconds: restSeconds, note: note)
    }

    /// "4 sets × 5–8 reps", "3 sets × 10 reps", "3 sets × 30s", "4 sets", or "Skipped" for a skipped cycle in a
    /// periodized program. Counts working sets only, matching `WorkoutMetrics` and `WorkoutOverview`.
    func setsSummary(in program: Program? = nil) -> String {
        let resolved: [WorkoutSet]
        if let program {
            guard let cycleSets = program.sets(of: self, cycle: program.currentCycle) else { return "Skipped" }
            resolved = cycleSets
        } else {
            resolved = sets
        }
        return WorkoutSet.setsSummary(resolved)
    }
}

extension WorkoutSet {
    /// Summarizes working sets into one compact line: "4 sets × 5–8 reps", "3 sets × 10 reps", "3 sets × 30s",
    /// "4 sets", or "No sets".
    static func setsSummary(_ sets: [WorkoutSet]) -> String {
        let working = sets.filter { $0.type.isWorking }
        guard !working.isEmpty else { return "No sets" }
        let setPart = working.count == 1 ? "1 set" : "\(working.count) sets"

        let repBounds: [(Int, Int)] = working.compactMap { set in
            switch (set.target?.repsMin, set.target?.repsMax) {
            case let (low?, high?): (min(low, high), max(low, high))
            case let (reps?, nil), let (nil, reps?): (reps, reps)
            case (nil, nil): nil
            }
        }
        if let low = repBounds.map(\.0).min(), let high = repBounds.map(\.1).max() {
            let repPart = low == high ? (low == 1 ? "1 rep" : "\(low) reps") : "\(low)–\(high) reps"
            return "\(setPart) × \(repPart)"
        }

        let durations = working.compactMap { $0.target?.durationSeconds }
        if let low = durations.min(), let high = durations.max() {
            let durationPart: String = if low == high {
                formatDuration(low)
            } else if high < 60 {
                "\(low)–\(high)s"
            } else {
                "\(formatDuration(low))–\(formatDuration(high))"
            }
            return "\(setPart) × \(durationPart)"
        }

        return setPart
    }

    private static func formatDuration(_ seconds: Int) -> String {
        seconds < 60 ? "\(seconds)s" : seconds.minuteSecond
    }
}

extension WorkoutSet {
    func copyingTargets() -> WorkoutSet {
        WorkoutSet(type: type, target: target, restSeconds: restSeconds, subSets: subSets.map { SubSet(target: $0.target) })
    }

    /// Targets as a non-optional value for editing. An all-empty target is stored as `nil`.
    var targets: SetTarget {
        get { target ?? SetTarget() }
        set { target = newValue == SetTarget() ? nil : newValue }
    }

    /// A drop set fails at its first weight, so its main row has no rep ceiling and 0 RIR. Drop and myo sets start with
    /// one sub-row.
    mutating func change(to newType: SetType) {
        type = newType
        if newType.hasSubSets, subSets.isEmpty { subSets = [SubSet()] }
        if newType == .drop {
            targets.repsMax = nil
            targets.rir = 0
        }
    }
}

extension SubSet {
    var targets: SetTarget {
        get { target ?? SetTarget() }
        set { target = newValue == SetTarget() ? nil : newValue }
    }
}

/// "Estimated workout time is N min". MF doesn't state its formula. This one lands within two minutes of the
/// reference's examples: setup per exercise, work per set, and rest after each set, which a superset takes once per round.
enum WorkoutEstimate {
    static let setupSeconds = 120
    static let workSeconds = 45
    static let subSetSeconds = 20

    static func minutes(_ blocks: [WorkoutBlock], rest: (BlockExercise, WorkoutSet) -> Int) -> Int {
        var seconds = 0
        for block in blocks {
            for item in block.exercises {
                seconds += setupSeconds + item.sets.reduce(0) { $0 + workSeconds + $1.subSets.count * subSetSeconds }
            }
            let rounds = block.exercises.map(\.sets.count).max() ?? 0
            for round in 0..<rounds {
                guard let last = block.exercises.last(where: { $0.sets.indices.contains(round) }) else { continue }
                seconds += rest(last, last.sets[round])
            }
        }
        return Int((Double(seconds) / 60).rounded())
    }
}

/// One Target Muscles card: how many exercises train the muscle and its set count from `WorkoutMetrics`.
struct MuscleTarget: Identifiable {
    let muscle: Muscle
    let exercises: Int
    let sets: Double

    var id: Muscle { muscle }

    @MainActor static func of(_ blocks: [WorkoutBlock], catalog: ExerciseCatalog) -> [MuscleTarget] {
        let sets = WorkoutMetrics.muscleSets(in: blocks, catalog: { catalog.exercise($0) }, loggedOnly: false)
        let exercises = blocks.flatMap(\.exercises).compactMap { catalog.exercise($0.exerciseID) }
        return of(sets: sets, exercises: exercises)
    }

    /// Cards for set counts worked out elsewhere, such as a program's averages over its cycles.
    static func of(sets: [Muscle: Double], exercises: [Exercise]) -> [MuscleTarget] {
        sets.map { muscle, count in
            let trained = exercises.count { $0.primaryMuscles.contains(muscle) || $0.secondaryMuscles.contains(muscle) }
            return MuscleTarget(muscle: muscle, exercises: trained, sets: count)
        }
        .sorted { ($0.sets, $1.muscle.displayName) > ($1.sets, $0.muscle.displayName) }
    }
}
