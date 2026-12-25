import Foundation
import Testing
@testable import Core

/// Select mode's hour pills, copy and move with Undo, and Explode, against a real store.
@MainActor
struct FoodLogStateTests {
    let monday = calendarDay("2025-03-03")
    let store: LocalStore

    init() throws {
        store = try LocalStore(unsyncedAt: FileManager.default.temporaryDirectory.appending(path: "foodlog-\(UUID().uuidString)/a.sqlite"))
    }

    func entry(minute: Int, quantity: Double = 1) -> LoggedFood {
        LoggedFood(yogurt, yogurt.portion(quantity), day: monday, minute: minute)
    }

    func entries(on day: CalendarDay) async throws -> [LoggedFood] {
        try await store.logged(on: day)
    }

    func log(_ entries: [LoggedFood]) async throws {
        store.keep([yogurt])
        try await store.write { db in
            for entry in entries {
                try entry.entry.insert(db)
            }
        }.value
    }

    @Test func aCopyToAnHourConfirmsAndUndoRemovesOnlyTheCopies() async throws {
        let breakfast = [entry(minute: 482), entry(minute: 485, quantity: 2)]
        try await log(breakfast)
        let state = FoodLogState()
        state.copy(breakfast)

        state.paste(.copy, to: .hour(monday, hour: 16), in: store)
        #expect(!state.selecting)
        #expect(state.action == nil)
        #expect(try await entries(on: monday).map(\.minute) == [482, 485, 960, 960])
        #expect(try await entries(on: monday).map(\.helping.amount.quantity) == [1, 2, 1, 2])

        state.toasts.undo()
        #expect(try await entries(on: monday).map(\.id) == breakfast.map(\.id))
    }

    @Test func aSelectionAndItsCopyOrMoveOutliveAChangeOfDay() {
        let breakfast = [entry(minute: 482), entry(minute: 485)]
        let state = FoodLogState()
        state.day = monday
        state.selectHour(breakfast)
        state.day = monday.adding(days: 1)
        #expect(state.selectedEntries == breakfast)

        state.action = .move
        state.day = monday.adding(days: 2)
        #expect(state.action == .move)
        #expect(state.selectedEntries == breakfast)
    }

    @Test func aMovePastedOnAnotherDayLeavesItsDayOnceAndUndoReturnsIt() async throws {
        let breakfast = [entry(minute: 482), entry(minute: 485)]
        try await log(breakfast)
        let wednesday = monday.adding(days: 2)
        let state = FoodLogState()
        state.select(breakfast)
        state.action = .move
        state.day = wednesday

        state.paste(.move, to: .hour(wednesday, hour: 12), in: store)
        #expect(try await entries(on: monday).isEmpty)
        #expect(try await entries(on: wednesday).map(\.id) == breakfast.map(\.id))
        #expect(!state.selecting)

        state.toasts.undo()
        #expect(try await entries(on: monday).map(\.minute) == [482, 485])
        #expect(try await entries(on: wednesday).isEmpty)
    }

    @Test func stepBackLeavesCopyOrMoveForTheSelectionThenEndsIt() {
        let state = FoodLogState()
        state.select([entry(minute: 482)])
        state.action = .move
        state.day = monday.adding(days: 1)
        state.stepBack()
        #expect(state.selecting && state.action == nil)

        state.stepBack()
        #expect(!state.selecting)
    }

    @Test func deselectingTheLastEntryEndsSelectMode() {
        let breakfast = [entry(minute: 482), entry(minute: 485)]
        let state = FoodLogState()
        state.copy(breakfast)
        state.toggle(breakfast[0])
        #expect(state.action == .copy)
        state.selectHour([breakfast[1]])
        #expect(!state.selecting && state.action == nil)
    }

    @Test func anEntryRemovedFromItsDayLeavesTheSelection() {
        let breakfast = [entry(minute: 482), entry(minute: 485)]
        let other = LoggedFood(yogurt, day: monday.adding(days: 1), minute: 600)
        let state = FoodLogState()
        state.select(breakfast + [other])
        state.shown([breakfast[1]], on: monday)
        #expect(state.selectedEntries == [breakfast[1], other])
    }

    @Test func undoingARemovalLogsBackWhatItRemovedNotTheSelection() async throws {
        let breakfast = [entry(minute: 482), entry(minute: 485, quantity: 2), entry(minute: 490)]
        try await log(breakfast)
        let state = FoodLogState()
        state.select(breakfast)
        _ = store.relocate([breakfast[1]], .move, to: .hour(monday, hour: 9))
        store.deleteEntries([breakfast[2].id])

        state.remove(state.selectedEntries, in: store)
        #expect(!state.selecting)
        #expect(try await entries(on: monday).isEmpty)

        state.toasts.undo()
        #expect(try await entries(on: monday).map(\.minute) == [482, 540])
        #expect(try await entries(on: monday).map(\.helping.amount.quantity) == [1, 2])
    }

    @Test func undoingAMovePutsEachEntryBackAtItsOwnTime() async throws {
        let breakfast = [entry(minute: 482), entry(minute: 485)]
        try await log(breakfast)
        let state = FoodLogState()

        state.select(breakfast)
        state.paste(.move, to: .hour(monday.adding(days: 1), hour: 18), in: store)
        #expect(try await entries(on: monday).isEmpty)
        #expect(try await entries(on: monday.adding(days: 1)).map(\.minute) == [1080, 1080])

        state.toasts.undo()
        #expect(try await entries(on: monday).map(\.minute) == [482, 485])
        #expect(try await entries(on: monday.adding(days: 1)).isEmpty)
    }

    @Test func undoingAMoveLeavesAnEntryRetimedSinceAlone() async throws {
        let breakfast = [entry(minute: 482), entry(minute: 485)]
        try await log(breakfast)
        let state = FoodLogState()

        state.select(breakfast)
        state.paste(.move, to: .hour(monday, hour: 12), in: store)
        _ = store.relocate([breakfast[1]], .move, to: .hour(monday, hour: 13))
        state.toasts.undo()
        #expect(try await entries(on: monday).map(\.minute) == [482, 780])
    }

    @Test func undoingAMoveRestoresTheTimeTheMoveReplacedNotTheSelectedOne() async throws {
        let snack = entry(minute: 600)
        try await log([snack])
        _ = store.relocate([snack], .move, to: .hour(monday, hour: 11))
        let state = FoodLogState()

        state.select([snack])
        state.paste(.move, to: .hour(monday, hour: 15), in: store)
        #expect(try await entries(on: monday).map(\.minute) == [900])
        state.toasts.undo()
        #expect(try await entries(on: monday).map(\.minute) == [660])
    }

    @Test func aCopyOfAnEntryDeletedBeforeTheWriteIsSkipped() async throws {
        let breakfast = [entry(minute: 482), entry(minute: 485)]
        try await log(breakfast)
        store.deleteEntries([breakfast[0].id])

        let undo = store.relocate(breakfast, .copy, to: .hour(monday, hour: 12))
        #expect(try await entries(on: monday).map(\.minute) == [485, 720])
        store.undo(undo)
        #expect(try await entries(on: monday).map(\.id) == [breakfast[1].id])
    }

    @Test func explodeReplacesALoggedRecipeWithItsIngredientsAtTheSameTime() async throws {
        let parfait = recipe("Parfait", servings: 2, [yogurt.portion(4)])
        store.keep([yogurt])
        store.log(parfait, parfait.portion(0.5), on: monday, minute: 615)
        store.log(yogurt, on: monday, minute: 700)
        let logged = try await entries(on: monday)

        #expect(try await store.explode(logged[0].id).value)
        #expect(try await store.explode(logged[1].id).value == false)
        let exploded = try await entries(on: monday)
        #expect(exploded.map(\.food.name) == ["Yogurt", "Yogurt"])
        #expect(exploded.map(\.minute) == [615, 700])
        #expect(exploded[0].helping.amount == FoodAmount(1, "container"))
        #expect(exploded[0].id != logged[0].id)
    }

    @Test func correctingACopyOfAQuickAddLeavesTheOneItWasCopiedFrom() async throws {
        let shake = FoundFood.quickAdd([.energy: 300, .protein: 30], name: "Shake")
        store.log(shake, on: monday, minute: 480)
        let first = try #require(try await entries(on: monday).first)
        _ = store.relocate([first], .copy, to: .hour(monday, hour: 15))
        let copy = try #require(try await entries(on: monday).last)
        #expect(copy.amounts == first.amounts)

        store.editQuickAdd(copy.id, name: "Big shake", amounts: [.energy: 450])
        var logged = try await entries(on: monday)
        #expect(logged.map(\.food.name) == ["Shake", "Big shake"])
        #expect(logged.map { $0.amounts[.energy] } == [300, 450])

        // Alone now, it is corrected in place.
        store.editQuickAdd(copy.id, name: "Big shake", amounts: [.energy: 460])
        logged = try await entries(on: monday)
        #expect(logged.map { $0.amounts[.energy] } == [300, 460])
        #expect(try store.readBlocking { try Food.fetchCount($0) } == 2)
    }
}
