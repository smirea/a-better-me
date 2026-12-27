import os
import SwiftUI
import WidgetKit

/// WHOOP's three scores side by side.
struct WhoopRingsWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: WidgetKind.whoopRings, provider: WhoopProvider()) { entry in
            WhoopRingsView(entry: entry).widgetChrome(opening: .dashboard)
        }
        .configurationDisplayName("Sleep, Recovery & Strain")
        .description("Your WHOOP scores and the day's strain target.")
        .supportedFamilies([.systemMedium])
    }
}

/// WHOOP's recovery ring inside its strain ring.
struct WhoopRecoveryStrainWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: WidgetKind.whoopRecoveryStrain, provider: WhoopProvider()) { entry in
            WhoopRecoveryStrainView(entry: entry).widgetChrome(opening: .dashboard)
        }
        .configurationDisplayName("Recovery & Strain")
        .description("WHOOP recovery inside the day's strain and its target.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct WhoopEntry: TimelineEntry {
    let date: Date
    let whoop: WhoopSnapshot?
    let battery: WhoopBattery?

    static let sample = WhoopEntry(
        date: .now,
        whoop: WhoopSnapshot(
            id: CalendarDay.today.description, syncedAt: "", sleepScore: 82, recoveryScore: 87, strain: 15.6, strainTarget: 16.4, strainTargetLow: 15.4,
            strainTargetHigh: 17.6, hrvMs: 152, kilojoules: 9623
        ),
        battery: WhoopBattery(percent: 80, readAt: .now)
    )
}

/// The latest scores from the server, which pulls them from WHOOP every hour, so they stay current while the app is
/// closed. When it can't be reached, the last scores the app or a widget saw.
struct WhoopProvider: TimelineProvider {
    private static let log = Logger(subsystem: "com.stefan.a-better-me", category: "widgets")

    func placeholder(in context: Context) -> WhoopEntry { .sample }

    func getSnapshot(in context: Context, completion: @escaping @Sendable (WhoopEntry) -> Void) {
        guard !context.isPreview else { return completion(.sample) }
        Task { completion(await Self.entries()[0]) }
    }

    func getTimeline(in context: Context, completion: @escaping @Sendable (Timeline<WhoopEntry>) -> Void) {
        Task { completion(Timeline(entries: await Self.entries(), policy: .after(.now.addingTimeInterval(30 * 60)))) }
    }

    /// Now, then the moments the drawing changes without new scores, since a refresh can run late: midnight, when they
    /// become yesterday's, and the battery reading's expiry.
    private static func entries() async -> [WhoopEntry] {
        var whoop = WhoopSnapshot.load()
        do {
            if let fresh = try await fetch() { whoop = try fresh.keepingNewest() }
        } catch {
            log.warning("The WHOOP widget kept its last scores: \(String(describing: error))")
        }
        let now = Date.now
        let changes = [CalendarDay(now).adding(days: 1).date(in: .current), WhoopBattery.current(now: now)?.expiresAt]
        return ([now] + changes.compactMap(\.self).sorted()).map { WhoopEntry(date: $0, whoop: whoop, battery: .current(now: $0)) }
    }

    private static func fetch() async throws -> WhoopSnapshot? {
        struct Page: Decodable { let items: [WhoopSnapshot] }
        var request = URLRequest(url: AppEnvironment.apiURL.appending(path: "api/whoop-days").appending(queryItems: [URLQueryItem(name: "limit", value: "1")]))
        request.setValue("Bearer \(AppEnvironment.ownerToken)", forHTTPHeaderField: "Authorization")
        request.timeoutInterval = 15
        let (data, response) = try await URLSession.shared.data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200 else { throw URLError(.badServerResponse) }
        return try JSONDecoder().decode(Page.self, from: data).items.first
    }
}

private struct WhoopRingsView: View {
    let entry: WhoopEntry

    var body: some View {
        if let whoop = entry.whoop {
            VStack(spacing: 6) {
                WhoopTopRow(entry: entry, whoop: whoop)
                WhoopRingsRow(whoop: whoop)
            }
        } else {
            WidgetNotice.whoop
        }
    }
}

private struct WhoopRecoveryStrainView: View {
    let entry: WhoopEntry
    @Environment(\.widgetFamily) private var family

    var body: some View {
        if let whoop = entry.whoop {
            let recoveryColor = whoop.recoveryScore.map(WhoopColor.recovery) ?? Theme.textTertiary
            let size: CGFloat = family == .systemSmall ? 20 : 22
            let recovery = WhoopValue(text: whoop.recoveryScore.map(String.init), unit: "%", size: size).foregroundStyle(recoveryColor)
            let strain = WhoopValue(text: whoop.strainText, size: size).foregroundStyle(WhoopColor.strain)
            if family == .systemSmall {
                DoubleRing(whoop: whoop, recoveryColor: recoveryColor)
                    // Clears the numbers in the corners, which sit under the ring's curve.
                    .padding(.horizontal, 21)
                    .padding(.bottom, 14)
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                    .overlay(alignment: .topLeading) { WhoopDayLabel(whoop: whoop, today: entry.date, weekdayOnly: true) }
                    .overlay(alignment: .topTrailing) { if let battery = entry.battery { WhoopBatteryLabel(battery: battery, stacked: true) } }
                    .overlay(alignment: .bottomLeading) { recovery }
                    .overlay(alignment: .bottomTrailing) { strain }
                    .padding(-4)
            } else {
                HStack(spacing: 14) {
                    VStack(alignment: .trailing, spacing: 8) {
                        VStack(alignment: .trailing, spacing: 0) { recovery; caption("Recovery", recoveryColor) }
                        VStack(alignment: .trailing, spacing: 0) {
                            caption("HRV", Theme.textSecondary)
                            detail(whoop.hrvMs)
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .trailing)
                    DoubleRing(whoop: whoop, recoveryColor: recoveryColor)
                    VStack(alignment: .leading, spacing: 8) {
                        VStack(alignment: .leading, spacing: 0) { strain; caption("Strain", WhoopColor.strain) }
                        VStack(alignment: .leading, spacing: 0) {
                            caption("Calories", Theme.textSecondary)
                            detail(whoop.calories)
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .frame(maxHeight: .infinity)
                .overlay(alignment: .top) { WhoopTopRow(entry: entry, whoop: whoop) }
            }
        } else {
            WidgetNotice.whoop
        }
    }

    private func caption(_ text: String, _ color: Color) -> some View {
        Text(text).font(AppFont.medium(13)).foregroundStyle(color).lineLimit(1)
    }

    private func detail(_ value: Double?) -> some View {
        Text(value?.wholeText ?? "--").font(AppFont.number(17)).foregroundStyle(Theme.textSecondary).lineLimit(1)
    }
}

/// Strain around recovery.
private struct DoubleRing: View {
    let whoop: WhoopSnapshot
    let recoveryColor: Color

    var body: some View {
        WhoopStrainRing(whoop: whoop, lineWidth: 9) {
            ProgressRing(fraction: Double(whoop.recoveryScore ?? 0) / 100, color: whoop.recoveryScore == nil ? .clear : recoveryColor, track: WhoopColor.track, lineWidth: 9) {
                Color.clear
            }
            .padding(2)
        }
        .aspectRatio(1, contentMode: .fit)
        .accessibilityHidden(true)
    }
}

/// The scores' day when they aren't today's, and the strap's battery.
private struct WhoopTopRow: View {
    let entry: WhoopEntry
    let whoop: WhoopSnapshot

    var body: some View {
        HStack {
            WhoopDayLabel(whoop: whoop, today: entry.date)
            Spacer()
            if let battery = entry.battery { WhoopBatteryLabel(battery: battery) }
        }
    }
}

private struct WhoopDayLabel: View {
    let whoop: WhoopSnapshot
    let today: Date
    /// For the small widget's corner.
    var weekdayOnly = false

    var body: some View {
        if let day = whoop.dayLabel(today: CalendarDay(today)) {
            Text(weekdayOnly ? CalendarDay(whoop.id)?.date.formatted(.dateTime.weekday(.abbreviated)) ?? day : day).font(AppFont.caption(12)).foregroundStyle(Theme.textSecondary).lineLimit(1)
        }
    }
}

private extension WidgetNotice {
    static var whoop: Self { Self(symbol: "waveform.path.ecg", message: "No WHOOP scores yet. Open A Better Me to sync.") }
}
