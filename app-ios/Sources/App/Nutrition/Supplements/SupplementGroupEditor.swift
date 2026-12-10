import Feedback
import SwiftUI

/// Persisted form draft for creating or editing a supplement group/stack.
struct SupplementGroupDraft: Codable, Equatable, Sendable {
    var name = ""
    var members: [Supplement.Member] = []
    var plan = SupplementRegimen.Plan()
    var start: CalendarDay
    var notify = false
    var stopMemberSchedules = true
    var note = ""

    enum Field: Hashable, Sendable { case name, note }

    init(today: CalendarDay = .today) {
        start = today
    }

    init(_ group: Supplement, today: CalendarDay = .today) {
        start = today
        name = group.name
        members = group.members
        notify = group.notify
        note = group.note
        stopMemberSchedules = false
    }

    var issues: [String: String] {
        var result: [String: String] = [:]
        if name.trimmingCharacters(in: .whitespaces).isEmpty { result["name"] = "Name the group" }
        if members.isEmpty { result["members"] = "Pick at least one supplement" }
        return result
    }

    func supplement(editing: Supplement? = nil) -> Supplement? {
        guard issues.isEmpty else { return nil }
        let trimmed = name.trimmingCharacters(in: .whitespaces)
        var group = editing ?? Supplement(name: trimmed)
        group.name = trimmed
        group.serving = Supplement.Serving(quantity: 1, unit: "dose")
        group.members = members
        group.note = note.trimmingCharacters(in: .whitespacesAndNewlines)
        if editing == nil {
            var newPlan = plan
            newPlan.count = 1
            group.regimens = [SupplementRegimen(start: start, plan: newPlan)]
            group.notify = newPlan.schedule != .asNeeded && notify
        }
        return group
    }
}

/// Create or edit a supplement group ("stack") that acts like one unit on the Food Log, check-in, and notifications,
/// while expanding inline to remove or adjust individual member supplements on any day.
struct SupplementGroupEditor: View {
    private let editing: Supplement?
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Environment(\.dismiss) private var dismiss
    @Observe(Supplement.all) private var allSupplements
    @State private var draft: SupplementGroupDraft
    private let opened: SupplementGroupDraft
    private let draftKey: String
    @State private var picking = false
    @State private var showErrors = false
    @FocusState private var focus: SupplementGroupDraft.Field?

    init(supplement: Supplement? = nil) {
        editing = supplement
        let initial = supplement.map { SupplementGroupDraft($0) } ?? SupplementGroupDraft()
        _draft = State(initialValue: initial)
        opened = initial
        draftKey = supplement.map { "supplement-group.\($0.id)" } ?? "supplement-group.new"
    }

    private var byID: [UUID: Supplement] {
        Dictionary(uniqueKeysWithValues: allSupplements.map { ($0.id, $0) })
    }

    /// Active standalone schedules among the selected members that would otherwise duplicate on the Food Log.
    private var activeMemberIDs: [UUID] {
        let today = CalendarDay.today
        return draft.members.map(\.supplementID).filter { id in
            guard let sup = byID[id] else { return false }
            return sup.status(on: today) != .stopped
        }
    }

    var body: some View {
        let issues = showErrors ? draft.issues : [:]
        let lookup = byID
        let preview = previewSupplement
        NavigationStack {
            Form {
                ThemedSection("Group") {
                    HStack(spacing: 12) {
                        SupplementPicture(preview, members: lookup).frame(width: 44, height: 44)
                        TextField("Name", text: $draft.name)
                            .focused($focus, equals: .name)
                            .accessibilityLabel("Group Name")
                    }
                    FieldIssue(issues["name"])
                }
                membersSection(issues: issues, byID: lookup)
                if editing == nil {
                    scheduleSection
                }
                ThemedSection("Notes") {
                    TextField("Protocol notes", text: $draft.note, axis: .vertical)
                        .lineLimit(2...6)
                        .focused($focus, equals: .note)
                        .accessibilityLabel("Notes")
                }
                if editing != nil {
                    ThemedSection {
                        Button("Delete Group", systemImage: "trash", role: .destructive) { delete() }
                            .foregroundStyle(Theme.destructive)
                    }
                }
            }
            .flatList()
            .scrollDismissesKeyboard(.interactively)
            .focusToolbar(FocusOrder([SupplementGroupDraft.Field.name, .note]), focus: $focus)
            .detailTitle(editing != nil ? "Edit Group" : "New Group")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) {
                        DraftStore.clear(draftKey)
                        dismiss()
                    }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(role: .confirm) { save() }
                }
            }
            .sheet(isPresented: $picking) {
                MemberPickerSheet(
                    supplements: allSupplements.filter { !$0.isGroup },
                    selected: $draft.members
                )
            }
        }
        .interactiveDismissDisabled(draft != opened)
        .persistDraft($draft, key: draftKey)
        .feedback(self)
    }

    private var previewSupplement: Supplement {
        var preview = Supplement(name: draft.name.isEmpty ? "Group" : draft.name)
        preview.members = draft.members
        preview.images = editing?.images ?? []
        return preview
    }

    private func membersSection(issues: [String: String], byID: [UUID: Supplement]) -> some View {
        let subtitle = draft.members.isEmpty ? nil : "\(draft.members.count) \(draft.members.count == 1 ? "supplement" : "supplements")"
        return ThemedSection("Supplements", subtitle: subtitle) {
            if draft.members.isEmpty {
                Text("No supplements yet")
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
            } else {
                ForEach(draft.members) { member in
                    memberRow(member, live: byID[member.supplementID])
                }
                .onDelete { offsets in draft.members.remove(atOffsets: offsets) }
                .onMove { from, to in draft.members.move(fromOffsets: from, toOffset: to) }
            }
            FieldIssue(issues["members"])
            if editing == nil, !activeMemberIDs.isEmpty {
                SettingToggle(
                    title: "Stop Individual Schedules",
                    systemImage: "calendar.badge.minus",
                    info: "Ends each grouped supplement's standalone schedule yesterday so it only appears inside this group.",
                    isOn: $draft.stopMemberSchedules
                )
            }
        } actions: {
            Button("Add") { picking = true }
                .accessibilityLabel("Add Supplements")
        }
    }

    private func memberRow(_ member: Supplement.Member, live: Supplement?) -> some View {
        let serving = live?.serving ?? member.serving
        let currentAmount = member.count * serving.quantity
        let down = SupplementDoseStepper.stepped(from: currentAmount, up: false, serving: serving)
        let up = SupplementDoseStepper.stepped(from: currentAmount, up: true, serving: serving)
        return HStack(spacing: 10) {
            SupplementPicture(image: live?.images.first, name: live?.name ?? member.name)
                .frame(width: 32, height: 32)
            Text(live?.name ?? member.name)
                .font(AppFont.rowTitle)
                .foregroundStyle(Theme.textPrimary)
                .lineLimit(2)
            Spacer(minLength: 8)
            HStack(spacing: 6) {
                Button("Decrease \(member.name)", systemImage: "minus") {
                    if let down { setCount(down / serving.quantity, for: member.supplementID) }
                }
                .labelStyle(.iconOnly)
                .font(.system(size: 11, weight: .bold))
                .frame(width: 26, height: 26)
                .background(Theme.surfaceRaised, in: .circle)
                .buttonStyle(.plain)
                .disabled(down == nil)
                .opacity(down == nil ? 0.4 : 1)

                Text(SupplementFormat.amount(serving, count: member.count))
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
                    .monospacedDigit()
                    .frame(minWidth: 52, alignment: .center)

                Button("Increase \(member.name)", systemImage: "plus") {
                    if let up { setCount(up / serving.quantity, for: member.supplementID) }
                }
                .labelStyle(.iconOnly)
                .font(.system(size: 11, weight: .bold))
                .frame(width: 26, height: 26)
                .background(Theme.surfaceRaised, in: .circle)
                .buttonStyle(.plain)
                .disabled(up == nil)
                .opacity(up == nil ? 0.4 : 1)
            }
        }
    }

    private var scheduleSection: some View {
        ThemedSection("Schedule") {
            SupplementScheduleFields(plan: $draft.plan)
            if draft.plan.schedule != .asNeeded {
                Toggle("Priority Reminder", isOn: $draft.notify).tint(Theme.accent)
            }
            DatePicker("Starts", selection: Binding { draft.start.date } set: { draft.start = CalendarDay($0) }, displayedComponents: .date)
        }
    }

    private func setCount(_ count: Double, for id: UUID) {
        guard let index = draft.members.firstIndex(where: { $0.supplementID == id }), count > 0 else { return }
        draft.members[index].count = count
    }

    private func save() {
        showErrors = true
        guard let group = draft.supplement(editing: editing) else { return }
        let toStop = editing == nil && draft.stopMemberSchedules ? activeMemberIDs : []
        store.saveSupplementGroup(group, stopMemberSchedules: toStop)
        DraftStore.clear(draftKey)
        dismiss()
    }

    private func delete() {
        if let editing { toasts.deleted(editing.name, store.deleteSupplement(editing.id), in: store) }
        DraftStore.clear(draftKey)
        dismiss()
    }
}

/// Multi-select picker of individual supplements to include in a group.
private struct MemberPickerSheet: View {
    let supplements: [Supplement]
    @Binding var selected: [Supplement.Member]

    @Environment(\.dismiss) private var dismiss
    @State private var search = ""

    private var filtered: [Supplement] {
        let query = search.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !query.isEmpty else { return supplements }
        return supplements.filter {
            $0.name.localizedCaseInsensitiveContains(query) || ($0.brand?.localizedCaseInsensitiveContains(query) == true)
        }
    }

    var body: some View {
        let today = CalendarDay.today
        let taking = filtered.filter { $0.status(on: today) != .stopped }
        let others = filtered.filter { $0.status(on: today) == .stopped }
        let selectedIDs = Set(selected.map(\.supplementID))
        NavigationStack {
            List {
                section("Taking", taking, selectedIDs: selectedIDs, today: today)
                section("Not Taking", others, selectedIDs: selectedIDs, today: today)
            }
            .flatList()
            .safeAreaInset(edge: .bottom) {
                GlassSearchField(text: $search, prompt: "Search supplements")
            }
            .overlay {
                if filtered.isEmpty {
                    ContentUnavailableView(
                        supplements.isEmpty ? "No Supplements" : "No Matches",
                        systemImage: "pills",
                        description: Text(supplements.isEmpty ? "Add individual supplements first, then group them here." : "Try another search.")
                    )
                }
            }
            .detailTitle("Choose Supplements", subtitle: selected.isEmpty ? nil : "\(selected.count) selected")
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button(role: .confirm) { dismiss() }
                }
            }
        }
        .presentationDetents([.medium, .large])
        .feedback("MemberPickerSheet")
    }

    @ViewBuilder
    private func section(_ title: String, _ items: [Supplement], selectedIDs: Set<UUID>, today: CalendarDay) -> some View {
        if !items.isEmpty {
            ThemedSection(title) {
                ForEach(items) { supplement in
                    let isOn = selectedIDs.contains(supplement.id)
                    let defaultCount = supplement.plan(on: today).count
                    Button { toggle(supplement, defaultCount: defaultCount) } label: {
                        HStack(spacing: 12) {
                            SupplementPicture(supplement).frame(width: 36, height: 36)
                            RowLabel(
                                title: supplement.name,
                                detail: SupplementFormat.amount(supplement.serving, count: defaultCount)
                            )
                            Spacer(minLength: 8)
                            SelectionCircle(isSelected: isOn)
                        }
                        .contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(isOn ? .isSelected : [])
                }
            }
        }
    }

    private func toggle(_ supplement: Supplement, defaultCount: Double) {
        if let index = selected.firstIndex(where: { $0.supplementID == supplement.id }) {
            selected.remove(at: index)
        } else {
            selected.append(Supplement.Member(supplement, count: defaultCount))
        }
    }
}
