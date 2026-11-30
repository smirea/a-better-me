import Foundation

/// A named part of a recipe's ingredients: one the owner made ("Topping"), or an automatic group ("Spices").
struct IngredientSection: Codable, Hashable, Identifiable, Sendable {
    var id = UUID()
    var name: String
    /// Its ingredients list largest first, whatever order they were added in: the automatic Spices group.
    var bySize: Bool?
}

/// `recipes.ingredient_sections`: two layouts over the one ordered ingredient list, so the group toggle never loses
/// either. `sections` are the owner's (at least one, the first "Ingredients" until renamed) and each ingredient's
/// `section` points into them; `groups` are the automatic ones and each ingredient's `group` points into them. A
/// missing or unknown id is the first of the layout shown.
struct IngredientSections: Codable, Hashable, Sendable {
    /// The one section of a recipe saved before sections, under a fixed id so every device reads it the same.
    static let first = IngredientSection(id: UUID(uuidString: "00000000-0000-0000-0000-000000000001")!, name: "Ingredients")

    var sections = [Self.first]
    var groups: [IngredientSection] = []
    /// Groups show by default (owner, 2026-11-30: "Groups enabled by default remember choice per recipe").
    var grouped = true
    /// The owner set `grouped` with the toggle. Until then a recipe without groups shows them: the false every save
    /// wrote while groups defaulted off was no choice. Optional in the stored JSON, so older rows read as no choice.
    var chosen = false

    /// The sections drawn: the groups while grouped and there are any, else the owner's.
    var shown: [IngredientSection] { grouped && !groups.isEmpty ? groups : sections }

    /// The shown section an ingredient is in.
    func sectionID(of ingredient: RecipeIngredient) -> UUID {
        let shown = shown
        let id = grouped && !groups.isEmpty ? ingredient.group : ingredient.section
        if let id, shown.contains(where: { $0.id == id }) { return id }
        return shown[0].id
    }

    /// Whether the ingredient has a group of its own, which the grouper only assigns once.
    func isGrouped(_ ingredient: RecipeIngredient) -> Bool {
        ingredient.group.map { id in groups.contains { $0.id == id } } ?? false
    }

    struct Part: Equatable, Sendable {
        let section: IngredientSection
        var ingredients: [RecipeIngredient]
    }

    /// Every shown section with its ingredients, empty ones included, in the recipe's order; a `bySize` section by
    /// weight, heaviest first, with the unweighable last.
    func parts(_ ingredients: [RecipeIngredient]) -> [Part] {
        var members: [UUID: [RecipeIngredient]] = [:]
        for ingredient in ingredients { members[sectionID(of: ingredient), default: []].append(ingredient) }
        return shown.map { section in
            var list = members[section.id] ?? []
            if section.bySize == true {
                let grams = Dictionary(list.map { ($0.id, $0.food.nutrition.grams($0.serving) ?? -1) }, uniquingKeysWith: { first, _ in first })
                list = list.enumerated().sorted { a, b in
                    let (ga, gb) = (grams[a.element.id]!, grams[b.element.id]!)
                    return ga != gb ? ga > gb : a.offset < b.offset
                }.map(\.element)
            }
            return Part(section: section, ingredients: list)
        }
    }

    /// Read-only lines, such as an altered recipe's, under the sections their recipe ingredient is in, in its order.
    /// A line whose id the recipe lacks (an added one) joins the last section; empty sections are left out.
    func arrange<Line: Identifiable>(_ lines: [Line], by ingredients: [RecipeIngredient]) -> [(section: IngredientSection, lines: [Line])] where Line.ID == UUID {
        var byID = Dictionary(lines.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        var result = parts(ingredients).map { part in
            (section: part.section, lines: part.ingredients.compactMap { byID.removeValue(forKey: $0.id) })
        }
        let rest = lines.filter { byID[$0.id] != nil }
        if !rest.isEmpty { result[result.count - 1].lines += rest }
        return result.filter { !$0.lines.isEmpty }
    }
}

extension IngredientSections {
    /// The name a new section gets until the owner names it.
    static func newName(among sections: [IngredientSection]) -> String {
        let names = Set(sections.map(\.name))
        return (1...).lazy.map { $0 == 1 ? "New Section" : "New Section \($0)" }.first { !names.contains($0) }!
    }

    /// A name `newName` gave and the owner has not replaced yet.
    static func isPlaceholder(_ name: String) -> Bool { name == "New Section" || name.hasPrefix("New Section ") }
}

extension IngredientSections {
    /// A stored value with no sections, which the server refuses but an older writer could leave, reads as the first.
    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: CodingKeys.self)
        let sections = try container.decodeIfPresent([IngredientSection].self, forKey: .sections) ?? []
        self.sections = sections.isEmpty ? [Self.first] : sections
        groups = try container.decodeIfPresent([IngredientSection].self, forKey: .groups) ?? []
        chosen = try container.decodeIfPresent(Bool.self, forKey: .chosen) ?? false
        // Before `chosen`, turning groups off meant they had been on, so groups were saved with the choice.
        grouped = try (!chosen && groups.isEmpty) || (container.decodeIfPresent(Bool.self, forKey: .grouped) ?? true)
    }
}
