import Foundation
import GRDB

/// What one version of a food says that another doesn't, in the owner's words: the question after an edit and the food's
/// history read the same.
struct FoodDifference: Hashable, Sendable {
    /// What it is made of and how much that makes: "Ground beef → Ground turkey", "Oats 40 → 50 g".
    private var made: [String] = []
    /// "Protein 25 → 24 g", the largest change first after calories and macros.
    private var nutrients: [String] = []
    /// What those are for: "scoop", "100 g".
    private var per = ""
    /// "1 scoop 31 → 33 g".
    private var sizes: [String] = []

    init() {}

    /// `package` is the one whose container was corrected with it.
    init(from old: FoodVersion, in before: FoodBook, to new: FoodVersion, in after: FoodBook, package: String? = nil) {
        func sizes(of food: String, in book: FoodBook) -> [FoodSize] {
            let sizes = book.foods[food]?.sizes ?? []
            return package.flatMap { book.products[$0]?.container }.map(sizes.with(container:)) ?? sizes
        }
        made = Self.made(from: old, in: before, to: new, in: after)
        let resized = Dictionary(sizes(of: new.foodID, in: after).map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        self.sizes = sizes(of: old.foodID, in: before).compactMap { size in resized[size.id].flatMap { Self.size(size.name, size.per, $0.per) } }
        guard old.contents.nutrients != nil || new.contents.nutrients != nil else { return }
        // Each label at its own serving, when that has the same name on both.
        let (then, now) = (before.labelled(old), after.labelled(new))
        var was = then
        per = now.unit
        if then.unit != now.unit {
            if (try? before.held(FoodPortion(version: old.id, amount: now.amount))) != nil {
                was = now
            } else {
                // Nobody knows how much of one the other is.
                made.append("Per \(then.unit) → \(now.unit)")
                per = ""
            }
        }
        let (a, b) = ((try? before.held(FoodPortion(version: old.id, amount: was.amount)))?.nutrients ?? [:], (try? after.held(FoodPortion(version: new.id, amount: now.amount)))?.nutrients ?? [:])
        let ids = Set((old.contents.nutrients ?? [:]).keys).union((new.contents.nutrients ?? [:]).keys)
        let moved = ids.compactMap { id -> (id: NutrientID, by: Double)? in
            let (a, b) = (a.counted(id), b.counted(id))
            return abs(a - b) > 1e-6 * max(a, b) ? (id, abs(a - b) / max(a, b)) : nil
        }
        nutrients = moved.sorted { lhs, rhs in
            let first = (NutrientID.macros.contains(lhs.id), NutrientID.macros.contains(rhs.id))
            return first.0 != first.1 ? first.0 : (rhs.by, lhs.id.rawValue) < (lhs.by, rhs.id.rawValue)
        }.map { id, _ in
            let unit = NutrientRegistry.nutrient(id)?.unit ?? .g
            return "\(id.title) \(Self.arrow(a.counted(id), b.counted(id), whole: unit == .kcal)) \(unit.label)"
        }
        if then.unit == now.unit, let size = Self.size(now.unit, then.weight, now.weight), !self.sizes.contains(size) { self.sizes.insert(size, at: 0) }
    }

    /// "1 scoop 31 → 33 g", nil when it weighs the same.
    private static func size(_ name: String, _ old: FoodAmount?, _ new: FoodAmount?) -> String? {
        guard let old, let new, old.unit == new.unit, abs(old.quantity - new.quantity) > 0.005 * new.quantity else { return nil }
        return "1 \(name) \(arrow(old.quantity, new.quantity)) \(new.unit)"
    }

    private static func made(from old: FoodVersion, in before: FoodBook, to new: FoodVersion, in after: FoodBook) -> [String] {
        let was = Dictionary(old.contents.components.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        let now = Set(new.contents.components.map(\.id))
        func food(_ portion: FoodPortion, _ book: FoodBook) -> Food? { book.food(ofVersion: portion.version) }
        var (swapped, added, amounts, numbers): ([String], [String], [String], [String]) = ([], [], [], [])
        for component in new.contents.components {
            guard let next = food(component.portion, after) else { continue }
            guard let line = was[component.id], let last = food(line.portion, before) else {
                added.append("Added \(next.name)")
                continue
            }
            let then = line.portion
            if line.optional != component.optional { numbers.append("\(next.name) \(Self.name(line.optional)) → \(Self.name(component.optional))") }
            if last.id != next.id {
                let same = last.name == next.name
                swapped.append("\(same ? last.displayName : last.name) → \(same ? next.displayName : next.name)")
                continue
            }
            let (a, b) = (then.amount, component.portion.amount)
            let units = (before.unitName(a.unit, of: then.version), after.unitName(b.unit, of: component.portion.version))
            if a.quantity != b.quantity || units.0 != units.1 {
                let from = units.0 == units.1 ? AmountText.number(a.quantity) : AmountText.text(a.quantity, units.0)
                amounts.append("\(next.name) \(from) → \(AmountText.text(b.quantity, units.1))")
            } else if then.version != component.portion.version || then.changes != component.portion.changes {
                numbers.append("\(next.name) changed")
            }
        }
        let removed = old.contents.components.filter { !now.contains($0.id) }.compactMap { food($0.portion, before).map { "Removed \($0.name)" } }
        var all = swapped + added + removed + amounts + numbers
        let (a, b) = (old.contents, new.contents)
        if a.per.unit == FoodAmount.servingUnit, b.per.unit == a.per.unit, a.per.quantity != b.per.quantity {
            all.append("Makes \(AmountText.number(a.per.quantity)) → \(AmountText.text(b.per.quantity, FoodAmount.servingUnit))")
        }
        // Another ingredient weighs something else by itself.
        if all.isEmpty, let was = a.grams, let now = b.grams, abs(was - now) > 0.001 { all.append("Weighs \(arrow(was, now)) g") }
        return all
    }

    private static func name(_ part: FoodComponent.Switch?) -> String {
        switch part {
        case nil: "always in"
        case .included: "optional"
        case .extra: "extra"
        }
    }

    /// With no more decimals than tell them apart.
    private static func arrow(_ a: Double, _ b: Double, whole: Bool = false) -> String {
        let looks: [(Double) -> String] = [whole ? { $0.wholeText } : { $0.niceText }] + (1...3).map { digits in
            { $0.formatted(.number.precision(.fractionLength(0...digits)).locale(Locale(identifier: "en_US_POSIX"))) }
        }
        let look = looks.first { $0(a) != $0(b) } ?? looks[0]
        return "\(look(a)) → \(look(b))"
    }

    /// The first `limit` changes, one a line, and how many there are more.
    func lines(_ limit: Int) -> [String] {
        let all = made.count + nutrients.count + sizes.count
        let shown = max(0, limit - made.count)
        var numbers = Array(nutrients.prefix(shown))
        if !numbers.isEmpty, !per.isEmpty { numbers[numbers.count - 1] += " per \(per)" }
        let lines = made.prefix(limit) + numbers + sizes.prefix(max(0, shown - numbers.count))
        return lines + (all > lines.count ? ["and \(all - lines.count) more"] : [])
    }

    /// "Calories 120 → 130 cal, Protein 25 → 24 g per scoop, and 3 more".
    var sentence: String { lines(2).joined(separator: ", ") }
}

extension FoodSize {
    /// What one is.
    fileprivate var per: FoodAmount? { grams.map { FoodAmount($0, .g) } ?? milliliters.map { FoodAmount($0, .mL) } }

    /// The size that goes into an amount a round number of times, nearest to once: halves and thirds are how labels count
    /// ("2 cookies", "1/2 cup").
    static func counting(_ amount: FoodAmount, in sizes: [FoodSize]) -> (size: FoodSize, count: Double)? {
        guard let unit = SizeUnit(rawValue: amount.unit) else { return nil }
        let counts = sizes.compactMap { size -> (size: FoodSize, count: Double)? in
            guard let one = unit.isVolume ? size.milliliters : size.grams, one > 0 else { return nil }
            let count = amount.quantity * unit.size / one
            return count <= 24 && abs((count * 12).rounded() - count * 12) < 0.02 ? (size, count) : nil
        }
        return counts.min { abs(log($0.count)) < abs(log($1.count)) }
    }
}

extension FoodBook {
    /// How a version's label counts it: one of the size its numbers are for, else 100 g or mL, else a serving.
    fileprivate func labelled(_ version: FoodVersion) -> (unit: String, amount: FoodAmount, weight: FoodAmount?) {
        let per = version.contents.per
        guard let unit = SizeUnit(rawValue: per.unit) else { return (per.unit, FoodAmount(1, per.unit), nil) }
        let base = unit.isVolume ? SizeUnit.mL : .g
        let hundred = ("100 \(base.rawValue)", FoodAmount(100, base), FoodAmount?.none)
        guard per.quantity * unit.size != 100, let food = foods[version.foodID] else { return hundred }
        // The scoop it had then, which may be hidden now, and of two that weigh the same the one still offered.
        let sizes = version.contents.sizes + food.sizes.filter { !$0.isHidden } + food.sizes.filter(\.isHidden)
        guard let (size, count) = FoodSize.counting(per, in: sizes) else { return hundred }
        let weight = FoodAmount(per.quantity * unit.size / count, base)
        return (size.name, weight, weight)
    }
}

/// One stretch of a food's life: when these numbers counted, and what changed from the ones before.
struct FoodRevision: Hashable, Identifiable, Sendable {
    /// The version's.
    let id: String
    /// "Since Oct 31", "Mar 2 to Oct 30".
    let days: String
    let changes: [String]
}

extension FoodBook {
    /// A food's versions, newest first. One began the day it was made, or the first day it was eaten when an agent said
    /// since when, and ended with the next one, or the last day it was eaten. The current one goes on, also when a merge
    /// brought one that began later.
    func history(of food: String, eaten: [FoodEntry], today: CalendarDay = .today) -> [FoodRevision] {
        let all = versions.values.filter { $0.foodID == food }.map { version -> (version: FoodVersion, start: CalendarDay, last: CalendarDay?) in
            let eating = holding([version.id])
            let days = eaten.filter { $0.portion.versions.contains(where: eating.contains) }.map(\.day)
            let made = CalendarDay(version.createdAt)
            return (version, min(made, days.min() ?? made), days.max())
        }
        .sorted { ($0.start, $0.version.createdAt, $0.version.id) < ($1.start, $1.version.createdAt, $1.version.id) }
        return all.indices.reversed().map { index in
            let (version, start, last) = all[index]
            var days = "Since \(NutritionFormat.pastDay(start, today: today))"
            if version.id != foods[food]?.versionID {
                let end = max(start, index + 1 < all.count ? all[index + 1].start.adding(days: -1) : start, last ?? start)
                days = [start, end].map { NutritionFormat.pastDay($0, today: today) }.reduce("") { $0.isEmpty ? $1 : $0 == $1 ? $0 : "\($0) to \($1)" }
            }
            let changes = index == 0 ? [] : FoodDifference(from: all[index - 1].version, in: self, to: version, in: self).lines(6)
            return FoodRevision(id: version.id, days: days, changes: changes)
        }
    }
}

extension NutritionFormat {
    /// "Oct 30", with the year when it was another one.
    fileprivate static func pastDay(_ day: CalendarDay, today: CalendarDay) -> String {
        day.year == today.year ? shortDay(day) : day.date.formatted(.dateTime.month(.abbreviated).day().year())
    }
}

extension Food {
    static func history(of id: String) -> DatabaseQuery<[FoodRevision]> {
        DatabaseQuery([]) { db in try FoodBook.all(db).history(of: id, eaten: FoodEntry.readable(db)) }
    }

    /// How many versions it has, which is all its page needs to say it has a history.
    static func versionCount(of id: String) -> DatabaseQuery<Int> {
        DatabaseQuery(0) { try FoodVersion.filter(Column("food_id") == id).fetchCount($0) }
    }
}
