#if DEBUG
import Foundation
import GRDB

/// The dev seed's (`DevSeed`) real foods: today and the five days before it with entries across the hours, among them
/// `LibrarySeed`'s recipes and foods at full and partial amounts, a dish with its dressing left out and one with chicken
/// added, a recipe with changed ingredients, a quick add, and a fasted day three days ago. Overnight Oats is eaten at its
/// older version four days ago and at its newer one today. Yesterday's breakfast is a meal of three foods no recipe
/// holds, which the meal line names, and its lunch and the one the day before are the Chicken Rice Bowl's foods, logged
/// loose. Earlier days get quick adds from `insertHistory`.
enum FoodLogSeed {
    static let oats = FoundFood.usda("Oatmeal", "cereal", [.energy: 150, .protein: 5, .fat: 3, .carbs: 27, .fiber: 4, "307": 115, "303": 1.7], grams: 40, sizes: [FoodSize("cup", grams: 80)])
    static let banana = FoundFood.usda("Banana, Fresh", "banana", [.energy: 105, .protein: 1.3, .fat: 0.4, .carbs: 27, .fiber: 3.1, "306": 422, "401": 10.3], grams: 118, sizes: [FoodSize("medium", grams: 118)])
    static let chicken = FoundFood.usda("Chicken Breast, Grilled", "chicken", [.energy: 165, .protein: 31, .fat: 3.6, .carbs: 0, "307": 74, "309": 1], grams: 100, sizes: [FoodSize("breast", grams: 170)])
    static let rice = FoundFood.usda("White Rice, Cooked", "rice", [.energy: 130, .protein: 2.7, .fat: 0.3, .carbs: 28, "303": 1.2], grams: 100, sizes: [FoodSize("cup", grams: 158)])
    static let salmon = FoundFood.usda("Salmon, Baked", "fish", [.energy: 206, .protein: 22, .fat: 12, .carbs: 0, "901": 2.3, "328": 11], grams: 100, sizes: [FoodSize("fillet", grams: 150)])
    static let salad = FoundFood.usda("Mixed Salad", "salad", [.energy: 20, .protein: 1.5, .fat: 0.2, .carbs: 3.6, .fiber: 2, "320": 370], grams: 85, sizes: [FoodSize("bowl", grams: 85)])
    static let almonds = FoundFood.usda("Almonds", "peanuts", [.energy: 164, .protein: 6, .fat: 14, .carbs: 6, .fiber: 3.5, "304": 76], grams: 28)
    static let foods = [oats, banana, chicken, rice, salmon, salad, almonds]

    static let airportSandwich: FoundFood = {
        var found = FoundFood.seed(
            "quick-add/airport", .quickAdd, "Airport Sandwich", nil, source: .owner,
            FoodContents(per: FoodAmount(servings: 1), nutrients: [.energy: 540, .protein: 24, .fat: 22, .carbs: 58])
        )
        found.food.icon = "sandwich"
        return found
    }()

    private static let library = LibrarySeed.self
    private static var fage: FoodPortion { library.fage.portion(1, FoodAmount.containerUnit) }

    /// A day of meals: (minute, what was eaten).
    static let days: [[(Int, FoodPortion)]] = [
        [
            (7 * 60 + 40, library.overnightOats.portion()), (7 * 60 + 40, library.coldBrew.portion()),
            (12 * 60 + 15, library.greekSalad.portion(1, nil, [.part(id: library.greekSalad.component(2), 0)])),
            (15 * 60 + 30, fage), (15 * 60 + 30, library.granola.portion(0.5)),
        ],
        [
            (8 * 60 + 5, library.chobani.portion(1, FoodAmount.containerUnit)), (8 * 60 + 5, banana.portion()), (8 * 60 + 5, library.granola.portion(0.5)),
            (13 * 60, salad.portion()), (13 * 60, chicken.portion()), (13 * 60, rice.portion()),
            (16 * 60 + 10, almonds.portion(1.5, "oz")), (16 * 60 + 10, library.whey.portion()),
            // Half the almonds, more salmon, and olive oil the recipe doesn't have.
            (19 * 60 + 47, library.salmonSalad.portion(1, nil, [
                .part(id: library.salmonSalad.component(2), 0.5), .amount(id: library.salmonSalad.component(0), FoodAmount(200, .g)),
                .amount(id: DevSeed.key("food/salmon-salad/oil"), FoodAmount(1, .tbsp), version: library.oliveOil.version.id),
            ])),
            (19 * 60 + 48, rice.portion()), (19 * 60, library.pastaSauce.portion()),
        ],
        [
            (9 * 60, library.proteinPancakes.portion(0.5)), (9 * 60, library.coldBrew.portion()),
            (12 * 60 + 30, chicken.portion(1.5)), (12 * 60 + 30, rice.portion()), (12 * 60 + 30, salad.portion()),
            (18 * 60 + 45, library.caesar.portion(1, nil, [.part(id: library.caesar.component(2), 1)])), (21 * 60, airportSandwich.portion()),
        ],
        [],
        [
            (7 * 60 + 30, library.overnightOatsBefore.portion()), (7 * 60 + 30, library.sourdough.portion(2)),
            (11 * 60 + 50, chicken.portion(180, "g")), (11 * 60 + 50, salad.portion()), (20 * 60 + 15, almonds.portion(28, "g")),
        ],
        [(8 * 60 + 20, oats.portion(0.5)), (13 * 60 + 5, library.chickenRiceBowl.portion(1.5)), (17 * 60, banana.portion(2)), (19 * 60 + 30, library.salmonSalad.portion(0.75))],
    ]

    static func insert(in db: Database) throws {
        let today = CalendarDay.today
        let nowMinute = Date.now.minuteOfDay()
        for found in foods + [airportSandwich] { try LocalStore.keep(found, in: db, at: found.food.createdAt) }
        for (offset, meals) in days.enumerated() {
            for (index, (minute, portion)) in meals.enumerated() where offset > 0 || minute <= nowMinute {
                var entry = FoodEntry.seed("food/\(offset)/\(index)", portion, day: today.adding(days: -offset), minute: minute)
                // The early lunch at 11:50, which the owner put in Lunch, so a stored section over its AM Snack minute
                // shows in the seed.
                if minute == 11 * 60 + 50 { entry.section = "lunch" }
                try entry.insert(db)
            }
        }
        var fasted = NutritionDay(id: today.adding(days: -3))
        fasted.status = .fasted
        try LocalStore.put(fasted, in: db)
        var edited = NutritionDay(id: today.adding(days: -1))
        edited.status = .partial
        edited.override = [.energy: 2350, .protein: 160]
        try LocalStore.put(edited, in: db)
    }
}

extension FoodLogSeed {
    /// 45 days of weigh-ins, quick adds before the Food Log's own six days with some whey and yogurt among them, a losing plan, imported steps, and one
    /// fasted, one incomplete, and one entered day, so the nutrition cards and details have data.
    static func insertHistory(in db: Database) throws {
        let today = CalendarDay.today
        let calendar = Calendar.current
        for offset in 0..<45 {
            let day = today.adding(days: -offset)
            let date = day.date(in: calendar)
            if offset % 5 != 2 {
                let kg = 84 - Double(45 - offset) * 0.045 + sin(Double(offset) * 1.3) * 0.5
                var weighIn = BodyWeight(weightKg: (kg * 10).rounded() / 10, measuredAt: min(date.addingTimeInterval(7.5 * 3600), .now.addingTimeInterval(-60)))
                weighIn.id = DevSeed.id("weigh-in/\(offset)")
                try weighIn.insert(db)
            }
            if offset >= 20 {
                try BodyMetric(.steps, on: day, value: Double(6000 + (offset * 1931) % 7000)).insert(db)
            }
            guard offset >= FoodLogSeed.days.count else { continue }
            switch offset {
            case 12:
                var row = NutritionDay(id: day)
                row.status = .fasted
                try row.insert(db)
                continue
            case 18:
                var row = NutritionDay(id: day)
                row.override = [.energy: 2350, .protein: 150, .fat: 80, .carbs: 240]
                try row.insert(db)
                continue
            case 7:
                var row = NutritionDay(id: day)
                row.status = .partial
                try row.insert(db)
            default:
                if offset % 9 == 4 { continue }
            }
            // What an edit of either would move, and the whey's older label.
            let whey = offset >= 20 ? LibrarySeed.wheyBefore : LibrarySeed.whey
            if offset % 3 == 0 { try FoodEntry.seed("history/whey/\(offset)", whey.portion(), day: day, minute: 16 * 60 + 10).insert(db) }
            if offset % 4 == 1 { try FoodEntry.seed("history/yogurt/\(offset)", LibrarySeed.fage.portion(1, FoodAmount.containerUnit), day: day, minute: 8 * 60 + 5).insert(db) }
            let kcal = 2050 + Double((offset * 137) % 400) - 200
            for (meal, (minute, share)) in [(480, 0.25), (780, 0.35), (1140, 0.4)].enumerated() {
                let amounts: NutrientAmounts = [.energy: kcal * share, .protein: kcal * share * 0.3 / 4, .fat: kcal * share * 0.3 / 9, .carbs: kcal * share * 0.4 / 4]
                let key = "quick-add/\(offset)/\(meal)"
                let found = FoundFood.seed(key, .quickAdd, Food.quickAddName, nil, source: .owner, FoodContents(per: FoodAmount(servings: 1), nutrients: amounts), age: offset)
                try LocalStore.keep(found, in: db, at: found.food.createdAt)
                var entry = FoodEntry(found.portion(), day: day, minute: minute)
                entry.id = DevSeed.id(key)
                try entry.insert(db)
            }
        }
        let start = today.adding(days: -40)
        try NutritionPlan(
            from: start, kind: .setup,
            goal: NutritionGoal(kind: .lose, targetWeightKg: 78, ratePercentPerWeek: -0.5, startedOn: start),
            coaching: CoachingProgram(), targets: WeekTargets(every: DayTarget(energy: 2100, protein: 160, fat: 65, carbs: 210))
        ).insert(db)
        var settings = try AppSettings.current.fetch(db)
        if settings.profile.heightCm == nil { settings.profile.heightCm = 180 }
        if settings.profile.birthDate == nil { settings.profile.birthDate = CalendarDay("1990-06-01") }
        try LocalStore.put(settings, in: db)
    }
}
#endif
