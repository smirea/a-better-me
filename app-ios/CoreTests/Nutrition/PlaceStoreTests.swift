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

    @Test func aMenuItemIsEatenAtItsPlaceAndFixingItFixesEveryVisit() async throws {
        let place = Place(name: "Taquería")
        store.savePlace(place)
        var taco = food("Taco", kind: .dish, per: FoodAmount(servings: 1), [.energy: 200])
        taco.food.placeID = place.id
        store.log(taco, taco.portion(2), on: today, minute: 720)

        let edit = FoodEdit(taco.food.id) { food, version in
            food.name = "Al Pastor Taco"
            version.contents.nutrients = [.energy: 250]
        }
        try await store.settled()
        #expect(try await store.impact(of: edit) == FoodImpact(days: 1, suggested: .fix))
        try await store.save(edit, .fix).value

        let page = try #require(try store.readBlocking(Place.page(place.id).fetch))
        #expect(page.visits.flatMap(\.entries).map(\.food.name) == ["Al Pastor Taco"])
        #expect(page.visits.map { $0.totals[.energy] } == [500])
        #expect(page.menu.map(\.timesLogged) == [1])
    }
}
