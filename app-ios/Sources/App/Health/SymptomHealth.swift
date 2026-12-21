import Foundation
import GRDB
import HealthKit
import os

extension Symptom {
    var type: HKCategoryType {
        HKCategoryType(HKCategoryTypeIdentifier(rawValue: "HKCategoryTypeIdentifier" + rawValue.prefix(1).uppercased() + rawValue.dropFirst()))
    }
}

/// A single anchored stream reads all symptoms, including types that have no chip yet. Only local
/// actions enter the write queue. An imported sample can never echo back to its author.
enum SymptomHealth {
    private static let catalog = Dictionary(uniqueKeysWithValues: Symptom.allCases.map { ($0.type.identifier, $0) })
    static let types = Set(Symptom.allCases.map(\.type))
    private static let health = HealthStore.shared
    private static let logger = Logger(subsystem: "com.stefan.a-better-me", category: "symptoms")

    static func read(into store: LocalStore) async {
        do {
            let data = try await store.read { try Data.fetchOne($0, sql: "SELECT data FROM _symptom_anchor WHERE id = 1") }
            let anchor = try data.flatMap { try NSKeyedUnarchiver.unarchivedObject(ofClass: HKQueryAnchor.self, from: $0) }
            let query = HKAnchoredObjectQueryDescriptor(
                predicates: types.map { .categorySample(type: $0) }, anchor: anchor
            )
            for try await result in query.results(for: health) {
                try Task.checkCancellation()
                let samples = result.addedSamples.compactMap { sample -> HealthSymptom? in
                    guard let symptom = catalog[sample.categoryType.identifier], let value = symptom.answers.convert(sample.value) else { return nil }
                    let source = HealthSource(sample.sourceRevision.source)
                    let logID = source.isThisApp ? sample.metadata?[HKMetadataKeySyncIdentifier] as? String : nil
                    return HealthSymptom(id: sample.uuid, symptom: symptom, value: value, start: sample.startDate,
                                         end: sample.endDate, source: source, logID: logID)
                }
                let removed = result.deletedObjects.map(\.uuid)
                let next = try NSKeyedArchiver.archivedData(withRootObject: result.newAnchor, requiringSecureCoding: true)
                try await store.write { db in
                    for sample in samples { try LocalStore.put(sample, in: db) }
                    for id in removed { _ = try HealthSymptom.deleteOne(db, key: HealthSymptom.key(id)) }
                    try db.execute(sql: "INSERT OR REPLACE INTO _symptom_anchor (id, data) VALUES (1, ?)", arguments: [next])
                }.value
            }
        } catch {
            if !Task.isCancelled { logger.error("Symptom import failed: \(String(describing: error))") }
        }
    }

    static func write(from store: LocalStore) async {
        let pool = store.database.pool
        do {
            let changes = ValueObservation.tracking(SymptomWrite.pending).removeDuplicates().values(in: pool)
            for try await batch in changes {
                for item in batch {
                    try Task.checkCancellation()
                    let type = item.symptom.type
                    guard health.authorizationStatus(for: type) == .sharingAuthorized else { continue }
                    // The rest of a batch can be stale by the time the first HealthKit save completes.
                    if batch.count > 1 {
                        let version = try await store.read { db in
                            try Int64.fetchOne(db, sql: "SELECT version FROM _pending_symptoms WHERE id = ?", arguments: [item.key])
                        }
                        guard version == item.version else { continue }
                    }
                    do {
                        if let value = item.value {
                            guard item.date <= .now, let raw = item.symptom.answers.convert(value) else { continue }
                            let sample = HKCategorySample(type: type, value: raw, start: item.date, end: item.date, metadata: [
                                HKMetadataKeySyncIdentifier: item.key, HKMetadataKeySyncVersion: item.version, HKMetadataKeyWasUserEntered: true,
                            ])
                            try await health.save(sample)
                        } else {
                            let match = HKQuery.predicateForObjects(withMetadataKey: HKMetadataKeySyncIdentifier, allowedValues: [item.key])
                            _ = try await health.deleteObjects(of: type, predicate: match)
                        }
                        try await store.write { try item.finish(in: $0) }.value
                    } catch {
                        logger.error("Symptom export failed: \(String(describing: error))")
                    }
                }
            }
        } catch {
            if !Task.isCancelled { logger.error("Symptom observation failed: \(String(describing: error))") }
        }
    }
}
