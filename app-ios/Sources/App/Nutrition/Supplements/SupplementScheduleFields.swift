import SwiftUI

/// How often and when, the same rows in New Supplement and on a supplement's page: Repeats (every day, days of the
/// week, every few days, as needed), the weekday chips or the interval it picks, and the time of day.
struct SupplementScheduleFields: View {
    @Binding var plan: SupplementRegimen.Plan
    /// The weekday a switch to Days of the Week starts with.
    var today = CalendarDay.today

    private enum Kind: CaseIterable {
        case daily, weekdays, interval, asNeeded

        var title: String {
            switch self {
            case .daily: "Every Day"
            case .weekdays: "Days of the Week"
            case .interval: "Every Few Days"
            case .asNeeded: "As Needed"
            }
        }
    }

    var body: some View {
        Picker("Repeats", selection: kind) {
            ForEach(Kind.allCases, id: \.self) { Text($0.title).tag($0) }
        }
        switch plan.schedule {
        case let .weekdays(days):
            HStack(spacing: 6) {
                ForEach(1...7, id: \.self) { weekday in
                    let isOn = days.contains(weekday)
                    Button {
                        // The last day stays on: none would read as every day.
                        guard !isOn || days.count > 1 else { return }
                        plan.schedule = .on(isOn ? days.filter { $0 != weekday } : days + [weekday])
                    } label: {
                        Chip(title: StrategyFormat.weekdayLetters[weekday - 1], isActive: isOn, width: 36)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(StrategyFormat.weekdayNames[weekday - 1])
                    .accessibilityAddTraits(isOn ? .isSelected : [])
                }
            }
        case let .interval(n):
            Stepper(value: Binding { n } set: { plan.schedule = .every($0) }, in: 2...90) {
                Text("Every \(n) days").monospacedDigit()
            }
        case .daily, .asNeeded:
            EmptyView()
        }
        if plan.schedule != .asNeeded {
            Picker("Time of Day", selection: $plan.timing) {
                Text("Any Time").tag(SupplementRegimen.Timing?.none)
                ForEach(SupplementRegimen.Timing.allCases, id: \.self) { Text($0.title).tag(Optional($0)) }
            }
        }
    }

    private var kind: Binding<Kind> {
        Binding {
            switch plan.schedule {
            case .daily: .daily
            case .weekdays: .weekdays
            case .interval: .interval
            case .asNeeded: .asNeeded
            }
        } set: { kind in
            switch kind {
            case .daily: plan.schedule = .daily
            case .weekdays: plan.schedule = .weekdays([today.weekday])
            case .interval: plan.schedule = .interval(2)
            case .asNeeded:
                // One write, since the page saves each one; and no time, since its picker hides and could not clear it.
                plan = SupplementRegimen.Plan(schedule: .asNeeded, timing: nil, count: plan.count)
            }
        }
    }
}
