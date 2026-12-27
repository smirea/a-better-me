import Foundation

/// A chain whose whole menu is known (`MENUS` in `server/src/food/menus.ts`): a place for everyone, which is the owner's
/// only once they use it.
struct GlobalPlace: Decodable, Hashable, Sendable {
    let place: Place
    let itemCount: Int

    private enum Key: String, CodingKey { case itemCount }

    init(place: Place, itemCount: Int) {
        (self.place, self.itemCount) = (place, itemCount)
    }

    init(from decoder: any Decoder) throws {
        place = try StoredRow<Place>(from: decoder).record
        itemCount = try decoder.container(keyedBy: Key.self).decode(Int.self, forKey: .itemCount)
    }
}

/// Everything a chain sells.
struct GlobalMenu: Decodable, Hashable, Sendable {
    let place: Place
    let items: [PlaceMenuItem]

    private enum Key: String, CodingKey { case place, items }

    init(place: Place, items: [PlaceMenuItem]) {
        (self.place, self.items) = (place, items)
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: Key.self)
        place = try container.decode(GlobalPlace.self, forKey: .place).place
        items = try container.decode([FoodAnswer].self, forKey: .items).compactMap(\.found).compactMap { found in
            found.helping().map { PlaceMenuItem(helping: $0, timesLogged: 0, found: found) }
        }
    }
}

extension FoodDatabaseClient {
    var places: AsyncStream<[GlobalPlace]> { kept("places") }

    /// Finishes without a menu for a place that is only the owner's.
    func menu(of place: UUID) -> AsyncStream<GlobalMenu> { kept("places/\(Place.key(place))") }

    /// What the server said last, at once and without a network, then what it says now when that is something else.
    private func kept<Answer: Decodable & Sendable>(_ path: String) -> AsyncStream<Answer> {
        AsyncStream { continuation in
            let task = Task.detached {
                defer { continuation.finish() }
                let file = URL.cachesDirectory.appending(path: "a-better-me/food-database/\(path).json")
                let old = try? Data(contentsOf: file)
                if let old, let answer = try? JSONDecoder().decode(Answer.self, from: old) { continuation.yield(answer) }
                do {
                    let (data, response) = try await get(endpoint.appending(path: path))
                    guard response.statusCode != 404, data != old else { return }
                    continuation.yield(try decode(Answer.self, data, response))
                    try FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
                    try data.write(to: file, options: .atomic)
                } catch {
                    FoodSearch.log.info("Reading \(path) failed: \(String(describing: error))")
                }
            }
            continuation.onTermination = { _ in task.cancel() }
        }
    }
}
