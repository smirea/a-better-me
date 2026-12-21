import Charts
import Feedback
import SwiftUI

/// One ping's last 30 days: what it adds up to, a bar per day, and each log with its note. The Pings tab and the
/// ping's Dashboard card push it.
struct PingHistoryView: View {
    let pingID: UUID
    @Environment(\.localToday) private var localToday
    @Environment(\.dayReset) private var dayReset

    var body: some View {
        // A return can change the time zone without changing the local date.
        let _ = dayReset
        let today = localToday.date(in: .current)
        Content(pingID: pingID, now: today).id(today)
    }

    private struct Content: View {
        let pingID: UUID
        @Environment(LocalStore.self) private var store
        @Environment(Toasts.self) private var toasts
        @Environment(\.dismiss) private var dismiss
        @Observe private var history: PingHistory
        @State private var editing: Ping?

        init(pingID: UUID, now: Date) {
            self.pingID = pingID
            _history = Observe(PingHistory.recent(pingID, now: now, calendar: .current))
        }

        var body: some View {
            let steps = history.ping?.kind.steps ?? []
            ScrollView {
                VStack(alignment: .leading, spacing: 24) {
                    VStack(alignment: .leading, spacing: 16) {
                        stats(steps)
                        chart(steps)
                    }
                    if !history.logs.isEmpty {
                        TruncatedList("Last 30 Days", items: history.logs) { log in
                            PingLogRow(log: log, steps: steps, symptom: log.symptom ?? symptom)
                                .padding(.vertical, 12)
                                .rowSwipeActions(trailing: log.isImported ? [] : [.destructive("Delete") { store.deletePingLog(log, toasts: toasts) }], fullSwipe: true)
                        } destination: {
                            PingLogsView(pingID: pingID, steps: steps, symptom: symptom)
                        }
                    }
                    // The list links to every log only when it is cut short, so a ping with few logs this month, or
                    // none, gets its own way to the older ones.
                    if history.logs.count <= Int(TruncatedList<PingLog, EmptyView, EmptyView>.visibleRows.rounded(.up)) {
                        NavigationLink("All History") { PingLogsView(pingID: pingID, steps: steps, symptom: symptom) }
                            .font(AppFont.rowTitle)
                            .underline()
                            .foregroundStyle(Theme.textPrimary)
                            .frame(maxWidth: .infinity, alignment: .trailing)
                    }
                }
                .padding(.horizontal, Theme.margin)
                .padding(.vertical, 8)
            }
            .background(Theme.background)
            .detailTitle(history.ping?.name ?? "")
            .toolbar {
                ToolbarItem(placement: .primaryAction) {
                    Button("Edit Ping", systemImage: "pencil") { editing = history.ping }
                }
            }
            .sheet(item: $editing) { PingEditor(ping: $0) }
            .onChange(of: history.ping == nil) { _, deleted in
                if deleted { dismiss() }
            }
            .feedback(self)
        }

        private var symptom: Symptom? { history.ping?.symptom }

        private func stats(_ steps: [String]) -> some View {
            HStack(alignment: .top) {
                if steps.isEmpty {
                    let current = history.days.last
                    let count = history.count(days: 1)
                    StatView(title: symptom != nil ? "Latest Today" : "Today", value: count > 0 && symptom == nil ? String(count) : current?.latest ?? "--")
                    StatView(title: "7 Days", value: "\(history.count(days: 7))")
                    StatView(title: "30 Days", value: "\(history.count(days: 30))")
                } else {
                    StatView(title: "Latest", value: history.logs.first.map { "\($0.value)" } ?? "--")
                    StatView(title: "7-Day Average", value: history.weekAverage?.niceText ?? "--")
                    StatView(title: "30-Day Average", value: history.monthAverage?.niceText ?? "--")
                }
            }
            .feedback("Stats")
        }

        private func chart(_ steps: [String]) -> some View {
            let days = history.days
            let noons = days.map { $0.date.addingTimeInterval(12 * 3600) }
            return Chart(Array(days.enumerated()), id: \.offset) { index, day in
                if steps.isEmpty, day.count == 0, day.latest != nil {
                    PointMark(x: .value("Day", noons[index], unit: .day), y: .value("Value", 0.0))
                        .symbol(.circle.strokeBorder(lineWidth: 1.5)).foregroundStyle(history.ping?.tint ?? Theme.ping)
                }
                BarMark(
                    x: .value("Day", noons[index], unit: .day),
                    y: .value("Value", steps.isEmpty ? Double(day.count) : day.average ?? 0),
                    width: .ratio(0.7)
                )
                .foregroundStyle(history.ping?.tint ?? Theme.ping)
            }
            .chartYScale(domain: 0...Double(steps.isEmpty ? max(days.map(\.count).max() ?? 0, 1) : steps.count))
            .chartXAxis {
                AxisMarks(values: .stride(by: .day, count: 7)) { _ in
                    AxisValueLabel(format: .dateTime.month(.abbreviated).day()).foregroundStyle(Theme.textSecondary)
                }
            }
            .themedYAxis()
            .chartScrubbing(noons) { index in
                let day = days[index]
                let value = steps.isEmpty ? (day.count > 0 ? String(day.count) : day.latest ?? "--") : day.average?.niceText ?? "--"
                return ChartCallout(
                    title: day.date.formatted(.dateTime.weekday(.abbreviated).month(.abbreviated).day()),
                    lines: [ChartCallout.Line(label: steps.isEmpty ? "Occurrences" : "Average", value: value, color: history.ping?.tint ?? Theme.ping)]
                        + (steps.isEmpty && day.count > 0 && day.latest != nil ? [ChartCallout.Line(label: "Latest", value: day.latest ?? "--", color: Theme.textSecondary)] : [])
                )
            }
            .frame(height: 160)
            .accessibilityLabel("\(history.ping?.name ?? "Ping") by day")
            .feedback("Chart")
        }
    }
}

/// Every log of a ping, newest first. Read off the main thread, since a ping logged several times a day holds
/// thousands of rows within a year.
private struct PingLogsView: View {
    let pingID: UUID
    let steps: [String]
    let symptom: Symptom?
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @State private var logs: [PingLog] = []
    @State private var loaded = false

    var body: some View {
        List {
            ThemedSection {
                ForEach(logs) { log in
                    PingLogRow(log: log, steps: steps, symptom: log.symptom ?? symptom)
                        .swipeActions {
                            if !log.isImported {
                                Button("Delete", role: .destructive) {
                                    logs.removeAll { $0.id == log.id }
                                    store.deletePingLog(log, toasts: toasts) {
                                        logs = (logs + [log]).sorted { $0.loggedAt > $1.loggedAt }
                                    }
                                }
                            }
                        }
                }
            }
        }
        .flatList()
        .overlay {
            if loaded, logs.isEmpty { ContentUnavailableView("No Logs", systemImage: "clock") }
        }
        .detailTitle("History")
        .task {
            let query = PingLog.history(pingID)
            logs = (try? await store.read(query.fetch)) ?? []
            loaded = true
        }
        .feedback(self)
    }
}

private struct PingLogRow: View {
    let log: PingLog
    let steps: [String]
    let symptom: Symptom?

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 12) {
            RowLabel(
                title: Text(log.loggedAt.formatted(.dateTime.weekday(.abbreviated).month(.abbreviated).day().hour().minute())).monospacedDigit(),
                detail: log.note.isEmpty ? log.source.map { Text($0) } : Text(log.note)
            )
            Spacer(minLength: 8)
            if steps.isEmpty {
                Text((symptom?.answers ?? .presence).label(log.value)).font(AppFont.rowTitle)
            } else if steps.indices.contains(log.value - 1) {
                Text(steps[log.value - 1]).font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary).lineLimit(1)
                Text("\(log.value)").font(AppFont.number(16))
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .contentShape(.rect)
        .accessibilityElement(children: .combine)
        .feedback(self)
    }
}
