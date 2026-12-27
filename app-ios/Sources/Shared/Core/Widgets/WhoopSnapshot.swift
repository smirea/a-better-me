import Foundation

/// A WHOOP day's scores: what the Dashboard's rings and the WHOOP widgets draw. The keys are the agent API's, so a
/// widget decodes a row of `GET /api/whoop-days` as one.
struct WhoopSnapshot: AppGroupFile, Equatable, Sendable {
    /// The day WHOOP files the cycle under, `YYYY-MM-DD`. A cycle starts when the owner falls asleep, so after midnight
    /// the latest one is still yesterday's.
    let id: String
    /// When the server read it from WHOOP, as ISO 8601 UTC text, which sorts by time.
    let syncedAt: String
    var sleepScore: Int?
    var recoveryScore: Int?
    var strain: Double?
    var strainTarget: Double?
    var strainTargetLow: Double?
    var strainTargetHigh: Double?
    var hrvMs: Double?
    var kilojoules: Double?

    static let maxStrain = 21.0

    static var url: URL? { AppGroup.url("Widgets/whoop.json") }

    /// The fresher of this and the shared file, which it replaces when newer: the app's copy can be behind what a widget
    /// already fetched, and the other way around. The two are separate processes, so the check and the write are one
    /// coordinated step.
    func keepingNewest() throws -> WhoopSnapshot {
        guard let url = Self.url else { throw CocoaError(.fileNoSuchFile) }
        var refused: NSError?
        var result = Result<WhoopSnapshot, any Error>.success(self)
        NSFileCoordinator().coordinate(writingItemAt: url, options: .forMerging, error: &refused) { _ in
            result = Result {
                if let saved = Self.load(), saved.syncedAt > syncedAt { return saved }
                try save()
                return self
            }
        }
        if let refused { throw refused }
        return try result.get()
    }

    var calories: Double? { kilojoules.map { $0 / 4.184 } }

    /// "Yesterday" or "Fri, Dec 25" for scores that aren't today's, else nil.
    func dayLabel(today: CalendarDay = .today) -> String? {
        CalendarDay(id).flatMap { $0 == today ? nil : $0.title(today: today) }
    }
}

/// The strap's charge as the app last read it over Bluetooth. WHOOP's servers don't have it, and a widget can't use
/// Bluetooth.
struct WhoopBattery: AppGroupFile, Equatable, Sendable {
    let percent: Int
    let readAt: Date

    static var url: URL? { AppGroup.url("Widgets/whoop-battery.json") }

    /// A day after the reading: a strap loses several percent a day.
    var expiresAt: Date { readAt.addingTimeInterval(86_400) }

    static func current(now: Date = .now) -> WhoopBattery? {
        load().flatMap { now < $0.expiresAt ? $0 : nil }
    }
}
