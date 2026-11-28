import Feedback
import SwiftUI

/// Settings > Gym Profiles, and the picker's Manage Gym Profiles. Push it inside a navigation stack.
struct GymProfilesView: View {
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Observe(GymProfile.all) private var gyms
    @Observe(GymProfile.defaultGym) private var defaultGym
    @State private var editing: UUID?
    @State private var adding = false

    var body: some View {
        List {
            ThemedSection {
                ForEach(gyms) { gym in
                    let isDefault = gym.id == defaultGym?.id
                    Button { editing = gym.id } label: { GymRow(gym: gym, isDefault: isDefault) }
                        .buttonStyle(.plain)
                        .accessibilityHint("Opens the gym profile")
                        .swipeActions(edge: .leading) {
                            if !isDefault {
                                Button("Set as Default", systemImage: "star") { store.setDefaultGym(gym.id) }
                                    .tint(Theme.accent)
                            }
                        }
                        .swipeActions(edge: .trailing) {
                            if !isDefault {
                                Button("Delete", systemImage: "trash") { delete(gym) }
                                    .tint(Theme.destructive)
                            }
                        }
                        .contextMenu {
                            Button("Set as Default", systemImage: "star") { store.setDefaultGym(gym.id) }
                                .disabled(isDefault)
                            Button("Edit", systemImage: "pencil") { editing = gym.id }
                            Button("Delete", systemImage: "trash", role: .destructive) { delete(gym) }
                                .disabled(isDefault)
                        }
                }
            }
        }
        .themedList()
        .detailTitle("Gym Profiles")
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Button("Add New Gym Profile", systemImage: "plus") { adding = true }
            }
        }
        .sheet(isPresented: $adding) {
            NewGymSheet(makesDefault: gyms.isEmpty) { editing = $0 }
        }
        .navigationDestination(item: $editing) { GymProfileEditor(gymID: $0) }
        .feedback(self)
    }

    /// No question asked: the toast's Undo puts it back with its equipment and weights.
    private func delete(_ gym: GymProfile) {
        toasts.deleted(gym.name, store.delete(GymProfile.self, id: gym.id), in: store)
    }
}

private struct GymRow: View {
    let gym: GymProfile
    let isDefault: Bool

    var body: some View {
        let equipment = gym.equipmentSummary
        RowLabel(title: gym.name, detail: isDefault ? "Default · \(equipment)" : equipment, systemImage: gym.icon)
            .frame(maxWidth: .infinity, alignment: .leading)
            .contentShape(.rect)
            .feedback(self)
    }
}

/// Add New Gym Profile: a gym type, whose preset selects the starting equipment, and a name.
private struct NewGymSheet: View {
    let makesDefault: Bool
    let onCreate: (UUID) -> Void
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Environment(ExerciseCatalog.self) private var catalog
    @Environment(\.dismiss) private var dismiss
    @Observe(AppSettings.current) private var settings
    @State private var name = GymProfile.defaultName
    @State private var template = GymTemplate.commercial

    var body: some View {
        NavigationStack {
            List {
                ThemedSection("Name") {
                    TextField("Gym name", text: $name)
                        .font(AppFont.medium(16))
                }
                ThemedSection("Gym Type") {
                    ForEach(GymTemplate.allCases) { option in
                        Button { template = option } label: {
                            HStack(spacing: 14) {
                                Image(systemName: option.icon).font(.system(size: 18)).frame(width: 28)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(option.title).font(AppFont.rowTitle)
                                    Text(option.summary).font(AppFont.caption(13)).foregroundStyle(Theme.textSecondary)
                                }
                                Spacer()
                                SelectionMark(isOn: template == option)
                            }
                            .foregroundStyle(Theme.textPrimary)
                            .contentShape(.rect)
                        }
                        .buttonStyle(.plain)
                        .accessibilityAddTraits(template == option ? .isSelected : [])
                    }
                }
            }
            .themedList()
            .detailTitle("New Gym Profile")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) { dismiss() }
                }
            }
            .pinnedActions {
                Button("Create Gym Profile", action: create)
                    .primaryPill()
            }
        }
        .feedback(self)
    }

    private func create() {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        var gym = GymProfile(name: trimmed.isEmpty ? GymProfile.defaultName : trimmed, icon: template.icon, equipment: template.equipment(from: catalog.equipment))
        gym.isDefault = makesDefault
        store.insert(gym)
        dismiss()
        onCreate(gym.id)
    }
}
