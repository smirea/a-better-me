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

    /// What `z.url()` in `shared/db/schema.ts` says to each.
    @Test(arguments: [
        ("example.com:99999/menu", false), ("menu.2024", false), ("exa%20mple.com", false), ("256.1.1.1", false),
        ("maps.app.goo.gl/abc", true), ("example.com:8080/menu page", true), ("müller.de/karte", true), ("127.0.0.1:3000/x", true),
    ])
    func aLinkIsOneTheServerTakes(_ link: String, isTaken: Bool) {
        #expect((PlaceDraft.link(link) != nil) == isTaken)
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
        #expect(try await store.impact(of: edit) == FoodImpact(days: 1))
        try await store.save(edit, .fix).value

        let page = try #require(try store.readBlocking(Place.page(place.id).fetch))
        #expect(page.visits.flatMap(\.entries).map(\.food.name) == ["Al Pastor Taco"])
        #expect(page.visits.map { $0.totals[.energy] } == [500])
        #expect(page.menu.map(\.timesLogged) == [1])
    }

    @Test func aMenuItemIsOfferedAsSearchOffersItWhenTwoOfItWereSavedAtOnce() async throws {
        let place = Place(name: "Taquería")
        store.savePlace(place)
        var taco = food("Taco", kind: .dish, per: FoodAmount(servings: 1), [.energy: 200])
        taco.food.placeID = place.id
        store.log(taco, taco.portion(3), on: today, minute: 720)
        store.log(taco, taco.portion(2), on: today, minute: 480)
        try await store.write { try $0.execute(sql: "UPDATE food_entries SET updated_at = '2026-12-20T12:00:00.000Z'") }.value
        let page = try #require(try store.readBlocking(Place.page(place.id).fetch))
        #expect(page.menu.map(\.helping.amount.quantity) == [3])
    }
}
