import Foundation
import GRDB
import Testing
@testable import Core

@MainActor
struct PlaceStoreTests {
    let store: LocalStore
    let today = CalendarDay.today

    init() throws {
        store = try LocalStore(unsyncedAt: testDatabase())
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
        #expect(try await store.impact(of: edit).days == 1)
        _ = try await store.save(edit, .fix).value

        let page = try #require(try store.readBlocking(Place.page(place.id).fetch))
        #expect(page.visits.flatMap(\.entries).map(\.food.name) == ["Al Pastor Taco"])
        #expect(page.visits.map { $0.totals[.energy] } == [500])
        #expect(page.menu.map(\.timesLogged) == [1])
    }

    @Test func aChainsMenuComesAfterWhatWasOrderedAndLoggingFromItStoresTheChain() async throws {
        let chain = Place(name: "Taco Chain")
        func item(_ name: String) throws -> PlaceMenuItem {
            var found = food(name, kind: .dish, per: FoodAmount(servings: 1), [.energy: 200])
            found.food.placeID = chain.id
            found.place = chain
            return PlaceMenuItem(helping: try #require(found.helping()), timesLogged: 0, found: found)
        }
        let menu = GlobalMenu(place: chain, items: [try item("Burrito"), try item("Taco"), try item("Quesadilla")])
        #expect(PlacePage.of(nil, chain: menu)?.menu.count == 3)

        let taco = try #require(menu.items[1].found)
        store.log([FoodEntry(menu.items[1].helping.portion, day: today, minute: 720)], keeping: [taco], placing: true)
        try await store.settled()
        let stored = try store.readBlocking(Place.page(chain.id).fetch)
        #expect(stored?.visits.count == 1)
        let page = try #require(PlacePage.of(stored, chain: menu))
        #expect(page.menu.map(\.helping.food.name) == ["Taco", "Burrito", "Quesadilla"])
        #expect(page.menu.map(\.timesLogged) == [1, 0, 0])
        // What the menu offers is not the owner's food until they have it.
        #expect(page.menu.map { $0.found == nil } == [true, false, false])

        _ = store.deletePlace(chain.id)
        store.log([FoodEntry(menu.items[1].helping.portion, day: today, minute: 780)], keeping: [taco], placing: true)
        try await store.settled()
        #expect(try store.readBlocking(Place.page(chain.id).fetch)?.menu.map(\.timesLogged) == [1])
    }

    @Test func aPartOfAnotherItemIsOnTheMenuOnceItIsLoggedByItself() async throws {
        let chain = Place(name: "Burger Chain")
        var bacon = food("Bacon", kind: .dish, per: FoodAmount(servings: 1), [.energy: 60])
        // As the server has it once a sandwich made with it was logged, before this phone has synced that.
        bacon.food.placeID = chain.id
        bacon.food.isArchived = true
        bacon.place = chain
        store.log([FoodEntry(bacon.portion(1), day: today, minute: 720)], keeping: [bacon], placing: true)
        try await store.settled()
        #expect(try store.readBlocking(Place.page(chain.id).fetch)?.menu.map(\.timesLogged) == [1])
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
