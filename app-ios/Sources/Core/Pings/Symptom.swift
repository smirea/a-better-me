import Foundation
import GRDB

/// The raw name is the HealthKit identifier suffix with a lowercase initial. It stays stable when a ping is renamed.
enum Symptom: String, CaseIterable, Sendable {
    case abdominalCramps, acne, appetiteChanges, bladderIncontinence, bloating, breastPain, chestTightnessOrPain
    case chills, constipation, coughing, diarrhea, dizziness, drySkin, fainting, fatigue, fever, generalizedBodyAche
    case hairLoss, headache, heartburn, hotFlashes, lossOfSmell, lossOfTaste, lowerBackPain, memoryLapse, moodChanges
    case nausea, nightSweats, pelvicPain, rapidPoundingOrFlutteringHeartbeat, runnyNose, shortnessOfBreath
    case sinusCongestion, skippedHeartbeat, sleepChanges, soreThroat, vaginalDryness, vomiting, wheezing

    var name: String {
        switch self {
        case .rapidPoundingOrFlutteringHeartbeat: "Heart Palpitations"
        case .generalizedBodyAche: "Body Aches"
        case .lossOfSmell: "Loss of Smell"
        case .lossOfTaste: "Loss of Taste"
        case .shortnessOfBreath: "Shortness of Breath"
        case .chestTightnessOrPain: "Chest Tightness or Pain"
        default: rawValue.prefix(1).uppercased() + rawValue.dropFirst().map { $0.isUppercase ? " " + String($0) : String($0) }.joined()
        }
    }

    var answers: PingAnswers {
        switch self {
        case .appetiteChanges: .appetite
        case .moodChanges, .sleepChanges: .presence
        default: .severity
        }
    }

    func matches(_ name: String) -> Bool {
        self.name.caseInsensitiveCompare(name.trimmingCharacters(in: .whitespacesAndNewlines)) == .orderedSame
    }
}

/// Zero is an explicit negative check-in. One preserves the meaning of a tap made before a symptom was linked.
enum PingAnswers: Sendable {
    case presence, severity, appetite

    var labels: [String] {
        switch self {
        case .presence: ["No", "Yes"]
        case .severity: ["None", "Present", "Mild", "Moderate", "Severe"]
        case .appetite: ["No change", "Changed", "Less", "More"]
        }
    }

    func label(_ value: Int) -> String {
        labels.indices.contains(value) ? labels[value] : "Unknown"
    }

    // All three Apple enums use 0 for an unspecified positive and 1 for explicit absence.
    func convert(_ value: Int) -> Int? {
        guard labels.indices.contains(value) else { return nil }
        return value < 2 ? 1 - value : value
    }
}

/// Only offer a one-tap link for an unambiguous, compatible match. A custom scale's numbers have
/// no implied correspondence to a HealthKit severity.
struct SymptomOption: Identifiable, Equatable, Sendable {
    let id: Symptom
    let match: Ping?
    let count: Int

    static func catalog(excluding editing: UUID? = nil) -> DatabaseQuery<[SymptomOption]> {
        DatabaseQuery([]) { db in
            let rows = try Row.fetchAll(db, sql: "SELECT symptom, COUNT(*) AS n FROM health_symptoms GROUP BY symptom")
            var counts: [Symptom: Int] = [:]
            for row in rows {
                if let symptom = Symptom(rawValue: row["symptom"]) { counts[symptom] = row["n"] }
            }
            // Until Done the draft can unlink and reselect its own saved symptom.
            let others = try Ping.ordered(db).filter { $0.id != editing }
            return available(others, counts: counts)
        }
    }

    static func available(_ pings: [Ping], counts: [Symptom: Int]) -> [Self] {
        let used = Set(pings.compactMap(\.symptom))
        let custom = pings.filter { $0.kind == .boolean && $0.symptom == nil }
        return Symptom.allCases.filter { !used.contains($0) }.map { symptom in
            let matches = custom.filter { symptom.matches($0.name) }
            return Self(id: symptom, match: matches.count == 1 ? matches.first : nil, count: counts[symptom] ?? 0)
        }.sorted { left, right in
            if (left.match == nil) != (right.match == nil) { return left.match != nil }
            if left.count != right.count { return left.count > right.count }
            return left.id.name < right.id.name
        }
    }
}

struct HealthSymptom: SyncedRecord {
    static let table = "health_symptoms"
    var id: UUID
    var symptom: Symptom
    var value: Int
    var start: Date
    var end: Date
    var source: HealthSource
    var logID: String?

    /// Omitted samples can be outside the current read grant. Only explicit Health deletions remove rows.
    static func apply(_ samples: [Self], deleted: [UUID], in db: Database) throws {
        for sample in samples { try LocalStore.put(sample, in: db) }
        for id in deleted { _ = try deleteOne(db, key: key(id)) }
    }
}

extension HealthSymptom {
    init(row: Row) throws {
        id = try row.uuid("id")
        guard let type = Symptom(rawValue: row["symptom"]) else { throw RowDecodingError(description: "Unknown symptom") }
        symptom = type
        start = try row.instant("started_at")
        end = try row.instant("ended_at")
        source = HealthSource(bundle: row["source_bundle"], name: row["source"])
        value = row["value"]
        logID = row["log_id"]
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = key
        container["symptom"] = symptom.rawValue
        container["value"] = value
        container["started_at"] = Instant.text(start)
        container["ended_at"] = Instant.text(end)
        container["source"] = source.name
        container["source_bundle"] = source.bundle
        container["log_id"] = logID
    }
}
