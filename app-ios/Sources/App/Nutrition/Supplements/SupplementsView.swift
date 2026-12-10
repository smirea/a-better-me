import Feedback
import SwiftUI

/// The supplement screens, pushed as values from Settings and the Food Log, which register `destination` at their roots.
enum SupplementRoute: Hashable {
    case library
    /// `servings` is the dose of the Food Log day it was opened from, which the Supplement Facts show.
    case detail(UUID, servings: Double?)
    case settings

    @MainActor @ViewBuilder
    var destination: some View {
        switch self {
        case .library: SupplementsView()
        case let .detail(id, servings): SupplementDetailView(supplementID: id, servings: servings)
        case .settings: SupplementSettingsView()
        }
    }
}

/// The supplement library: a row per supplement or group, the ones being taken first, with its picture (or member
/// collage), name, and the dates of its latest regimen. A row opens its page, and + adds a supplement or group.
struct SupplementsView: View {
    @Observe(Supplement.all) private var supplements
    @State private var creating = false
    @State private var creatingGroup = false
    @State private var sections = ViewMemo<SectionsKey, Sections>()

    private struct SectionsKey: Equatable {
        let supplements: [Supplement]
        let today: CalendarDay
    }

    private struct Sections {
        var byID: [UUID: Supplement] = [:]
        var taking: [SupplementRow.Item] = []
        var stopped: [SupplementRow.Item] = []
    }

    var body: some View {
        let today = CalendarDay.today
        let sections = self.sections(SectionsKey(supplements: supplements, today: today)) {
            var built = Sections(byID: Dictionary(uniqueKeysWithValues: supplements.map { ($0.id, $0) }))
            for supplement in supplements {
                let range = SupplementFormat.range(supplement, on: today)
                let detail: String? = if supplement.isGroup {
                    [SupplementFormat.groupSummary(supplement), range].compactMap(\.self).joined(separator: " · ")
                } else {
                    range
                }
                let item = SupplementRow.Item(supplement: supplement, detail: detail)
                if supplement.status(on: today) == .stopped { built.stopped.append(item) } else { built.taking.append(item) }
            }
            return built
        }
        List {
            section("Taking", sections.taking, byID: sections.byID)
            section("Not Taking", sections.stopped, byID: sections.byID)
        }
        .flatList()
        .overlay {
            if supplements.isEmpty {
                ContentUnavailableView {
                    Label("No Supplements", systemImage: "pills")
                } description: {
                    Text("Add the pills you take, and each day in the Food Log shows them.")
                } actions: {
                    Button("New Supplement") { creating = true }.secondaryPill().fixedSize()
                }
            }
        }
        .detailTitle("Supplements")
        .toolbar {
            ToolbarItemGroup(placement: .primaryAction) {
                NavigationLink(value: SupplementRoute.settings) {
                    Image(systemName: "bell.badge")
                }
                .accessibilityLabel("Supplement Notifications")

                if supplements.contains(where: { !$0.isGroup }) {
                    Menu("Add", systemImage: "plus") {
                        Button("New Supplement", systemImage: "pills") { creating = true }
                        Button("New Group", systemImage: "square.stack.3d.up") { creatingGroup = true }
                    }
                    .accessibilityLabel("New Supplement or Group")
                } else {
                    Button("New Supplement", systemImage: "plus") { creating = true }
                }
            }
        }
        .sheet(isPresented: $creating) { SupplementEditor() }
        .sheet(isPresented: $creatingGroup) { SupplementGroupEditor() }
        .feedback(self)
    }

    @ViewBuilder
    private func section(_ title: String, _ items: [SupplementRow.Item], byID: [UUID: Supplement]) -> some View {
        if !items.isEmpty {
            ThemedSection(title) {
                ForEach(items) { item in
                    NavigationLink(value: SupplementRoute.detail(item.id, servings: nil)) {
                        SupplementRow(item: item, byID: byID)
                    }
                    .accessibilityIdentifier("supplement-\(item.supplement.name)")
                }
            }
            .feedback(title)
        }
    }
}

/// The supplement's picture (or group collage) beside its name, over its range and notification indicator.
private struct SupplementRow: View {
    struct Item: Identifiable, Equatable {
        let supplement: Supplement
        let detail: String?

        var id: UUID { supplement.id }
    }

    let item: Item
    let byID: [UUID: Supplement]
    @ScaledMetric private var pictureSize: CGFloat = 44

    var body: some View {
        HStack(spacing: 12) {
            SupplementPicture(item.supplement, members: byID).frame(width: pictureSize, height: pictureSize)
            RowLabel(title: item.supplement.name, detail: item.detail)
            Spacer(minLength: 4)
            if item.supplement.notify {
                Image(systemName: "bell.badge.fill")
                    .font(.system(size: 13))
                    .foregroundStyle(Theme.textSecondary)
                    .accessibilityLabel("Priority notifications on")
            }
        }
        .feedback(self)
    }
}
