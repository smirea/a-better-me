@testable import Core
import Testing

struct WhoopKeyStatTests {
    @Test("A WHOOP statistic charts as the number its display text stands for", arguments: [
        ("8,420", 8420, .number), ("180.5", 180.5, .number), ("45%", 45, .percent), ("7:45", 7.75, .hours), ("--", nil, .number),
    ] as [(String, Double?, WhoopKeyStat.Reading.Unit)])
    func reading(text: String, value: Double?, unit: WhoopKeyStat.Reading.Unit) {
        let stat = WhoopKeyStat(key: "KEY", title: "KEY", value: text)
        #expect(stat.reading == value.map { WhoopKeyStat.Reading(value: $0, unit: unit) })
    }
}
