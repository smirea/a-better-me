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
        let servings = DoseField.servings(text, of: supplement.serving)
        NavigationStack {
            VStack(spacing: 20) {
                DoseField(serving: supplement.serving, text: $text, stepHints: true)
                Text("Plan: \(SupplementFormat.plan(supplement.plan(on: from), of: supplement))")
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
        }
        .presentationDetents([.height(instance == nil ? 260 : 320)])
        .feedback("SupplementDoseSheet")
    }
}

/// One-off dose adjustment for a single member supplement inside an expanded group on one day.
struct SupplementMemberDoseSheet: View {
    let dayItem: DaySupplement
    let member: SupplementAlteration

    @Environment(LocalStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var text: String

    init(dayItem: DaySupplement, member: SupplementAlteration) {
        self.dayItem = dayItem
        self.member = member
        let count = member.count ?? member.originalCount ?? 1
        _text = State(initialValue: NumberText.plain(count * member.serving.quantity))
    }

    var body: some View {
        let servings = DoseField.servings(text, of: member.serving)
        NavigationStack {
            VStack(spacing: 20) {
                DoseField(serving: member.serving, text: $text)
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
        }
        .presentationDetents([.height(270)])
        .feedback("SupplementMemberDoseSheet")
    }
}

/// A dose typed in `serving`'s unit, between the − and + that step it. It takes the keyboard when it appears.
private struct DoseField: View {
    let serving: Supplement.Serving
    @Binding var text: String
    /// Whether − and + tell VoiceOver the step they take.
    var stepHints = false

    @State private var stepTicks = 0
    @FocusState private var focused: Bool

    private static func typed(_ text: String) -> Double? {
        NumberText.parse(text).flatMap { $0.isFinite ? $0 : nil }
    }

    /// The servings `text` comes to, or nil when it is no dose to save.
    static func servings(_ text: String, of serving: Supplement.Serving) -> Double? {
        typed(text).flatMap { $0 > 0 && serving.quantity > 0 ? $0 / serving.quantity : nil }
    }

    var body: some View {
        let parsed = Self.typed(text)
        let decremented = SupplementDoseStepper.stepped(from: parsed, up: false, serving: serving)
        let incremented = SupplementDoseStepper.stepped(from: parsed, up: true, serving: serving)
        let stepSize = SupplementDoseStepper.step(for: serving)
        let stepLabel = "\(NumberText.plain(stepSize)) \(SupplementFormat.unit(serving.unit, for: stepSize))"
        let unitLabel = SupplementFormat.unit(serving.unit, for: parsed.flatMap { $0 > 0 ? $0 : nil } ?? serving.quantity)
        HStack(spacing: 12) {
            RoundIconButton("Decrease dose", systemImage: "minus") {
                if let decremented { applyStep(decremented) }
            }
            .disabled(decremented == nil)
            .accessibilityHint(stepHints ? "Decreases by \(stepLabel)" : "")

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
            .accessibilityHint(stepHints ? "Increases by \(stepLabel)" : "")
        }
        .sensoryFeedback(.selection, trigger: stepTicks)
        .onAppear { focused = true }
    }

    private func applyStep(_ value: Double) {
        text = NumberText.plain(value)
        stepTicks += 1
    }
}
