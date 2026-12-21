import Foundation
import Testing
@testable import Core

struct SymptomTests {
    @Test func healthsUnspecifiedPositiveAndExplicitAbsenceRoundTripWithoutSwappingOldYesLogs() {
        for symptom in Symptom.allCases {
            let values: [Int] = switch symptom {
            case .appetiteChanges: [1, 0, 2, 3]
            case .moodChanges, .sleepChanges: [1, 0]
            default: [1, 0, 2, 3, 4]
            }
            for (raw, answer) in values.enumerated() {
                #expect(symptom.answers.convert(raw) == answer)
                #expect(symptom.answers.convert(answer) == raw)
            }
            #expect(symptom.answers.convert(values.count) == nil)
        }
    }

    @MainActor @Test func aNegativeChecksInWithoutCountingAnOccurrenceAndHealthNeverEchoesOurEdits() async throws {
        let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: folder) }
        let store = try LocalStore(unsyncedAt: folder.appending(path: "symptom.sqlite"))
        let now = day("2026-11-19", 12)
        var ping = Ping(name: "Headache", icon: "bolt", kind: .boolean)
        let no = PingLog(pingID: ping.id, value: 0, at: now)
        let yes = PingLog(pingID: ping.id, at: now.addingTimeInterval(-60))
        let history = PingLog.history(ping.id)
        store.savePing(ping)
        store.logPings([yes])
        ping.symptom = .headache
        store.savePing(ping)
        store.logPings([no])
        let queue = try await store.write(SymptomWrite.pending).value
        #expect(queue.map(\.value) == [0])
        let sent = try #require(queue.first)
        let rows = try await store.read(history.fetch)
        #expect(rows.map(\.value) == [0, 1])
        #expect(PingStatus.statuses([ping], logs: rows).first?.count == 1)
        #expect(PingTimeline(entries: rows.map { PingEntry(log: $0, ping: ping) }).rows().count == 2)
        let card = PingCard.cards([ping], logs: [no], now: now, calendar: utc)[0]
        #expect(card.negativeDays == [29])
        #expect(card.value == 0)
        let source = HealthSource(bundle: "com.apple.Health", name: "Health")
        store.put(HealthSymptom(id: UUID(), symptom: .headache, value: 2, start: now, end: now, source: source, logID: nil))
        store.put(HealthSymptom(id: UUID(), symptom: .headache, value: 0, start: now, end: now, source: source, logID: no.key))
        store.editPingLog(no.id) { $0.value = 3 }
        let pending = try await store.write { db in
            try sent.finish(in: db)
            return try SymptomWrite.pending(db)
        }.value
        #expect(pending.map(\.value) == [3])
        let all = try await store.read(history.fetch)
        #expect(all.map(\.value).sorted() == [1, 2, 3])
        #expect(all.filter(\.isImported).count == 1)
        let toasts = Toasts()
        store.deletePingLog(no, toasts: toasts)
        let deletion = try await store.write(SymptomWrite.pending).value
        #expect(deletion.map(\.value) == [nil])
        toasts.undo()
        let restored = try await store.write(SymptomWrite.pending).value
        #expect(restored.map(\.value) == [3])
        ping.symptom = nil
        store.savePing(ping)
        let local = try await store.write(history.fetch).value
        #expect(local.map(\.value) == [3, 1])
        #expect(local.first?.symptom == .headache)
    }
}
