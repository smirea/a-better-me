import Foundation

/// What a barcode, a package's photos, or a hit of the branded search is: the rows to store, and why there are no numbers
/// when there are none. One shape for all three (`FoundFood` in `server/src/food/found.ts`).
struct FoodAnswer: Decodable, Hashable, Sendable {
    var food: Food
    /// Nil when its numbers can't be used, for `problem`.
    var version: FoodVersion?
    var problem: String?
    var product: FoodProduct?
    var parts: [FoundPart] = []
    /// The server has the food already.
    var isSaved = false

    /// The food this package is one more of: one that is there, or a plain one, which is nobody's own.
    var known: FoundFood? { isSaved || food.kind == .plain ? found : nil }

    /// The rows to store, once there are numbers to trust.
    var found: FoundFood? { version.map { FoundFood(food, $0, product: product, parts: parts) } }

    private enum Key: String, CodingKey { case food, version, problem, product, parts }
    private struct Saved: Decodable { let saved: Bool }
    private struct Part: Decodable {
        let id: String
        let food: StoredRow<Food>
        let version: StoredRow<FoodVersion>
        let estimated: Bool
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: Key.self)
        food = try container.decode(StoredRow<Food>.self, forKey: .food).record
        isSaved = try container.decode(Saved.self, forKey: .food).saved
        version = try container.decodeIfPresent(StoredRow<FoodVersion>.self, forKey: .version)?.record
        problem = try container.decodeIfPresent(String.self, forKey: .problem)
        product = try container.decodeIfPresent(StoredRow<FoodProduct>.self, forKey: .product)?.record
        parts = try container.decode([Part].self, forKey: .parts).map { FoundPart(id: $0.id, food: $0.food.record, version: $0.version.record, isEstimated: $0.estimated) }
    }

    init(_ found: FoundFood) {
        (food, version, product, parts) = (found.food, found.version, found.product, found.parts)
    }

    init(_ food: Food, problem: String, product: FoodProduct? = nil) {
        (self.food, self.problem, self.product) = (food, problem, product)
    }
}

/// Branded foods by barcode and by name. The app reaches Open Food Facts only through our server
/// (`server/src/food/`), which answers with the rows to store, so the phone never parses Open Food Facts itself.
protocol BrandedFoodSource: Sendable {
    /// The food a 14-digit barcode is, with its package, nil when nobody knows it. A package that agrees with a food
    /// there is comes as that food.
    func food(barcode: String) async throws -> FoodAnswer?
    func search(_ query: String, limit: Int) async throws -> [FoodAnswer]
}

/// `GET /api/food-database/...` with the bundled owner token, the same server and token sync uses.
struct FoodDatabaseClient: BrandedFoodSource {
    static let live = FoodDatabaseClient(endpoint: AppEnvironment.apiURL.appending(path: "api/food-database"), token: AppEnvironment.ownerToken)

    let endpoint: URL
    let token: String
    var session = URLSession.shared

    func food(barcode: String) async throws -> FoodAnswer? {
        let (data, response) = try await get(endpoint.appending(path: "barcode/\(barcode)"))
        if response.statusCode == 404 { return nil }
        return try decode(FoodAnswer.self, data, response)
    }

    func search(_ query: String, limit: Int) async throws -> [FoodAnswer] {
        let url = endpoint.appending(path: "search").appending(queryItems: [
            URLQueryItem(name: "q", value: query), URLQueryItem(name: "limit", value: String(limit)),
        ])
        let (data, response) = try await get(url)
        return try decode([FoodAnswer].self, data, response)
    }

    /// The server asks Open Food Facts and then a model, up to 25 seconds together, before it gives up.
    private func get(_ url: URL) async throws -> (Data, HTTPURLResponse) {
        var request = URLRequest(url: url, timeoutInterval: 30)
        request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        let (data, response) = try await session.data(for: request)
        guard let response = response as? HTTPURLResponse else { throw URLError(.badServerResponse) }
        return (data, response)
    }

    private func decode<T: Decodable>(_: T.Type, _ data: Data, _ response: HTTPURLResponse) throws -> T {
        guard response.statusCode == 200 else { throw URLError(.badServerResponse, userInfo: ["status": response.statusCode]) }
        return try JSONDecoder().decode(T.self, from: data)
    }
}
