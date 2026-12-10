import Feedback
import SwiftUI

/// The day's supplements below its timeline: every dose due and every dose logged, a row each with its dose and a
/// check that marks it taken. Groups act as one unit and expand inline to remove or adjust member supplements for the
/// day. Collapsed, the section shows pictures with checkmarks.
struct DaySupplementsRow: View {
    let day: CalendarDay

    @Environment(FoodLogState.self) private var state
    @Observe(Supplement.all) private var supplements
    @Observe private var log: SupplementDayLog
    @AppStorage("foodLog.supplementsExpanded") private var expanded = true
    @State private var derived = ViewMemo<DerivedKey, Derived>()
    @ScaledMetric private var pictureSize: CGFloat = 36

    private struct DerivedKey: Equatable {
        let supplements: [Supplement]
        let log: SupplementDayLog
        let day: CalendarDay
    }

    private struct Derived {
        let items: [DaySupplement]
        let byID: [UUID: Supplement]
    }

    init(day: CalendarDay) {
        self.day = day
        _log = Observe(SupplementDayLog.on(day))
    }

    var body: some View {
        let computed = derived(DerivedKey(supplements: supplements, log: log, day: day)) {
            Derived(
                items: supplements.on(day, doses: log.doses, lastDoses: log.lastDoses),
                byID: Dictionary(uniqueKeysWithValues: supplements.map { ($0.id, $0) })
            )
        }
        if !supplements.isEmpty {
            ScrollViewReader { proxy in
                row(computed.items, byID: computed.byID, proxy: proxy)
            }
        }
    }

    private func row(_ items: [DaySupplement], byID: [UUID: Supplement], proxy: ScrollViewProxy) -> some View {
        let open = items.isEmpty || expanded
        let taken = items.count { $0.state == .taken }
        let counted = items.count { $0.state != .skipped }
        return VStack(spacing: 4) {
            HStack(spacing: 8) {
                if open {
                    Text("Supplements").font(AppFont.rowTitle)
                    if counted > 0 {
                        Text("\(taken)/\(counted)").font(AppFont.rowTitle).foregroundStyle(Theme.textSecondary).monospacedDigit()
                    }
                    Spacer(minLength: 0)
                    if day == .today, state.pendingCheckInCount > 0 {
                        Button("Check In (\(state.pendingCheckInCount))") {
                            state.supplementSheet = .checkIn
                        }
                        .chipButton()
                        .accessibilityLabel("Supplement Check-In, \(state.pendingCheckInCount) unlogged")
                    }
                    Button("Add") { state.supplementSheet = .add(day, listed: Set(items.map(\.id))) }
                        .font(AppFont.rowTitle)
                        .underline()
                        .buttonStyle(.plain)
                        .frame(minHeight: 44)
                        .accessibilityLabel("Add Supplement")
                } else {
                    FlowLayout(spacing: 6) {
                        ForEach(items) { item in
                            SupplementPicture(item.supplement, members: byID, cornerRadius: Theme.tinyCornerRadius)
                                .frame(width: pictureSize, height: pictureSize)
                                .opacity(item.state == .skipped ? 0.35 : 1)
                                .overlay(alignment: .bottomTrailing) {
                                    if item.state == .taken {
                                        Image(systemName: "checkmark.circle.fill")
                                            .font(.system(size: 14, weight: .semibold))
                                            .foregroundStyle(Theme.onPrimary, Theme.textPrimary)
                                            .offset(x: 4, y: 4)
                                    }
                                }
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                if !items.isEmpty {
                    Button {
                        withAnimation(.snappy) {
                            expanded.toggle()
                            if expanded { proxy.scrollTo(Self.scrollID, anchor: .top) }
                        }
                    } label: {
                        Image(systemName: "chevron.down")
                            .font(.system(size: 12, weight: .semibold))
                            .foregroundStyle(Theme.textSecondary)
                            .rotationEffect(.degrees(expanded ? 180 : 0))
                            .frame(width: 32, height: 44)
                            .contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(expanded ? "Collapse Supplements" : "Expand Supplements")
                }
            }
            .foregroundStyle(Theme.textPrimary)
            .frame(minHeight: 44)
            .contentShape(.rect)
            .onTapGesture {
                guard !open else { return }
                withAnimation(.snappy) {
                    expanded = true
                    proxy.scrollTo(Self.scrollID, anchor: .top)
                }
            }
            .accessibilityElement(children: open ? .contain : .combine)
            .accessibilityLabel(open ? "" : "Supplements, \(taken) of \(counted) taken")
            if open {
                ForEach(items) { DaySupplementTile(item: $0, byID: byID) }
            }
        }
        .padding(.top, 10)
        // Opaque, so the Time display's hour line stops above the supplements instead of showing between them.
        .background(Theme.background)
        .id(Self.scrollID)
        .disabled(state.selecting)
        .feedback(self)
    }

    private static let scrollID = "supplements"
}

/// A dose on the day: the picture and name, when it is taken, its amount pill (or expand chip for a group), and the
/// check. A group expands inline so individual member supplements can be excluded or adjusted for this day.
private struct DaySupplementTile: View {
    let item: DaySupplement
    let byID: [UUID: Supplement]

    @Environment(FoodLogState.self) private var state
    @Environment(LocalStore.self) private var store

    private var expandKey: String { "\(item.supplement.key)/\(item.day)" }
    private var isExpanded: Bool { item.isGroup && state.expandedSupplementGroups.contains(expandKey) }

    var body: some View {
        let skipped = item.state == .skipped
        VStack(spacing: 0) {
            HStack(spacing: 12) {
                Button { state.path.append(SupplementRoute.detail(item.id, servings: item.amount)) } label: {
                    HStack(spacing: 12) {
                        SupplementPicture(item.supplement, members: byID).frame(width: 40, height: 40).opacity(skipped ? 0.4 : 1)
                        RowLabel(title: item.supplement.name, detail: detail)
                            .opacity(skipped ? 0.6 : 1)
                        Spacer(minLength: 0)
                    }
                    .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .accessibilityHint("Opens the supplement")

                if item.isGroup {
                    Button {
                        withAnimation(.snappy) {
                            if isExpanded {
                                state.expandedSupplementGroups.remove(expandKey)
                            } else {
                                state.expandedSupplementGroups.insert(expandKey)
                            }
                        }
                    } label: {
                        HStack(spacing: 4) {
                            Text(groupChipLabel)
                                .monospacedDigit()
                                .foregroundStyle(item.isAltered ? Theme.ratingYellow : Theme.textPrimary)
                            Image(systemName: "chevron.down")
                                .font(.system(size: 10, weight: .bold))
                                .foregroundStyle(Theme.textSecondary)
                                .rotationEffect(.degrees(isExpanded ? 180 : 0))
                        }
                    }
                    .chipButton()
                    .accessibilityLabel("\(isExpanded ? "Collapse" : "Expand") \(item.supplement.name), \(SupplementFormat.groupSummary(item.supplement, alterations: item.alterations))")
                    .accessibilityHint("Shows grouped supplements to remove or adjust for this day")
                } else {
                    Button { state.supplementSheet = .dose(item) } label: {
                        Text(SupplementFormat.amount(item.supplement.serving, count: item.amount)).monospacedDigit()
                    }
                    .chipButton()
                    .accessibilityLabel("Dose, \(SupplementFormat.amount(item.supplement.serving, count: item.amount))")
                    .accessibilityHint("Changes the dose for this day")
                }

                RowActionButton(title: item.state == .taken ? "Taken" : "Mark Taken", systemImage: "checkmark", isOn: item.state == .taken) {
                    write(item.toggled)
                }
                .sensoryFeedback(.success, trigger: item.state == .taken) { _, taken in taken }
            }
            .padding(.leading, 12)
            .padding(.trailing, 4)
            .padding(.vertical, 4)

            if isExpanded {
                InlineGroupMembersList(
                    item: item,
                    byID: byID,
                    onToggleMember: { memberID in
                        let updated = item.effectiveMembers.toggling(memberID)
                        write(item.withAlterations(updated))
                    },
                    onEditDose: { member in
                        state.supplementSheet = .memberDose(item, member)
                    }
                )
            }
        }
        .background(Theme.surface, in: .rect(cornerRadius: Theme.smallCornerRadius))
        .rowSwipeActions(trailing: [swipe])
        .accessibilityAction(named: swipe.title) { swipe.action() }
        .feedback(self)
    }

    private var groupChipLabel: String {
        item.isAltered ? "\(item.activeMemberCount)/\(item.totalMemberCount)" : "\(item.totalMemberCount)"
    }

    /// "Evening", "Skipped · Evening", "Added", plus member count for groups when altered.
    private var detail: String? {
        let status: String? = switch item.state {
        case .skipped: "Skipped"
        case .open, .taken: item.isAdded ? "Added" : nil
        }
        let groupInfo: String? = item.isGroup ? SupplementFormat.groupSummary(item.supplement, alterations: item.alterations) : nil
        let parts = [status, item.timing?.title, groupInfo].compactMap(\.self)
        return parts.isEmpty ? nil : parts.joined(separator: " · ")
    }

    private var swipe: SwipeAction {
        if item.isAdded { return .destructive("Remove") { write(item.removed) } }
        if item.state == .skipped { return SwipeAction(title: "Unskip", systemImage: "arrow.uturn.backward") { write(item.unskipped) } }
        return SwipeAction(title: "Skip", systemImage: "forward") { write(item.removed) }
    }

    private func write(_ change: DaySupplement.Write) {
        withAnimation(.snappy) { store.writeDose(change, of: item.id, on: item.day) }
    }
}

/// Shared inline member list for expanded supplement groups on both the Food Log and the Check-In drawer.
/// Mirrors Alter's visual language: removed members turn red and struck through; adjusted doses turn yellow.
struct InlineGroupMembersList: View {
    let item: DaySupplement
    let byID: [UUID: Supplement]
    let onToggleMember: (UUID) -> Void
    var onEditDose: ((SupplementAlteration) -> Void)?

    var body: some View {
        let members = item.effectiveMembers
        VStack(spacing: 0) {
            Rectangle().fill(Theme.separator).frame(height: 0.5).padding(.horizontal, 12)
            ForEach(Array(members.enumerated()), id: \.element.id) { index, member in
                if index > 0 {
                    Rectangle().fill(Theme.separator).frame(height: 0.5).padding(.leading, 48).padding(.trailing, 12)
                }
                HStack(spacing: 10) {
                    let live = byID[member.supplementID]
                    SupplementPicture(image: live?.images.first, name: live?.name ?? member.name, cornerRadius: Theme.tinyCornerRadius)
                        .frame(width: 24, height: 24)
                        .opacity(member.isRemoved ? 0.35 : 1)
                    Text(live?.name ?? member.name)
                        .font(AppFont.rowDetail)
                        .foregroundStyle(memberColor(member))
                        .strikethrough(member.isRemoved)
                        .lineLimit(1)
                    Spacer(minLength: 4)
                    if !member.isRemoved, let count = member.count {
                        let amountText = SupplementFormat.amount(member.serving, count: count)
                        if let onEditDose {
                            Button { onEditDose(member) } label: {
                                Text(amountText)
                                    .font(AppFont.badge)
                                    .monospacedDigit()
                                    .foregroundStyle(member.change == .changed ? Theme.ratingYellow : Theme.textSecondary)
                                    .padding(.horizontal, 8)
                                    .padding(.vertical, 4)
                                    .background(Theme.surfaceRaised, in: .capsule)
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel("Change \(member.name) dose, \(amountText)")
                        } else {
                            Text(amountText)
                                .font(AppFont.badge)
                                .monospacedDigit()
                                .foregroundStyle(member.change == .changed ? Theme.ratingYellow : Theme.textSecondary)
                        }
                    }
                    Button {
                        onToggleMember(member.supplementID)
                    } label: {
                        Image(systemName: member.isRemoved ? "arrow.uturn.backward.circle" : "minus.circle")
                            .font(.system(size: 18))
                            .foregroundStyle(member.isRemoved ? Theme.textSecondary : Theme.ratingRed.opacity(0.85))
                            .frame(width: 34, height: 34)
                            .contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(member.isRemoved ? "Restore \(member.name)" : "Remove \(member.name)")
                }
                .padding(.leading, 14)
                .padding(.trailing, 6)
                .padding(.vertical, 4)
            }
        }
        .padding(.bottom, 4)
    }

    private func memberColor(_ member: SupplementAlteration) -> Color {
        switch member.change {
        case .removed: Theme.ratingRed
        case .changed: Theme.ratingYellow
        case .added: Theme.ratingGreen
        case .kept: Theme.textPrimary
        }
    }
}

/// Add on a Food Log day: the library's supplements not already on it, the ones being taken first. A tap logs one
/// taken at its plan's dose and closes.
struct AddDaySupplementSheet: View {
    let day: CalendarDay
    let listed: Set<UUID>

    @Environment(LocalStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @Observe(Supplement.all) private var supplements
    @State private var creating = false
    @State private var creatingGroup = false

    var body: some View {
        let byID = Dictionary(uniqueKeysWithValues: supplements.map { ($0.id, $0) })
        let offered = supplements.filter { !listed.contains($0.id) }
        let taking = offered.filter { $0.status(on: day) != .stopped }
        let others = offered.filter { $0.status(on: day) == .stopped }
        NavigationStack {
            List {
                section("Taking", taking, byID: byID)
                section("Not Taking", others, byID: byID)
            }
            .flatList()
            .overlay {
                if offered.isEmpty {
                    ContentUnavailableView("Every supplement is on this day", systemImage: "pills")
                }
            }
            .detailTitle("Add Supplement", subtitle: StrategyFormat.day(day))
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) { dismiss() }
                }
                ToolbarItem(placement: .primaryAction) {
                    Menu("New", systemImage: "plus") {
                        Button("New Supplement", systemImage: "pills") { creating = true }
                        if supplements.contains(where: { !$0.isGroup }) {
                            Button("New Group", systemImage: "square.stack.3d.up") { creatingGroup = true }
                        }
                    }
                }
            }
            .sheet(isPresented: $creating) { SupplementEditor() }
            .sheet(isPresented: $creatingGroup) { SupplementGroupEditor() }
        }
        .presentationDetents([.medium, .large])
        .feedback("AddDaySupplementSheet")
    }

    @ViewBuilder
    private func section(_ title: String, _ items: [Supplement], byID: [UUID: Supplement]) -> some View {
        if !items.isEmpty {
            ThemedSection(title) {
                ForEach(items) { supplement in
                    let plan = supplement.plan(on: day)
                    Button {
                        store.writeDose(.put(.taken, amount: plan.count), of: supplement.id, on: day)
                        dismiss()
                    } label: {
                        HStack(spacing: 12) {
                            SupplementPicture(supplement, members: byID).frame(width: 36, height: 36)
                            RowLabel(title: supplement.name, detail: SupplementFormat.plan(plan, of: supplement))
                            Spacer(minLength: 0)
                        }
                        .contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                    .accessibilityHint("Logs it taken")
                }
            }
        }
    }
}
