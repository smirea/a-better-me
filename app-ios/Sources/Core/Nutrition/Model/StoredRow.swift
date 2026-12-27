import Foundation
import GRDB

/// Rows as JSON by column, the way sync carries them: the foods the server finds (`FoodAnswer`), and what an unsaved
/// draft keeps so it reads the same after a relaunch.
struct StoredRow<Record: SyncedRecord>: Codable {
    let record: Record

    init(_ record: Record) { self.record = record }

    init(from decoder: any Decoder) throws {
        let columns = try decoder.singleValueContainer().decode([String: Value].self)
        // The server's own rows are camelCase, and a food that is not stored yet has no dates.
        var row = Dictionary(columns.map { ($0.key.replacing(/[A-Z]/) { "_\($0.output.lowercased())" }, $0.value.stored) }, uniquingKeysWith: { first, _ in first })
        for column in ["created_at", "updated_at"] where row[column] == nil { row[column] = Instant.text(Date(timeIntervalSince1970: 0)).databaseValue }
        record = try Record(row: Row(row))
    }

    func encode(to encoder: any Encoder) throws {
        var container = encoder.singleValueContainer()
        try container.encode(record.databaseDictionary.mapValues(Value.init))
    }

    private indirect enum Value: Codable {
        case null, flag(Bool), number(Double), text(String), list([Value]), object([String: Value])

        init(_ value: DatabaseValue) {
            self = switch value.storage {
            case let .int64(number): .number(Double(number))
            case let .double(number): .number(number)
            case let .string(text): .text(text)
            case .null, .blob: .null
            }
        }

        init(from decoder: any Decoder) throws {
            let container = try decoder.singleValueContainer()
            if container.decodeNil() {
                self = .null
            } else if let text = try? container.decode(String.self) {
                self = .text(text)
            } else if let flag = try? container.decode(Bool.self) {
                self = .flag(flag)
            } else if let number = try? container.decode(Double.self) {
                self = .number(number)
            } else if let list = try? container.decode([Value].self) {
                self = .list(list)
            } else {
                self = .object(try container.decode([String: Value].self))
            }
        }

        func encode(to encoder: any Encoder) throws {
            var container = encoder.singleValueContainer()
            switch self {
            case .null: try container.encodeNil()
            case let .flag(flag): try container.encode(flag)
            case let .number(number): try container.encode(number)
            case let .text(text): try container.encode(text)
            case let .list(list): try container.encode(list)
            case let .object(object): try container.encode(object)
            }
        }

        /// A list or an object is its text in SQLite.
        var stored: DatabaseValue {
            switch self {
            case .null: .null
            case let .flag(flag): flag.databaseValue
            case let .number(number): number.databaseValue
            case let .text(text): text.databaseValue
            case .list, .object: (try? RowJSON.text(self))?.databaseValue ?? .null
            }
        }
    }
}

extension FoodBook: Codable {
    private enum Key: String, CodingKey { case foods, versions, products }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: Key.self)
        self.init(
            foods: try container.decode([StoredRow<Food>].self, forKey: .foods).map(\.record),
            versions: try container.decode([StoredRow<FoodVersion>].self, forKey: .versions).map(\.record),
            products: try container.decode([StoredRow<FoodProduct>].self, forKey: .products).map(\.record)
        )
    }

    func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: Key.self)
        try container.encode(foods.values.map(StoredRow.init), forKey: .foods)
        try container.encode(versions.values.map(StoredRow.init), forKey: .versions)
        try container.encode(products.values.map(StoredRow.init), forKey: .products)
    }
}

extension FoundFood {
    /// It as one of its first size, or at `amount`, read from itself.
    func helping(_ amount: FoodAmount? = nil) -> Helping? {
        var book = FoodBook()
        book.add(self)
        return try? book.helping(of: food.id, amount, product: product?.id)
    }
}

extension FoundPart: Codable {
    private enum Key: String, CodingKey { case id, food, version }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: Key.self)
        id = try container.decode(String.self, forKey: .id)
        food = try container.decode(StoredRow<Food>.self, forKey: .food).record
        version = try container.decode(StoredRow<FoodVersion>.self, forKey: .version).record
    }

    func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: Key.self)
        try container.encode(id, forKey: .id)
        try container.encode(StoredRow(food), forKey: .food)
        try container.encode(StoredRow(version), forKey: .version)
    }
}

extension FoundFood: Codable {
    private enum Key: String, CodingKey { case food, version, product, parts, place }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: Key.self)
        self.init(
            try container.decode(StoredRow<Food>.self, forKey: .food).record, try container.decode(StoredRow<FoodVersion>.self, forKey: .version).record,
            product: try container.decodeIfPresent(StoredRow<FoodProduct>.self, forKey: .product)?.record, parts: try container.decode([FoundPart].self, forKey: .parts),
            place: try container.decodeIfPresent(StoredRow<Place>.self, forKey: .place)?.record
        )
    }

    func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: Key.self)
        try container.encode(StoredRow(food), forKey: .food)
        try container.encode(StoredRow(version), forKey: .version)
        try container.encodeIfPresent(product.map(StoredRow.init), forKey: .product)
        try container.encode(parts, forKey: .parts)
        try container.encodeIfPresent(place.map(StoredRow.init), forKey: .place)
    }
}
