import Feedback
import SwiftUI

/// A food everywhere one is listed (the timeline, search, the library, a recipe's ingredients), one line each like
/// MacroFactor's 47 pt rows: its icon, its name with the words a search matched in bold, and under it the amount with what
/// was different about it on the left with the summary's columns as a table's cells on the right, so the numbers line
/// up from row to row (2026-11-18). The amount truncates before the columns do, except that what was different is never
/// cut: without room beside the columns it gets a line of its own.
struct FoodRow: View {
    let helping: Helping
    /// What to call it where its brand goes without saying, as on the brand's own page.
    var name: String?
    /// On where names differ only at their end, as a chain's gallon drinks do, so a long one is never cut.
    var wrapsName = false
    var showsDetail = true
    /// Off where the lines under the row already show each one.
    var showsDifferences = true
    var titleColor = Theme.textPrimary
    /// A changed ingredient's amount, which draws yellow as the Food Log's tile draws it.
    var amountColor = Theme.textSecondary
    /// The search's terms (`FoodText.terms`), whose matches draw bold.
    var matching: (name: String, terms: [String])?
    @Environment(\.summaryNutrients) private var columns

    var body: some View {
        HStack(spacing: 12) {
            FoodIcon(food: helping.food)
            VStack(alignment: .leading, spacing: 2) {
                title.font(AppFont.rowTitle).foregroundStyle(titleColor).lineLimit(wrapsName ? nil : 1)
                if showsDetail {
                    let isDifferent = showsDifferences && helping.differences != nil
                    let amount = amount.foregroundStyle(amountColor)
                    let macros = MacroColumns(amounts: helping.amounts, columns: columns)
                    ViewThatFits(in: .horizontal) {
                        HStack(spacing: 8) {
                            if isDifferent {
                                Text(helping.tightEatenText).foregroundStyle(amountColor).frame(maxWidth: .infinity, alignment: .leading)
                            } else {
                                amount.frame(idealWidth: 44, maxWidth: .infinity, alignment: .leading)
                            }
                            macros.layoutPriority(1)
                        }
                        VStack(alignment: .leading, spacing: 2) {
                            amount.lineLimit(isDifferent ? nil : 2)
                            macros.frame(maxWidth: .infinity, alignment: .trailing)
                        }
                    }
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
                }
            }
            .lineLimit(1)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .contentShape(.rect)
        .accessibilityElement(children: .combine)
        .feedback(self)
    }

    /// On a tile a recipe's weight often has no room, and half of it would read as another number.
    @ViewBuilder private var amount: some View {
        let (text, tight) = showsDifferences ? (helping.eatenText, helping.tightEatenText) : (helping.amountText, helping.tightAmountText)
        if text == tight {
            Text(text)
        } else {
            ViewThatFits(in: .horizontal) {
                Text(text)
                Text(tight)
            }
        }
    }

    private var title: Text {
        guard let (name, terms) = matching else { return Text(name ?? helping.name) }
        let ranges = FoodText.matches(in: name, terms: terms)
        guard !ranges.isEmpty else { return Text(name) }
        var title = AttributedString(name)
        for range in ranges {
            guard let lower = AttributedString.Index(range.lowerBound, within: title),
                  let upper = AttributedString.Index(range.upperBound, within: title) else { continue }
            title[lower..<upper].font = AppFont.title(15)
        }
        return Text(title)
    }
}

extension FoodRow {
    init(_ result: FoodSearchResult, matching terms: [String]) {
        self.init(helping: result.helping, matching: (result.name, terms))
    }
}

extension Text {
    /// "105ઠ 1P 0Fa 27C": MacroFactor's compact nutrition in the summary's columns, the calorie glyph in place of "cal".
    init(macroLine amounts: NutrientAmounts, columns: [NutrientID]) {
        let parts = columns.map { id in
            let value = NutritionFormat.column(id, amounts)
            return Text("\(value)\(id.columnLabel)")
        }
        self = parts.dropFirst().reduce(parts.first ?? Text("")) { Text("\($0) \($1)") }
            .accessibilityLabel(NutritionFormat.spoken(amounts, columns))
    }
}

/// A food's summary columns as a table's cells: each right-aligned in a fixed width, so a list of foods reads as a
/// table whatever the numbers.
struct MacroColumns: View {
    let amounts: NutrientAmounts
    let columns: [NutrientID]
    @ScaledMetric(relativeTo: .caption) private var caloriesWidth: CGFloat = 40
    @ScaledMetric(relativeTo: .caption) private var width: CGFloat = 32

    var body: some View {
        HStack(spacing: 4) {
            ForEach(columns, id: \.self) { id in
                Text("\(NutritionFormat.column(id, amounts))\(id.columnLabel)")
                    .minimumScaleFactor(0.8)
                    .frame(idealWidth: id == .energy ? caloriesWidth : width, maxWidth: id == .energy ? caloriesWidth : width, alignment: .trailing)
            }
        }
        .monospacedDigit()
        .lineLimit(1)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(NutritionFormat.spoken(amounts, columns))
    }
}
