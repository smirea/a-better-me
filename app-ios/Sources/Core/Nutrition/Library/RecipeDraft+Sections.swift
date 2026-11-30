import Foundation

/// The editor's ingredient sections. Every change applies to the layout shown, the owner's sections or the automatic
/// groups, so the group toggle switches between two layouts and never loses either.
extension RecipeDraft {
    var parts: [IngredientSections.Part] { sections.parts(ingredients.map(\.value)) }

    /// The editor's one list: each section's header row, then its ingredients. One list, so a drag can carry an
    /// ingredient past a header into another section.
    enum Row: Hashable, Identifiable, Sendable {
        case section(UUID)
        case ingredient(UUID)

        var id: Self { self }
    }

    var rows: [Row] {
        parts.flatMap { [.section($0.section.id)] + $0.ingredients.map { .ingredient($0.id) } }
    }

    /// A drag in the list: each ingredient lands in the section of the header above it, or the first section when
    /// dropped above every header.
    mutating func moveRows(fromOffsets source: IndexSet, toOffset destination: Int) {
        var rows = rows
        let moving = source.map { rows[$0] }
        let insertAt = destination - source.count(in: 0..<destination)
        for index in source.reversed() { rows.remove(at: index) }
        rows.insert(contentsOf: moving, at: insertAt)
        var current = sections.shown[0].id
        var placed: [UUID: UUID] = [:]
        var order: [UUID] = []
        for row in rows {
            switch row {
            case let .section(id): current = id
            case let .ingredient(id):
                placed[id] = current
                order.append(id)
            }
        }
        assign(placed)
        let position = Dictionary(order.enumerated().map { ($1, $0) }, uniquingKeysWith: { first, _ in first })
        ingredients.sort { position[$0.id, default: .max] < position[$1.id, default: .max] }
    }

    /// Swipe's Move to: the ingredient goes last in the section.
    mutating func move(_ id: UUID, to section: UUID) {
        guard let index = ingredients.firstIndex(where: { $0.id == id }) else { return }
        assign([id: section])
        ingredients.append(ingredients.remove(at: index))
        settleOrder()
    }

    /// A new section, last, under a placeholder name the editor asks to replace.
    @discardableResult
    mutating func addSection() -> UUID {
        let section = IngredientSection(name: IngredientSections.newName(among: sections.shown))
        if showsGroups { sections.groups.append(section) } else { sections.sections.append(section) }
        return section.id
    }

    mutating func renameSection(_ id: UUID, to name: String) {
        let name = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !name.isEmpty else { return }
        if let index = sections.sections.firstIndex(where: { $0.id == id }) { sections.sections[index].name = name }
        if let index = sections.groups.firstIndex(where: { $0.id == id }) { sections.groups[index].name = name }
    }

    /// Deleting a section keeps its ingredients: they join the section above it, or the one below when it was first.
    /// The last section cannot go.
    mutating func deleteSection(_ id: UUID) {
        let shown = sections.shown
        guard shown.count > 1, let index = shown.firstIndex(where: { $0.id == id }) else { return }
        let target = shown[index > 0 ? index - 1 : 1].id
        let members = ingredients.map(\.value).filter { sections.sectionID(of: $0) == id }.map(\.id)
        assign(Dictionary(members.map { ($0, target) }, uniquingKeysWith: { first, _ in first }))
        if showsGroups { sections.groups.removeAll { $0.id == id } } else { sections.sections.removeAll { $0.id == id } }
        settleOrder()
    }

    /// The ingredients the grouper still has to place before the groups show.
    var ungrouped: [RecipeIngredient] { ingredients.map(\.value).filter { !sections.isGrouped($0) } }

    /// The grouper's answer for `ungrouped`, in group order: each name joins the group of that name, or a new one
    /// after the others, and the groups show.
    mutating func applyGroups(_ grouping: [IngredientGrouper.Group]) {
        for group in grouping {
            let id: UUID
            if let existing = sections.groups.first(where: { $0.name.caseInsensitiveCompare(group.name) == .orderedSame }) {
                id = existing.id
            } else {
                let section = IngredientSection(name: group.name, bySize: group.name == IngredientGrouper.spices ? true : nil)
                sections.groups.append(section)
                id = section.id
            }
            for member in group.ids {
                guard let index = ingredients.firstIndex(where: { $0.id == member }) else { continue }
                ingredients[index].place(in: id, grouped: true)
            }
        }
        sections.grouped = !sections.groups.isEmpty
    }

    var showsGroups: Bool { sections.grouped && !sections.groups.isEmpty }

    /// The group each ingredient moved into since `before`, by `FoodSearchResult.key`: what the grouper remembers for
    /// every recipe. Only moves among the groups count, since the owner's sections belong to their recipe.
    func groupMoves(since before: RecipeDraft) -> [String: String] {
        guard showsGroups, before.showsGroups else { return [:] }
        let was = Dictionary(before.ingredients.map { ($0.id, before.sections.sectionID(of: $0.value)) }, uniquingKeysWith: { first, _ in first })
        let names = Dictionary(sections.groups.map { ($0.id, $0.name) }, uniquingKeysWith: { first, _ in first })
        var moves: [String: String] = [:]
        for ingredient in ingredients.map(\.value) {
            let now = sections.sectionID(of: ingredient)
            if let old = was[ingredient.id], old != now, let name = names[now] { moves[FoodSearchResult.key(ingredient.food)] = name }
        }
        return moves
    }

    private mutating func assign(_ placed: [UUID: UUID]) {
        let grouped = showsGroups
        for index in ingredients.indices {
            if let section = placed[ingredients[index].id] { ingredients[index].place(in: section, grouped: grouped) }
        }
    }

    /// The array in the order the sections show it, so Prepare and the other layout read a sensible order too.
    private mutating func settleOrder() {
        let order = parts.flatMap { $0.ingredients.map(\.id) }
        let position = Dictionary(order.enumerated().map { ($1, $0) }, uniquingKeysWith: { first, _ in first })
        ingredients.sort { position[$0.id, default: .max] < position[$1.id, default: .max] }
    }
}
