import Foundation

/// Recipe and measure arithmetic. `Recipe.nutrition` owns the per-serving amounts; these add the weights, per-gram
/// amounts, and scaling the editor and Prepare show.
enum RecipeMath {
    /// MacroFactor's "Weight of ingredients": the sum over the ingredients whose weight is known.
    static func ingredientGrams(_ ingredients: [RecipeIngredient]) -> Double {
        ingredients.reduce(0) { $0 + ($1.food.nutrition.grams($1.serving) ?? 0) }
    }

    /// Everything the recipe makes, before dividing into servings.
    static func total(_ ingredients: [RecipeIngredient]) -> NutrientAmounts {
        ingredients.reduce(into: NutrientAmounts()) { $0 = $0 + $1.food.amounts($1.serving) }
    }

    /// Amounts in one gram of the cooked recipe; nil without a cooked weight.
    static func perGram(_ recipe: Recipe) -> NutrientAmounts? {
        guard let cookedGrams = recipe.cookedGrams, cookedGrams > 0 else { return nil }
        return total(recipe.ingredients).scaled(by: 1 / cookedGrams)
    }

    /// The ingredients for `servings` servings of a recipe that makes `yield`, as Prepare lists them.
    static func scaled(_ ingredients: [RecipeIngredient], from yield: Double, to servings: Double) -> [RecipeIngredient] {
        ingredients.map {
            var scaled = $0
            scaled.serving.quantity *= servings / yield
            return scaled
        }
    }
}

/// The recipe editor's fields as typed.
struct RecipeDraft: Codable, Equatable, Sendable {
    struct Step: Codable, Equatable, Identifiable, Sendable {
        var id = UUID()
        var text = ""
    }

    /// An ingredient and its quantity as typed. Typing a positive number sets the serving; switching the measure
    /// converts the serving at full precision and only displays it rounded, so a round trip never drifts.
    struct Ingredient: Codable, Equatable, Identifiable, Sendable {
        private(set) var value: RecipeIngredient
        private(set) var quantity: String

        var id: UUID { value.id }
        var isValid: Bool { (NumberText.parse(quantity) ?? 0) > 0 }

        init(_ value: RecipeIngredient) {
            self.value = value
            quantity = NumberText.text(value.serving.quantity)
        }

        mutating func type(_ text: String) {
            quantity = text
            if let typed = NumberText.parse(text), typed > 0 { value.serving.quantity = typed }
        }

        mutating func switchMeasure(to measure: Measure) {
            value.serving.measure = measure
        }

        /// Puts it in one of the owner's sections, or in one of the automatic groups.
        mutating func place(in section: UUID, grouped: Bool) {
            if grouped { value.group = section } else { value.section = section }
        }

        /// Swaps in another food at the same place, keeping the amount: the same quantity when the new food has a
        /// measure of the same name ("5 tbsp" stays 5 tbsp), else the same weight in grams, else the picked serving.
        mutating func replace(with portion: FoodPortion) {
            let old = value.serving
            let measures = portion.food.nutrition.allMeasures
            if let same = measures.first(where: { $0.name == old.measure.name }) {
                value.serving = Serving(measure: same, quantity: old.quantity)
            } else if let grams = value.food.nutrition.grams(old), let gram = measures.first(where: { $0.name == SizeUnit.g.rawValue }) {
                value.serving = Serving(measure: gram, quantity: grams)
            } else {
                value.serving = portion.serving
            }
            value.food = portion.food
            quantity = NumberText.text(value.serving.quantity)
        }

        /// What Swap searches for: the food's kind, so the results are alternatives to it. A name's first comma part
        /// names the kind ("Shallots, raw"); a longer one ends in it ("San Marzano Tomatoes", "Grass-Fed Ground
        /// Venison"), so it keeps only its last word.
        static func swapQuery(_ food: FoodSnapshot) -> String {
            let head = food.name.split(separator: ",").first.map(String.init) ?? food.name
            let words = head.split(whereSeparator: \.isWhitespace)
            return words.count > 2 ? String(words[words.count - 1]) : words.joined(separator: " ")
        }
    }

    enum Field: Hashable, Sendable {
        case name, servings, totalWeight, ingredients, prepMinutes, cookMinutes, link
        case ingredientQuantity(UUID)
    }

    struct Valid: Equatable, Sendable {
        var name: String
        var icon: String?
        var ingredients: [RecipeIngredient]
        var sections: IngredientSections
        var servings: Double
        var cookedGrams: Double?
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
    init(_ recipe: Recipe) {
        icon = recipe.icon
        name = recipe.name
        servings = NumberText.text(recipe.servings)
        ingredients = recipe.ingredients.map(Ingredient.init)
        sections = recipe.sections
        if let cookedGrams = recipe.cookedGrams, abs(cookedGrams - RecipeMath.ingredientGrams(recipe.ingredients)) > 0.001 {
            totalWeight = NumberText.text(cookedGrams)
        }
        prepMinutes = recipe.prepMinutes.map(String.init) ?? ""
        cookMinutes = recipe.cookMinutes.map(String.init) ?? ""
        link = recipe.link ?? ""
        notes = recipe.notes
        placeID = recipe.placeID
        steps = recipe.steps.enumerated().map { Step(id: UUID(draftRow: $0), text: $1) }
    }

    func duplicate() -> RecipeDraft {
        var copy = self
        copy.name = "\(name) (Copy)"
        copy.ingredients = ingredients.map {
            var fresh = $0.value
            fresh.id = UUID()
            return Ingredient(fresh)
        }
        copy.steps = steps.map { Step(text: $0.text) }
        return copy
    }

    var ingredientGrams: Double { RecipeMath.ingredientGrams(ingredients.map(\.value)) }

    /// The typed number of servings when it is a positive number, which Save waits for.
    var servingCount: Double? { NumberText.parse(servings).flatMap { $0 > 0 ? $0 : nil } }

    var servingsIssue: String? {
        if servings.trimmingCharacters(in: .whitespaces).isEmpty { return "Serving quantity is required" }
        return servingCount == nil ? "Serving quantity cannot be zero" : nil
    }

    /// The cooked weight the recipe saves with: the typed total, else the ingredients' weight when any is known.
    var cookedGrams: Double? {
        if let typed = NumberText.parse(totalWeight), typed > 0 { return typed }
        let grams = ingredientGrams
        return grams > 0 ? grams : nil
    }

    /// The draft as a recipe for the live nutrition preview, read leniently while fields are mid-edit.
    var preview: Recipe {
        var recipe = Recipe(name: name, servings: servingCount ?? 1)
        recipe.icon = icon
        recipe.ingredients = ingredients.map(\.value)
        recipe.sections = sections
        recipe.cookedGrams = cookedGrams
        return recipe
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
        let link = Self.link(self.link)
        if link == nil { issues[.link] = "Field must be a valid URL" }

        guard issues.isEmpty, let servings, let prep, let cook, let link else { return (nil, issues) }
        let steps = self.steps.map { String($0.text.trimmingCharacters(in: .whitespacesAndNewlines).prefix(Self.stepLimit)) }.filter { !$0.isEmpty }
        return (
            Valid(
                name: name, icon: icon, ingredients: ingredients.map(\.value), sections: sections, servings: servings, cookedGrams: cookedGrams, steps: steps,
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
        guard let minutes = Int(trimmed), minutes >= 0 else { return nil }
        return .some(minutes)
    }

    /// Blank is `.some(nil)`. A link without a scheme gets https, as a pasted "example.com/soup" should work.
    private static func link(_ text: String) -> String?? {
        let trimmed = text.trimmingCharacters(in: .whitespaces)
        if trimmed.isEmpty { return .some(nil) }
        let candidate = trimmed.contains("://") ? trimmed : "https://\(trimmed)"
        guard let url = URL(string: candidate), let scheme = url.scheme, ["http", "https"].contains(scheme),
              let host = url.host(), host.contains(".") else { return nil }
        return .some(candidate)
    }
}

extension RecipeDraft.Valid {
    func write(into recipe: inout Recipe) {
        recipe.name = name
        recipe.icon = icon
        recipe.ingredients = ingredients
        recipe.sections = sections
        recipe.servings = servings
        recipe.cookedGrams = cookedGrams
        recipe.steps = steps
        recipe.prepMinutes = prepMinutes
        recipe.cookMinutes = cookMinutes
        recipe.link = link
        recipe.notes = notes
        recipe.placeID = placeID
    }

    func newRecipe() -> Recipe {
        var recipe = Recipe(name: name, servings: servings)
        write(into: &recipe)
        return recipe
    }
}

extension RecipeDraft.Ingredient {
    /// The ingredient as the logger lists it, under the same id.
    var listItem: IngredientList.Item {
        IngredientList.Item(id: id, pick: LoggerPick(FoodPortion(value.food, serving: value.serving)))
    }

    /// A new ingredient for a logger item, under the item's id.
    init(_ item: IngredientList.Item) {
        var value = RecipeIngredient(item.pick.portion)
        value.id = item.id
        self.init(value)
    }
}

extension RecipeDraft {
    /// The logger's list applied back, in its order. An ingredient whose food and serving the logger left alone keeps
    /// its quantity as typed, and keeps its section; a new one goes into `section`, the section whose Add opened the logger.
    mutating func setIngredients(_ list: IngredientList, into section: UUID? = nil) {
        let current = Dictionary(ingredients.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        let grouped = showsGroups
        ingredients = list.items.map { item in
            if let kept = current[item.id], kept.listItem == item { return kept }
            var ingredient = Ingredient(item)
            if let old = current[item.id] {
                old.value.section.map { ingredient.place(in: $0, grouped: false) }
                old.value.group.map { ingredient.place(in: $0, grouped: true) }
            } else if let section {
                ingredient.place(in: section, grouped: grouped)
            }
            return ingredient
        }
    }
}
