import Foundation
import Testing
@testable import Core

struct StepActivityTests {
    @Test("Overlapping recordings share no step time and an overnight activity contributes only its part of each day")
    func attribution() {
        let midnight = day("2026-12-21", 0)
        let window = DateInterval(start: midnight.addingTimeInterval(-3600), end: midnight.addingTimeInterval(3600))
        let walk = StepActivity(id: "walk", title: "Walk", kind: .activity("walking"),
                                start: midnight.addingTimeInterval(-900), end: midnight.addingTimeInterval(900))
        let other = StepActivity(id: "other", title: "Other", kind: .activity("other"),
                                 start: midnight.addingTimeInterval(-7200), end: midnight.addingTimeInterval(1800))
        var mirror = walk
        mirror.source = 1
        mirror.start.addTimeInterval(-120)
        mirror.end.addTimeInterval(90)
        let slices = StepActivity.slices([walk, mirror, other], in: window, calendar: utc)
        #expect(slices.map(\.title) == ["Other", "Walk", "Walk", "Other"])
        #expect(slices.map { $0.end.timeIntervalSince($0.start) } == [900, 900, 900, 2700])
        #expect(slices[1].start == midnight)
        #expect(slices[2].end == midnight)
    }
}
