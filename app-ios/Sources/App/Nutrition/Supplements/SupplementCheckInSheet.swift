import Feedback
import SwiftUI

/// Persists dismissed check-in item keys (`<supplementKey>/<day>`) per device so dismissing the drawer won't nag
/// again until a new due dose appears.
enum SupplementCheckInDismissals {
    private static let key = "supplements.checkIn.dismissed"

    static func load(today: CalendarDay = .today) -> Set<String> {
        let stored = Set(UserDefaults.standard.stringArray(forKey: key) ?? [])
        return SupplementCheckIn.prunedDismissed(stored, today: today)
    }

    static func add(_ ids: some Sequence<String>, today: CalendarDay = .today) {
        var current = load(today: today)
        current.formUnion(ids)
        let pruned = SupplementCheckIn.prunedDismissed(current, today: today)
        UserDefaults.standard.set(Array(pruned), forKey: key)
    }
}

/// Drawer shown in the Food Log when scheduled supplements from recent days (or ready today) haven't been logged yet.
/// Freezes the list of pending slots on appear while reading live dose rows so checking off Mon, Tue, Wed never makes
/// rows jump under the finger.
struct SupplementCheckInSheet: View {
    @Environment(LocalStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @Observe private var snapshot: SupplementTrackerSnapshot
    @State private var frozenItems: [SupplementCheckInItem] = []
    @State private var expandedKeys: Set<String> = []

    private let today = CalendarDay.today

    init() {
        let start = CalendarDay.today.adding(days: -SupplementCheckIn.lookbackDays)
        _snapshot = Observe(SupplementTrackerSnapshot.window(from: start))
    }

    private var dosesByKey: [String: SupplementDose] {
        Dictionary(snapshot.doses.map { ($0.id, $0) }) { first, _ in first }
    }

    private var supplementsByID: [UUID: Supplement] {
        Dictionary(uniqueKeysWithValues: snapshot.supplements.map { ($0.id, $0) })
    }

    private var groups: [SupplementCheckInGroup] {
        SupplementCheckIn.grouped(frozenItems)
    }

    var body: some View {
        let liveDoses = dosesByKey
        let byID = supplementsByID
        let openItems = frozenItems.filter { item in
            let dose = liveDoses[item.id]
            return dose == nil || dose?.status == .planned
        }
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    if groups.isEmpty {
                        ContentUnavailableView("All Caught Up", systemImage: "checkmark.circle", description: Text("No unlogged scheduled supplements."))
                            .padding(.top, 24)
                    } else {
                        ForEach(groups) { group in
                            supplementSection(group, liveDoses: liveDoses, byID: byID)
                        }
                    }
                }
                .padding(.horizontal, Theme.margin)
                .padding(.top, 8)
                .padding(.bottom, 16)
            }
            .background(Theme.background)
            .safeAreaInset(edge: .bottom) {
                VStack(spacing: 0) {
                    if !openItems.isEmpty {
                        Button("Mark All Taken (\(openItems.count))") {
                            markAllTaken(openItems, liveDoses: liveDoses)
                            dismiss()
                        }
                        .primaryPill()
                    } else {
                        Button("Done") { dismiss() }
                            .primaryPill()
                    }
                }
                .padding(.horizontal, Theme.margin)
                .padding(.vertical, 12)
                .background(Theme.background.ignoresSafeArea(edges: .bottom))
            }
            .detailTitle("Did You Take These?", subtitle: openItems.isEmpty ? "All caught up" : "\(openItems.count) unlogged")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) { dismiss() }
                }
            }
        }
        .presentationDetents(frozenItems.count <= 3 ? [.medium, .large] : [.medium, .large])
        .onAppear {
            if frozenItems.isEmpty {
                frozenItems = SupplementCheckIn.pending(
                    supplements: snapshot.supplements,
                    doses: snapshot.doses,
                    lastDosesBeforeWindow: snapshot.lastDosesBefore,
                    today: today,
                    nowMinute: Date.now.minuteOfDay(),
                    settings: snapshot.settings
                )
            }
        }
        .onDisappear {
            // Remember any items left open when closed so switching tabs doesn't re-pop until a new dose comes due.
            let live = dosesByKey
            let remaining = frozenItems.filter { item in
                let dose = live[item.id]
                return dose == nil || dose?.status == .planned
            }.map(\.id)
            if !remaining.isEmpty {
                SupplementCheckInDismissals.add(remaining, today: today)
            }
        }
        .feedback("SupplementCheckInSheet")
    }

    private func supplementSection(
        _ group: SupplementCheckInGroup,
        liveDoses: [String: SupplementDose],
        byID: [UUID: Supplement]
    ) -> some View {
        let openInGroup = group.items.filter { item in
            let dose = liveDoses[item.id]
            return dose == nil || dose?.status == .planned
        }
        let plan = group.supplement.plan(on: today)
        return VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 10) {
                SupplementPicture(group.supplement, members: byID)
                    .frame(width: 34, height: 34)
                RowLabel(
                    title: group.supplement.name,
                    detail: SupplementFormat.plan(plan, of: group.supplement)
                )
                Spacer(minLength: 8)
                if group.items.count > 1, !openInGroup.isEmpty {
                    Button("Take All") {
                        markAllTaken(openInGroup, liveDoses: liveDoses)
                    }
                    .chipButton()
                    .accessibilityLabel("Take all \(group.supplement.name)")
                }
            }
            VStack(spacing: 6) {
                ForEach(group.items) { item in
                    let live = item.daySupplement(dose: liveDoses[item.id])
                    checkInRow(item: item, live: live, byID: byID)
                }
            }
        }
    }

    private func checkInRow(
        item: SupplementCheckInItem,
        live: DaySupplement,
        byID: [UUID: Supplement]
    ) -> some View {
        let isExpanded = live.isGroup && expandedKeys.contains(item.id)
        let skipped = live.state == .skipped
        return VStack(spacing: 0) {
            HStack(spacing: 10) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(SupplementFormat.checkInDay(item.day, on: today))
                        .font(AppFont.rowTitle)
                        .foregroundStyle(skipped ? Theme.textSecondary : Theme.textPrimary)
                    if skipped {
                        Text("Skipped")
                            .font(AppFont.rowDetail)
                            .foregroundStyle(Theme.textSecondary)
                    } else if live.isGroup {
                        Text(SupplementFormat.groupSummary(live.supplement, alterations: live.alterations))
                            .font(AppFont.rowDetail)
                            .foregroundStyle(live.isAltered ? Theme.ratingYellow : Theme.textSecondary)
                    }
                }
                Spacer(minLength: 4)

                if live.isGroup {
                    Button {
                        withAnimation(.snappy) {
                            if isExpanded { expandedKeys.remove(item.id) } else { expandedKeys.insert(item.id) }
                        }
                    } label: {
                        HStack(spacing: 4) {
                            Text(live.isAltered ? "\(live.activeMemberCount)/\(live.totalMemberCount)" : "\(live.totalMemberCount)")
                                .monospacedDigit()
                            Image(systemName: "chevron.down")
                                .font(.system(size: 10, weight: .bold))
                                .rotationEffect(.degrees(isExpanded ? 180 : 0))
                        }
                    }
                    .chipButton()
                    .accessibilityLabel("\(isExpanded ? "Collapse" : "Expand") \(live.supplement.name) on \(SupplementFormat.checkInDay(item.day, on: today))")
                } else {
                    Text(SupplementFormat.amount(live.supplement.serving, count: live.amount))
                        .font(AppFont.rowDetail)
                        .foregroundStyle(Theme.textSecondary)
                        .monospacedDigit()
                }

                Button {
                    withAnimation(.snappy) {
                        let next: DaySupplement.Write = live.state == .skipped ? live.unskipped : live.removed
                        store.writeDose(next, of: live.id, on: live.day)
                    }
                } label: {
                    Image(systemName: "xmark")
                        .font(.system(size: 13, weight: .bold))
                        .foregroundStyle(skipped ? Theme.onPrimary : Theme.textSecondary)
                        .frame(width: 34, height: 34)
                        .background(skipped ? Theme.textSecondary : Theme.surfaceRaised, in: .circle)
                }
                .buttonStyle(.plain)
                .accessibilityLabel(skipped ? "Unskip \(live.supplement.name) on \(SupplementFormat.checkInDay(item.day, on: today))" : "Skip \(live.supplement.name) on \(SupplementFormat.checkInDay(item.day, on: today))")

                RowActionButton(
                    title: live.state == .taken ? "Taken" : "Mark Taken",
                    systemImage: "checkmark",
                    isOn: live.state == .taken
                ) {
                    withAnimation(.snappy) {
                        store.writeDose(live.toggled, of: live.id, on: live.day)
                    }
                }
                .accessibilityLabel("\(live.state == .taken ? "Untake" : "Take") \(live.supplement.name) on \(SupplementFormat.checkInDay(item.day, on: today))")
                .sensoryFeedback(.success, trigger: live.state == .taken) { _, taken in taken }
            }
            .padding(.leading, 12)
            .padding(.trailing, 4)
            .padding(.vertical, 6)

            if isExpanded {
                InlineGroupMembersList(
                    item: live,
                    byID: byID,
                    onToggleMember: { memberID in
                        let updated = live.effectiveMembers.toggling(memberID)
                        withAnimation(.snappy) {
                            store.writeDose(live.withAlterations(updated), of: live.id, on: live.day)
                        }
                    }
                )
            }
        }
        .background(Theme.surface, in: .rect(cornerRadius: Theme.smallCornerRadius))
    }

    private func markAllTaken(_ items: [SupplementCheckInItem], liveDoses: [String: SupplementDose]) {
        let writes: [(DaySupplement.Write, UUID, CalendarDay)] = items.map { item in
            let live = item.daySupplement(dose: liveDoses[item.id])
            return (.put(.taken, amount: live.amount, alterations: live.alterations), live.id, live.day)
        }
        withAnimation(.snappy) {
            store.writeDoses(writes)
        }
    }
}
