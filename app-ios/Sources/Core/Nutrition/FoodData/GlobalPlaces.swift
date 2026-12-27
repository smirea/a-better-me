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
        let place = try container.decode(GlobalPlace.self, forKey: .place).place
        items = try container.decode([FoodAnswer].self, forKey: .items).compactMap { answer in
            guard var found = answer.found, let helping = found.helping() else { return nil }
            found.place = place
            return PlaceMenuItem(helping: helping, timesLogged: 0, found: found)
        }
        self.place = place
    }
}

extension FoodDatabaseClient {
    var places: AsyncThrowingStream<[GlobalPlace], any Error> { kept("places") }

    /// Nil for a place that is only the owner's.
    func menu(of place: UUID) async throws -> AsyncThrowingStream<GlobalMenu, any Error>? {
        for try await chains in places { return chains.contains { $0.place.id == place } ? kept("places/\(Place.key(place))") : nil }
        return nil
    }

    /// What the server said last, at once and without a network, then what it says now when that is something else. Throws
    /// only when there is neither.
    private func kept<Answer: Decodable & Sendable>(_ path: String) -> AsyncThrowingStream<Answer, any Error> {
        AsyncThrowingStream { continuation in
            let task = Task.detached {
                let file = URL.cachesDirectory.appending(path: "a-better-me/food-database/\(path).json")
                let old = try? Data(contentsOf: file)
                let answer = old.flatMap { try? JSONDecoder().decode(Answer.self, from: $0) }
                if let answer { continuation.yield(answer) }
                do {
                    let (data, response) = try await get(endpoint.appending(path: path))
                    if data == old, answer != nil { return continuation.finish() }
                    continuation.yield(try decode(Answer.self, data, response))
                    try FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
                    try data.write(to: file, options: .atomic)
                    continuation.finish()
                } catch {
                    FoodSearch.log.info("Reading \(path) failed: \(String(describing: error))")
                    continuation.finish(throwing: answer == nil ? error : nil)
                }
            }
            continuation.onTermination = { _ in task.cancel() }
        }
    }
}
