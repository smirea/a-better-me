import Foundation
import GRDB

/// One stretch of a supplement's plan: a dose of `count` servings, how often, and at what time, from `start` through
/// `end`. A dose change or a schedule change from a day on ends one and starts the next, so the list reads as the
/// supplement's history.
struct SupplementRegimen: Hashable, Sendable {
    enum Timing: String, Codable, CaseIterable, Sendable {
        case morning, afternoon, evening

        var title: String { rawValue.capitalized }
    }

    enum Schedule: Codable, Hashable, Sendable {
        case daily
        /// ISO weekdays, Monday 1, sorted: one to six of them, since none or all seven is `daily`.
        case weekdays([Int])
        /// Every `n` days, `n` at least 2, counted from the last dose taken or skipped (`SupplementRegimen.isDue`).
        case interval(Int)
        /// Never due: logged when taken.
        case asNeeded

        /// `weekdays` normalized: none or all seven is every day.
        static func on(_ days: some Sequence<Int>) -> Schedule {
            let days = Set(days).filter { (1...7).contains($0) }.sorted()
            return days.isEmpty || days.count == 7 ? .daily : .weekdays(days)
        }

        /// Every `n` days, every day for 1 or less.
        static func every(_ n: Int) -> Schedule {
            n <= 1 ? .daily : .interval(n)
        }
    }

    /// What "from now on" changes: how often, when, and how much.
    struct Plan: Codable, Hashable, Sendable {
        var schedule: Schedule = .daily
        var timing: Timing?
        var count: Double = 1
    }

    var start: CalendarDay
    /// The last day it is taken; none while it goes on.
    var end: CalendarDay?
    var count: Double = 1
    var timing: Timing?
    var schedule = Schedule.daily
    /// Ids of `Tag` rows, such as the protocol this range belonged to.
    var tags: [UUID]?
    /// Days off inside the range, oldest first. Nil on rows written before pausing existed.
    var pauses: [Pause]?

    init(start: CalendarDay, end: CalendarDay? = nil, plan: Plan = Plan()) {
        self.start = start
        self.end = end
        count = plan.count
        timing = plan.timing
        schedule = plan.schedule
    }

    var plan: Plan {
        get { Plan(schedule: schedule, timing: timing, count: count) }
        set {
            schedule = newValue.schedule
            timing = newValue.timing
            count = newValue.count
        }
    }

    /// No servings from `start` through `end`, the last day off, which is absent while it is paused indefinitely.
    struct Pause: Codable, Hashable, Sendable {
        var start: CalendarDay
        var end: CalendarDay?

        func spans(_ day: CalendarDay) -> Bool {
            start <= day && end.map { day <= $0 } != false
        }
    }

    enum PauseLength: Hashable, Sendable {
        case indefinitely, week, untilNextWeek
        /// Back on that day.
        case until(CalendarDay)

        /// The last day off for a pause from `today`.
        func end(from today: CalendarDay) -> CalendarDay? {
            switch self {
            case .indefinitely: nil
            case .week: today.adding(days: 6)
            case .untilNextWeek: today.monday.adding(days: 6)
            case let .until(day): Swift.max(today, day.adding(days: -1))
            }
        }
    }

    func spans(_ day: CalendarDay) -> Bool {
        start <= day && end.map { day <= $0 } != false
    }

    /// In its range and not paused: the days it can be taken on, due or not.
    func isOn(_ day: CalendarDay) -> Bool {
        spans(day) && pauses?.contains { $0.spans(day) } != true
    }

    /// Whether a dose is due on `day`. `lastDose` is the last day before it with a dose taken or skipped: every few days
    /// counts from it, so a dose taken late or early moves the ones after it. One from before this regimen counts only
    /// while its next dose would still fall inside it, so a dose change splitting a regimen keeps the rhythm, and a
    /// regimen started long after the last dose starts on its first day.
    func isDue(on day: CalendarDay, lastDose: CalendarDay?) -> Bool {
        guard isOn(day) else { return false }
        switch schedule {
        case .daily: return true
        case let .weekdays(days): return days.contains(day.weekday)
        case .asNeeded: return false
        case let .interval(n):
            let anchor = lastDose.flatMap { $0.adding(days: n) > start ? $0 : nil } ?? start
            let gap = anchor.days(to: day)
            return gap >= 0 && gap % n == 0
        }
    }
}

extension SupplementRegimen: Codable {
    /// Every day, weekdays, every few days, and as needed share `weekdays`, which rows written before the others existed
    /// always have: an empty list with no `every` and no `asNeeded` is every day.
    private enum CodingKeys: String, CodingKey {
        case start, end, count, timing, weekdays, every, asNeeded, tags, pauses
    }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        start = try container.decode(CalendarDay.self, forKey: .start)
        end = try container.decodeIfPresent(CalendarDay.self, forKey: .end)
        count = try container.decode(Double.self, forKey: .count)
        timing = try container.decodeIfPresent(Timing.self, forKey: .timing)
        tags = try container.decodeIfPresent([UUID].self, forKey: .tags)
        pauses = try container.decodeIfPresent([Pause].self, forKey: .pauses)
        if try container.decodeIfPresent(Bool.self, forKey: .asNeeded) == true {
            schedule = .asNeeded
        } else if let every = try container.decodeIfPresent(Int.self, forKey: .every) {
            schedule = .every(every)
        } else {
            schedule = .on(try container.decodeIfPresent([Int].self, forKey: .weekdays) ?? [])
        }
    }

    func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(start, forKey: .start)
        try container.encodeIfPresent(end, forKey: .end)
        try container.encode(count, forKey: .count)
        try container.encodeIfPresent(timing, forKey: .timing)
        try container.encodeIfPresent(tags, forKey: .tags)
        try container.encodeIfPresent(pauses, forKey: .pauses)
        switch schedule {
        case .daily: try container.encode([Int](), forKey: .weekdays)
        case let .weekdays(days): try container.encode(days, forKey: .weekdays)
        case let .interval(n):
            try container.encode([Int](), forKey: .weekdays)
            try container.encode(n, forKey: .every)
        case .asNeeded:
            try container.encode([Int](), forKey: .weekdays)
            try container.encode(true, forKey: .asNeeded)
        }
    }
}

extension [SupplementRegimen.Pause] {
    /// The pause that has today off. One still to come is not it, so it never hides the one running.
    func current(on today: CalendarDay) -> SupplementRegimen.Pause? {
        first { $0.spans(today) }
    }

    /// Takes today off and the days `length` names after it, replacing a pause already running.
    mutating func pause(_ length: SupplementRegimen.PauseLength, on today: CalendarDay) {
        resume(on: today)
        append(SupplementRegimen.Pause(start: today, end: length.end(from: today)))
    }

    /// Ends the pause that has today off yesterday, so today is back on. One that began today is dropped.
    mutating func resume(on today: CalendarDay) {
        guard let index = firstIndex(where: { $0.spans(today) }) else { return }
        if self[index].start >= today {
            remove(at: index)
        } else {
            self[index].end = today.adding(days: -1)
        }
    }

    /// The pauses as they fall before `day`, cut to end the day before it.
    func before(_ day: CalendarDay) -> [SupplementRegimen.Pause] {
        let last = day.adding(days: -1)
        return compactMap { pause in
            guard pause.start <= last else { return nil }
            return SupplementRegimen.Pause(start: pause.start, end: Swift.min(pause.end ?? last, last))
        }
    }

    /// The pauses as they fall from `day` on, cut to start on it.
    func from(_ day: CalendarDay) -> [SupplementRegimen.Pause] {
        compactMap { pause in
            guard pause.end.map({ $0 >= day }) != false else { return nil }
            return SupplementRegimen.Pause(start: Swift.max(pause.start, day), end: pause.end)
        }
    }
}

/// A row of the synced `supplements` table: a pill from the owner's library, its label, and its plan over time.
struct Supplement: Stamped {
    static let table = "supplements"

    struct Serving: Codable, Hashable, Sendable {
        var quantity: Double = 1
        var unit = "capsule"
    }

    /// A Supplement Facts row, per serving. A proprietary blend's ingredient has no amount.
    struct Component: Codable, Hashable, Sendable {
        var name: String
        var amount: Double?
        var unit: String?
    }

    /// One supplement inside a supplement group/stack, with how many servings of it one dose of the group includes.
    /// Stores a snapshot of `name` and `serving` so history still reads if the member supplement is later deleted.
    struct Member: Codable, Hashable, Identifiable, Sendable {
        var supplementID: UUID
        var name: String
        var serving: Serving
        var count: Double = 1

        var id: UUID { supplementID }

        init(supplementID: UUID, name: String, serving: Serving, count: Double = 1) {
            self.supplementID = supplementID
            self.name = name
            self.serving = serving
            self.count = count
        }

        init(_ supplement: Supplement, count: Double = 1) {
            self.init(supplementID: supplement.id, name: supplement.name, serving: supplement.serving, count: count)
        }
    }

    enum Status: Hashable, Sendable { case taking, paused, upcoming, stopped }

    var id = UUID()
    var name: String
    var brand: String?
    /// Where it is bought.
    var url: String?
    var serving = Serving()
    var components: [Component] = []
    /// Oldest first.
    var regimens: [SupplementRegimen] = []
    var note = ""
    /// Its pictures' ids, in order. The first is the one lists show. Their bytes are files (`PictureFiles`).
    var images: [UUID] = []
    /// Ids of `Tag` rows.
    var tags: [UUID] = []
    /// Grouped member supplements when this supplement is a stack; empty for an individual supplement.
    var members: [Member] = []
    /// Whether to send a Time Sensitive reminder when a scheduled dose hasn't been logged yet.
    var notify = false
    /// Optional per-supplement reminder time (minutes since midnight); nil uses Settings' time for its Time of Day.
    var notifyMinute: Int?
    var createdAt = Date.now
    var updatedAt = Date.now

    var isGroup: Bool { !members.isEmpty }

    init(name: String) {
        self.name = name
    }

    init(row: Row) throws {
        id = try row.uuid("id")
        name = row["name"]
        brand = row["brand"]
        url = row["url"]
        serving = try row.json("serving")
        components = try row.json("components")
        regimens = try row.json("regimens")
        note = row["note"] ?? ""
        images = try row.json("images")
        tags = try row.json("tags")
        members = row["members"] != nil ? try row.json("members") : []
        notify = row.flag("notify")
        notifyMinute = row["notify_minute"]
        createdAt = try row.instant("created_at")
        updatedAt = try row.instant("updated_at")
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = key
        container["name"] = name
        container["brand"] = brand
        container["url"] = url
        container["serving"] = try RowJSON.text(serving)
        container["components"] = try RowJSON.text(components)
        container["regimens"] = try RowJSON.text(regimens)
        container["note"] = note
        // As row ids are written, lowercase, where `UUID`'s own encoding is uppercase.
        container["images"] = try RowJSON.text(images.map { Self.key($0) })
        container["tags"] = try RowJSON.text(tags.map(Tag.key))
        container["members"] = try RowJSON.text(members)
        container["notify"] = notify
        container["notify_minute"] = notifyMinute
        container["created_at"] = Instant.text(createdAt)
        container["updated_at"] = Instant.text(updatedAt)
    }
}

/// Per-member adjustment for a group supplement on a single day, stored on `supplement_doses.alterations`.
/// Parallels `IngredientAlteration`: no `count` means removed/excluded for that day; no `originalCount` means added.
struct SupplementAlteration: Codable, Hashable, Identifiable, Sendable {
    enum Change: Hashable, Sendable {
        case kept, changed, removed, added
    }

    var supplementID: UUID
    var name: String
    var serving: Supplement.Serving
    var originalCount: Double?
    var count: Double?

    var id: UUID { supplementID }
    var isRemoved: Bool { count == nil }

    init(supplementID: UUID, name: String, serving: Supplement.Serving, originalCount: Double?, count: Double?) {
        self.supplementID = supplementID
        self.name = name
        self.serving = serving
        self.originalCount = originalCount
        self.count = count
    }

    init(kept member: Supplement.Member) {
        self.init(
            supplementID: member.supplementID, name: member.name, serving: member.serving,
            originalCount: member.count, count: member.count
        )
    }

    var change: Change {
        switch (originalCount, count) {
        case let (original?, current?): Self.same(original, current) ? .kept : .changed
        case (nil, _?): .added
        default: .removed
        }
    }

    static func same(_ lhs: Double, _ rhs: Double) -> Bool {
        abs(lhs - rhs) <= 1e-9 * max(abs(lhs), abs(rhs), 1)
    }
}

extension [SupplementAlteration] {
    static func unaltered(_ members: [Supplement.Member]) -> Self {
        members.map(SupplementAlteration.init(kept:))
    }

    var isAltered: Bool { contains { $0.change != .kept } }
    var activeCount: Int { count { !$0.isRemoved } }
    var normalized: Self? { isAltered ? self : nil }

    /// Toggles a member between excluded (`count == nil`) and restored (`originalCount` or `1`).
    func toggling(_ memberID: UUID) -> Self {
        map { line in
            guard line.supplementID == memberID else { return line }
            var copy = line
            copy.count = line.isRemoved ? (line.originalCount ?? 1) : nil
            return copy
        }
    }

    /// Sets one member's serving count for this day, restoring it if it was removed.
    func settingCount(_ count: Double, for memberID: UUID) -> Self {
        map { line in
            guard line.supplementID == memberID else { return line }
            var copy = line
            copy.count = count
            return copy
        }
    }
}

/// A row of the synced `tags` table: a label supplements and their regimens are grouped under, such as a protocol.
struct Tag: Stamped {
    static let table = "tags"

    var id = UUID()
    var name: String
    /// `#rrggbb`.
    var color: String
    var note = ""
    var createdAt = Date.now
    var updatedAt = Date.now

    init(name: String, color: String) {
        self.name = name
        self.color = color
    }

    init(row: Row) throws {
        id = try row.uuid("id")
        name = row["name"]
        color = row["color"]
        note = row["note"] ?? ""
        createdAt = try row.instant("created_at")
        updatedAt = try row.instant("updated_at")
    }

    func encode(to container: inout PersistenceContainer) throws {
        container["id"] = key
        container["name"] = name
        container["color"] = color
        container["note"] = note
        container["created_at"] = Instant.text(createdAt)
        container["updated_at"] = Instant.text(updatedAt)
    }
}
