import Foundation
import GRDB

extension Supplement {
    /// The library by name. Rows are small, since a picture's bytes are a file.
    static let all = DatabaseQuery([Supplement]()) { db in
        try Supplement.fetchAll(db).sorted { $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending }
    }

    static func one(_ id: UUID) -> DatabaseQuery<Supplement?> {
        DatabaseQuery(nil) { try Supplement.fetchOne($0, key: key(id)) }
    }
}

/// What a day's supplements read besides the library: the day's rows, and per supplement the last day before it with a
/// dose taken or skipped, which every-few-days plans count from.
struct SupplementDayLog: Equatable, Sendable {
    var doses: [UUID: SupplementDose] = [:]
    var lastDoses: [UUID: CalendarDay] = [:]

    static func on(_ day: CalendarDay) -> DatabaseQuery<SupplementDayLog> {
        DatabaseQuery(SupplementDayLog()) { db in
            let doses = try SupplementDose.filter(Column("day") == day.description).fetchAll(db)
            return try SupplementDayLog(
                doses: Dictionary(doses.map { ($0.supplementID, $0) }) { first, _ in first },
                lastDoses: SupplementDayLog.lastDoses(before: day, in: db)
            )
        }
    }

    static func lastDoses(before day: CalendarDay, supplement: UUID? = nil, in db: Database) throws -> [UUID: CalendarDay] {
        let only = supplement.map { "AND supplement_id = '\(Supplement.key($0))'" } ?? ""
        let rows = try Row.fetchAll(
            db,
            sql: "SELECT supplement_id, MAX(day) AS day FROM supplement_doses WHERE day < ? AND status != 'planned' \(only) GROUP BY supplement_id",
            arguments: [day.description]
        )
        return Dictionary(rows.compactMap { row -> (UUID, CalendarDay)? in
            guard let id = UUID(uuidString: row["supplement_id"]), let day = CalendarDay(row["day"] as String) else { return nil }
            return (id, day)
        }) { first, _ in first }
    }
}

/// A supplement page's log: its newest doses, how many it has, and what its next due day needs.
struct SupplementPageLog: Equatable, Sendable {
    var recent: [SupplementDose] = []
    var total = 0
    var lastDose: CalendarDay?
    /// Days from today on with a dose taken or skipped.
    var settled: Set<CalendarDay> = []
    /// Today's row, whose dose the page's next dose may be.
    var upcoming: [CalendarDay: SupplementDose] = [:]

    static let recentLimit = 7

    static func of(_ id: UUID, today: CalendarDay) -> DatabaseQuery<SupplementPageLog> {
        DatabaseQuery(SupplementPageLog()) { db in
            let mine = SupplementDose.filter(Column("supplement_id") == Supplement.key(id))
            let ahead = try mine.filter(Column("day") >= today.description).fetchAll(db)
            return try SupplementPageLog(
                recent: mine.filter(Column("status") != SupplementDose.Status.planned.rawValue)
                    .order(Column("day").desc).limit(recentLimit).fetchAll(db),
                total: mine.filter(Column("status") != SupplementDose.Status.planned.rawValue).fetchCount(db),
                lastDose: SupplementDayLog.lastDoses(before: today, supplement: id, in: db)[id],
                settled: Set(ahead.filter(\.settles).map(\.day)),
                upcoming: Dictionary(ahead.map { ($0.day, $0) }) { first, _ in first }
            )
        }
    }
}

extension SupplementDose {
    /// Every dose taken or skipped, newest first, for a page's See All.
    static func history(of id: UUID) -> DatabaseQuery<[SupplementDose]> {
        DatabaseQuery([]) { db in
            try SupplementDose.filter(Column("supplement_id") == Supplement.key(id))
                .filter(Column("status") != Status.planned.rawValue)
                .order(Column("day").desc).fetchAll(db)
        }
    }
}

/// Snapshot of supplements, recent doses, and prior settled dates needed by both the Food Log check-in drawer and the
/// Time Sensitive notification scheduler.
struct SupplementTrackerSnapshot: Equatable, Sendable {
    var supplements: [Supplement] = []
    var doses: [SupplementDose] = []
    /// Latest settled dose strictly before `windowStart` per supplement, for every-N-days cadence accuracy.
    var lastDosesBefore: [UUID: CalendarDay] = [:]
    var settings = NutritionSettings.Supplements()

    static func window(from start: CalendarDay) -> DatabaseQuery<SupplementTrackerSnapshot> {
        DatabaseQuery(SupplementTrackerSnapshot()) { try fetch($0, from: start) }
    }

    static func fetch(_ db: Database, from start: CalendarDay) throws -> SupplementTrackerSnapshot {
        let supplements = try Supplement.fetchAll(db)
            .sorted { $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending }
        let doses = try SupplementDose.filter(Column("day") >= start.description).fetchAll(db)
        let lastBefore = try SupplementDayLog.lastDoses(before: start, in: db)
        let appSettings = try AppSettings.fetchOne(db, key: AppSettings.rowID)?.nutrition.supplements ?? NutritionSettings.Supplements()
        return SupplementTrackerSnapshot(supplements: supplements, doses: doses, lastDosesBefore: lastBefore, settings: appSettings)
    }
}

extension Tag {
    static let byID = DatabaseQuery([UUID: Tag]()) { db in
        try Dictionary(uniqueKeysWithValues: Tag.fetchAll(db).map { ($0.id, $0) })
    }
}

extension LocalStore {
    /// Inserts or updates the supplement, whose `images` says which pictures it has. `pictures` holds the ones that may
    /// be new: those it names and lacks are queued for upload before the row that lists them is written, and the files
    /// of ones it no longer names are dropped.
    func saveSupplement(_ supplement: Supplement, adding pictures: [NewPicture] = []) {
        write { try Self.save(supplement, adding: pictures, in: $0) }
    }

    /// Saves a supplement group and optionally ends the standalone schedules of its active member supplements
    /// yesterday so they aren't duplicated on the Food Log.
    func saveSupplementGroup(
        _ group: Supplement,
        adding pictures: [NewPicture] = [],
        stopMemberSchedules: [UUID] = [],
        on today: CalendarDay = .today
    ) {
        write { db in
            try Self.save(group, adding: pictures, in: db)
            for memberID in stopMemberSchedules {
                guard var member = try Supplement.fetchOne(db, key: Supplement.key(memberID)) else { continue }
                let before = member
                member.stop(on: today)
                guard member.regimens != before.regimens else { continue }
                member.updatedAt = .now
                try member.update(db, from: before)
            }
        }
    }

    func setSupplementNotify(_ id: UUID, enabled: Bool) {
        edit(Supplement.self, id: id) { $0.notify = enabled }
    }

    func setSupplementNotifyMinute(_ id: UUID, minute: Int?) {
        edit(Supplement.self, id: id) { $0.notifyMinute = minute }
    }

    nonisolated static func save(_ supplement: Supplement, adding pictures: [NewPicture] = [], in db: Database) throws {
        var saved = supplement
        saved.updatedAt = .now
        let stored = try Supplement.fetchOne(db, key: saved.key)?.images ?? []
        for picture in pictures where saved.images.contains(picture.id) && !stored.contains(picture.id) {
            try PictureFiles.shared.add(picture)
        }
        try put(saved, in: db)
        for id in stored where !saved.images.contains(id) { PictureFiles.shared.remove(id) }
    }

    /// Deletes it with its doses; Undo puts both back.
    @discardableResult
    func deleteSupplement(_ id: UUID) -> RestorePoint {
        restorably { db, point in
            let images = try Supplement.fetchOne(db, key: Supplement.key(id))?.images ?? []
            try point.delete(SupplementDose.self, where: "supplement_id", is: Supplement.key(id), in: db)
            try point.delete(Supplement.self, id: id, in: db)
            point.dropPictures(images)
        }
    }

    func setSupplementPlan(_ id: UUID, _ plan: SupplementRegimen.Plan, from day: CalendarDay = .today) {
        edit(Supplement.self, id: id) { $0.setPlan(plan, from: day) }
    }

    func pauseSupplement(_ id: UUID, _ length: SupplementRegimen.PauseLength, on today: CalendarDay = .today) {
        edit(Supplement.self, id: id) { $0.pause(length, on: today) }
    }

    func resumeSupplement(_ id: UUID, on today: CalendarDay = .today) {
        edit(Supplement.self, id: id) { $0.resume(on: today) }
    }

    func stopSupplement(_ id: UUID, on today: CalendarDay = .today) {
        edit(Supplement.self, id: id) { $0.stop(on: today) }
    }

    func startSupplement(_ id: UUID, on today: CalendarDay = .today) {
        edit(Supplement.self, id: id) { $0.start(on: today) }
    }

    /// Writes the day's dose row of `supplement` as `write` says, or deletes it for `clear`.
    func writeDose(_ write: DaySupplement.Write, of supplement: UUID, on day: CalendarDay) {
        writeDoses([(write, supplement, day)])
    }

    /// Writes multiple supplement day rows in one transaction (such as "Take All" or "Mark All Taken" in Check-In).
    func writeDoses(_ entries: [(write: DaySupplement.Write, supplement: UUID, day: CalendarDay)]) {
        guard !entries.isEmpty else { return }
        write { db in
            for entry in entries {
                let id = SupplementDose.id(entry.supplement, on: entry.day)
                switch entry.write {
                case .clear:
                    _ = try SupplementDose.deleteOne(db, key: id)
                case let .put(status, amount, alterations):
                    var dose = try SupplementDose.fetchOne(db, key: id)
                        ?? SupplementDose(supplementID: entry.supplement, day: entry.day, status: status, amount: amount, alterations: alterations)
                    dose.status = status
                    dose.amount = amount
                    dose.alterations = alterations?.normalized
                    dose.updatedAt = .now
                    try Self.put(dose, in: db)
                }
            }
        }
    }
}
