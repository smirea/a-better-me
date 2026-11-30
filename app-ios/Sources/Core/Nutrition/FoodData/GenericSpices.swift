import Foundation

/// The common spices, salt, and vanilla extract, each one USDA SR Legacy row. A jar from any brand is the same food, so
/// search lists the USDA row once in place of every branded jar of it, and a scanned jar logs the USDA row (owner,
/// 2026-11-30: "bundle all barcodes under the one, I don't care for branded versions of the same generic product").
/// Labels make poor spice data: a 0.7 g serving rounds to 0 kcal, which Open Food Facts scales up to a spice with no
/// energy, and the per-100 g values that remain scatter widely. Every row matched FoodData Central on 2026-11-30, which
/// has no newer (Foundation) analysis of any of them.
enum GenericSpices {
    /// Names a jar goes by, compared as word sets after `fillers`, and the names also sold fresh (a basil plant, ginger
    /// root, a bunch of coriander), which count only with a sign the product is dry: a dry word, a label serving of a
    /// few grams, or a dried herb's energy (230 to 330 kcal per 100 g, where fresh herbs have 20 to 70 and prepared mustard up to 200).
    private static let table: [(fdcID: Int, names: [String], fresh: [String])] = [
        (171315, ["allspice", "jamaican allspice"], []),
        (171316, ["anise seed", "anise", "aniseed"], []),
        (171317, [], ["basil", "sweet basil", "basil leaves"]),
        (170917, ["bay leaves", "bay leaf", "bay laurel leaves", "laurel leaves", "turkish bay leaves"], []),
        (170918, ["caraway seed", "caraway"], []),
        (170919, ["cardamom", "green cardamom", "cardamom powder", "cardamom pods", "cardamom seed"], []),
        (170920, ["celery seed"], []),
        (171318, [], ["chervil"]),
        (171319, ["chili powder", "chile powder"], []),
        (171320, ["cinnamon", "cinnamon powder", "cinnamon sticks"], []),
        (171321, ["cloves", "clove powder"], []),
        (170921, [], ["cilantro", "cilantro leaves", "coriander leaves", "coriander leaf"]),
        (170922, ["coriander seed", "coriander powder"], ["coriander"]),
        (170923, ["cumin", "cumin seed", "cumin powder"], []),
        (170924, ["curry powder"], []),
        (170925, ["dill seed"], []),
        (171322, ["dill weed"], ["dill"]),
        (171323, ["fennel seed"], ["fennel"]),
        (171324, ["fenugreek", "fenugreek seed", "fenugreek powder"], []),
        (171325, ["garlic powder", "granulated garlic"], []),
        (170926, ["ginger powder"], ["ginger"]),
        (170927, ["mace"], []),
        (170928, ["marjoram", "marjoram leaves"], []),
        (170929, ["mustard powder", "mustard seed", "yellow mustard seed"], ["mustard"]),
        (171326, ["nutmeg", "nutmeg powder"], []),
        (171327, ["onion powder", "granulated onion"], []),
        (171328, ["oregano", "oregano leaves", "mexican oregano", "mediterranean oregano"], []),
        (171329, ["paprika", "sweet paprika", "smoked paprika", "hungarian paprika", "spanish paprika"], []),
        (170930, [], ["parsley", "parsley leaves"]),
        (170931, ["black pepper", "black peppercorns", "black pepper powder"], []),
        (170932, ["cayenne pepper", "cayenne"], ["red pepper"]),
        (170933, ["white pepper", "white pepper powder"], []),
        (171330, ["poppy seed"], []),
        (171331, ["poultry seasoning"], []),
        (171332, ["pumpkin pie spice"], []),
        (171333, [], ["rosemary", "rosemary leaves"]),
        (170934, ["saffron", "saffron threads"], []),
        (170935, [], ["sage"]),
        (170936, ["summer savory"], ["savory"]),
        (170937, [], ["tarragon", "tarragon leaves"]),
        (170938, [], ["thyme", "thyme leaves"]),
        (172231, ["turmeric powder"], ["turmeric"]),
        (173468, ["salt", "sea salt", "table salt", "iodized salt", "himalayan salt", "pink himalayan salt", "himalayan pink salt"], []),
        (173471, ["vanilla extract"], []),
    ]

    /// Words a jar adds that change nothing ("Organic Ground Cumin" is cumin, "Parsley Flakes" parsley).
    private static let fillers = Set(FoodText.terms("organic ground pure premium fine whole dried dry gourmet natural all kosher crushed rubbed flakes 100%"))
    /// "Crushed" is not one: crushed ginger and garlic are wet pastes.
    private static let dryWords = Set(FoodText.terms("ground dried dry flakes rubbed powder powdered"))
    /// A jar's label serving is a teaspoon or less; a fresh herb's or a bag of chips flavored "Sea Salt" is more.
    private static let freshServing = 3.0
    private static let jarServing = 10.0
    private static let dryEnergy = 220.0
    /// Salt has no energy, so a "Sea Salt" with any is a snack flavored with it (chips, chocolate), serving or not.
    private static let energyFree: Set<Int> = [173468]
    private static let energyFreeMax = 20.0

    private static let names = index(\.names)
    private static let freshNames = index(\.fresh)

    private static func index(_ list: KeyPath<(fdcID: Int, names: [String], fresh: [String]), [String]>) -> [String: Int] {
        var index: [String: Int] = [:]
        for row in table {
            for name in row[keyPath: list] { index[key(FoodText.terms(name))] = row.fdcID }
        }
        return index
    }

    private static func key(_ words: [String]) -> String {
        Set(words).subtracting(fillers).sorted().joined(separator: " ")
    }

    /// The USDA row an Open Food Facts product is a jar of, or nil. A name that starts with the brand drops it
    /// ("McCormick Ground Cinnamon"); a brand anywhere else stays, since "Sea Salt Chips" by Kettle Chips is no salt.
    static func fdcID(of food: FoodSnapshot) -> Int? {
        guard food.source == .openFoodFacts else { return nil }
        let brand = FoodText.terms(food.brand ?? "")
        var words = FoodText.terms(food.name)
        if !brand.isEmpty, words.starts(with: brand) { words.removeFirst(brand.count) }
        let serving = servingGrams(food.nutrition)
        guard serving.map({ $0 <= jarServing }) ?? true else { return nil }
        let key = key(words)
        let energy = food.nutrition.nutrients[.energy]
        let id: Int
        if let named = names[key] {
            id = named
        } else if let fresh = freshNames[key],
                  words.contains(where: dryWords.contains) || serving.map({ $0 <= freshServing }) == true || energy.map({ $0 >= dryEnergy }) == true {
            id = fresh
        } else {
            return nil
        }
        return energyFree.contains(id) && energy.map({ $0 > energyFreeMax }) == true ? nil : id
    }

    private static func servingGrams(_ nutrition: FoodNutrition) -> Double? {
        guard let base = nutrition.baseGrams ?? nutrition.baseMilliliters,
              let serving = nutrition.measures.first(where: { $0.name == "serving" }) else { return nil }
        return base * serving.servings / serving.quantity
    }
}
