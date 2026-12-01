import Feedback
import SwiftUI

/// A dose change, typed in the serving's unit: From Now On changes the plan from a day on, and Only changes one dose,
/// `instance`, leaving the plan alone. Opened from a Food Log row, the instance is that day's dose; from a supplement's
/// page, its next one.
struct SupplementDoseSheet: View {
    let supplement: Supplement
    let instance: DaySupplement?
    /// The first day From Now On covers.
    let from: CalendarDay

    @Environment(LocalStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var text: String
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
        let servings = NumberText.parse(text).flatMap { $0 > 0 ? $0 / supplement.serving.quantity : nil }
        NavigationStack {
            VStack(spacing: 20) {
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    TextField("Dose", text: $text)
                        .keyboardType(.decimalPad)
                        .font(AppFont.number(40))
                        .multilineTextAlignment(.trailing)
                        .fixedSize()
                        .focused($focused)
                        .accessibilityLabel("Dose")
                    Text(supplement.serving.unit).font(AppFont.headline()).foregroundStyle(Theme.textSecondary)
                }
                .frame(maxWidth: .infinity)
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
        .presentationDetents([.height(320)])
        .feedback("SupplementDoseSheet")
    }
}
