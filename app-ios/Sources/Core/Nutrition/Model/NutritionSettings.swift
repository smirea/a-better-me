import Foundation

/// The Nutrition half's settings, encoded whole into `settings.nutrition` and read over these defaults, so a new
/// setting needs no migration. The one Settings screen edits them beside the Workouts settings.
struct NutritionSettings: Codable, Hashable, Sendable {
    enum EnergyUnit: String, Codable, Sendable { case kcal, kj }
    /// Height and tape measurements; both are stored in centimeters.
    enum HeightUnit: String, Codable, Sendable { case feetAndInches, centimeters }

    enum DistanceUnit: String, Codable, Sendable {
        case miles, kilometers

        /// One decimal, as Pedometer++ shows it: "3.3 mi", or "3.3mi" with no separator inside a bar.
        func text(meters: Double, separator: String = " ", wholeFrom: Double = .infinity) -> String {
            let value = meters / (self == .miles ? 1609.344 : 1000)
            return value.formatted(.number.precision(.fractionLength((value * 10).rounded() / 10 >= wholeFrom ? 0 : 1))) + separator + (self == .miles ? "mi" : "km")
        }
    }

    struct Timeline: Codable, Hashable, Sendable {
        /// The timeline groups foods by hour, or by the owner's meal sections (`NutritionSettings.mealSections`).
        var display = Display.time
        /// The hours always shown, inclusive; hours with entries outside them still show.
        var firstHour = 8
        var lastHour = 21
        var hideEmptyHours = false
        /// Food tiles show only their names.
        var hideFoodDetails = false
        var hourlyTotals = true
        var foodTimestamps = true
        var addFoodsToHour = AddFoodsToHour.plusIcon
        var calendarWeekBanner = CalendarWeekBanner.show
        /// The Move shortcut shows beside each hour as soon as a food is selected.
        var premove = false

        /// The hour's + adds food there, or long-pressing its pill does and the + is gone.
        enum AddFoodsToHour: String, Codable, Sendable { case plusIcon, longPress }
        /// The week strip folds away while the timeline is scrolled down, stays, or is never shown.
        enum CalendarWeekBanner: String, Codable, Sendable { case show, showAndPin, hide }
        enum Display: String, Codable, CaseIterable, Sendable {
            case time, sections

            var title: String { self == .time ? "Time" : "Sections" }
        }
    }

    struct Logger: Codable, Hashable, Sendable {
        var nutritionDisplay = NutritionDisplay.remainingAfterPlate
        var timeSelection = TimeSelection.datePicker
        var optimization = Optimization.speed

        enum NutritionDisplay: String, Codable, CaseIterable, Sendable {
            case plateOnly, dayAndPlate, remainingAfterPlate

            func cycled(by step: Int) -> Self {
                let all = Self.allCases
                return all[(all.firstIndex(of: self)! + step + all.count) % all.count]
            }
        }
        enum TimeSelection: String, Codable, Sendable { case datePicker, timePad }
        /// Speed opens a tapped search result's detail with the keypad; context closes search and shows the plate.
        enum Optimization: String, Codable, Sendable { case speed, context }
    }

    struct Expenditure: Codable, Hashable, Sendable {
        /// Where a typed initial or static expenditure starts when the owner switches one on.
        static let typedKcalStart = 2000.0

        /// A fixed daily expenditure in kcal instead of the computed one.
        var staticKcal: Double?
        /// The owner's own starting estimate in place of the BMR one.
        var initialKcal: Double?
        /// The first day expenditure is calculated from; nil starts at the first logged day.
        var calculationStart: CalendarDay?
        var bmrEquation = BMREquation.macroFactor
        var activity: Activity?
        var exercise: Exercise?
        var athleticPursuits: AthleticPursuits?
        var priorWeight: PriorWeight?
        var priorProgress: PriorProgress?
        var algorithm = Algorithm.v3
        /// On by default, unlike MacroFactor's opt-in: both improved the engine's predictions (docs/decisions/nutrition.md).
        var stepInformedUpdates = true
        var predictiveGoalAdjustment = true

        enum BMREquation: String, Codable, Sendable { case macroFactor, cunningham }
        /// Daily steps: under 5,000, 5,000 to 15,000, over 15,000.
        enum Activity: String, Codable, Sendable { case mostlySedentary, moderatelyActive, veryActive }
        /// Exercise sessions a week.
        enum Exercise: String, Codable, Sendable { case zero, oneToThree, fourToSix, sevenPlus }
        enum AthleticPursuits: String, Codable, Sendable { case exerciseRegularly, athlete, professionalAthlete, noneOfTheAbove }
        enum PriorWeight: String, Codable, Sendable { case yes, no, notSure }
        enum PriorProgress: String, Codable, Sendable { case gaining, losing, stable, notSure }
        enum Algorithm: String, Codable, Sendable { case v1, v2, v3 }
    }

    /// The optional check-in modules; Introduction and Program Update always show.
    struct CoachingModules: Codable, Hashable, Sendable {
        var partialLogging = true
        var weighIn = false
        var fasting = false
        var loggingBreak = false
    }

    /// Supplement tracking UX: Food Log check-in drawer and Time Sensitive reminder defaults (minutes since midnight).
    struct Supplements: Codable, Hashable, Sendable {
        var checkInPrompt = true
        var notificationsEnabled = true
        var morningMinute = 9 * 60
        var afternoonMinute = 13 * 60
        var eveningMinute = 20 * 60
        var anyTimeMinute = 20 * 60

        func reminderMinute(for timing: SupplementRegimen.Timing?) -> Int {
            switch timing {
            case .morning: morningMinute
            case .afternoon: afternoonMinute
            case .evening: eveningMinute
            case nil: anyTimeMinute
            }
        }
    }

    /// Display only: every stored energy is kcal.
    var energyUnit = EnergyUnit.kcal
    var heightUnit = HeightUnit.feetAndInches
    var distanceUnit = DistanceUnit.miles
    /// ISO weekday, Monday 1.
    var checkInWeekday = 1
    /// Skips the check-in's optional modules and goes straight to the program update.
    var fastCheckIn = false
    var coachingModules = CoachingModules()
    /// The coached programs' Standard Floor. MacroFactor individualizes it by an unpublished rule; the help's figure
    /// is 1200 kcal. The Low Floor is two thirds of it.
    var standardFloorKcal = 1200
    /// Remaining amounts go negative past a target instead of stopping at zero.
    var showOverages = true
    /// The Food Log summary's four columns in order, which the logger's banner and Ramble draw too and a new widget's
    /// empty slots take. Each is one of `NutrientID.summaryChoices`.
    var summaryNutrients = NutrientID.macros
    var hideAdditionalNutrients = false
    var searchBranded = true
    /// Measure names pinned to the front of the serving picker, at most two weights and two volumes.
    var favoriteMeasures = ["g", "oz", "mL", "cup"]
    var timeline = Timeline()
    /// The meal sections in time order. The Sections display groups the timeline by them, and every entry stores the one it
    /// was logged into; the logger's Picks and search ranking read them in either display.
    var mealSections = MealSection.defaults
    /// The tag right of each meal's + grading its totals, off until the owner turns it on.
    var mealRating = MealRating()
    var logger = Logger()
    var expenditure = Expenditure()
    /// Hidden from the Dashboard and summaries; totals still count them. Calories and the macros always show.
    var hiddenNutrients: Set<NutrientID> = []
    /// The tape measurements the Dashboard and editors offer; scale weight and visual body fat always show.
    var visibleBodyMetrics: Set<BodyMetricKind> = []
    /// Foods swiped out of an hour's Picks (`HourPicks`), by `FoodSearchResult.key`.
    var hiddenPicks: [Int: Set<String>] = [:]
    /// Foods swiped out of a section's Picks, by section id.
    var hiddenSectionPicks: [String: Set<String>] = [:]
    /// Foods swiped out of the logger's history (Latest and From History), by `FoodSearchResult.key`, with when. Logging
    /// one again after that brings it back, as in MacroFactor.
    var hiddenHistory: [String: Date] = [:]
    /// The automatic group each food goes to in any recipe, by `FoodSearchResult.key`: the one the owner last moved it
    /// into (owner, 2026-11-30: "Remember default sections for each item in general").
    var ingredientGroups: [String: String] = [:]
    var supplements = Supplements()
}

extension NutritionSettings.EnergyUnit {
    static let kilojoulesPerKcal = 4.184

    var label: String { self == .kj ? "kJ" : "cal" }

    /// Stored energy is kcal; the unit only changes what a field shows.
    func fromKcal(_ kcal: Double) -> Double { self == .kj ? kcal * Self.kilojoulesPerKcal : kcal }
    func toKcal(_ value: Double) -> Double { self == .kj ? value / Self.kilojoulesPerKcal : value }
}

extension NutritionSettings.HeightUnit {
    static let centimetersPerInch = 2.54

    /// A tape measurement's unit: inches for the imperial setting.
    var lengthLabel: String { self == .centimeters ? "cm" : "in" }

    func fromCm(_ cm: Double) -> Double { self == .centimeters ? cm : cm / Self.centimetersPerInch }
    func toCm(_ value: Double) -> Double { self == .centimeters ? value : value * Self.centimetersPerInch }
}

extension NutritionSettings {
    /// Calories, the macros, and the summary's columns always show, so a hidden fiber picked as a column still reaches
    /// the widgets with the rest of the summary.
    func shows(_ nutrient: NutrientID) -> Bool {
        NutrientID.macros.contains(nutrient) || summaryNutrients.contains(nutrient) || !hiddenNutrients.contains(nutrient)
    }
}
