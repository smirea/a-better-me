import Foundation

/// Alter's ingredients as the owner edits them: each typed amount, whether it was left out, and what the food holds of it
/// as it is made. Amounts are what was in this entry.
struct AlterDraft: Equatable {
    struct Row: Identifiable, Equatable {
        var ingredient: RecipeDraft.Ingredient
        /// What the food holds of it as it is made; nil for a food the owner added.
        let usual: Helping?
        /// An extra starts left out.
        var isRemoved = false
        /// An extra's usual amount is none, so having it at all is a change.
        var isExtra = false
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

        fileprivate init(_ line: HelpingLine, change: FoodChange?) {
            ingredient = RecipeDraft.Ingredient(line.helping, id: line.id)
            usual = line.usual
            isRemoved = line.eaten == nil
            isExtra = line.component?.optional == .extra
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
            guard portion.version == usual.portion.version else {
                return .amount(id: id, portion.amount, version: portion.version, product: portion.product)
            }
            return .amount(id: id, portion.amount, product: portion.product == usual.portion.product ? nil : portion.product)
        }
    }

    var rows: [Row]

    init(_ helping: Helping) {
        let changes = Dictionary(helping.portion.changes.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        rows = helping.lines.map { Row($0, change: changes[$0.id]) }
    }

    var changes: [FoodChange] { rows.compactMap(\.change) }
    var isValid: Bool { rows.allSatisfy { $0.isRemoved || $0.ingredient.isValid } }

    /// An added food goes; one of the food's own stays, struck through, so Restore can bring it back.
    mutating func remove(_ id: String) {
        guard let index = rows.firstIndex(where: { $0.id == id }) else { return }
        if rows[index].usual == nil { rows.remove(at: index) } else { rows[index].isRemoved = true }
    }

    /// Back to what the food holds, or an extra switched on.
    mutating func restore(_ id: String) {
        guard let index = rows.firstIndex(where: { $0.id == id }), let usual = rows[index].usual else { return }
        rows[index].ingredient = RecipeDraft.Ingredient(usual, id: id)
        rows[index].isRemoved = false
    }
}

extension AlterDraft {
    /// What the logger lists: every ingredient not left out.
    var ingredientList: IngredientList {
        IngredientList(rows.filter { !$0.isRemoved }.map(\.ingredient.listItem))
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
