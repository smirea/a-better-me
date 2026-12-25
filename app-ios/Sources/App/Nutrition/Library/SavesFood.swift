import SwiftUI

/// A food's edit on its way to the store, with a package typed or scanned into it.
struct FoodSave {
    let edit: FoodEdit
    var package: FoodProduct?
}

extension View {
    /// Saves `save` once it is set, and asks first when it would move days already logged: "Fix past entries" or "From
    /// now on", with the likelier one on top. `saved` hears about the food as stored. Cancel leaves the editor open.
    func savesFood(_ save: Binding<FoodSave?>, saved: @escaping (FoundFood) -> Void) -> some View {
        modifier(FoodSaving(save: save, saved: saved))
    }
}

private struct FoodSaving: ViewModifier {
    @Binding var save: FoodSave?
    let saved: (FoundFood) -> Void
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @State private var question: Question?

    private struct Question {
        let save: FoodSave
        let impact: FoodImpact

        var title: String { "\(impact.days == 1 ? "1 day" : "\(impact.days) days") you logged would change" }
        var choices: [FoodEdit.Scope] { impact.suggested == .fix ? [.fix, .fromNowOn] : [.fromNowOn, .fix] }
    }

    func body(content: Content) -> some View {
        content
            .onChange(of: save != nil) {
                guard let pending = save else { return }
                save = nil
                Task {
                    do {
                        let impact = try await store.impact(of: pending.edit)
                        if let scope = impact.unasked { await write(pending, scope) } else { question = Question(save: pending, impact: impact) }
                    } catch {
                        failed(error)
                    }
                }
            }
            .alert(question?.title ?? "", isPresented: .isPresent($question), presenting: question) { question in
                ForEach(question.choices, id: \.self) { scope in
                    Button(scope.title) { Task { await write(question.save, scope) } }
                }
                Button("Cancel", role: .cancel) {}
            }
    }

    private func write(_ save: FoodSave, _ scope: FoodEdit.Scope) async {
        do {
            guard let food = try await store.save(save.edit, scope, package: save.package).value else { throw FoodError("No food \(save.edit.food)") }
            saved(food)
        } catch {
            failed(error)
        }
    }

    private func failed(_ error: any Error) {
        LocalStore.log.error("Saving a food failed: \(String(describing: error))")
        toasts.show("Couldn't save it")
    }
}
