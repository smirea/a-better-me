import Feedback
import SwiftUI

/// The recipe editor's ingredients: each section's header (its name, which a tap renames, its weight, and its own Add)
/// over its rows, all in one list, so a long-press drag carries an ingredient past a header into another section. The
/// first header holds the group toggle. Rows swipe to Delete, Swap, and Move; a section is deleted from its rename
/// alert, or by swiping its header.
struct IngredientSectionsEditor: View {
    @Binding var draft: RecipeDraft
    let focus: FocusState<RecipeDraft.Field?>.Binding
    let issues: [RecipeDraft.Field: String]
    let add: (UUID) -> Void
    let swap: (UUID, FoodSnapshot) -> Void
    @Environment(Toasts.self) private var toasts
    @State private var renaming: IngredientSection?
    @State private var newName = ""
    @State private var moving: RecipeDraft.Ingredient?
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
            .onMove { draft.moveRows(fromOffsets: IndexSet($0.map { $0 + 1 }), toOffset: $1 + 1) }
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
                if let renaming { draft.renameSection(renaming.id, to: newName) }
            }
            if let renaming, draft.sections.shown.count > 1 {
                Button("Delete Section", role: .destructive) { delete(renaming) }
            }
            Button("Cancel", role: .cancel) {}
        }
        .alert(
            "Move \(moving?.value.food.displayName ?? "")",
            isPresented: Binding { moving != nil } set: { if !$0 { moving = nil } },
            presenting: moving
        ) { ingredient in
            let current = draft.sections.sectionID(of: ingredient.value)
            ForEach(parts.map(\.section).filter { $0.id != current }) { section in
                Button(section.name) { withAnimation(.snappy) { draft.move(ingredient.id, to: section.id) } }
            }
            Button("New Section") {
                let section = draft.addSection()
                draft.move(ingredient.id, to: section)
                rename(section)
            }
            Button("Cancel", role: .cancel) {}
        }
        .task(id: draft.sections.grouped ? draft.ungrouped.map(\.id) : []) {
            if draft.sections.grouped, !draft.ungrouped.isEmpty { await group() }
        }
    }

    @ViewBuilder
    private func listRow(_ row: RecipeDraft.Row, parts: [IngredientSections.Part], byID: [UUID: RecipeDraft.Ingredient], canDelete: Bool) -> some View {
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

    private func header(_ part: IngredientSections.Part, first: Bool, canDelete: Bool) -> some View {
        let name = part.section.name
        let grams = RecipeMath.ingredientGrams(part.ingredients)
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
            if grams > 0 {
                Text("\(NutritionFormat.amount(grams)) g")
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
                    .monospacedDigit()
            }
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
            IngredientRow(ingredient: $draft.ingredients.element(ingredient), focus: focus)
            FieldIssue(issues[.ingredientQuantity(ingredient.id)])
        }
        .ingredientListRow()
        .swipeActions {
            Button("Delete", systemImage: "trash") { draft.ingredients.removeAll { $0.id == ingredient.id } }
                .tint(Theme.destructive)
            Button("Swap", systemImage: "arrow.left.arrow.right") { swap(ingredient.id, ingredient.value.food) }
                .tint(Theme.surfaceRaised)
            Button("Move", systemImage: "arrow.up.and.down.text.horizontal") { moving = ingredient }
                .tint(Theme.surfaceRaised)
        }
    }

    private func rename(_ id: UUID) {
        guard let section = draft.sections.shown.first(where: { $0.id == id }) else { return }
        newName = section.name
        renaming = section
    }

    /// Its ingredients join the section above, so nothing is lost; Undo still brings the section back as it was.
    private func delete(_ section: IngredientSection) {
        let before = draft
        withAnimation(.snappy) { draft.deleteSection(section.id) }
        _ = toasts.show("Deleted \(section.name)") { [$draft] in $draft.wrappedValue = before }
    }

    private func toggleGroups() {
        if draft.sections.grouped {
            withAnimation(.snappy) { draft.sections.grouped = false }
        } else if draft.ungrouped.isEmpty, !draft.sections.groups.isEmpty {
            withAnimation(.snappy) { draft.sections.grouped = true }
        } else {
            Task { await group() }
        }
    }

    /// Places the ingredients without a group, then shows the groups. A manual move since is kept: the answer only
    /// places what is still ungrouped when it lands.
    private func group() async {
        guard !grouping else { return }
        grouping = true
        defer { grouping = false }
        let groups = await IngredientGrouper.group(
            dish: draft.name, draft.ungrouped, existing: draft.sections.groups.map(\.name), model: Self.model
        )
        let still = Set(draft.ungrouped.map(\.id))
        withAnimation(.snappy) {
            draft.applyGroups(groups.map { IngredientGrouper.Group(name: $0.name, ids: $0.ids.filter(still.contains)) }.filter { !$0.ids.isEmpty })
        }
    }
}
