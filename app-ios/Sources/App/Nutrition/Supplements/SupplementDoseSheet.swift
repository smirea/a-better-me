import Feedback
import SwiftUI

/// A dose change, typed in the serving's unit or nudged with serving-adapted − / + buttons: From Now On changes the
/// plan from a day on, and Only changes one dose, `instance`, leaving the plan alone. Opened from a Food Log row, the
/// instance is that day's dose; from a supplement's page, its next one.
struct SupplementDoseSheet: View {
    let supplement: Supplement
    let instance: DaySupplement?
    /// The first day From Now On covers.
    let from: CalendarDay

    @Environment(LocalStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var text: String
    @State private var stepTicks = 0
    @FocusState private var focused: Bool

    /// From a Food Log day: that day's dose, and the plan from that day or today, whichever is later.
    init(supplement: Supplement, day: DaySupplement) {
        self.init(supplement: supplement, instance: day, from: max(day.day, .today))
    }

    init(supplement: Supplement, instance: DaySupplement?, from: CalendarDay) {
        self.supplement = supplement
        self.instance = instance
        self.from = from
        let servings = instance?.amount ?? supplement.plan(on: from).count
        _text = State(initialValue: NumberText.plain(servings * supplement.serving.quantity))
    }

    var body: some View {
        let parsed = NumberText.parse(text).flatMap { $0.isFinite ? $0 : nil }
        let servings = parsed.flatMap { $0 > 0 && supplement.serving.quantity > 0 ? $0 / supplement.serving.quantity : nil }
        let decremented = SupplementDoseStepper.stepped(from: parsed, up: false, serving: supplement.serving)
        let incremented = SupplementDoseStepper.stepped(from: parsed, up: true, serving: supplement.serving)
        let stepSize = SupplementDoseStepper.step(for: supplement.serving)
        let stepLabel = "\(NumberText.plain(stepSize)) \(SupplementFormat.unit(supplement.serving.unit, for: stepSize))"
        let unitLabel = SupplementFormat.unit(
            supplement.serving.unit,
            for: parsed.flatMap { $0 > 0 ? $0 : nil } ?? supplement.serving.quantity
        )
        NavigationStack {
            VStack(spacing: 20) {
                HStack(spacing: 12) {
                    RoundIconButton("Decrease dose", systemImage: "minus") {
                        if let decremented { applyStep(decremented) }
                    }
                    .disabled(decremented == nil)
                    .accessibilityHint("Decreases by \(stepLabel)")

                    HStack(alignment: .firstTextBaseline, spacing: 8) {
                        Text(text.isEmpty ? "0" : text)
                            .font(AppFont.number(40))
                            .lineLimit(1)
                            .opacity(0)
                            .accessibilityHidden(true)
                            .padding(.horizontal, 4)
                            .frame(minWidth: 32)
                            .overlay {
                                TextField("0", text: $text)
                                    .keyboardType(.decimalPad)
                                    .font(AppFont.number(40))
                                    .multilineTextAlignment(.trailing)
                                    .focused($focused)
                                    .accessibilityLabel("Dose")
                            }
                        Text(unitLabel)
                            .font(AppFont.headline())
                            .foregroundStyle(Theme.textSecondary)
                            .lineLimit(1)
                            .minimumScaleFactor(0.7)
                    }
                    .frame(maxWidth: .infinity)
                    .contentShape(.rect)
                    .onTapGesture { focused = true }

                    RoundIconButton("Increase dose", systemImage: "plus") {
                        if let incremented { applyStep(incremented) }
                    }
                    .disabled(incremented == nil)
                    .accessibilityHint("Increases by \(stepLabel)")
                }
                .sensoryFeedback(.selection, trigger: stepTicks)
                Text("Plan: \(SupplementFormat.plan(supplement.plan(on: from), of: supplement.serving))")
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
                VStack(spacing: 10) {
                    if let instance {
                        Button("Only \(SupplementFormat.due(instance.day, on: .today).capitalized(with: nil))") {
                            guard let servings else { return }
                            store.writeDose(instance.withAmount(servings), of: supplement.id, on: instance.day)
                            dismiss()
                        }
                        .secondaryPill()
                    }
                    Button("From Now On") {
                        guard let servings else { return }
                        var plan = supplement.plan(on: from)
                        plan.count = servings
                        store.setSupplementPlan(supplement.id, plan, from: from)
                        // The dose it was opened on follows the new plan, dropping a one-off change made before.
                        if let instance, instance.day >= from {
                            let followed = DaySupplement(
                                supplement: supplement, day: instance.day, amount: servings, due: instance.isAdded ? nil : servings,
                                timing: instance.timing, state: instance.state
                            )
                            store.writeDose(followed.withAmount(servings), of: supplement.id, on: instance.day)
                        }
                        dismiss()
                    }
                    .primaryPill()
                }
                .disabled(servings == nil)
            }
            .padding(.horizontal, Theme.margin)
            .padding(.vertical, 12)
            .detailTitle("\(supplement.name) Dose")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) { dismiss() }
                }
            }
            .onAppear { focused = true }
        }
        .presentationDetents([.height(instance == nil ? 260 : 320)])
        .feedback("SupplementDoseSheet")
    }

    private func applyStep(_ value: Double) {
        text = NumberText.plain(value)
        stepTicks += 1
    }
}

/// One-off dose adjustment for a single member supplement inside an expanded group on one day.
struct SupplementMemberDoseSheet: View {
    let dayItem: DaySupplement
    let member: SupplementAlteration

    @Environment(LocalStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var text: String
    @State private var stepTicks = 0
    @FocusState private var focused: Bool

    init(dayItem: DaySupplement, member: SupplementAlteration) {
        self.dayItem = dayItem
        self.member = member
        let count = member.count ?? member.originalCount ?? 1
        _text = State(initialValue: NumberText.plain(count * member.serving.quantity))
    }

    var body: some View {
        let parsed = NumberText.parse(text).flatMap { $0.isFinite ? $0 : nil }
        let servings = parsed.flatMap { $0 > 0 && member.serving.quantity > 0 ? $0 / member.serving.quantity : nil }
        let decremented = SupplementDoseStepper.stepped(from: parsed, up: false, serving: member.serving)
        let incremented = SupplementDoseStepper.stepped(from: parsed, up: true, serving: member.serving)
        let unitLabel = SupplementFormat.unit(
            member.serving.unit,
            for: parsed.flatMap { $0 > 0 ? $0 : nil } ?? member.serving.quantity
        )
        NavigationStack {
            VStack(spacing: 20) {
                HStack(spacing: 12) {
                    RoundIconButton("Decrease dose", systemImage: "minus") {
                        if let decremented { applyStep(decremented) }
                    }
                    .disabled(decremented == nil)

                    HStack(alignment: .firstTextBaseline, spacing: 8) {
                        Text(text.isEmpty ? "0" : text)
                            .font(AppFont.number(40))
                            .lineLimit(1)
                            .opacity(0)
                            .accessibilityHidden(true)
                            .padding(.horizontal, 4)
                            .frame(minWidth: 32)
                            .overlay {
                                TextField("0", text: $text)
                                    .keyboardType(.decimalPad)
                                    .font(AppFont.number(40))
                                    .multilineTextAlignment(.trailing)
                                    .focused($focused)
                                    .accessibilityLabel("Dose")
                            }
                        Text(unitLabel)
                            .font(AppFont.headline())
                            .foregroundStyle(Theme.textSecondary)
                            .lineLimit(1)
                            .minimumScaleFactor(0.7)
                    }
                    .frame(maxWidth: .infinity)
                    .contentShape(.rect)
                    .onTapGesture { focused = true }

                    RoundIconButton("Increase dose", systemImage: "plus") {
                        if let incremented { applyStep(incremented) }
                    }
                    .disabled(incremented == nil)
                }
                .sensoryFeedback(.selection, trigger: stepTicks)
                if let original = member.originalCount {
                    Text("Group plan: \(SupplementFormat.amount(member.serving, count: original))")
                        .font(AppFont.rowDetail)
                        .foregroundStyle(Theme.textSecondary)
                }
                Button("Only \(SupplementFormat.due(dayItem.day, on: .today).capitalized(with: nil))") {
                    guard let servings else { return }
                    let updated = dayItem.effectiveMembers.settingCount(servings, for: member.supplementID)
                    store.writeDose(dayItem.withAlterations(updated), of: dayItem.id, on: dayItem.day)
                    dismiss()
                }
                .primaryPill()
                .disabled(servings == nil)
            }
            .padding(.horizontal, Theme.margin)
            .padding(.vertical, 12)
            .detailTitle("\(member.name) Dose")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) { dismiss() }
                }
            }
            .onAppear { focused = true }
        }
        .presentationDetents([.height(270)])
        .feedback("SupplementMemberDoseSheet")
    }

    private func applyStep(_ value: Double) {
        text = NumberText.plain(value)
        stepTicks += 1
    }
}
