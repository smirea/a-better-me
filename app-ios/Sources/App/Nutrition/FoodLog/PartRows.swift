import Feedback
import SwiftUI

/// A food's parts right under its amount, on the food page and in the entry editor: None, Half, or All of each, and its
/// amount, which a tap types. They edit what Alter does, without leaving the page.
struct PartRows: View {
    let helping: Helping
    let parts: [FoodPart]
    let change: (Helping) -> Void
    @State private var typing: FoodPart?

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            ForEach(parts) { part in
                PartRow(
                    part: part,
                    set: { share in helping.with(share, of: part).map(change) }, choose: { helping.choosing($0, for: part).map(change) },
                    reset: { helping.resetting(part).map(change) }, type: { typing = part }
                )
            }
        }
        .sheet(item: $typing) { part in
            PartAmountSheet(part: part, whole: helping, change: change)
        }
        .feedback(self)
    }
}

private struct PartRow: View {
    let part: FoodPart
    let set: (Double) -> Void
    /// Another of its `choices` in its place, by its id.
    let choose: (String) -> Void
    let reset: () -> Void
    let type: () -> Void

    var body: some View {
        // The name wraps before the row does, so only an amount too long or grown by the text size moves the control under it.
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 10) {
                label(whole: true)
                control
            }
            VStack(alignment: .leading, spacing: 8) {
                label(whole: false)
                control
            }
        }
        .buttonStyle(.borderless)
        .feedback(self)
    }

    private func label(whole: Bool) -> some View {
        let isOut = part.eaten == nil
        return HStack(spacing: 10) {
            FoodIcon(food: part.helping.food).opacity(isOut ? 0.5 : 1)
            VStack(alignment: .leading, spacing: 4) {
                HStack(spacing: 6) {
                    if part.choices.isEmpty { name } else { choices }
                    if part.isSwapped {
                        Button("Reset", systemImage: "arrow.uturn.backward", action: reset)
                            .labelStyle(.iconOnly)
                            .imageScale(.small)
                            .foregroundStyle(Theme.textPrimary)
                    }
                }
                .frame(idealWidth: 60, maxWidth: .infinity, alignment: .leading)
                HStack(spacing: 6) {
                    Button(action: type) {
                        Text((part.isEstimated ? "about " : "") + part.helping.tightEatenText)
                            .monospacedDigit()
                            .foregroundStyle(isOut ? Theme.textSecondary : Theme.textPrimary)
                            .padding(.horizontal, 7)
                            .padding(.vertical, 3)
                            .background(Theme.surfaceRaised, in: .rect(cornerRadius: Theme.tinyCornerRadius))
                            .contentShape(.rect.inset(by: -8))
                    }
                    .accessibilityLabel("\(part.helping.food.shortLabel) amount")
                    .accessibilityValue(part.helping.tightEatenText)
                    Text("\((part.helping.amounts[.energy] ?? 0).wholeText) cal")
                        .monospacedDigit()
                        .foregroundStyle(Theme.textSecondary)
                }
                .font(AppFont.rowDetail)
                .lineLimit(1)
                .fixedSize(horizontal: whole, vertical: false)
            }
        }
    }

    private var name: some View {
        Text(part.helping.food.shortLabel)
            .font(AppFont.rowTitle)
            .foregroundStyle(part.eaten == nil ? Theme.textSecondary : Theme.textPrimary)
            .lineLimit(2)
            .multilineTextAlignment(.leading)
            .accessibilityLabel(part.helping.fullName)
    }

    /// The name is what is picked when something else can be had instead: the cheese, the bun, the dressing.
    private var choices: some View {
        Menu {
            // A picker's rows can't have the calories as a second line.
            ForEach(part.choices) { choice in
                Toggle(isOn: Binding { choice.id == part.id && !part.isSwapped && part.eaten != nil } set: { _ in choose(choice.id) }) {
                    Text(choice.helping.food.shortName ?? choice.helping.food.name)
                    Text("\((choice.helping.amounts[.energy] ?? 0).wholeText) cal")
                }
            }
        } label: {
            HStack(spacing: 3) {
                name
                Image(systemName: "chevron.up.chevron.down").imageScale(.small).foregroundStyle(Theme.textPrimary)
            }
            .contentShape(.rect)
        }
        .accessibilityHint("Picks another in its place")
    }

    private var control: some View {
        Picker(part.helping.food.shortLabel, selection: Binding { part.share } set: { if let share = $0 { set(share) } }) {
            Text("None").tag(0.0 as Double?)
            Text("Half").tag(0.5 as Double?)
            Text("All").tag(1.0 as Double?)
        }
        .pickerStyle(.segmented)
        .labelsHidden()
        .fixedSize()
    }
}

/// Any other amount of a part, on the food page's own keypad.
private struct PartAmountSheet: View {
    let part: FoodPart
    /// The food it is a part of.
    let whole: Helping
    let change: (Helping) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var amount: TypedAmount
    /// The sheet is as tall as what is in it; this until it was measured.
    @State private var height: CGFloat = 360

    init(part: FoodPart, whole: Helping, change: @escaping (Helping) -> Void) {
        self.part = part
        self.whole = whole
        self.change = change
        _amount = State(initialValue: TypedAmount(part.helping))
    }

    var body: some View {
        let typed = amount.helping
        let changed = typed.flatMap { whole.with($0.amount, of: part) }
        VStack(spacing: 0) {
            HStack(spacing: 10) {
                FoodIcon(food: part.helping.food)
                Text(part.helping.food.shortLabel).font(AppFont.rowTitle).lineLimit(1)
                Spacer(minLength: 8)
                Text(typed != nil && changed == nil ? "More than \(whole.tightAmountText) in all" : "\((typed?.amounts[.energy] ?? 0).wholeText) cal")
                    .font(AppFont.rowDetail)
                    .monospacedDigit()
                    .foregroundStyle(Theme.textSecondary)
            }
            .padding(.horizontal, Theme.margin)
            .padding(.top, 20)
            .padding(.bottom, 4)
            QuantityKeypad(amount: $amount, confirmTitle: "Update", canConfirm: changed != nil, hide: { dismiss() }) { _ in
                guard let changed else { return }
                change(changed)
                dismiss()
            }
        }
        .fixedSize(horizontal: false, vertical: true)
        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { height = $0 }
        .presentationDetents([.height(height)])
        .presentationBackground(Theme.header)
        .feedback(self)
    }
}
