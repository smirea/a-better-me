import Foundation

/// One exercise's most recent logged performance available as a reference for estimating an unlogged lift.
struct EstimationHistory: Hashable {
    var exerciseID: ExerciseID
    var sets: [WorkoutSet]
    var date: Date
    var equipment: [EquipmentID]?
}

/// Cross-exercise starting weight estimate for an exercise with no history of its own.
/// Keeps the derived target-frame capacity so each planned set scales to its own rep range and RIR.
struct WeightEstimate: Hashable {
    var sourceExerciseID: ExerciseID
    var sourceExerciseName: String
    /// Effective 1-RM in kg in the target's per-rep frame before subtracting bodyweight share.
    /// For high-bodyweight lifts (`scalesExternalOnly`), equipment and safety factors are applied after subtracting
    /// the target's bodyweight share so bodyweight doesn't amplify a small safety margin into a huge external drop.
    var effectiveOneRepMaxKg: Double
    var targetBodyWeightLoadKg: Double
    var targetExternalMultiplier: Double
    var equipmentRatio: Double
    var safetyFactor: Double
    var isAssistance: Bool
    var scalesExternalOnly: Bool

    /// Default working effort when a freshly added set has no planned rep target (10 reps @ 2 RIR).
    static let defaultTargetRepsToFailure = 12.0

    static func repsToFailure(for target: SetTarget?) -> Double {
        let repsMin = target?.repsMin ?? target?.repsMax
        let repsMax = target?.repsMax ?? target?.repsMin
        if let repsMin, let repsMax {
            return Double(repsMin + repsMax) / 2 + Double(max(0, target?.rir ?? 0))
        }
        return defaultTargetRepsToFailure
    }

    /// Estimated loadable starting weight for one planned working set, in `unit`. Returns `nil` when the estimate
    /// cannot be loaded safely (e.g., non-positive net load or well below the lightest loadable bar/dumbbell).
    func weight(for target: SetTarget?, loadable: LoadableWeights, unit: WeightUnit) -> Double? {
        guard let loggedKg = loggedWeightKg(for: Self.repsToFailure(for: target)) else { return nil }
        let display = unit.fromKg(loggedKg)
        if isAssistance {
            return loadable.ceil(display)
        }
        guard display >= loadable.lightest * 0.85 else { return nil }
        return loadable.floor(display) ?? loadable.lightest
    }

    func loggedWeightKg(for targetRtf: Double) -> Double? {
        let loggedKg: Double
        if scalesExternalOnly {
            let rawEffective = effectiveOneRepMaxKg / (1 + targetRtf / 30)
            if isAssistance {
                // More assistance is conservatively easier, so safety reduces required muscle force.
                loggedKg = targetBodyWeightLoadKg - rawEffective * safetyFactor
            } else {
                let rawExternal = rawEffective - targetBodyWeightLoadKg
                guard rawExternal > 0 else { return nil }
                loggedKg = (rawExternal * equipmentRatio * safetyFactor) / targetExternalMultiplier
            }
        } else {
            let effective = (effectiveOneRepMaxKg * equipmentRatio * safetyFactor) / (1 + targetRtf / 30)
            let externalTotal = effective - targetBodyWeightLoadKg
            if isAssistance {
                loggedKg = -externalTotal
            } else {
                guard externalTotal > 0 else { return nil }
                loggedKg = externalTotal / targetExternalMultiplier
            }
        }
        return loggedKg > 0 ? loggedKg : nil
    }
}

/// Estimates a conservative initial working weight for an exercise with no prior history by transferring strength from
/// the closest mechanically comparable logged exercise in the lifter's history.
enum StartingWeightEstimator {
    /// Plate-loaded Smith Machine (1:1 vertical rail). Pin-loaded Smith functional trainers stay in `machine`.
    private static let smithMachineID: EquipmentID = "19e5c6f170d880d29affc687810a9a8a"

    /// Patterns too heterogeneous or non-strength to cross-estimate reliably.
    private static let blockedPatterns: Set<String> = [
        "Other", "Cardio", "Loaded Carry", "Throw", "Olympic Lift Variation",
    ]

    private static let squatTransferPatterns: Set<String> = [
        "Squat", "Lunge/Split Squat/Step Up/Single Leg Squat",
    ]

    private static let minimumScore = 45.0
    private static let ratioBounds = 0.25...2.10

    static func estimate(
        for target: Exercise,
        targetEquipment: [EquipmentID]?,
        targetSet: SetTarget? = nil,
        history: [EstimationHistory],
        exercises: (ExerciseID) -> Exercise?,
        equipment: [EquipmentID: Equipment],
        availability: GymAvailability? = nil,
        bodyWeightKg: Double?,
        referenceDate: Date = .now
    ) -> WeightEstimate? {
        guard target.tracksReps, weightMetric(of: target) != nil else { return nil }
        let targetOption = target.chosenEquipment(targetEquipment, in: availability) ?? target.resistanceEquipmentIDs.first ?? []
        let targetEq = classifyEquipment(target, option: targetOption, equipment: equipment)
        guard targetEq.canBeTarget else { return nil }

        let targetIsAssist = target.metrics.contains(.assistanceWeight)
        let targetSub = subFamily(of: target)
        let targetBWFrac = effectiveBodyWeightFraction(of: target)
        let targetExtMult = externalMultiplier(of: target)
        guard targetExtMult != 0 else { return nil }

        var best: (score: Double, date: Date, id: ExerciseID, estimate: WeightEstimate)?

        for entry in history {
            guard entry.exerciseID != target.id, let source = exercises(entry.exerciseID) else { continue }
            guard source.type == target.type else { continue }

            let patternMatch = patternsCompatible(source, target)
            guard patternMatch.compatible else { continue }

            let muscleMatch = primaryMusclesCompatible(source.primaryMuscles, target.primaryMuscles)
            guard muscleMatch.compatible else { continue }

            guard subFamily(of: source) == targetSub else { continue }

            let sourceOption = source.chosenEquipment(entry.equipment, in: availability) ?? source.resistanceEquipmentIDs.first ?? []
            let sourceEq = classifyEquipment(source, option: sourceOption, equipment: equipment)
            guard equipmentComparable(sourceEq, targetEq) else { continue }

            let sourceBWFrac = effectiveBodyWeightFraction(of: source)
            let highBW = sourceBWFrac >= 0.30 || targetBWFrac >= 0.30
            let needsBW = highBW
                || abs(sourceBWFrac - targetBWFrac) > 0.10
                || source.metrics.contains(.assistanceWeight)
                || targetIsAssist
                || sourceEq == .bodyweight
            if needsBW, (bodyWeightKg ?? 0) <= 0 { continue }
            let bw = bodyWeightKg ?? 0

            guard let source1RM = bestEffectiveOneRepMaxKg(in: entry.sets, for: source, bwFrac: sourceBWFrac, bodyWeightKg: bw) else { continue }

            let limbRatio = limbFactor(target.laterality) / limbFactor(source.laterality)
            let eqRatio = equipmentFactor(targetEq, for: target) / equipmentFactor(sourceEq, for: source)
            let varRatio = variantFactor(of: target) / variantFactor(of: source)
            let totalRatio = limbRatio * eqRatio * varRatio
            guard ratioBounds.contains(totalRatio) else { continue }

            let score = similarityScore(
                source: source, target: target,
                sourceEq: sourceEq, targetEq: targetEq,
                samePattern: patternMatch.samePattern,
                muscleJaccard: muscleMatch.jaccard,
                variantRatio: varRatio,
                totalRatio: totalRatio,
                ageDays: max(0, referenceDate.timeIntervalSince(entry.date) / 86_400)
            )
            guard score >= minimumScore else { continue }

            let safety: Double = if sourceEq.sameKind(as: targetEq), source.laterality == target.laterality, patternMatch.samePattern {
                0.95
            } else if source.laterality == target.laterality, patternMatch.samePattern {
                0.93
            } else {
                0.90
            }

            let candidate = WeightEstimate(
                sourceExerciseID: source.id,
                sourceExerciseName: source.name,
                effectiveOneRepMaxKg: source1RM * limbRatio * varRatio,
                targetBodyWeightLoadKg: targetBWFrac * bw,
                targetExternalMultiplier: targetExtMult,
                equipmentRatio: eqRatio,
                safetyFactor: safety,
                isAssistance: targetIsAssist,
                scalesExternalOnly: highBW
            )

            // Reject candidates that can't produce a positive load at the target's planned working effort.
            guard candidate.loggedWeightKg(for: WeightEstimate.repsToFailure(for: targetSet)) != nil else { continue }

            if let existing = best {
                let beats = score > existing.score + 0.001
                    || (abs(score - existing.score) <= 0.001 && (entry.date > existing.date || (entry.date == existing.date && source.id < existing.id)))
                if beats { best = (score, entry.date, source.id, candidate) }
            } else {
                best = (score, entry.date, source.id, candidate)
            }
        }

        return best?.estimate
    }

    // MARK: - Equipment Mechanics

    private enum EquipmentClass: Equatable {
        case freeBar
        case freeIndependent
        case freeDirect
        case smith
        case bodyweight
        case assistedMachine(EquipmentID)
        case cable(EquipmentID)
        case machine(EquipmentID)
        case unsupported

        var canBeTarget: Bool {
            switch self {
            case .bodyweight, .unsupported: false
            default: true
            }
        }

        var isGravity: Bool {
            switch self {
            case .freeBar, .freeIndependent, .freeDirect, .smith, .bodyweight, .assistedMachine: true
            case .cable, .machine, .unsupported: false
            }
        }

        func sameKind(as other: Self) -> Bool {
            switch (self, other) {
            case (.freeBar, .freeBar), (.freeIndependent, .freeIndependent), (.freeDirect, .freeDirect),
                 (.smith, .smith), (.bodyweight, .bodyweight), (.assistedMachine, .assistedMachine),
                 (.cable, .cable), (.machine, .machine):
                true
            default:
                false
            }
        }
    }

    private static func classifyEquipment(_ exercise: Exercise, option: [EquipmentID], equipment: [EquipmentID: Equipment]) -> EquipmentClass {
        let items = option.compactMap { equipment[$0] }
        guard !items.isEmpty else { return .unsupported }
        let categories = Set(items.map(\.category))
        let names = items.map { $0.name.lowercased() }

        if categories.contains("Bands & Ropes") || categories.contains("Cardio")
            || names.contains(where: { $0.contains("chain") || $0.contains("sled") || $0.contains("yoke") }) {
            return .unsupported
        }
        if exercise.metrics.contains(.assistanceWeight) {
            return .assistedMachine(items[0].id)
        }
        if categories.contains("Bodyweight"), items.count == 1 {
            return .bodyweight
        }
        if option.contains(smithMachineID) {
            return .smith
        }
        if let cable = items.first(where: { $0.category == "Cable Machines" }) {
            return .cable(cable.id)
        }
        if let machine = items.first(where: { $0.category == "Pin Loaded Machines" || $0.category == "Plate Loaded Machines" }) {
            return .machine(machine.id)
        }
        if names.contains(where: { $0.contains("dumbbell") || $0.contains("kettlebell") }) {
            return .freeIndependent
        }
        if categories.contains("Loadable Bars") || categories.contains("Fixed Weight Bars") {
            return .freeBar
        }
        if categories.contains("Free Weights") || categories.contains("Body Weights") || categories.contains("Loadable Accessories") {
            return .freeDirect
        }
        return .unsupported
    }

    /// Gravity-loaded implements compare 1:1 against each other; cable stacks and lever machines only compare when
    /// both exercises run on the exact same machine so unknown pulley/cam ratios cancel out.
    private static func equipmentComparable(_ a: EquipmentClass, _ b: EquipmentClass) -> Bool {
        if a == .unsupported || b == .unsupported { return false }
        if a.isGravity && b.isGravity { return true }
        switch (a, b) {
        case let (.cable(idA), .cable(idB)), let (.machine(idA), .machine(idB)):
            return idA == idB
        default:
            return false
        }
    }

    private static func equipmentFactor(_ eq: EquipmentClass, for exercise: Exercise) -> Double {
        switch eq {
        case .smith: 1.05
        case .freeBar: 1.00
        case .freeIndependent:
            if exercise.region == .lower {
                exercise.movementPatterns.contains("Hip Hinge") ? 0.85 : 0.95
            } else {
                0.83
            }
        case .freeDirect, .bodyweight, .assistedMachine, .cable, .machine, .unsupported:
            1.00
        }
    }

    // MARK: - Movement & Biomechanics

    private static func weightMetric(of exercise: Exercise) -> ExerciseMetric? {
        exercise.metrics.first(where: \.isWeight)
    }

    /// Total external load moved during one working rep divided by the logged weight value.
    private static func externalMultiplier(of exercise: Exercise) -> Double {
        if exercise.metrics.contains(.weightPerSidePersistent) { return 2 }
        if exercise.metrics.contains(.weightPerSide) { return exercise.laterality == .bilateral ? 2 : 1 }
        if exercise.metrics.contains(.weight) { return 1 }
        if exercise.metrics.contains(.assistanceWeight) { return -1 }
        return 0
    }

    /// MF's catalog stores per-side bodyweight shares (half the bilateral value, below 0.45) on bilateral and
    /// persistent per-side dumbbell lifts, while lower-body full-body shares (0.55+) are already unhalved.
    private static func effectiveBodyWeightFraction(of exercise: Exercise) -> Double {
        let raw = exercise.bodyweightFraction
        let isPerSideTwoImplement = (exercise.metrics.contains(.weightPerSide) && exercise.laterality == .bilateral)
            || exercise.metrics.contains(.weightPerSidePersistent)
        if isPerSideTwoImplement, raw > 0, raw < 0.45 {
            return raw * 2
        }
        return raw
    }

    private static func limbFactor(_ laterality: Laterality) -> Double {
        switch laterality {
        case .bilateral: 1.00
        case .asymmetrical: 0.62
        case .unilateral: 0.50
        }
    }

    private static func patternsCompatible(_ a: Exercise, _ b: Exercise) -> (compatible: Bool, samePattern: Bool) {
        let patternsA = a.movementPatterns.filter { !blockedPatterns.contains($0) }
        let patternsB = b.movementPatterns.filter { !blockedPatterns.contains($0) }
        guard !patternsA.isEmpty, !patternsB.isEmpty else { return (false, false) }
        if patternsA.contains(where: { patternsB.contains($0) }) { return (true, true) }
        if patternsA.contains(where: { squatTransferPatterns.contains($0) }),
           patternsB.contains(where: { squatTransferPatterns.contains($0) }) {
            return (true, false)
        }
        return (false, false)
    }

    private static func primaryMusclesCompatible(_ a: [Muscle], _ b: [Muscle]) -> (compatible: Bool, jaccard: Double) {
        guard !a.isEmpty, !b.isEmpty else { return (false, 0) }
        let setA = Set(a)
        let setB = Set(b)
        let shared = setA.intersection(setB).count
        guard shared > 0 else { return (false, 0) }
        let jaccard = Double(shared) / Double(setA.union(setB).count)
        let isSubset = shared == setA.count || shared == setB.count
        return (jaccard >= 0.5 || isSubset, jaccard)
    }

    /// Separates exercises that share a broad movement pattern but have fundamentally different leverage mechanics.
    private static func subFamily(of exercise: Exercise) -> String {
        let name = exercise.name.lowercased()
        if name.contains("landmine") { return "landmine" }
        if name.contains("hip thrust") || name.contains("glute bridge") || name.contains("bridge") { return "hipThrust" }
        if name.contains("good morning") { return "goodMorning" }
        if name.contains("jefferson") || name.contains("hyperextension") || name.contains("back extension")
            || name.contains("pull-through") || name.contains("swing") {
            return "hingeOther"
        }
        if name.contains("goblet") { return "goblet" }
        if name.contains("overhead squat") { return "overheadSquat" }
        if name.contains("kickback") { return "kickback" }
        if name.contains("dip") { return "dip" }
        if name.contains("push-up") || name.contains("pushup") { return "pushup" }
        if name.contains("lockout"), name.contains("pin") { return "pinLockout" }
        if name.contains("renegade") { return "renegade" }
        if name.contains("pullover") { return "pullover" }
        return "standard"
    }

    /// Relative load rating within a movement sub-family (`1.0` = canonical baseline).
    private static func variantFactor(of exercise: Exercise) -> Double {
        let name = exercise.name.lowercased()
        var factor = 1.0

        if exercise.movementPatterns.contains("Horizontal Push") {
            if name.contains("high incline") { factor *= 0.78 }
            else if name.contains("low incline") || name.contains("15°") || name.contains("30°") { factor *= 0.92 }
            else if name.contains("incline") { factor *= 0.84 }
            else if name.contains("decline") { factor *= 1.04 }
            if name.contains("close grip") { factor *= 0.90 }
            if name.contains("feet-up") || name.contains("larsen") { factor *= 0.92 }
            if name.contains("floor") { factor *= 0.95 }
        }
        if exercise.movementPatterns.contains("Vertical Push") {
            if name.contains("seated") { factor *= 1.06 }
            if name.contains("z press") { factor *= 0.80 }
            if name.contains("push press") { factor *= 1.20 }
            if name.contains("arnold") { factor *= 0.88 }
            if name.contains("bradford") { factor *= 0.75 }
        }
        if exercise.movementPatterns.contains("Squat") {
            if name.contains("front squat") || name.contains("zercher") { factor *= 0.87 }
            if name.contains("box squat") { factor *= 0.95 }
        }
        if exercise.movementPatterns.contains("Hip Hinge") {
            if name.contains("romanian") || name.contains("stiff-leg") || name.contains("straight leg") { factor *= 0.84 }
            if name.contains("deficit") { factor *= 0.92 }
            if name.contains("block pull") || name.contains("rack pull") { factor *= 1.05 }
        }
        if exercise.movementPatterns.contains("Triceps Accessory") {
            if name.contains("overhead") || name.contains("skull") || name.contains("lying") || name.contains("french") { factor *= 0.78 }
            if name.contains("rope") { factor *= 0.88 }
        }
        if exercise.movementPatterns.contains("Biceps Accessory") {
            if name.contains("hammer") { factor *= 1.05 }
            else if name.contains("reverse") || name.contains("zottman") { factor *= 0.75 }
            else if name.contains("preacher") || name.contains("spider") || name.contains("concentration")
                || name.contains("incline") || name.contains("bayesian") { factor *= 0.85 }
            else if name.contains("cheat") { factor *= 1.15 }
        }
        if name.contains("pause") { factor *= 0.92 }
        if name.contains("tempo") { factor *= 0.88 }
        if name.contains("fat grip") { factor *= 0.88 }
        return factor
    }

    // MARK: - Source Strength & Scoring

    private static func bestEffectiveOneRepMaxKg(in sets: [WorkoutSet], for source: Exercise, bwFrac: Double, bodyWeightKg: Double) -> Double? {
        let extMult = externalMultiplier(of: source)
        let isBodyweightOnly = weightMetric(of: source) == nil
        let isAssist = source.metrics.contains(.assistanceWeight)
        var best: Double?

        for set in sets where set.type.isWorking {
            guard let log = set.log, let reps = log.reps, (1...25).contains(reps) else { continue }
            let loggedWeight: Double
            if isBodyweightOnly {
                loggedWeight = 0
            } else if isAssist {
                guard let w = log.weightKg, w >= 0 else { continue }
                loggedWeight = w
            } else {
                guard let w = log.weightKg, w > 0 else { continue }
                loggedWeight = w
            }
            let effectiveLoad = extMult * loggedWeight + bwFrac * bodyWeightKg
            guard effectiveLoad > 0 else { continue }
            let rtf = min(25.0, Double(reps + max(0, log.rir ?? 0)))
            let e1rm = rtf <= 1 ? effectiveLoad : effectiveLoad * (1 + rtf / 30)
            if e1rm > (best ?? 0) { best = e1rm }
        }
        return best
    }

    private static func similarityScore(
        source: Exercise, target: Exercise,
        sourceEq: EquipmentClass, targetEq: EquipmentClass,
        samePattern: Bool, muscleJaccard: Double,
        variantRatio: Double, totalRatio: Double,
        ageDays: Double
    ) -> Double {
        var score = 0.0
        score += samePattern ? 30 : 12
        score += muscleJaccard * 25
        if source.primaryJointActions.contains(where: { target.primaryJointActions.contains($0) }) {
            score += 10
        }
        if let srcGroups = source.selection?.exclusionGroupings, let tgtGroups = target.selection?.exclusionGroupings,
           srcGroups.contains(where: { tgtGroups.contains($0) }) {
            score += 12
        }
        if sourceEq.sameKind(as: targetEq) {
            score += 20
        } else if sourceEq == .smith || targetEq == .smith {
            score += 6
        } else {
            score += 10
        }
        score += source.laterality == target.laterality ? 15 : 4
        let variantDelta = abs(1 - variantRatio)
        score += variantDelta < 0.05 ? 10 : (variantDelta < 0.15 ? 6 : 2)
        score -= abs(log(totalRatio)) * 8
        if ageDays <= 30 { score += 5 }
        else if ageDays <= 90 { score += 2 }
        else if ageDays > 365 { score -= 10 }
        else if ageDays > 180 { score -= 5 }
        return score
    }
}
