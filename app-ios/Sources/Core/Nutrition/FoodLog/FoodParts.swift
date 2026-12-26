import Foundation

/// One None, Half, All row: a part of the food that can be left out, or anything this portion changes.
struct FoodPart: Identifiable, Hashable, Sendable {
    /// One of the foods the row can be: the cheese it comes with, or one that can take its place.
    struct Choice: Identifiable, Hashable, Sendable {
        /// The component's id.
        let id: String
        let helping: Helping
    }

    /// The component's id, or the change's for something added.
    let id: String
    /// What All is: what the food holds of it, or an added food as it was added.
    let whole: Helping
    /// Nil when it is left out.
    let eaten: Helping?
    /// Another food in a component's place, which Reset puts back, or one the food doesn't have at all.
    let isSwapped: Bool
    let isAdded: Bool
    /// The food only guesses how much of it there is, or its main numbers.
    var isGuess = false
    /// What it can be, itself too, in the food's order. Empty when nothing can take its place.
    var choices: [Choice] = []

    var helping: Helping { eaten ?? whole }

    /// 0, 0.5, and 1 are None, Half, and All. Any other amount was typed, and nil can't be compared, or is only a trace.
    var share: Double? {
        guard let eaten else { return 0 }
        return eaten.share(of: whole).flatMap { $0 == 0 ? nil : $0 }
    }

    /// Whether its row says "about 40 g": a guess, until another amount is typed.
    var isEstimated: Bool { isGuess && [0, 0.5, 1].contains(share) }
}

/// The part rows of a page: what the food marks `optional`, and whatever the portion changes, so what is different can
/// always be seen and put back. They write the same changes Alter does.
struct FoodParts: Equatable, Sendable {
    /// Every part seen since the page opened, in order. One put back, or an added food taken out, keeps its row, or the
    /// row would go from under the finger.
    private var shown: [String] = []
    /// The portion each added or swapped food was first seen in, for its All.
    private var first: [String: Helping] = [:]

    init(_ helping: Helping) { follow(helping) }

    /// Hears about every change to the portion, whoever made it.
    mutating func follow(_ helping: Helping) {
        for line in helping.lines {
            if line.isPart, !shown.contains(line.id) { shown.append(line.id) }
            guard let eaten = line.eaten else { continue }
            if !line.isAdded, !line.isSwapped {
                first[line.id] = nil
            } else if whole(line.id, in: helping)?.food.id != eaten.food.id {
                first[line.id] = helping
            }
        }
    }

    func rows(of helping: Helping) -> [FoodPart] {
        let lines = helping.lines
        // What can be eaten in place of each other is one row, about the one eaten.
        let choices = Dictionary(grouping: lines.filter { $0.component != nil }) { $0.component!.choice }
        let rows = lines.compactMap { line -> FoodPart? in
            let others = line.component.flatMap { choices[$0.choice] } ?? []
            guard line.isPart || shown.contains(line.id) || others.count > 1 else { return nil }
            let eaten = others.count { $0.eaten != nil }
            if line.eaten == nil, eaten > 0 || line.id != others.first?.id && !others.isEmpty { return nil }
            let isOther = line.isAdded || line.isSwapped || line.eaten == nil && first[line.id] != nil
            guard let whole = isOther ? whole(line.id, in: helping) ?? line.eaten : line.usual else { return nil }
            return FoodPart(id: line.id, whole: whole, eaten: line.eaten, isSwapped: isOther && !line.isAdded, isAdded: line.isAdded, isGuess: !isOther && line.isGuess, choices: others.count > 1 && eaten < 2 ? others.compactMap { other in other.usual.map { FoodPart.Choice(id: other.id, helping: $0) } } : [])
        }
        let ids = Set(lines.map(\.id))
        return rows + shown.filter { !ids.contains($0) }.compactMap { id in
            whole(id, in: helping).map { FoodPart(id: id, whole: $0, eaten: nil, isSwapped: false, isAdded: true) }
        }
    }

    /// An added or swapped food as it was first seen, grown with the amount since.
    private func whole(_ id: String, in helping: Helping) -> Helping? {
        guard let first = first[id] else { return nil }
        let grown = first.at(helping.amount) ?? first
        guard case let .amount(_, amount, version?, product) = grown.portion.changes.first(where: { $0.id == id }) else { return nil }
        return try? first.book.helping(FoodPortion(version: version, product: product, amount: amount))
    }
}

extension HelpingLine {
    /// Whether it is a row under the amount.
    var isPart: Bool { component?.optional != nil || change != .kept }

    fileprivate var isGuess: Bool {
        component?.isEstimated == true || usual?.version.contents.estimated.contains { [.energy, .protein, .fat, .carbs].contains($0) } == true
    }
}

extension Helping {
    /// Whether the part rows are all there is to it, so a list of what it is made of would say the same again.
    var isAllParts: Bool { lines.allSatisfy(\.isPart) }

    /// None, Half, or All of a part; nil when the rest can't make up the amount.
    func with(_ share: Double, of part: FoodPart) -> Helping? {
        if share == 0, part.isAdded { return changing(part.id, to: nil) }
        guard share != 0, part.isAdded || part.isSwapped else { return with(share, of: part.id) }
        return with(part.whole.amount.scaled(by: share), of: part)
    }

    /// The part at a typed amount.
    func with(_ amount: FoodAmount, of part: FoodPart) -> Helping? {
        let isOther = part.isAdded || part.isSwapped
        let food = part.whole.portion
        return changing(part.id, to: .amount(id: part.id, amount, version: isOther ? food.version : nil, product: isOther ? food.product : nil))
    }

    /// Another of the foods the part can be, as much of it as there was of this one, or all of it when that was none.
    func choosing(_ choice: String, for part: FoodPart) -> Helping? {
        if choice == part.id, part.eaten != nil, !part.isSwapped { return self }
        return with(part.share.flatMap { $0 > 0 ? $0 : nil } ?? 1, of: choice)
    }

    /// The food's own again, in place of the one it was swapped for.
    func resetting(_ part: FoodPart) -> Helping? { changing(part.id, to: nil) }

    private func changing(_ id: String, to change: FoodChange?) -> Helping? {
        var changes = portion.changes
        let index = changes.firstIndex { $0.id == id }
        if let index { changes.remove(at: index) }
        if let change { changes.insert(change, at: index ?? changes.endIndex) }
        return with(changes)
    }
}
