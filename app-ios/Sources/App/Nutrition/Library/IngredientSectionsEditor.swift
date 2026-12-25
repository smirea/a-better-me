import Feedback
import SwiftUI

/// The recipe editor's ingredients: each section's header (its name, which a tap renames, and its own Add) over its
/// rows, all in one list, so a long-press drag carries an ingredient past a header into another section. The first
/// header holds the group toggle. Rows swipe right to Move, through a menu of the other sections, and left to Delete
/// and Swap, which a long press lists with Optional; a section is deleted from its rename alert, or by swiping its header. A move among the groups, by swipe or
/// drag, is remembered for the food in every recipe (`NutritionSettings.ingredientGroups`).
struct IngredientSectionsEditor: View {
    @Binding var draft: RecipeDraft
    let focus: FocusState<RecipeDraft.Field?>.Binding
    let issues: [RecipeDraft.Field: String]
    let add: (UUID) -> Void
    let swap: (String, Food) -> Void
    /// Hears the draft from just before groups that placed themselves (not the toggle's) landed.
    let autoGrouped: (RecipeDraft) -> Void
    @Environment(Toasts.self) private var toasts
    @Environment(LocalStore.self) private var store
    @Observe(AppSettings.current) private var settings
    @State private var renaming: IngredientSection?
    @State private var newName = ""
    @State private var grouping = false

    private static let model = OnDeviceIngredientGroupModel()

    var body: some View {
        let parts = draft.parts
        let byID = Dictionary(draft.ingredients.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        let canDelete = parts.count > 1
        // The first header is the list section's own, so the gap above it matches every other section's; the rows
        // start after it, one offset into `draft.rows`.
        Section {
            ForEach(draft.rows.dropFirst()) { row in
                listRow(row, parts: parts, byID: byID, canDelete: canDelete)
            }
            .onMove { from, to in remembering { draft.moveRows(fromOffsets: IndexSet(from.map { $0 + 1 }), toOffset: to + 1) } }
            FieldIssue(issues[.ingredients])
            Button("Add Section", systemImage: "plus") { rename(draft.addSection()) }
                .chipButton()
                .listRowSeparator(.hidden)
                .listRowInsets(EdgeInsets(top: 12, leading: Theme.margin, bottom: 4, trailing: Theme.margin))
        } header: {
            if let first = parts.first { header(first, first: true, canDelete: canDelete).textCase(nil) }
        }
        .listRowBackground(Theme.background)
        .listSectionSeparator(.hidden)
        .alert("Rename Section", isPresented: Binding { renaming != nil } set: { if !$0 { renaming = nil } }) {
            TextField("Name", text: $newName)
            Button("Save") {
                if let renaming { rename(renaming, to: newName) }
            }
            if let renaming, draft.sections.shown.count > 1 {
                Button("Delete Section", role: .destructive) { delete(renaming) }
            }
            Button("Cancel", role: .cancel) {}
        }
        .task(id: draft.sections.grouped ? draft.ungrouped.map(\.id) : []) {
            if draft.sections.grouped, !draft.ungrouped.isEmpty { await group(automatic: true) }
        }
    }

    @ViewBuilder
    private func listRow(_ row: RecipeDraft.Row, parts: [IngredientSections.Part<RecipeDraft.Ingredient>], byID: [String: RecipeDraft.Ingredient], canDelete: Bool) -> some View {
        switch row {
        case let .section(id):
            if let index = parts.firstIndex(where: { $0.section.id == id }) {
                header(parts[index], first: index == 0, canDelete: canDelete)
            }
        case let .ingredient(id):
            if let ingredient = byID[id] {
                self.row(ingredient)
            }
        }
    }

    private func header(_ part: IngredientSections.Part<RecipeDraft.Ingredient>, first: Bool, canDelete: Bool) -> some View {
        let name = part.section.name
        return HStack(spacing: 4) {
            Button { rename(part.section.id) } label: {
                SectionTitle(name).lineLimit(1)
            }
            .buttonStyle(.plain)
            .accessibilityLabel(name)
            .accessibilityHint("Renames the section")
            if first {
                if grouping {
                    ProgressView().frame(width: 44, height: 44)
                } else {
                    RowActionButton(title: "Group Ingredients", systemImage: "rectangle.3.group", isOn: draft.sections.grouped) { toggleGroups() }
                }
            }
            Spacer(minLength: 8)
            Button("Add") { add(part.section.id) }
                .chipButton()
                .padding(.leading, 6)
                .accessibilityLabel(first ? "Add Ingredient" : "Add Ingredient to \(name)")
        }
        .moveDisabled(true)
        .listRowSeparator(.hidden)
        .listRowInsets(EdgeInsets(top: 16, leading: Theme.margin, bottom: first ? 4 : 2, trailing: Theme.margin))
        .swipeActions {
            if canDelete {
                Button("Delete", systemImage: "trash") { delete(part.section) }
                    .tint(Theme.destructive)
            }
        }
    }

    private func row(_ ingredient: RecipeDraft.Ingredient) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            IngredientRow(ingredient: $draft.ingredients.element(ingredient), focus: focus, marksOptional: true)
            FieldIssue(issues[.ingredientQuantity(ingredient.id)])
        }
        .ingredientListRow()
        .swipeActions(edge: .leading, allowsFullSwipe: false) {
            moveMenu(ingredient)
        }
        .ingredientActions(
            optional: Binding { ingredient.optional != nil } set: { $draft.ingredients.element(ingredient).wrappedValue.optional = $0 ? .included : nil },
            swap: { swap(ingredient.id, ingredient.helping.food) },
            delete: { draft.ingredients.removeAll { $0.id == ingredient.id } }
        )
    }

    private func moveMenu(_ ingredient: RecipeDraft.Ingredient) -> some View {
        let current = draft.sections.sectionID(of: ingredient)
        return Menu {
            ForEach(draft.sections.shown.filter { $0.id != current }) { section in
                Button(section.name) { remembering { withAnimation(.snappy) { draft.move(ingredient.id, to: section.id) } } }
            }
            Button("New Section", systemImage: "plus") {
                let section = draft.addSection()
                draft.move(ingredient.id, to: section)
                rename(section)
            }
        } label: {
            Label("Move", systemImage: "arrow.up.and.down.text.horizontal")
        }
        .tint(Theme.surfaceRaised)
        .accessibilityLabel("Move \(ingredient.helping.food.displayName)")
    }

    /// Remembers the group of every food `change` moved among the groups, for every recipe.
    private func remembering(_ change: () -> Void) {
        let before = draft
        change()
        remember(draft.groupMoves(since: before))
    }

    /// A group still named "New Section" is not remembered until it gets a name, so backing out of one leaves nothing.
    private func remember(_ groups: [String: String]) {
        let groups = groups.filter { !IngredientSections.isPlaceholder($0.value) }
        guard !groups.isEmpty else { return }
        store.updateSettings { $0.nutrition.ingredientGroups.merge(groups) { $1 } }
    }

    /// The foods in a group, by id.
    private func foods(in group: UUID) -> [String] {
        draft.ingredients.filter { $0.group == group }.map(\.helping.food.id)
    }

    /// A renamed group carries the foods remembered in it to its new name; naming a New Section remembers every food
    /// moved into it.
    private func rename(_ section: IngredientSection, to name: String) {
        draft.renameSection(section.id, to: name)
        guard let renamed = draft.sections.groups.first(where: { $0.id == section.id }), renamed.name != section.name else { return }
        let remembered = settings.nutrition.ingredientGroups
        let keys = foods(in: section.id).filter { IngredientSections.isPlaceholder(section.name) || remembered[$0] == section.name }
        remember(Dictionary(keys.map { ($0, renamed.name) }, uniquingKeysWith: { first, _ in first }))
    }

    private func rename(_ id: UUID) {
        guard let section = draft.sections.shown.first(where: { $0.id == id }) else { return }
        newName = section.name
        renaming = section
    }

    /// Its ingredients join the section above, so nothing is lost; Undo still brings the section back as it was.
    /// A deleted group's foods forget it, so no later recipe brings it back.
    private func delete(_ section: IngredientSection) {
        let before = draft
        if draft.sections.groups.contains(where: { $0.id == section.id }) {
            let keys = foods(in: section.id).filter { settings.nutrition.ingredientGroups[$0] == section.name }
            if !keys.isEmpty { store.updateSettings { settings in keys.forEach { settings.nutrition.ingredientGroups[$0] = nil } } }
        }
        withAnimation(.snappy) { draft.deleteSection(section.id) }
        _ = toasts.show("Deleted \(section.name)") { [$draft] in $draft.wrappedValue = before }
    }

    private func toggleGroups() {
        draft.sections.chosen = true
        if draft.sections.grouped {
            withAnimation(.snappy) { draft.sections.grouped = false }
        } else if draft.ungrouped.isEmpty {
            withAnimation(.snappy) { draft.sections.grouped = true }
        } else {
            Task { await group() }
        }
    }

    /// Places the ingredients without a group, then shows the groups. A manual move since is kept: the answer only
    /// places what is still ungrouped when it lands.
    private func group(automatic: Bool = false) async {
        guard !grouping else { return }
        grouping = true
        defer { grouping = false }
        let groups = await IngredientGrouper.group(
            dish: draft.name, draft.ungrouped, existing: draft.sections.groups.map(\.name),
            remembered: settings.nutrition.ingredientGroups, model: Self.model
        )
        let still = Set(draft.ungrouped.map(\.id))
        let before = draft
        withAnimation(.snappy) {
            draft.applyGroups(groups.map { IngredientGrouper.Group(name: $0.name, ids: $0.ids.filter(still.contains)) }.filter { !$0.ids.isEmpty })
        }
        if automatic { autoGrouped(before) }
    }
}
