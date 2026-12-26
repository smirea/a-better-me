import Foundation

/// Alter's ingredients as the owner edits them: each typed amount, whether it was left out, and what the food holds of it
/// as it is made. Amounts are what is in this portion.
struct AlterDraft: Equatable {
    struct Row: Identifiable, Equatable {
        var ingredient: RecipeDraft.Ingredient
        /// What the food holds of it as it is made; nil for a food the owner added.
        fileprivate(set) var usual: Helping?
        /// An extra starts left out.
        var isRemoved = false
        /// An extra's usual amount is none, so having it at all is a change.
        var isExtra = false
        /// What it shares with the ones that are eaten in place of each other (`FoodComponent.choice`).
        fileprivate var choice: String?
        /// What the entry said of it, which stands until the owner changes the row: a share stays a share.
        fileprivate var said: Said?

        fileprivate struct Said: Equatable {
            let change: FoodChange?
            let portion: FoodPortion
            let isRemoved: Bool
        }

        var id: String { ingredient.id }
        /// Eaten and not one of the food's own, or an extra switched on.
        var isAdded: Bool { usual == nil || isExtra && !isRemoved }
        /// The food's own that another food is in place of.
        var swapped: Food? { usual.flatMap { $0.food.id == ingredient.helping.food.id ? nil : $0.food } }

        fileprivate init(_ line: HelpingLine, change: FoodChange?) {
            ingredient = RecipeDraft.Ingredient(line.helping, id: line.id)
            usual = line.usual
            isRemoved = line.eaten == nil
            isExtra = line.component?.optional == .extra
            choice = line.component?.choice
            said = Said(change: change, portion: line.helping.portion, isRemoved: isRemoved)
        }

        fileprivate init(added ingredient: RecipeDraft.Ingredient) {
            self.ingredient = ingredient
            usual = nil
        }

        var change: FoodChange? {
            let portion = ingredient.helping.portion
            if let said, said.portion == portion, said.isRemoved == isRemoved { return said.change }
            guard let usual else { return .amount(id: id, portion.amount, version: portion.version, product: portion.product) }
            if isRemoved { return isExtra ? nil : .part(id: id, 0) }
            if portion == usual.portion { return isExtra ? .part(id: id, 1) : nil }
            guard portion.version == usual.portion.version, portion.changes == usual.portion.changes else {
                return .amount(id: id, portion.amount, version: portion.version, product: portion.product)
            }
            return .amount(id: id, portion.amount, product: portion.product == usual.portion.product ? nil : portion.product)
        }
    }

    private let opened: Helping
    /// The portion as the rows say, or as they last said while they don't add up to a plate that was weighed.
    private(set) var altered: Helping
    private var addsUp = true
    var rows: [Row] {
        didSet {
            let next = opened.with(changes, eating: rows.map(\.ingredient.helping))
            addsUp = next != nil
            guard let next else { return }
            altered = next
            // The rest of a weighed plate makes up for what changed, so the rows nobody measured move with it.
            guard opened.amount.isWeighed else { return }
            let lines = Dictionary(altered.lines.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
            for index in rows.indices {
                guard let line = lines[rows[index].id] else { continue }
                let change = rows[index].change
                rows[index].usual = line.usual
                let isAsSaid = rows[index].ingredient.helping.portion == line.helping.portion && rows[index].isRemoved == (line.eaten == nil)
                guard change?.isPart != false, !isAsSaid else { continue }
                rows[index] = Row(line, change: change)
            }
        }
    }

    init(_ helping: Helping) {
        opened = helping
        altered = helping
        let changes = Dictionary(helping.portion.changes.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        rows = helping.lines.map { Row($0, change: changes[$0.id]) }
    }

    var changes: [FoodChange] { rows.compactMap(\.change) }
    var isValid: Bool { addsUp && rows.allSatisfy { $0.isRemoved || $0.ingredient.isValid } }
    /// Why there is no answer: nothing is left to grow or shrink to what the plate weighed, or it is outweighed already.
    var problem: String? {
        if addsUp { return nil }
        // A food made of nothing makes up for it itself.
        let canMakeUp = !rows.contains { $0.usual != nil } || rows.contains { $0.usual != nil && !$0.isRemoved && $0.change?.isPart != false }
        return canMakeUp ? "These amounts weigh more than \(opened.tightAmountText)" : "These amounts don't add up to \(opened.tightAmountText)"
    }

    /// An added food goes; one of the food's own stays, struck through, so Restore can bring it back.
    mutating func remove(_ id: String) {
        guard let index = rows.firstIndex(where: { $0.id == id }) else { return }
        if rows[index].usual == nil { rows.remove(at: index) } else { rows[index].isRemoved = true }
    }

    /// Another food in its place at the same amount, as it is made: a change names only a food and an amount.
    mutating func swap(_ id: String, for picked: Helping) {
        guard let index = rows.firstIndex(where: { $0.id == id }) else { return }
        rows[index].ingredient.replace(with: picked.unchanged)
    }

    /// Back to what the food holds, or an extra switched on, in place of what it is eaten instead of.
    mutating func restore(_ id: String) {
        guard let index = rows.firstIndex(where: { $0.id == id }), let usual = rows[index].usual else { return }
        // Nobody left out a share the plate only has no room for, so it comes back by itself, as it was.
        if case let .part(_, share)? = rows[index].change, share > 0 { return }
        var next = rows
        // One that is eaten beside another only goes back to its own amount.
        for other in next.indices where next[index].isRemoved && other != index && next[index].choice != nil && next[other].choice == next[index].choice { next[other].isRemoved = true }
        next[index].ingredient = RecipeDraft.Ingredient(usual, id: id)
        next[index].isRemoved = false
        rows = next
    }
}

extension AlterDraft {
    /// What the logger lists: every ingredient not left out.
    var ingredientList: IngredientList {
        IngredientList(rows.filter { !$0.isRemoved }.map(\.ingredient.listItem), holdsShares: false)
    }

    /// The logger's list applied back. A row it dropped is removed as Remove does, so one of the food's own stays struck
    /// through for Restore; a row whose amount it changed takes the new amount; a new item is an added food.
    mutating func setIngredients(_ list: IngredientList) {
        let listed = Set(list.items.map(\.id))
        for row in rows where !row.isRemoved && !listed.contains(row.id) { remove(row.id) }
        for item in list.items {
            if let index = rows.firstIndex(where: { $0.id == item.id }) {
                if rows[index].ingredient.listItem != item { rows[index].ingredient = RecipeDraft.Ingredient(item) }
            } else {
                rows.append(Row(added: RecipeDraft.Ingredient(item)))
            }
        }
    }
}
