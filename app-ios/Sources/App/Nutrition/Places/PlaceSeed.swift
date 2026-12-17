#if DEBUG
import Foundation
import GRDB

enum PlaceSeed {
    private static func place(_ key: String, _ name: String, _ kind: PlaceKind, icon: String, maps: String?) -> Place {
        var place = Place(id: DevSeed.id("place/\(key)"), name: name, kind: kind, at: .now.addingTimeInterval(-20 * 86400))
        place.icon = icon
        place.mapsURL = maps
        return place
    }

    private static func item(_ place: Place, _ key: String, _ name: String, _ icon: String?, _ nutrients: NutrientAmounts, measure: String) -> Food {
        var food = Food(name: name, nutrition: FoodNutrition(nutrients: nutrients, measures: [Measure(name: measure, quantity: 1, servings: 1)]))
        food.id = DevSeed.id("place/item/\(key)").uuidString.lowercased()
        food.icon = icon
        food.placeID = place.id
        food.createdAt = place.createdAt
        food.updatedAt = place.createdAt
        return food
    }

    static let taqueria = place("taqueria", "Taquería La Esquina", .restaurant, icon: "taco", maps: "https://maps.google.com/?q=Taquer%C3%ADa+La+Esquina")
    static let market = place("market", "Winter Market", .market, icon: "pretzel", maps: nil)
    static let cafe = place("cafe", "Corner Café", .cafe, icon: "croissant", maps: nil)

    static let hotBar = Place(id: DevSeed.id("place/hot-bar"), name: "Whole Foods Hot Bar", kind: .market, at: .now.addingTimeInterval(-20 * 86400))
    static let dishes = [
        ("Potato Samosa", 160), ("Grilled Tequila Lime Chicken", 140), ("Butternut Squash Soup", 140),
        ("Autumn Harvest Roasted Vegetables", 110), ("Chicken Tikka Masala", 280), ("Lemon Herb Salmon", 250),
        ("Brown Rice", 215), ("Garlic Green Beans", 80), ("Sesame Tofu", 190), ("Chicken Noodle Soup", 160),
        ("Roasted Sweet Potatoes", 180), ("Chickpea Curry", 220), ("Macaroni and Cheese", 320),
        ("Balsamic Brussels Sprouts", 130), ("Kale Caesar Salad", 180), ("Vegetable Samosa", 150),
        ("Wild Rice Pilaf", 210), ("Black Bean Chili", 230), ("Teriyaki Chicken", 260), ("Mashed Potatoes", 200),
    ].map { name, energy in
        item(hotBar, name, name, nil, [.energy: Double(energy)], measure: "portion")
    }

    static let pastor = item(taqueria, "pastor", "Al Pastor Taco", "taco", [.energy: 210, .protein: 12, .fat: 9, .carbs: 20], measure: "taco")
    static let burrito = item(taqueria, "burrito", "Carne Asada Burrito", "burrito", [.energy: 890, .protein: 46, .fat: 34, .carbs: 96, .fiber: 9], measure: "burrito")
    static let horchata = item(taqueria, "horchata", "Horchata", "milk", [.energy: 240, .protein: 2, .fat: 3, .carbs: 52], measure: "glass")
    static let bratwurst = item(market, "bratwurst", "Bratwurst in a Roll", "hot-dog", [.energy: 480, .protein: 19, .fat: 29, .carbs: 35], measure: "roll")
    static let mulledWine = item(market, "mulled-wine", "Mulled Wine", "wine", [.energy: 220, .carbs: 28], measure: "mug")
    static let croissant = item(cafe, "croissant", "Butter Croissant", "croissant", [.energy: 270, .protein: 5, .fat: 15, .carbs: 30], measure: "croissant")

    /// Visits: (days ago, minute, item, quantity).
    static let visits: [(Int, Int, Food, Double)] = [
        (1, 19 * 60 + 30, pastor, 3), (1, 19 * 60 + 30, horchata, 1),
        (2, 17 * 60 + 40, bratwurst, 1), (2, 17 * 60 + 40, mulledWine, 2),
        (4, 12 * 60 + 40, burrito, 1), (4, 12 * 60 + 40, horchata, 1),
        (1, 18 * 60, dishes[0], 2), (1, 18 * 60, dishes[1], 1), (1, 18 * 60, dishes[2], 1),
    ]

    static func insert(in db: Database) throws {
        for place in [taqueria, market, cafe, hotBar] { try place.insert(db) }
        for food in [pastor, burrito, horchata, bratwurst, mulledWine, croissant] + dishes { try food.insert(db) }
        let today = CalendarDay.today
        for (index, (offset, minute, food, quantity)) in visits.enumerated() {
            let day = today.adding(days: -offset)
            let snapshot = food.snapshot
            var entry = FoodEntry(
                FoodPortion(snapshot, serving: Serving(measure: snapshot.nutrition.measures[0], quantity: quantity)), day: day, minute: minute,
                at: Calendar.current.date(bySettingHour: minute / 60, minute: minute % 60, second: 0, of: day.date)!
            )
            entry.id = DevSeed.id("place/visit/\(index)")
            entry.section = MealSection.defaults.section(at: minute).id
            entry.placeID = food.placeID
            entry.linkedID = food.id
            try entry.insert(db)
        }
    }
}
#endif
