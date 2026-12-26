import Foundation

/// The recipe editor's fields as typed.
struct RecipeDraft: Codable, Equatable, Sendable {
    struct Step: Codable, Equatable, Identifiable, Sendable {
        var id = UUID()
        var text = ""
    }

    /// An ingredient and its quantity as typed. Typing a positive number sets the amount; switching the unit keeps the
    /// number, as the owner corrects what they meant by it.
    struct Ingredient: Identifiable, Sendable {
        /// The component's id, the same in every version of the recipe.
        let id: String
        private(set) var helping: Helping
        private(set) var quantity: String
        /// Whether a switch leaves it out (`FoodComponent.Switch`).
        var optional: FoodComponent.Switch?
        /// The ingredient an extra is eaten in place of (`FoodComponent.instead`).
        fileprivate(set) var instead: String?
        /// The amount is a guess (`FoodComponent.isEstimated`), which giving one ends.
        fileprivate(set) var isEstimated: Bool
        /// Its section in the owner's layout, and its automatic group.
        private(set) var section: UUID?
        private(set) var group: UUID?

        var isValid: Bool { (NumberText.parse(quantity) ?? 0) > 0 }

        init(_ helping: Helping, id: String = UUID().uuidString.lowercased(), optional: FoodComponent.Switch? = nil, instead: String? = nil, isEstimated: Bool = false, section: UUID? = nil, group: UUID? = nil) {
            self.id = id
            self.helping = Self.shared(helping)
            self.optional = optional
            self.instead = instead
            self.isEstimated = isEstimated
            self.section = section
            self.group = group
            quantity = NumberText.text(helping.amount.quantity)
        }

        /// A component of a food, at what `helping` says of it.
        init(_ helping: Helping, as component: FoodComponent) {
            self.init(
                helping, id: component.id, optional: component.optional, instead: component.instead, isEstimated: component.isEstimated,
                section: component.section, group: component.group
            )
        }

        /// Only ever with shares, since what was measured once is no part of a recipe.
        private static func shared(_ helping: Helping) -> Helping {
            helping.portion.changes.allSatisfy(\.isPart) ? helping : helping.with(helping.portion.changes.filter(\.isPart)) ?? helping.unchanged
        }

        /// What the recipe stores of it.
        var component: FoodComponent { FoodComponent(id: id, helping.portion, optional: optional, instead: instead, isEstimated: isEstimated, section: section, group: group) }

        mutating func type(_ text: String) {
            if text != quantity { isEstimated = false }
            quantity = text
            if let typed = NumberText.parse(text), typed > 0, let next = helping.at(FoodAmount(typed, helping.amount.unit)) { helping = next }
        }

        mutating func switchUnit(to unit: String) {
            if let next = helping.at(FoodAmount(helping.amount.quantity, unit)) { (helping, isEstimated) = (next, false) }
        }

        /// Puts it in one of the owner's sections, or in one of the automatic groups.
        mutating func place(in section: UUID, grouped: Bool) {
            if grouped { group = section } else { self.section = section }
        }

        /// Swaps in another food at the same place, keeping the amount: the same number when the new food has the unit
        /// ("5 tbsp" stays 5 tbsp), else the same weight in grams, else the picked amount.
        mutating func replace(with picked: Helping) {
            let picked = Self.shared(picked)
            helping = picked.at(helping.amount) ?? helping.grams.flatMap { picked.at(FoodAmount($0 < 1 ? $0 : ($0 * 10).rounded() / 10, .g)) } ?? picked
            isEstimated = false
            quantity = NumberText.text(helping.amount.quantity)
        }

        /// What Swap searches for: the food's kind, so the results are alternatives to it. A name's first comma part
        /// names the kind ("Shallots, raw"); a longer one ends in it ("San Marzano Tomatoes", "Grass-Fed Ground
        /// Venison"), so it keeps only its last word.
        static func swapQuery(_ food: Food) -> String {
            let head = food.name.split(separator: ",").first.map(String.init) ?? food.name
            let words = head.split(whereSeparator: \.isWhitespace)
            return words.count > 2 ? String(words[words.count - 1]) : words.joined(separator: " ")
        }
    }

    enum Field: Hashable, Sendable {
        case name, servings, totalWeight, ingredients, prepMinutes, cookMinutes, link
        case ingredientQuantity(String)
    }

    struct Valid: Equatable, Sendable {
        var name: String
        var icon: String?
        var components: [FoodComponent]
        var sections: IngredientSections
        var servings: Double
        /// What all of it weighs once cooked.
        var grams: Double?
        /// Whether that was typed, and isn't only what the ingredients weigh.
        var hasTotalWeight: Bool
        var steps: [String]
        var prepMinutes: Int?
        var cookMinutes: Int?
        var link: String?
        var notes: String
        var placeID: UUID?
    }

    static let notesLimit = 1500
    static let stepLimit = 300

    var icon: String?
    var name = ""
    /// 1 in a new recipe, with the editor's stepper beside it, at the owner's ask (2026-11-23).
    var servings = "1"
    /// The cooked weight of the whole recipe in grams; blank falls back to the ingredients' weight.
    var totalWeight = ""
    var ingredients: [Ingredient] = []
    var sections = IngredientSections()
    var prepMinutes = ""
    var cookMinutes = ""
    var link = ""
    var notes = ""
    var steps: [Step] = []
    /// The place whose menu item it is; nil for a recipe of the library.
    var placeID: UUID?

    init() {}

    /// A cooked weight equal to the ingredients' weight reads back blank, so it keeps following the ingredients.
    init(_ recipe: Helping) {
        let (food, contents) = (recipe.food, recipe.version.contents)
        icon = food.icon
        name = food.name
        servings = NumberText.text(contents.per.quantity)
        ingredients = contents.components.compactMap { component in
            (try? recipe.book.helping(component.portion)).map { Ingredient($0, as: component) }
        }
        sections = food.sections
        if let grams = contents.grams, abs(grams - (ingredientGrams ?? 0)) > 0.001 { totalWeight = NumberText.text(grams) }
        prepMinutes = food.prepMinutes.map(String.init) ?? ""
        cookMinutes = food.cookMinutes.map(String.init) ?? ""
        link = food.link ?? ""
        notes = food.notes
        placeID = food.placeID
        steps = food.steps.enumerated().map { Step(id: UUID(draftRow: $0), text: $1) }
    }

    func duplicate() -> RecipeDraft {
        var copy = self
        copy.name = "\(name) (Copy)"
        let ids = Dictionary(ingredients.map { ($0.id, UUID().uuidString.lowercased()) }, uniquingKeysWith: { first, _ in first })
        copy.ingredients = ingredients.map { one in
            var component = one.component
            (component.id, component.instead) = (ids[one.id]!, component.instead.flatMap { ids[$0] })
            return Ingredient(one.helping, as: component)
        }
        copy.steps = steps.map { Step(text: $0.text) }
        return copy
    }

    /// What the ingredients weigh together, without the extras; nil when one of them can't be weighed.
    var ingredientGrams: Double? {
        ingredients.reduce(0) { total, ingredient in
            guard ingredient.optional != .extra else { return total }
            return total.flatMap { sum in ingredient.helping.grams.map { sum + $0 } }
        }
    }

    /// The typed number of servings when it is a positive number, which Save waits for.
    var servingCount: Double? { NumberText.parse(servings).flatMap { $0 > 0 ? $0 : nil } }

    var servingsIssue: String? {
        if servings.trimmingCharacters(in: .whitespaces).isEmpty { return "Serving quantity is required" }
        return servingCount == nil ? "Serving quantity cannot be zero" : nil
    }

    /// The cooked weight the recipe saves with: the typed total, else the ingredients' weight when all of it is known.
    var cookedGrams: Double? {
        if let typed = NumberText.parse(totalWeight), typed > 0 { return typed }
        return ingredientGrams.flatMap { $0 > 0 ? $0 : nil }
    }

    /// The draft as a recipe at one serving for the live preview, read leniently while fields are mid-edit. Its `at`
    /// tells the whole recipe or a gram of it.
    var preview: Helping? {
        var food = Food(id: "draft", .recipe, name: name)
        food.icon = icon
        food.sections = sections
        var version = FoodVersion(id: "draft-v1", of: food.id, contents(servings: servingCount ?? 1))
        version.updatedAt = version.createdAt
        food.versionID = version.id
        var book = FoodBook()
        for ingredient in ingredients { book.add(ingredient.helping.book.only([ingredient.helping.portion])) }
        book.add(foods: [food], versions: [version])
        return try? book.helping(of: food.id, FoodAmount(servings: 1))
    }

    private func contents(servings: Double) -> FoodContents {
        FoodContents(per: FoodAmount(servings: servings), components: ingredients.map(\.component).regrouped, grams: cookedGrams)
    }

    var issues: [Field: String] { validate().issues }
    var valid: Valid? { validate().valid }

    private func validate() -> (valid: Valid?, issues: [Field: String]) {
        var issues: [Field: String] = [:]
        let name = self.name.trimmingCharacters(in: .whitespaces)
        if name.isEmpty { issues[.name] = "Recipe name is required" }
        let servings = servingCount
        if let servingsIssue { issues[.servings] = servingsIssue }
        if !totalWeight.trimmingCharacters(in: .whitespaces).isEmpty, (NumberText.parse(totalWeight) ?? 0) <= 0 {
            issues[.totalWeight] = "Must be greater than 0"
        }
        if ingredients.isEmpty { issues[.ingredients] = "Add at least one ingredient" }
        for ingredient in ingredients where !ingredient.isValid {
            issues[.ingredientQuantity(ingredient.id)] = "Must be greater than 0"
        }
        let prep = Self.minutes(self.prepMinutes)
        if prep == nil { issues[.prepMinutes] = "Enter whole minutes" }
        let cook = Self.minutes(self.cookMinutes)
        if cook == nil { issues[.cookMinutes] = "Enter whole minutes" }
        let link = PlaceDraft.link(self.link, trimming: .whitespaces)
        if link == nil { issues[.link] = "Field must be a valid URL" }

        guard issues.isEmpty, let servings, let prep, let cook, let link else { return (nil, issues) }
        let steps = self.steps.map { String($0.text.trimmingCharacters(in: .whitespacesAndNewlines).prefix(Self.stepLimit)) }.filter { !$0.isEmpty }
        return (
            Valid(
                name: name, icon: icon, components: ingredients.map(\.component).regrouped, sections: sections, servings: servings, grams: cookedGrams, hasTotalWeight: NumberText.parse(totalWeight) != nil, steps: steps,
                prepMinutes: prep, cookMinutes: cook, link: link,
                notes: String(notes.trimmingCharacters(in: .whitespacesAndNewlines).prefix(Self.notesLimit)), placeID: placeID
            ),
            [:]
        )
    }

    /// Blank is `.some(nil)`; a whole number of 0 or more is itself; anything else is nil.
    private static func minutes(_ text: String) -> Int?? {
        let trimmed = text.trimmingCharacters(in: .whitespaces)
        if trimmed.isEmpty { return .some(nil) }
        guard let minutes = Int(trimmed), 0...99_999 ~= minutes else { return nil }
        return .some(minutes)
    }
}

extension RecipeDraft.Valid {
    private func write(into food: inout Food, _ version: inout FoodVersion) {
        food.name = name
        food.icon = icon
        food.sections = sections
        food.steps = steps
        food.prepMinutes = prepMinutes
        food.cookMinutes = cookMinutes
        food.link = link
        food.notes = notes
        food.placeID = placeID
        version.contents.per = FoodAmount(servings: servings.unless(typedAs: version.contents.per.quantity))
        if hasTotalWeight || version.contents.grams != nil || version.contents.components != components {
            version.contents.grams = grams.map { $0.unless(typedAs: version.contents.grams) }
        }
        version.contents.components = components
    }

    func newFood() -> FoundFood {
        var food = Food(.recipe, name: name)
        var version = FoodVersion(of: food.id, FoodContents(per: FoodAmount(servings: servings)))
        write(into: &food, &version)
        return FoundFood(food, version)
    }

    func edit(of food: String, version: String? = nil) -> FoodEdit {
        FoodEdit(food, version: version) { write(into: &$0, &$1) }
    }
}

extension RecipeDraft.Ingredient: SectionedLine {
    var grams: Double? { helping.grams }
    var isAdded: Bool { false }
}

extension RecipeDraft.Ingredient: Equatable {
    /// What its food says is no part of the draft: an icon that landed meanwhile is no edit.
    static func == (lhs: Self, rhs: Self) -> Bool {
        lhs.component == rhs.component && lhs.helping.portion == rhs.helping.portion && lhs.quantity == rhs.quantity
    }
}

extension RecipeDraft.Ingredient: Codable {
    private enum Key: String, CodingKey { case component, portion, quantity, book }

    init(from decoder: any Decoder) throws {
        let container = try decoder.container(keyedBy: Key.self)
        let component = try container.decode(FoodComponent.self, forKey: .component)
        let helping = try container.decode(FoodBook.self, forKey: .book).helping(container.decode(FoodPortion.self, forKey: .portion))
        self.init(helping, as: component)
        quantity = try container.decode(String.self, forKey: .quantity)
    }

    /// With the foods it needs, so a draft restored after a relaunch reads without the database.
    func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: Key.self)
        try container.encode(component, forKey: .component)
        try container.encode(helping.portion, forKey: .portion)
        try container.encode(quantity, forKey: .quantity)
        try container.encode(helping.book.only([helping.portion]), forKey: .book)
    }
}

extension RecipeDraft.Ingredient {
    /// The ingredient as the logger lists it, under the same id.
    var listItem: IngredientList.Item { IngredientList.Item(id: id, pick: LoggerPick(helping)) }

    /// A new ingredient for a logger item, under the item's id.
    init(_ item: IngredientList.Item) { self.init(item.pick.helping, id: item.id) }
}

extension IngredientList {
    /// The logger's list as ingredients, in its order. One whose food and amount the logger left alone keeps its quantity as
    /// typed; `place` finishes the others, given the one it was, nil for a new one.
    func applied(to ingredients: [RecipeDraft.Ingredient], place: (inout RecipeDraft.Ingredient, RecipeDraft.Ingredient?) -> Void) -> [RecipeDraft.Ingredient] {
        let current = Dictionary(ingredients.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        return items.map { item in
            if let kept = current[item.id], kept.listItem == item { return kept }
            var ingredient = RecipeDraft.Ingredient(item)
            let old = current[item.id]
            ingredient.instead = old?.instead
            ingredient.isEstimated = old?.isEstimated == true && old?.helping.portion == ingredient.helping.portion
            place(&ingredient, old)
            return ingredient
        }
    }
}

extension RecipeDraft {
    /// The logger's list applied back. An ingredient keeps its section; a new one goes into `section`, the section whose
    /// Add opened the logger.
    mutating func setIngredients(_ list: IngredientList, into section: UUID? = nil) {
        let grouped = showsGroups
        ingredients = list.applied(to: ingredients) { ingredient, old in
            if let old {
                ingredient.optional = old.optional
                old.section.map { ingredient.place(in: $0, grouped: false) }
                old.group.map { ingredient.place(in: $0, grouped: true) }
            } else if let section {
                ingredient.place(in: section, grouped: grouped)
            }
        }
    }
}
