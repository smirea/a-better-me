import HealthKit
import SwiftUI

struct StepActivities: View {
    @Observe private var sessions: [StepActivity]?
    @Binding var sections: [Date: [StepActivity]]
    let totals: [DatedValue]
    let calendar: Calendar
    @Environment(\.scenePhase) private var phase

    init(interval: DateInterval, calendar: Calendar, totals: [DatedValue], sections: Binding<[Date: [StepActivity]]>) {
        _sessions = Observe(StepActivity.query(interval, calendar: calendar), async: true)
        _sections = sections
        self.totals = totals
        self.calendar = calendar
    }

    var body: some View {
        LazyVStack(alignment: .leading, spacing: 12) {
            ForEach(sections.keys.sorted(by: >), id: \.self) { day in
                Text(day, format: .dateTime.weekday(.wide).month().day()).font(.headline)
                ForEach(sections[day] ?? []) { activity in
                    HStack {
                        Image(systemName: activity.kind.systemImage).frame(width: 24)
                        Text(activity.title)
                        Text(activity.start, style: .time).foregroundStyle(.secondary)
                        Spacer(minLength: 4)
                        Text(activity.steps.map { "\($0.formatted()) steps" } ?? "—").monospacedDigit()
                    }
                    .accessibilityElement(children: .combine)
                }
            }
        }
        .task(id: Inputs(sessions: sessions, totals: totals, active: phase == .active)) {
            guard phase == .active, let sessions, !Task.isCancelled else { return }
            // Neighbouring windows share almost all their days. Keep their labels while the new edge loads.
            var counts: [String: Int] = [:]
            for day in sections.values {
                for activity in day { counts[activity.id] = activity.steps }
            }
            publish(sessions, counts: counts)
            guard HealthStore.isAvailable else { return }
            for session in sessions {
                if Task.isCancelled { return }
                if counts[session.id] != nil && !calendar.isDateInToday(session.start) { continue }
                do { counts[session.id] = try await Self.count(session) } catch { continue }
            }
            guard !Task.isCancelled else { return }
            publish(sessions, counts: counts)
        }
    }

    private struct Inputs: Equatable {
        var sessions: [StepActivity]?
        var totals: [DatedValue]
        var active: Bool
    }

    private func publish(_ sessions: [StepActivity], counts: [String: Int]) {
        var remaining = Dictionary(uniqueKeysWithValues: totals.map { ($0.date, Int($0.value.rounded())) })
        var result: [Date: [StepActivity]] = [:]
        for var session in sessions {
            let day = calendar.startOfDay(for: session.start)
            if let count = counts[session.id], let available = remaining[day], count <= available {
                session.steps = count
                remaining[day] = available - count
            }
            result[day, default: []].append(session)
        }
        if sections != result { sections = result }
    }

    // A statistics bucket clips samples that straddle a session edge and merges phone and watch sources.
    private static func count(_ session: StepActivity) async throws -> Int? {
        let start = session.start
        let seconds = Int(session.end.timeIntervalSince(start))
        guard seconds > 0 else { return nil }
        let predicate = HKQuery.predicateForSamples(withStart: start, end: session.end)
        let query = HKStatisticsCollectionQueryDescriptor(
            predicate: .quantitySample(type: HKQuantityType(.stepCount), predicate: predicate),
            options: .cumulativeSum, anchorDate: start, intervalComponents: DateComponents(second: seconds)
        )
        let collection = try await query.result(for: HealthStore.shared)
        return collection.statistics(for: start)?.sumQuantity().map { Int($0.doubleValue(for: .count()).rounded()) }
    }
}

struct StepBarInterior: View {
    let bar: StepBar
    let activities: [StepActivity]
    let slot: CGFloat
    let scale: CGFloat
    let detailed: Bool

    var body: some View {
        let width = slot * StepBarLabels.barRatio
        let height = bar.steps * scale
        let detail = StepBarLabels.detail(bar)
        let occupied = activities.reduce(0) { $0 + CGFloat($1.steps ?? 0) * scale }
        VStack(spacing: 0) {
            ForEach(activities) { activity in
                if let steps = activity.steps, steps > 0 {
                    let size = CGFloat(steps) * scale
                    Rectangle().fill(.black.opacity(0.18))
                        .overlay(alignment: .bottom) { Color.black.opacity(0.4).frame(height: min(1, size)) }
                        .overlay {
                            if width >= 20, size >= 18 {
                                VStack(spacing: 1) {
                                    Image(systemName: activity.kind.systemImage)
                                    if size >= 35 && width >= 32 {
                                        Text(steps.formatted()).lineLimit(1).minimumScaleFactor(0.7)
                                    }
                                }
                                .font(.system(size: 12, weight: .bold)).foregroundStyle(Theme.onPrimary)
                            }
                        }
                        .frame(height: size)
                }
            }
            Spacer(minLength: 0)
            if detailed, height - occupied >= detail.height + 10, StepBarLabels.fitsInside(bar, slot: slot) {
                detail.view.padding(.bottom, 5)
            }
        }
        .frame(width: width, height: height)
        .clipShape(UnevenRoundedRectangle(topLeadingRadius: 8, topTrailingRadius: 8, style: .continuous))
    }
}
