import Foundation
import Testing
@testable import Core

struct SymptomTests {
    @MainActor @Test("Drawer corrections keep one local Health identity and note within ten minutes on each logged day")
    func drawerCorrections() async throws {
        let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: folder) }
        let store = try LocalStore(unsyncedAt: folder.appending(path: "drawer.sqlite"))
        var ping = Ping(name: "Headache", icon: "bolt", kind: .boolean)
        ping.symptom = .headache
        store.savePing(ping)
        let start = day("2026-11-19", 12)
        let sample = HealthSymptom(id: UUID(), symptom: .headache, value: 2, start: start, end: start,
                                   source: HealthSource(bundle: "com.apple.Health", name: "Health"), logID: nil)
        try await store.write { db in try HealthSymptom.apply([sample], deleted: [], in: db) }.value
        let first = PingLog(pingID: ping.id, value: 1, at: start + 1)
        let other = PingLog(pingID: ping.id, value: 0, at: start - 86400)
        store.logFromDrawer(first)
        store.editPingLog(first.id) { $0.note = "after lunch" }
        store.logFromDrawer(other)
        for offset in [2, 3, 601, 602] {
            store.logFromDrawer(PingLog(pingID: ping.id, value: offset == 601 ? 4 : 0, at: start + Double(offset)))
        }
        let logs = try await store.write(PingLog.history(ping.id).fetch).value
        #expect(logs.map(\.value) == [0, 4, 2, 0])
        #expect(logs.dropFirst().map(\.id) == [first.id, sample.id, other.id])
        let shown = PingStatus.statuses([ping], logs: logs, drawerTime: start + 601)
        let corrected = try #require(shown.first?.last)
        #expect(corrected.id == first.id)
        #expect(corrected.note == "after lunch")
        #expect(corrected.loggedAt == first.loggedAt)
        let writes = try await store.read(SymptomWrite.pending)
        #expect(writes.count == 3)
        #expect(writes.first { $0.key == first.key }?.value == 4)
    }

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

    @Test func catalogReservesUsedTypesAndOnlyOffersUnambiguousLinks() {
        let headache = Ping(name: " headache ", icon: "bolt", kind: .boolean)
        let sleep = Ping(name: "Sleep Changes", icon: "moon", kind: .range(["Bad", "Good"]))
        var nausea = Ping(name: "Custom", icon: "circle", kind: .boolean)
        nausea.symptom = .nausea
        let options = SymptomOption.available([headache, sleep, nausea], counts: [.fatigue: 5])
        #expect(options.count == 38)
        #expect(options[0].match == headache)
        #expect(options[1].id == .fatigue)
        #expect(!options.contains { $0.id == .nausea })
        #expect(options.compactMap(\.match) == [headache])
        let other = Ping(name: "Headache", icon: "bandage", kind: .boolean)
        #expect(SymptomOption.available([headache, other], counts: [:]).compactMap(\.match).isEmpty)
    }

    @Test func aNegativeCanBePickedAndClearedInABatch() {
        var picks = PingSelection()
        let id = UUID()
        picks.toggle(id, value: 0)
        picks.pick(id)
        #expect(picks.logs().map(\.value) == [0])
        picks.toggle(id, value: 0)
        #expect(picks.isEmpty)
    }

    @MainActor @Test func laterGrantsCanRevealOlderHistoryAndOnlyExplicitDeletionsRemoveIt() async throws {
        let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: folder) }
        let store = try LocalStore(unsyncedAt: folder.appending(path: "grants.sqlite"))
        let source = HealthSource(bundle: "com.apple.Health", name: "Health")
        let now = day("2026-11-19", 12)
        let before = now.addingTimeInterval(-86400)
        let recent = HealthSymptom(id: UUID(), symptom: .headache, value: 1, start: now, end: now, source: source, logID: nil)
        let older = HealthSymptom(id: UUID(), symptom: .nausea, value: 2, start: before, end: before, source: source, logID: nil)
        var ping = Ping(name: "Migraine", icon: "bolt", kind: .boolean)
        ping.symptom = .headache
        store.savePing(ping)
        let catalog = SymptomOption.catalog(excluding: ping.id)
        let counts = try await store.write { db in
            try HealthSymptom.apply([recent], deleted: [], in: db)
            try HealthSymptom.apply([], deleted: [], in: db)
            try HealthSymptom.apply([older], deleted: [], in: db)
            return try catalog.fetch(db)
        }.value
        #expect(counts.first { $0.id == .headache }?.count == 1)
        #expect(counts.first { $0.id == .nausea }?.count == 1)
        let otherPings = try await store.read(SymptomOption.catalog().fetch)
        #expect(!otherPings.contains { $0.id == .headache })
        let afterDelete = try await store.write { db in
            try HealthSymptom.apply([], deleted: [older.id], in: db)
            return try catalog.fetch(db)
        }.value
        #expect(afterDelete.first { $0.id == .nausea }?.count == 0)
        #expect(afterDelete.first { $0.id == .headache }?.count == 1)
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
        let removed = try await store.read(history.fetch)
        #expect(removed.map(\.value).sorted() == [1, 2])
        toasts.undo()
        let restored = try await store.write(SymptomWrite.pending).value
        #expect(restored.map(\.value) == [3])
        ping.symptom = nil
        store.savePing(ping)
        let local = try await store.write(history.fetch).value
        #expect(local.map(\.value) == [3, 1])
        #expect(local.first?.symptom == .headache)
        let afterUnlink = try await store.read(SymptomWrite.pending)
        #expect(afterUnlink.isEmpty)
        store.deletePing(ping.id)
        var replacement = Ping(name: "Head pain", icon: "bolt", kind: .boolean)
        replacement.symptom = .headache
        store.savePing(replacement)
        let archive = try await store.write(PingLog.history(replacement.id).fetch).value
        #expect(archive.map(\.value).sorted() == [0, 2])
        #expect(archive.allSatisfy { $0.isImported })
    }
}
