import Feedback
import SwiftUI

/// The day's supplements below its timeline: every dose due and every dose logged, a row each with its dose and a
/// check that marks it taken. Collapsed, it is their pictures, the taken ones ticked. Add logs one the plan has not put
/// on the day. A day with nothing on it still offers Add while the library has a supplement.
struct DaySupplementsRow: View {
    let day: CalendarDay

    @Environment(FoodLogState.self) private var state
    @Observe(Supplement.all) private var supplements
    @Observe private var log: SupplementDayLog
    @AppStorage("foodLog.supplementsExpanded") private var expanded = true
    @State private var items = ViewMemo<ItemsKey, [DaySupplement]>()
    @State private var adding = false
    @ScaledMetric private var pictureSize: CGFloat = 36

    private struct ItemsKey: Equatable {
        let supplements: [Supplement]
        let log: SupplementDayLog
        let day: CalendarDay
    }

    init(day: CalendarDay) {
        self.day = day
        _log = Observe(SupplementDayLog.on(day))
    }

    var body: some View {
        let items = items(ItemsKey(supplements: supplements, log: log, day: day)) { supplements.on(day, doses: log.doses, lastDoses: log.lastDoses) }
        if !supplements.isEmpty {
            ScrollViewReader { proxy in
                row(items, proxy: proxy)
            }
            .sheet(isPresented: $adding) { AddDaySupplementSheet(day: day, listed: Set(items.map(\.id))) }
        }
    }

    private func row(_ items: [DaySupplement], proxy: ScrollViewProxy) -> some View {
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
                    Button("Add") { adding = true }
                        .font(AppFont.rowTitle)
                        .underline()
                        .buttonStyle(.plain)
                        .frame(minHeight: 44)
                        .accessibilityLabel("Add Supplement")
                } else {
                    FlowLayout(spacing: 6) {
                        ForEach(items) { item in
                            SupplementPicture(item.supplement, cornerRadius: Theme.tinyCornerRadius)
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
                ForEach(items) { DaySupplementTile(item: $0) }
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

/// A dose on the day: the picture and name, when it is taken, its amount as a pill that changes it for the day, and
/// the check. A tap elsewhere opens the supplement; a swipe left skips it, or removes one added.
private struct DaySupplementTile: View {
    let item: DaySupplement

    @Environment(FoodLogState.self) private var state
    @Environment(LocalStore.self) private var store
    @State private var changingDose = false

    var body: some View {
        let skipped = item.state == .skipped
        HStack(spacing: 12) {
            Button { state.path.append(SupplementRoute.detail(item.id, day: item.day)) } label: {
                HStack(spacing: 12) {
                    SupplementPicture(item.supplement).frame(width: 40, height: 40).opacity(skipped ? 0.4 : 1)
                    RowLabel(title: item.supplement.name, detail: detail)
                        .opacity(skipped ? 0.6 : 1)
                    Spacer(minLength: 0)
                }
                .contentShape(.rect)
            }
            .buttonStyle(.plain)
            .accessibilityHint("Opens the supplement")
            Button { changingDose = true } label: {
                Text(SupplementFormat.amount(item.supplement.serving, count: item.amount)).monospacedDigit()
            }
            .chipButton()
            .accessibilityLabel("Dose, \(SupplementFormat.amount(item.supplement.serving, count: item.amount))")
            .accessibilityHint("Changes the dose for this day")
            RowActionButton(title: item.state == .taken ? "Taken" : "Mark Taken", systemImage: "checkmark", isOn: item.state == .taken) {
                write(item.toggled)
            }
            .sensoryFeedback(.success, trigger: item.state == .taken) { _, taken in taken }
        }
        .padding(.leading, 12)
        .padding(.trailing, 4)
        .padding(.vertical, 4)
        .background(Theme.surface, in: .rect(cornerRadius: Theme.smallCornerRadius))
        .rowSwipeActions(trailing: [swipe])
        .accessibilityAction(named: swipe.title) { swipe.action() }
        .sheet(isPresented: $changingDose) { SupplementDoseSheet(supplement: item.supplement, day: item) }
        .feedback(self)
    }

    /// "Evening", "Skipped · Evening", "Added".
    private var detail: String? {
        let status: String? = switch item.state {
        case .skipped: "Skipped"
        case .open, .taken: item.isAdded ? "Added" : nil
        }
        let parts = [status, item.timing?.title].compactMap(\.self)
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

/// Add on a Food Log day: the library's supplements not already on it, the ones being taken first. A tap logs one
/// taken at its plan's dose and closes.
private struct AddDaySupplementSheet: View {
    let day: CalendarDay
    let listed: Set<UUID>

    @Environment(LocalStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @Observe(Supplement.all) private var supplements
    @State private var creating = false

    var body: some View {
        let offered = supplements.filter { !listed.contains($0.id) }
        let taking = offered.filter { $0.status(on: day) != .stopped }
        let others = offered.filter { $0.status(on: day) == .stopped }
        NavigationStack {
            List {
                section("Taking", taking)
                section("Not Taking", others)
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
                    Button("New Supplement", systemImage: "plus") { creating = true }
                }
            }
            .sheet(isPresented: $creating) { SupplementEditor() }
        }
        .presentationDetents([.medium, .large])
        .feedback("AddDaySupplementSheet")
    }

    @ViewBuilder
    private func section(_ title: String, _ items: [Supplement]) -> some View {
        if !items.isEmpty {
            ThemedSection(title) {
                ForEach(items) { supplement in
                    let plan = supplement.plan(on: day)
                    Button {
                        store.writeDose(.put(.taken, amount: plan.count), of: supplement.id, on: day)
                        dismiss()
                    } label: {
                        HStack(spacing: 12) {
                            SupplementPicture(supplement).frame(width: 36, height: 36)
                            RowLabel(title: supplement.name, detail: SupplementFormat.plan(plan, of: supplement.serving))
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
