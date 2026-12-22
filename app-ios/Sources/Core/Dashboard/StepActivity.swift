import Foundation
import GRDB

struct StepActivity: Identifiable, Hashable, Sendable {
    var id: String
    var title: String
    var kind: TimelineMarker.Kind
    var start: Date
    var end: Date
    var source: Int = 0
    var steps: Int?

    static func query(_ interval: DateInterval, calendar: Calendar) -> DatabaseQuery<[Self]?> {
        DatabaseQuery(nil) { db in
            // Match Strain's source preference. Read only session metadata, never workout blocks or HR series.
            let rows = try Row.fetchAll(db, sql: """
                SELECT * FROM (
                    SELECT 0 AS priority, 'workout/' || id AS key, name, NULL AS type, started_at, ended_at FROM workout_sessions
                    UNION ALL
                    SELECT 1, 'whoop/' || id, name, activity_type, started_at, ended_at FROM whoop_activities
                    UNION ALL
                    SELECT 2, 'health/' || id, NULL, activity_type, started_at, ended_at FROM health_activities
                ) WHERE started_at < ? AND ended_at > ? ORDER BY priority, started_at, key
                """, arguments: [Instant.text(interval.end), Instant.text(interval.start)])
            let sessions = try rows.map { row -> Self in
                let type: String? = row["type"]
                let title: String? = row["name"]
                return Self(id: row["key"], title: title ?? (type ?? "").replacingOccurrences(of: "_", with: " ").capitalized,
                            kind: type.map(TimelineMarker.Kind.activity) ?? .workout,
                            start: try row.instant("started_at"), end: try row.instant("ended_at"), source: row["priority"])
            }
            return slices(sessions, in: interval, calendar: calendar)
        }
    }

    /// Split at local midnight. Earlier sources own shared time, so two recorders can't claim the same steps.
    static func slices(_ sessions: [Self], in window: DateInterval, calendar: Calendar) -> [Self] {
        var days: [Date: [Self]] = [:]
        var kept: [Date: [Self]] = [:]
        for session in sessions {
            // Compare the original times before splitting. A tracker starting early must not add a second row.
            let first = calendar.startOfDay(for: session.start)
            let last = calendar.startOfDay(for: session.end)
            let matches = (kept[first] ?? []) + (first == last ? [] : kept[last] ?? [])
            if matches.contains(where: {
                $0.source != session.source && HealthActivity.sameSession(($0.start, $0.end), (session.start, session.end))
            }) { continue }
            kept[first, default: []].append(session)
            if first != last { kept[last, default: []].append(session) }
            var start = max(session.start, window.start)
            while start < min(session.end, window.end) {
                let day = calendar.dateInterval(of: .day, for: start)!
                let end = min(day.end, session.end, window.end)
                var pieces = [DateInterval(start: start, end: end)]
                for taken in days[day.start] ?? [] {
                    pieces = pieces.flatMap { piece -> [DateInterval] in
                        guard taken.start < piece.end, taken.end > piece.start else { return [piece] }
                        var rest: [DateInterval] = []
                        if piece.start < taken.start { rest.append(DateInterval(start: piece.start, end: taken.start)) }
                        if piece.end > taken.end { rest.append(DateInterval(start: taken.end, end: piece.end)) }
                        return rest
                    }
                }
                for piece in pieces where piece.duration >= HealthActivity.shortest {
                    var slice = session
                    slice.start = piece.start
                    slice.end = piece.end
                    slice.id += "/\(piece.start.timeIntervalSinceReferenceDate)/\(piece.end.timeIntervalSinceReferenceDate)"
                    days[day.start, default: []].append(slice)
                }
                start = end
            }
        }
        return days.values.flatMap { $0 }.sorted { $0.start > $1.start }
    }
}
