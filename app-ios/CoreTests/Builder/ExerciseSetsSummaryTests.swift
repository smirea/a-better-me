import Foundation
import Testing
@testable import Core

struct ExerciseSetsSummaryTests {
    private static func set(
        type: SetType = .standard,
        min: Int? = nil,
        max: Int? = nil,
        duration: Int? = nil
    ) -> WorkoutSet {
        let target: SetTarget? = if min != nil || max != nil || duration != nil {
            SetTarget(repsMin: min, repsMax: max, durationSeconds: duration)
        } else {
            nil
        }
        return WorkoutSet(type: type, target: target)
    }

    @Test func summarizesWorkingSetsAndExcludesWarmUps() {
        let item = BlockExercise(exerciseID: "bench", sets: [
            Self.set(type: .warmUp, min: 10, max: 12),
            Self.set(min: 5, max: 8),
            Self.set(min: 5, max: 8),
            Self.set(min: 5, max: 8),
            Self.set(min: 5, max: 8),
        ])
        #expect(item.setsSummary() == "4 sets × 5–8 reps")
    }

    @Test func summarizesSingleRepTargetAndSingleSetWithoutPlurals() {
        let uniform = BlockExercise(exerciseID: "curl", sets: [
            Self.set(min: 10, max: 10),
            Self.set(min: 10, max: 10),
            Self.set(min: 10, max: 10),
        ])
        #expect(uniform.setsSummary() == "3 sets × 10 reps")

        let single = BlockExercise(exerciseID: "squat", sets: [Self.set(min: 8, max: 10)])
        #expect(single.setsSummary() == "1 set × 8–10 reps")

        let singleRep = BlockExercise(exerciseID: "deadlift", sets: [Self.set(min: 1)])
        #expect(singleRep.setsSummary() == "1 set × 1 rep")
    }

    @Test func spansLowestMinToHighestMaxAcrossDifferingWorkingSets() {
        let pyramid = BlockExercise(exerciseID: "row", sets: [
            Self.set(min: 6, max: 8),
            Self.set(min: 8, max: 10),
            Self.set(min: 8, max: 10),
            Self.set(type: .drop, min: 12),
        ])
        #expect(pyramid.setsSummary() == "4 sets × 6–12 reps")
    }

    @Test func summarizesDurationOnlyTargetsAndUntargetedSets() {
        let plank = BlockExercise(exerciseID: "plank", sets: [
            Self.set(duration: 30),
            Self.set(duration: 30),
            Self.set(duration: 30),
        ])
        #expect(plank.setsSummary() == "3 sets × 30s")

        let variedPlank = BlockExercise(exerciseID: "plank", sets: [
            Self.set(duration: 30),
            Self.set(duration: 45),
        ])
        #expect(variedPlank.setsSummary() == "2 sets × 30–45s")

        let longHold = BlockExercise(exerciseID: "hang", sets: [Self.set(duration: 90), Self.set(duration: 90)])
        #expect(longHold.setsSummary() == "2 sets × 1:30")

        let untargeted = BlockExercise(exerciseID: "press", sets: Array(repeating: WorkoutSet(), count: 4))
        #expect(untargeted.setsSummary() == "4 sets")

        let empty = BlockExercise(exerciseID: "empty", sets: [Self.set(type: .warmUp, min: 10)])
        #expect(empty.setsSummary() == "No sets")
    }

    @Test func periodizedProgramReadsCurrentCycleDeloadAndSkippedState() {
        var config = ProgramConfig()
        config.periodization = true
        config.deload = .lastCycle
        var program = Program(name: "P", color: .blue, cycles: 2, days: [ProgramDay(templateID: UUID())], config: config)

        let item = BlockExercise(
            exerciseID: "bench",
            sets: [Self.set(min: 10, max: 12)],
            cycleTargets: [
                CycleTargets(sets: [Self.set(min: 8, max: 10), Self.set(min: 8, max: 10), Self.set(min: 8, max: 10)]),
                CycleTargets(sets: [Self.set(min: 5, max: 7)], skip: true),
            ]
        )

        program.currentCycle = 1
        #expect(item.setsSummary(in: program) == "3 sets × 8–10 reps")

        program.currentCycle = 2
        #expect(item.setsSummary(in: program) == "Skipped")

        // Deload derives from cycle 2 (skipped), so deload is skipped too; when cycle 2 trains, deload applies DeloadRule.
        program.currentCycle = 3
        #expect(item.setsSummary(in: program) == "Skipped")

        var active = item
        active.cycleTargets?[1] = CycleTargets(sets: [
            Self.set(min: 10, max: 10),
            Self.set(min: 10, max: 10),
            Self.set(min: 10, max: 10),
        ])
        #expect(active.setsSummary(in: program) == "2 sets × 8 reps")
    }
}
