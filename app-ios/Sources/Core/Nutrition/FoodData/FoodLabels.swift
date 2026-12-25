import Foundation

/// Posts package photos to one of the server's label routes with the bundled owner token, the same server and token
/// sync uses, and decodes what the model read.
struct LabelClient<Label: Decodable & Sendable>: Sendable {
    let endpoint: URL
    let token: String
    var session = URLSession.shared

    private struct Body: Encodable {
        struct Image: Encodable {
            let image: String
            let mediaType = "image/jpeg"
        }

        let images: [Image]
        let barcode: String?
    }

    /// `barcode` is the package's when it was scanned, as 14 digits.
    func read(jpegs: [Data], barcode: String? = nil) async throws -> Label {
        // A label took 5 to 6 seconds in testing; more photos take longer.
        let body = Body(images: jpegs.map { Body.Image(image: $0.base64EncodedString()) }, barcode: barcode)
        return try await session.post(body, to: endpoint, token: token, timeout: 60)
    }
}

extension LabelClient where Label == FoodAnswer {
    /// `POST /api/food-database/label`.
    static var live: Self {
        Self(endpoint: AppEnvironment.apiURL.appending(path: "api/food-database/label"), token: AppEnvironment.ownerToken)
    }
}

extension FoodDraft {
    /// This draft with what the label or a barcode's page says written over it.
    func reading(_ answer: FoodAnswer) -> FoodDraft {
        var read = self
        let (food, product) = (answer.food, answer.product)
        read.name = product?.name ?? food.name
        if let brand = product?.brand ?? food.brand { read.brand = brand }
        if let store = product?.store { read.store = store }
        // A store's own label is `<store>-<item code>`, and a short code is printed with zeros before it, unless it is
        // one off a scale's label.
        if read.barcode.isEmpty, let code = product?.id.split(separator: "-").last {
            let isWeighed = code.first == "2" && (6...7).contains(code.count)
            read.barcode = String(repeating: "0", count: isWeighed ? 0 : max(0, 8 - code.count)) + code
        }
        read.known = answer.known
        guard let found = answer.found, let helping = found.helping() else { return read }
        if let ingredients = found.version.ingredients ?? product?.label?.ingredients { read.ingredients = ingredients }
        // Of a food there already is, the label keeps what it prints itself.
        read.read(per: product?.label?.per ?? found.version.contents.per, nutrients: product?.label?.nutrients ?? found.version.contents.nutrients ?? [:], sizes: food.sizes)
        read.parts = helping.parts
        read.energyUnit = .kcal
        read.source = found.version.source == .usda ? .label : found.version.source
        return read
    }
}
