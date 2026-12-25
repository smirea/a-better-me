import Foundation

/// A meal bucket the ramble model reads and writes: what a speaker says ("for breakfast") and where a copied meal came
/// from. The log itself has no meals, only minutes (`RambleContext.meal(at:)`).
enum RambleMealKind: String, Codable, CaseIterable, Hashable, Sendable {
    case breakfast, lunch, dinner, snack

    /// Where a food said for this meal lands when no clock time was said.
    var defaultMinute: Int {
        switch self {
        case .breakfast: 8 * 60
        case .lunch: 12 * 60 + 30
        case .snack: 15 * 60 + 30
        case .dinner: 19 * 60
        }
    }

    var title: String { rawValue.capitalized }
}

/// A logged entry the speaker can point back at: its id, food name, and a short serving ("0.5 cup").
struct RambleLogged: Codable, Hashable, Sendable {
    var id: String
    var name: String
    var serving: String
}

struct RambleMeal: Codable, Hashable, Sendable {
    var id: String
    var day: CalendarDay
    var meal: RambleMealKind
    var entries: [RambleLogged]
}

/// `RambleRequest` in `server/src/food/ramble.ts`.
struct RambleRequest: Encodable, Hashable, Sendable {
    struct Shown: Encodable, Hashable, Sendable {
        var item: Int
        var options: [String]
    }

    var transcript: String
    var today: CalendarDay
    /// "HH:MM", 24-hour.
    var time: String
    var meals: [RambleMeal]
    var usual: [RambleLogged]
    var shown: [Shown]
}

/// How much of a food was said or seen, as the server's models answer it: a measure, or a word the food may have a size
/// for.
struct SpokenAmount: Hashable, Decodable, Sendable {
    var quantity: Double
    var unit: String

    /// The unit as `RambleItem` has it: nothing for a count of the food itself.
    var word: String { unit == "piece" ? "" : unit }
}

/// One line of the model's list, parsed at the boundary: the server's empty strings become nil and its clock a minute.
struct RambleItem: Decodable, Hashable, Sendable {
    enum Kind: String, Decodable, Sendable {
        case food, copy
    }

    /// A part of the food the speaker left out (0) or had another share of, by its name.
    struct Change: Decodable, Hashable, Sendable {
        var name: String
        var part: Double
    }

    var kind: Kind
    var name: String
    /// 0 when no amount was said.
    var amount: Double
    /// "g", "cup", "slice", or "" for a count of the food itself.
    var unit: String
    var changes: [Change]
    var ref: String?
    /// A multiple of the `ref`'s logged serving ("only half the potatoes" is 0.5); 1 otherwise.
    var scale: Double
    var copy: String?
    var except: [String]
    /// Days from today, 0 or less; nil when the speaker named no day, so the row follows the logger's day.
    var day: Int?
    var meal: RambleMealKind?
    var minute: Int?
    var options: Bool
    /// The transcript's words this item came from, as the model quoted them; it may be empty or misquoted.
    var said: String

    init(
        kind: Kind = .food, name: String = "", amount: Double = 0, unit: String = "", changes: [Change] = [], ref: String? = nil,
        scale: Double = 1, copy: String? = nil, except: [String] = [], day: Int? = nil, meal: RambleMealKind? = nil, minute: Int? = nil, options: Bool = false,
        said: String = ""
    ) {
        self.kind = kind
        self.name = name
        self.amount = amount
        self.unit = unit
        self.changes = changes
        self.ref = ref
        self.scale = scale
        self.copy = copy
        self.except = except
        self.day = day
        self.meal = meal
        self.minute = minute
        self.options = options
        self.said = said
    }

    private enum CodingKeys: String, CodingKey {
        case kind, name, amount, changes, ref, scale, copy, except, day, meal, time, options, said
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        kind = try container.decode(Kind.self, forKey: .kind)
        name = try container.decode(String.self, forKey: .name)
        let said = try container.decodeIfPresent(SpokenAmount.self, forKey: .amount)
        amount = said?.quantity ?? 0
        unit = said?.word ?? ""
        changes = try container.decode([Change].self, forKey: .changes)
        ref = try container.decodeIfPresent(String.self, forKey: .ref)
        scale = try container.decode(Double.self, forKey: .scale)
        copy = try container.decodeIfPresent(String.self, forKey: .copy)
        except = try container.decode([String].self, forKey: .except)
        day = try container.decodeIfPresent(Int.self, forKey: .day)
        meal = RambleMealKind(rawValue: try container.decode(String.self, forKey: .meal))
        minute = Self.minute(try container.decode(String.self, forKey: .time))
        options = try container.decode(Bool.self, forKey: .options)
        self.said = try container.decodeIfPresent(String.self, forKey: .said) ?? ""
    }

    /// What a row's own choices (a pick, a serving, a removal) hold to: a food's name, or a copy's meal.
    var identity: String { kind == .copy ? "copy \(copy ?? "")" : name }

    static func minute(_ clock: String) -> Int? {
        let parts = clock.split(separator: ":")
        guard parts.count == 2, let hour = Int(parts[0]), let minute = Int(parts[1]), (0..<24).contains(hour), (0..<60).contains(minute) else { return nil }
        return hour * 60 + minute
    }
}

struct RambleOutline: Decodable, Hashable, Sendable {
    var items: [RambleItem]
}
