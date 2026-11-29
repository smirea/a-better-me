import Foundation
import GRDB
import Testing
@testable import Core

/// A delete asks nothing and its toast's Undo puts back exactly what it removed, under the same ids, so the server and
/// every other device get the rows back too.
@MainActor
struct RestorePointTests {
    let store: LocalStore

    init() throws {
        store = try LocalStore(unsyncedAt: FileManager.default.temporaryDirectory.appending(path: "restore-\(UUID().uuidString)/a.sqlite"))
    }

    func settle() async throws {
        try await store.write { _ in }.value
    }

    func read<T>(_ body: (Database) throws -> T) throws -> T {
        try store.readBlocking(body)
    }

    /// The op the next sync sends for the row: the outbox's last op for it decides between a put and a delete.
    func lastOutboxOp(_ table: String, _ id: String) throws -> String? {
        try read { try String.fetchOne($0, sql: #"SELECT op FROM _outbox WHERE "table" = ? AND id = ? ORDER BY seq DESC LIMIT 1"#, arguments: [table, id]) }
    }

    @Test func undoingADeletePutsBackEveryRowItRemovedUnderItsOwnId() async throws {
        let ping = Ping(name: "Water", icon: "drop", kind: .boolean)
        let logs = (0..<3).map { PingLog(pingID: ping.id, note: "glass \($0)", at: Date(timeIntervalSince1970: 1_000_000 + Double($0) * 60)) }
        var bowl = Recipe(name: "Bowl")
        bowl.ingredients = [RecipeIngredient(FoodPortion(yogurt))]
        let recipe = bowl
        try await store.write { db in
            try ping.insert(db)
            for log in logs { try log.insert(db) }
            try recipe.insert(db)
        }.value
        let stored = try read { db in (try Ping.fetchOne(db, key: ping.key), Set(try PingLog.fetchAll(db)), try Recipe.fetchOne(db, key: recipe.key)) }

        let pingPoint = store.deletePing(ping.id)
        let recipePoint = store.deleteRecipe(recipe.id)
        try await settle()
        #expect(try read { try PingLog.fetchCount($0) } == 0)
        #expect(try read { try Recipe.fetchCount($0) } == 0)

        store.restore(pingPoint)
        store.restore(recipePoint)
        try await settle()
        #expect(try read { try Ping.fetchOne($0, key: ping.key) } == stored.0)
        #expect(Set(try read { try PingLog.fetchAll($0) }) == stored.1)
        #expect(stored.1.count == logs.count)
        #expect(try read { try Recipe.fetchOne($0, key: recipe.key) } == stored.2)
        #expect(stored.2?.ingredients.count == 1)
        #expect(try lastOutboxOp(Ping.table, ping.key) == "insert")
        #expect(try lastOutboxOp(Recipe.table, recipe.key) == "insert")
    }

    @Test func undoingARemovedProgramDayPutsItsWorkoutBackAndTheDayWhereItWas() async throws {
        let set = WorkoutSet(type: .standard, log: SetLog(reps: 8, rir: 2, completedAt: Date(timeIntervalSince1970: 1_000_000)))
        let blocks = [WorkoutBlock(exercises: [BlockExercise(exerciseID: "bench", sets: [set, set])])]
        var ppl = Program(name: "PPL", color: .teal, cycles: 4)
        let push = WorkoutTemplate(programID: ppl.id, name: "Push", blocks: blocks, gymID: nil)
        let pull = WorkoutTemplate(programID: ppl.id, name: "Pull", blocks: blocks, gymID: nil)
        ppl.days = [ProgramDay(templateID: push.id), ProgramDay(), ProgramDay(templateID: pull.id)]
        let program = ppl
        try await store.write { db in
            try program.insert(db)
            try push.insert(db)
            try pull.insert(db)
        }.value
        let stored = try read { try WorkoutTemplate.fetchOne($0, key: push.key) }

        let point = store.removeProgramDay(program.days[0].id, from: program.id)
        try await settle()
        #expect(try read { try Program.fetchOne($0, key: program.key) }?.days == Array(program.days.dropFirst()))

        store.restore(point)
        try await settle()
        #expect(try read { try Program.fetchOne($0, key: program.key) }?.days == program.days)
        #expect(try read { try WorkoutTemplate.fetchOne($0, key: push.key) } == stored)
        #expect(stored?.blocks == blocks)
    }

    @Test func detachingADayKeepsAWorkoutAnotherDayStillUsesAndUndoPutsTheDayBack() async throws {
        let blocks = [WorkoutBlock(exercises: [BlockExercise(exerciseID: "bench", sets: [WorkoutSet(type: .standard)])])]
        var rolling = Program(name: "Rolling", color: .teal, cycles: 4)
        let shared = WorkoutTemplate(programID: rolling.id, name: "Full Body", blocks: blocks, gymID: nil)
        rolling.days = [ProgramDay(templateID: shared.id), ProgramDay(), ProgramDay(templateID: shared.id), ProgramDay(templateID: shared.id)]
        let program = rolling
        try await store.write { db in
            try program.insert(db)
            try shared.insert(db)
        }.value
        let stored = try read { try WorkoutTemplate.fetchOne($0, key: shared.key) }

        let rest = store.toggleRestDay(program.days[0].id, in: program.id)
        let removal = store.removeProgramDay(program.days[2].id, from: program.id)
        try await settle()
        #expect(try read { try Program.fetchOne($0, key: program.key) }?.days.map(\.templateID) == [nil, nil, shared.id])
        #expect(try read { try WorkoutTemplate.fetchOne($0, key: shared.key) } == stored)

        store.restore(removal)
        store.restore(rest)
        try await settle()
        #expect(try read { try Program.fetchOne($0, key: program.key) }?.days == program.days)
        #expect(try read { try WorkoutTemplate.fetchOne($0, key: shared.key) } == stored)

        _ = store.toggleRestDay(program.days[0].id, in: program.id)
        _ = store.removeProgramDay(program.days[2].id, from: program.id)
        _ = store.toggleRestDay(program.days[3].id, in: program.id)
        try await settle()
        #expect(try read { try WorkoutTemplate.fetchOne($0, key: shared.key) } == nil)
    }
}
