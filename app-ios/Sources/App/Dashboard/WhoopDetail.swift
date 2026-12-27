import Observation
import SwiftUI

/// WHOOP's history for the metric charts. `DashboardTab` feeds it, and values derived from it key on `revision`.
@MainActor @Observable
final class WhoopData {
    private(set) var days: [WhoopHistoryDay] = []
    private(set) var revision = 0

    func update(_ days: [WhoopHistoryDay]) {
        guard days != self.days else { return }
        self.days = days
        revision += 1
    }
}

extension WhoopMetric {
    static let restingHeartRate = WhoopMetric.keyStat("RHR", title: "Resting Heart Rate")
    static let heartRateVariability = WhoopMetric.keyStat("HRV", title: "Heart Rate Variability")

    var title: String {
        switch self {
        case .strain: "Strain"
        case .recovery: "Recovery"
        case .sleepPerformance: "Sleep Performance"
        case .sleepDuration: "Sleep"
        case .respiratoryRate: "Respiratory Rate"
        case let .keyStat(_, title): title
        }
    }

    fileprivate var color: Color {
        switch self {
        case .strain: WhoopColor.strain
        case .recovery: WhoopColor.recovery(100)
        case .sleepPerformance, .sleepDuration: WhoopColor.sleep
        case .respiratoryRate, .keyStat: Theme.accent
        }
    }
}

extension WhoopScore {
    var metric: WhoopMetric {
        switch self {
        case .sleep: .sleepPerformance
        case .recovery: .recovery
        case .strain: .strain
        }
    }
}

extension DashboardData {
    /// Strain and recovery share a screen, as they share the week's chart that opens it.
    func whoopDetail(_ metric: WhoopMetric) -> MetricDetail {
        switch metric {
        case .strain, .recovery:
            MetricDetail(title: "Strain & Recovery", tabs: [whoopTab(.strain), whoopTab(.recovery)], footer: .months)
        default:
            MetricDetail(title: metric.title, tabs: [whoopTab(metric)], footer: .months)
        }
    }

    private func whoopTab(_ metric: WhoopMetric) -> MetricTab {
        MetricTab(
            title: metric.title,
            points: whoop.compactMap { day in day.value(metric).map { DatedValue(date: day.day.date(in: calendar), value: $0) } },
            unit: whoopUnit(metric), averageTitle: "Average", summary: .change, style: metric == .strain ? .bar : .line, color: metric.color
        )
    }

    private func whoopUnit(_ metric: WhoopMetric) -> MetricUnit {
        switch metric {
        case .strain: .decimal("")
        case .recovery, .sleepPerformance: .whole("%")
        case .sleepDuration: .duration
        case .respiratoryRate: .decimal("rpm")
        case .keyStat("RHR", _): .whole("bpm")
        case .keyStat("HRV", _): .whole("ms")
        case .keyStat("STEPS", _): .whole("")
        case let .keyStat(id, _):
            switch whoop.last(where: { $0.keyStats[id] != nil })?.keyStats[id]?.unit {
            case .percent: .decimal("%")
            case .hours: .duration
            case .number, nil: .decimal("")
            }
        }
    }
}
