import Foundation
import FoundationModels

/// Apple's on-device general model with greedy sampling, as `OnDeviceMealNameModel` uses it. Numbered ingredients
/// under each group named the chilli's and the banana bread's groups well, but the model still misplaced salt and
/// meat, so `IngredientGrouper` lets the keyword match overrule it.
struct OnDeviceIngredientGroupModel: IngredientGroupModel {
    private let model = SystemLanguageModel.default

    var isAvailable: Bool { model.isAvailable }

    func groups(dish: String, ingredients: [String], existing: [String]) async throws -> [(name: String, numbers: [Int])] {
        let session = LanguageModelSession(model: model, instructions: Self.instructions)
        var prompt = "Dish: \(dish.isEmpty ? "unnamed" : dish)\nIngredients:\n" + ingredients.enumerated().map { "\($0 + 1). \($1)" }.joined(separator: "\n")
        if !existing.isEmpty { prompt += "\nGroups the recipe already has: \(existing.joined(separator: ", "))" }
        let answer = try await session.respond(to: prompt, generating: IngredientGrouping.self, options: GenerationOptions(samplingMode: .greedy)).content
        return answer.groups.map { ($0.name, $0.ingredients) }
    }

    private static let instructions = """
        You organize a recipe's ingredients for cooking. Given the dish and its numbered ingredients, sort every \
        ingredient into 2 to 5 high-level groups a cook would prep together, chosen for the dish, such as Wet and Dry \
        for a cake, or Produce, Protein, Wet, and Spices for a chilli. Spices holds only spices, dried herbs, salt, and \
        ground pepper; sauces, oils, honey, and other liquids are Wet. Every ingredient number appears in exactly one \
        group. Use Other only for what fits nowhere.
        """
}

@Generable
private struct IngredientGrouping {
    @Guide(description: "The groups in the order the cook uses them", .count(2...5))
    var groups: [IngredientGroupAnswer]
}

@Generable
private struct IngredientGroupAnswer {
    @Guide(description: "The group's name in one or two words")
    var name: String
    @Guide(description: "The numbers of the ingredients in this group")
    var ingredients: [Int]
}
