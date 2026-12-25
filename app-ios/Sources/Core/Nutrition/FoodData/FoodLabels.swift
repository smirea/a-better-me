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
        // A store's own code reads as nothing without its store.
        if read.barcode.isEmpty, let id = product?.id, id.allSatisfy(\.isNumber) { read.barcode = id }
        guard let found = answer.found, let helping = found.helping() else { return read }
        if let ingredients = found.version.ingredients ?? product?.label?.ingredients { read.ingredients = ingredients }
        // Of a food there already is, the label keeps what it prints itself.
        read.read(per: product?.label?.per ?? found.version.contents.per, nutrients: product?.label?.nutrients ?? found.version.contents.nutrients ?? [:], sizes: food.sizes)
        read.parts = helping.parts
        read.energyUnit = .kcal
        read.source = found.version.source == .usda ? .label : found.version.source
        return read
    }

    /// Takes a new read of the photos, except where the owner changed a field since `baseline`, the draft as the last
    /// read (or the editor's opening) left it. Name, brand, store, ingredients, and the parts each move alone. The serving moves as one, since its fields only mean something together;
    /// each nutrient moves alone, so fixing calories by hand keeps that fix through a read of one more photo, and energy
    /// moves with its unit, so a kcal read never lands in a field switched to kJ.
    mutating func merge(_ read: FoodDraft, over baseline: FoodDraft) {
        if name == baseline.name { name = read.name }
        if brand == baseline.brand { brand = read.brand }
        if store == baseline.store { store = read.store }
        if ingredients == baseline.ingredients { ingredients = read.ingredients }
        if parts == baseline.parts { parts = read.parts }
        source = read.source
        if servingFields == baseline.servingFields {
            basis = read.basis
            servingWeight = read.servingWeight
            servingWeightUnit = read.servingWeightUnit
            servingQuantity = read.servingQuantity
            servingName = read.servingName
            servingSize = read.servingSize
            sizes = read.sizes
        }
        if nutrients[.energy] == baseline.nutrients[.energy], energyUnit == baseline.energyUnit {
            nutrients[.energy] = read.nutrients[.energy]
            energyUnit = read.energyUnit
        }
        for id in Set(read.nutrients.keys).union(baseline.nutrients.keys) where id != .energy && nutrients[id] == baseline.nutrients[id] {
            nutrients[id] = read.nutrients[id]
        }
    }

    private var servingFields: [String] {
        [basis.rawValue, servingWeight, servingWeightUnit.rawValue, servingQuantity, servingName]
            + sizes.flatMap { [$0.id.uuidString, $0.name, $0.weight] }
    }
}
