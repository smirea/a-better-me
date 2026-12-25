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

    private static func item(_ place: Place, _ key: String, _ name: String, _ icon: String?, _ nutrients: NutrientAmounts, size: String, _ grams: Double, extra: FoodPortion? = nil) -> FoundFood {
        var contents = FoodContents(per: FoodAmount(grams, .g), nutrients: nutrients)
        if let extra { contents.components = [FoodComponent(id: DevSeed.key("place/item/\(key)/extra"), extra, optional: .extra)] }
        var found = FoundFood.seed("place/item/\(key)", .dish, name, icon, source: .published, contents, sizes: [FoodSize(size, grams: grams)], age: 20)
        found.food.placeID = place.id
        return found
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
        item(hotBar, name, name, nil, [.energy: Double(energy)], size: "portion", 120)
    }

    static let pastor = item(taqueria, "pastor", "Al Pastor Taco", "taco", [.energy: 210, .protein: 12, .fat: 9, .carbs: 20], size: "taco", 95)
    static let guacamole = FoundFood.usda("Guacamole", "avocado", [.energy: 45, .protein: 0.6, .fat: 4, .carbs: 2.5, .fiber: 1.9], grams: 30)
    /// Guacamole can be added to it.
    static let burrito = item(taqueria, "burrito", "Carne Asada Burrito", "burrito", [.energy: 890, .protein: 46, .fat: 34, .carbs: 96, .fiber: 9], size: "burrito", 480, extra: guacamole.portion(60, "g"))
    static let horchata = item(taqueria, "horchata", "Horchata", "milk", [.energy: 240, .protein: 2, .fat: 3, .carbs: 52], size: "glass", 350)
    static let bratwurst = item(market, "bratwurst", "Bratwurst in a Roll", "hot-dog", [.energy: 480, .protein: 19, .fat: 29, .carbs: 35], size: "roll", 210)
    static let mulledWine = item(market, "mulled-wine", "Mulled Wine", "wine", [.energy: 220, .carbs: 28], size: "mug", 240)
    static let croissant = item(cafe, "croissant", "Butter Croissant", "croissant", [.energy: 270, .protein: 5, .fat: 15, .carbs: 30], size: "croissant", 60)

    /// Visits: (days ago, minute, item, quantity).
    static let visits: [(Int, Int, FoundFood, Double)] = [
        (1, 19 * 60 + 30, pastor, 3), (1, 19 * 60 + 30, horchata, 1),
        (2, 17 * 60 + 40, bratwurst, 1), (2, 17 * 60 + 40, mulledWine, 2),
        (4, 12 * 60 + 40, burrito, 1), (4, 12 * 60 + 40, horchata, 1),
        (1, 18 * 60, dishes[0], 2), (1, 18 * 60, dishes[1], 1), (1, 18 * 60, dishes[2], 1),
    ]

    static func insert(in db: Database) throws {
        for place in [taqueria, market, cafe, hotBar] { try place.insert(db) }
        for found in [guacamole, pastor, burrito, horchata, bratwurst, mulledWine, croissant] + dishes {
            try LocalStore.keep(found, in: db, at: found.food.createdAt)
        }
        for (index, (offset, minute, found, quantity)) in visits.enumerated() {
            var entry = FoodEntry.seed("place/visit/\(index)", found.portion(quantity), day: CalendarDay.today.adding(days: -offset), minute: minute)
            entry.placeID = found.food.placeID
            try entry.insert(db)
        }
    }
}
#endif
