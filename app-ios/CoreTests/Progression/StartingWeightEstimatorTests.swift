import Foundation
import Testing
@testable import Core

@MainActor
struct StartingWeightEstimatorTests {
    private static let catalog = ExerciseCatalog()
    private let lb = WeightUnit.lb
    private let referenceDate = day("2026-12-02")
    private let dumbbellRack = LoadableWeights(loading: .steps(stride(from: 5.0, through: 120.0, by: 5.0).map { $0 }), unit: .lb)
    private let barbellLoadable = LoadableWeights(
        loading: .plates(PlateLoading(base: .bar, baseWeight: 45, plates: [45, 25, 10, 5, 2.5].map { .init(weight: $0) }, sides: 2)),
        unit: .lb
    )
    private let pinStack = LoadableWeights(loading: .steps(stride(from: 10.0, through: 200.0, by: 5.0).map { $0 }), unit: .lb)

    private func exercise(_ name: String) -> Exercise {
        let match = Self.catalog.bundled.first { $0.name.caseInsensitiveCompare(name) == .orderedSame }
        return match!
    }

    private func historyEntry(_ name: String, weightLb: Double?, reps: Int, rir: Int? = 2, daysAgo: Int = 3) -> EstimationHistory {
        let ex = exercise(name)
        let date = referenceDate.addingTimeInterval(-Double(daysAgo) * 86_400)
        let log = SetLog(weightKg: weightLb.map(lb.toKg), reps: reps, rir: rir, completedAt: date)
        return EstimationHistory(exerciseID: ex.id, sets: [WorkoutSet(log: log)], date: date, equipment: nil)
    }

    private func estimate(
        _ name: String,
        from history: [EstimationHistory],
        target: SetTarget? = SetTarget(repsMin: 8, repsMax: 12, rir: 2),
        bodyWeightKg: Double? = 80
    ) -> WeightEstimate? {
        StartingWeightEstimator.estimate(
            for: exercise(name),
            targetEquipment: nil,
            targetSet: target,
            history: history,
            exercises: { Self.catalog.exercise($0) },
            equipment: Self.catalog.equipment,
            availability: nil,
            bodyWeightKg: bodyWeightKg,
            referenceDate: referenceDate
        )
    }

    @Test func barbellBenchEstimatesPerSideLowInclineDumbbellPressConservatively() {
        let history = [historyEntry("Barbell Bench Press", weightLb: 185, reps: 8, rir: 2)]
        let target = SetTarget(repsMin: 8, repsMax: 12, rir: 2)
        let est = estimate("Low Incline Dumbbell Press", from: history, target: target)
        #expect(est?.sourceExerciseName == "Barbell Bench Press")
        let weight = est?.weight(for: target, loadable: dumbbellRack, unit: lb)
        #expect(weight == 60)
    }

    @Test func smithMachineBenchEstimatesLowInclineDumbbellPressPerSide() {
        let history = [historyEntry("Smith Machine Bench Press", weightLb: 155, reps: 8, rir: 2)]
        let target = SetTarget(repsMin: 8, repsMax: 12, rir: 2)
        let est = estimate("Low Incline Dumbbell Press", from: history, target: target)
        #expect(est?.sourceExerciseName == "Smith Machine Bench Press")
        let weight = est?.weight(for: target, loadable: dumbbellRack, unit: lb)
        #expect(weight == 45)
    }

    @Test func inclineAngleDiscountsPreserveOrderingFromFlatToSteepIncline() {
        let history = [historyEntry("Barbell Bench Press", weightLb: 185, reps: 8, rir: 2)]
        let target = SetTarget(repsMin: 8, repsMax: 12, rir: 2)
        let flat = estimate("Dumbbell Bench Press", from: history, target: target)?.weight(for: target, loadable: dumbbellRack, unit: lb)
        let lowIncline = estimate("Low Incline Dumbbell Press", from: history, target: target)?.weight(for: target, loadable: dumbbellRack, unit: lb)
        let steepIncline = estimate("45° Incline Dumbbell Press", from: history, target: target)?.weight(for: target, loadable: dumbbellRack, unit: lb)
        #expect(flat == 65)
        #expect(lowIncline == 60)
        #expect(steepIncline == 50)
        #expect(flat! > lowIncline! && lowIncline! > steepIncline!)
    }

    @Test func sameCableMachineConvertsTricepsPushdownVariants() {
        let history = [historyEntry("Cable V-Bar Triceps Pushdown", weightLb: 65, reps: 12, rir: 2)]
        let target = SetTarget(repsMin: 8, repsMax: 12, rir: 2)
        let est = estimate("Cable Rope Triceps Pushdown", from: history, target: target)
        #expect(est?.sourceExerciseName == "Cable V-Bar Triceps Pushdown")
        #expect(est?.weight(for: target, loadable: pinStack, unit: lb) == 55)
    }

    @Test func arbitraryMachinesNeverCrossConvertFromFreeWeightsOrOtherMachines() {
        let history = [
            historyEntry("Barbell Bench Press", weightLb: 185, reps: 8, rir: 2),
            historyEntry("45° Leg Press", weightLb: 430, reps: 10, rir: 2),
            historyEntry("Dual Handle Cable Lat Pulldown", weightLb: 150, reps: 10, rir: 2),
        ]
        #expect(estimate("Lying Feet-Up Plate-Loaded Machine Chest Press", from: history) == nil)
        #expect(estimate("Barbell Back Squat", from: [history[1]]) == nil)
        #expect(estimate("Chest-Supported Dumbbell Row (Elbows-Out)", from: history) == nil)
    }

    @Test func squatToDumbbellBulgarianSplitSquatAccountsForBodyweightAndPersistentDumbbells() {
        let history = [historyEntry("Barbell Back Squat", weightLb: 245, reps: 6, rir: 2)]
        let target = SetTarget(repsMin: 8, repsMax: 12, rir: 2)
        // Requires known bodyweight because bodyweight share is large.
        #expect(estimate("Dumbbell Bulgarian Split Squat", from: history, target: target, bodyWeightKg: nil) == nil)

        let est = estimate("Dumbbell Bulgarian Split Squat", from: history, target: target, bodyWeightKg: 80)
        #expect(est?.sourceExerciseName == "Barbell Back Squat")
        #expect(est?.weight(for: target, loadable: dumbbellRack, unit: lb) == 35)
    }

    @Test func bodyweightPullUpEstimatesWeightedAndAssistedPullUpsUsingBodyweight() {
        let pullUp = Self.catalog.bundled.first { $0.name == "Overhand Grip Pull-Up" || $0.name == "Pull-Up" }!
        let strongHistory = [EstimationHistory(
            exerciseID: pullUp.id,
            sets: [WorkoutSet(log: SetLog(weightKg: nil, reps: 10, rir: 2, completedAt: referenceDate))],
            date: referenceDate,
            equipment: nil
        )]
        let heavyTarget = SetTarget(repsMin: 5, repsMax: 7, rir: 2)
        let weighted = estimate("Neutral Grip Weighted Pull-Up", from: strongHistory, target: heavyTarget, bodyWeightKg: 80)
        #expect(weighted?.weight(for: heavyTarget, loadable: LoadableWeights(loading: nil, unit: .lb), unit: lb) == 15)

        let lighterHistory = [EstimationHistory(
            exerciseID: pullUp.id,
            sets: [WorkoutSet(log: SetLog(weightKg: nil, reps: 5, rir: 1, completedAt: referenceDate))],
            date: referenceDate,
            equipment: nil
        )]
        let highRepTarget = SetTarget(repsMin: 10, repsMax: 12, rir: 2)
        let assisted = estimate("Overhand Grip Machine-Assisted Pull-Up", from: lighterHistory, target: highRepTarget, bodyWeightKg: 80)
        // Assistance snaps conservatively upward (more help = easier).
        #expect(assisted?.weight(for: highRepTarget, loadable: pinStack, unit: lb) == 40)

        // When user still needs heavy assistance, weighted pull-up returns nil rather than guessing a positive weight.
        let assistedHistory = [historyEntry("Neutral Grip Machine-Assisted Pull-Up", weightLb: 55, reps: 8, rir: 2)]
        #expect(estimate("Neutral Grip Weighted Pull-Up", from: assistedHistory, target: heavyTarget, bodyWeightKg: 80) == nil)
    }

    @Test func ineligibleTargetsAndMismatchedSubFamiliesReturnNil() {
        let history = [
            historyEntry("Barbell Bench Press", weightLb: 185, reps: 8, rir: 2),
            historyEntry("Conventional Deadlift", weightLb: 300, reps: 5, rir: 2),
            historyEntry("Barbell Back Squat", weightLb: 245, reps: 6, rir: 2),
            historyEntry("Barbell Upright Row", weightLb: 95, reps: 10, rir: 2),
            historyEntry("Neutral Grip Machine-Assisted Pull-Up", weightLb: 55, reps: 8, rir: 2),
        ]
        // Band-assisted, bodyweight-only, compound->isolation, and distinct sub-families stay blank.
        #expect(estimate("Band-Assisted Chin-Up", from: history) == nil)
        #expect(estimate("Dumbbell Fly", from: history) == nil)
        #expect(estimate("Standing Dumbbell Lateral Raise", from: history) == nil)
        #expect(estimate("Barbell Good Morning", from: history) == nil)
        #expect(estimate("Barbell Hip Thrust", from: history) == nil)
        #expect(estimate("Goblet Squat", from: history) == nil)
        #expect(estimate("Weighted Dip", from: history) == nil)
    }

    @Test func barbellEstimateFarBelowEmptyBarReturnsNilInsteadOfClampingUp() {
        let lightHistory = [historyEntry("Dumbbell Bench Press", weightLb: 10, reps: 10, rir: 2)]
        let target = SetTarget(repsMin: 8, repsMax: 12, rir: 2)
        let est = estimate("Barbell Bench Press", from: lightHistory, target: target)
        #expect(est?.weight(for: target, loadable: barbellLoadable, unit: lb) == nil)
    }

    @Test func laterHigherRepSetRejectedByEstimatorStaysBlankInsteadOfCopyingHeavierPriorSet() {
        // Set 1 (3-5 reps) can safely lift the 45 lb empty bar, while Set 2 (15-20 reps) falls below the bar's
        // 85% safety floor and must stay blank rather than copying Set 1's 45 lb.
        let history = [historyEntry("Dumbbell Bench Press", weightLb: 20, reps: 8, rir: 2)]
        let heavyTarget = SetTarget(repsMin: 3, repsMax: 5, rir: 1)
        let highRepTarget = SetTarget(repsMin: 15, repsMax: 20, rir: 2)
        let est = estimate("Barbell Bench Press", from: history, target: heavyTarget)!
        let sets = [WorkoutSet(target: heavyTarget), WorkoutSet(target: highRepTarget)]

        let result = SmartProgression.suggest(
            sets: sets, previous: [], settings: ProgressionSettings(),
            loadable: barbellLoadable, rirTracking: true, unit: lb, estimate: est
        )
        #expect(result[sets[0].id]!.weight == 50)
        #expect(result[sets[0].id]!.isEstimated == true)
        #expect(result[sets[1].id]!.weight == nil)
        #expect(result[sets[1].id]!.isEstimated == false)
    }

    @Test func completedWarmUpAloneDoesNotSuppressWorkingSetEstimation() {
        let history = [historyEntry("Barbell Bench Press", weightLb: 185, reps: 8, rir: 2)]
        let target = SetTarget(repsMin: 8, repsMax: 12, rir: 2)
        let est = estimate("Low Incline Dumbbell Press", from: history, target: target)!
        let sets = [
            WorkoutSet(type: .warmUp, log: SetLog(weightKg: lb.toKg(30), reps: 8, completedAt: referenceDate)),
            WorkoutSet(target: target),
        ]
        let previousWarmUpOnly = [WorkoutSet(type: .warmUp, log: SetLog(weightKg: lb.toKg(30), reps: 8, completedAt: referenceDate))]
        let result = SmartProgression.suggest(
            sets: sets, previous: previousWarmUpOnly, settings: ProgressionSettings(),
            loadable: dumbbellRack, rirTracking: true, unit: lb, estimate: est
        )
        #expect(result[sets[1].id]!.weight == 60)
        #expect(result[sets[1].id]!.isEstimated == true)
    }

    @Test func smartProgressionMarksEstimatedWorkingSetsSkipsEmptyWarmUpsAndClearsEstimateAfterLogging() {
        let history = [historyEntry("Barbell Bench Press", weightLb: 185, reps: 8, rir: 2)]
        let target = SetTarget(repsMin: 8, repsMax: 12, rir: 2)
        let est = estimate("Low Incline Dumbbell Press", from: history, target: target)!
        var sets = [
            WorkoutSet(type: .warmUp),
            WorkoutSet(target: target),
            WorkoutSet(target: target),
        ]

        let initial = SmartProgression.suggest(
            sets: sets, previous: [], settings: ProgressionSettings(),
            loadable: dumbbellRack, rirTracking: true, unit: lb, estimate: est
        )
        #expect(initial[sets[0].id]!.weight == nil)
        #expect(initial[sets[0].id]!.isEstimated == false)
        #expect(initial[sets[1].id]!.weight == 60)
        #expect(initial[sets[1].id]!.isEstimated == true)
        #expect(initial[sets[1].id]!.adjustedReps == nil)
        #expect(initial[sets[2].id]!.weight == 60)
        #expect(initial[sets[2].id]!.isEstimated == true)

        // Logging Set 1 with the exact same weight still upgrades Set 2 to a real (non-estimated) suggestion.
        sets[1].log = SetLog(weightKg: lb.toKg(60), reps: 10, rir: 2, completedAt: referenceDate)
        let updated = SmartProgression.applyInSession(
            sets: sets, current: initial, settings: ProgressionSettings(),
            loadable: dumbbellRack, rirTracking: true, unit: lb
        )
        #expect(updated[sets[2].id]?.isEstimated == false)
        #expect(updated[sets[2].id]?.weight == 60)
    }

    @Test func untargetedSetReceivesEstimatedWeightWithoutFabricatingReps() {
        let history = [historyEntry("Barbell Bench Press", weightLb: 185, reps: 8, rir: 2)]
        let est = estimate("Low Incline Dumbbell Press", from: history, target: nil)!
        let sets = [WorkoutSet()]
        let result = SmartProgression.suggest(
            sets: sets, previous: [], settings: ProgressionSettings(),
            loadable: dumbbellRack, rirTracking: true, unit: lb, estimate: est
        )
        #expect(result[sets[0].id]!.weight == 60)
        #expect(result[sets[0].id]!.isEstimated == true)
        #expect(result[sets[0].id]!.prefill.reps == nil)
    }

    @Test func ownHistoryAlwaysWinsOverCrossExerciseEstimate() {
        let history = [historyEntry("Barbell Bench Press", weightLb: 185, reps: 8, rir: 2)]
        let target = SetTarget(repsMin: 8, repsMax: 12, rir: 2)
        let est = estimate("Low Incline Dumbbell Press", from: history, target: target)!
        let sets = [WorkoutSet(target: target)]
        let previous = [WorkoutSet(log: SetLog(weightKg: lb.toKg(45), reps: 10, rir: 2, completedAt: referenceDate))]
        let result = SmartProgression.suggest(
            sets: sets, previous: previous, settings: ProgressionSettings(),
            loadable: dumbbellRack, rirTracking: true, unit: lb, estimate: est
        )
        #expect(result[sets[0].id]!.isEstimated == false)
        #expect(result[sets[0].id]!.weight == 45)
    }
}
