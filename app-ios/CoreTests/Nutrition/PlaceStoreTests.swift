import Foundation
import GRDB
import Testing
@testable import Core

@MainActor
struct PlaceStoreTests {
    let store: LocalStore
    let today = CalendarDay.today

    init() throws {
        store = try LocalStore(unsyncedAt: FileManager.default.temporaryDirectory.appending(path: "place-store-\(UUID().uuidString)/a.sqlite"))
    }

    func entries() throws -> [FoodEntry] {
        try store.readBlocking { try FoodEntry.order(Column("minute")).fetchAll($0) }
    }

    @Test func aPlaceItemLogsLinkedAtItsPlaceSoEditingTheItemRewritesThoseEntriesKeepingTheAmountEatenButNotACopy() async throws {
        let place = Place(name: "Taquería")
        store.savePlace(place)
        var taco = Food(name: "Taco", nutrition: FoodNutrition(nutrients: [.energy: 200], measures: [Measure(name: "taco", quantity: 1, servings: 1)]))
        taco.placeID = place.id
        store.saveFood(taco)
        store.log([FoodPortion(taco.snapshot, serving: Serving(measure: taco.nutrition.measures[0], quantity: 2))], on: today, minute: 720)
        store.log([FoodPortion(taco.snapshot)], on: today, minute: 1140)
        try await store.write { _ in }.value
        let copy = try #require(try entries().last)
        store.setLinked(false, entry: copy.id)

        var edited = taco
        edited.name = "Al Pastor Taco"
        edited.nutrition.nutrients[.energy] = 250
        edited.nutrition.measures = [Measure(name: "piece", quantity: 1, servings: 1)]
        store.correctFood(edited)
        try await store.write { _ in }.value

        let (linked, unlinked) = try (entries().first!, entries().last!)
        #expect(linked.placeID == place.id)
        #expect(linked.linkedID == taco.id)
        #expect(linked.food.name == "Al Pastor Taco")
        #expect(linked.serving == Serving(measure: edited.nutrition.measures[0], quantity: 2))
        #expect(linked.portion.amounts[.energy] == 500)
        #expect(unlinked.placeID == place.id)
        #expect(unlinked.linkedID == nil)
        #expect(unlinked.food.name == "Taco")
    }
}
