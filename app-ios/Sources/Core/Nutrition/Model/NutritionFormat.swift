import Foundation

/// Every number, amount, hour, and day nutrition prints, so a value reads the same on every screen.
enum NutritionFormat {
    /// A nutrient amount: one decimal under 10, whole from there (`niceText`). "0.5", "6.7", "16", "120".
    static func amount(_ value: Double) -> String {
        value.niceText
    }

    /// Calories are always whole, "33 cal"; every other unit reads like `amount`, "6.7 g".
    static func amount(_ value: Double, _ unit: NutrientUnit) -> String {
        "\(unit == .kcal ? value.wholeText : value.niceText) \(unit.label)"
    }

    static func amount(_ value: Double, of id: NutrientID) -> String {
        id == .energy ? value.wholeText : value.niceText
    }

    /// "12P 8F 20C": protein, fat, and carbs in whole grams, as every condensed macro line reads.
    static func macros(_ amounts: NutrientAmounts) -> String {
        NutrientID.macros.dropFirst().map { "\((amounts[$0] ?? 0).wholeText)\($0.macroLetter)" }.joined(separator: " ")
    }

    /// Whole kilocalories with grouping, "1,509"; rows follow it with `calorieGlyph` (`Text(macroLine:)`).
    static func calories(_ amounts: NutrientAmounts) -> String {
        (amounts[.energy] ?? 0).wholeText
    }

    /// A summary column's whole amount, with net carbs derived for a food that reports only carbs and fiber.
    static func column(_ id: NutrientID, _ amounts: NutrientAmounts) -> String {
        (amounts.amount(of: id) ?? 0).wholeText
    }

    /// "607 calories, 46 grams protein, 9 grams fiber": a compact row of summary columns as VoiceOver reads it.
    static func spoken(_ amounts: NutrientAmounts, _ columns: [NutrientID]) -> String {
        columns.map { id in
            id == .energy ? "\(column(id, amounts)) calories" : "\(column(id, amounts)) grams \(id.title.lowercased())"
        }.joined(separator: ", ")
    }

    /// "1.25 cup", "100 g", or with the weight when it is known and not what was typed, "1 large (136 g)".
    static func amount(_ helping: Helping, weighed: Bool = false) -> String {
        let text = "\(NumberText.plain(helping.amount.quantity)) \(helping.unitName)"
        guard weighed, SizeUnit(rawValue: helping.amount.unit)?.isVolume != false, let grams = helping.grams else { return text }
        return "\(text) (\(amount(grams)) g)"
    }

    /// The unit under the amount keypad, "large • 136 g": the unit and, unless it is a weight, its weight.
    static func detail(_ helping: Helping) -> String {
        guard SizeUnit(rawValue: helping.amount.unit)?.isVolume != false, let grams = helping.grams else { return helping.unitName }
        return "\(helping.unitName) • \(amount(grams)) g"
    }

    /// A tile's ingredient amount, "50 g" or "1 scoop": one decimal under 10, and the unit without its qualifier, so
    /// "2 tbsp, ground" and "1 medium (7\" long)" read "2 tbsp" and "1 medium".
    static func shortAmount(_ helping: Helping) -> String { shortAmount(helping.amount.quantity, helping.unitName) }

    static func shortAmount(_ quantity: Double, _ unit: String) -> String {
        let cut = [unit.firstIndex(of: ","), unit.range(of: " (")?.lowerBound].compactMap(\.self).min() ?? unit.endIndex
        return "\(quantity.niceText) \(unit[..<cut])"
    }

    /// A listed row's amount. A recipe adds its weight, "1 serving (365 g)", since its serving is whatever share of the
    /// pot its yield makes, and one that makes a single serving is the whole pot.
    static func listed(_ helping: Helping) -> String {
        amount(helping, weighed: helping.food.kind == .recipe)
    }

    static func hour(_ hour: Int) -> String {
        "\(hour % 12 == 0 ? 12 : hour % 12) \(hour < 12 ? "AM" : "PM")"
    }

    /// The timeline gutter's "2:48", without AM or PM, as the hour pill above already says which.
    static func time(_ minute: Int) -> String {
        let hour = minute / 60 % 12 == 0 ? 12 : minute / 60 % 12
        return String(format: "%d:%02d", hour, minute % 60)
    }

    static func clock(_ minute: Int) -> String {
        "\(time(minute)) \(minute < 720 ? "AM" : "PM")"
    }

    /// "8 AM" on the hour, as the timeline's hour labels read, and "8:30 AM" otherwise.
    static func moment(_ minute: Int) -> String {
        minute % 60 == 0 ? hour(minute / 60) : clock(minute)
    }

    static func dayTitle(_ day: CalendarDay, today: CalendarDay = .today) -> String {
        switch day {
        case today: "Today"
        case today.adding(days: -1): "Yesterday"
        case today.adding(days: 1): "Tomorrow"
        default: day.date.formatted(.dateTime.weekday(.abbreviated).month(.abbreviated).day())
        }
    }

    static func shortDay(_ day: CalendarDay) -> String {
        day.date.formatted(.dateTime.month(.abbreviated).day())
    }
}
