import SwiftUI

/// A food's edit on its way to the store, with the food itself when it was found in a database and nobody has it yet.
struct FoodSave {
    let edit: FoodEdit
    var found: FoundFood?
}

extension View {
    /// Saves `save` once it is set, and asks first when it would move days already logged: what changed, how many days use
    /// it, and Fix Past Entries or From Now On, the likelier one first. `saved` hears about the food as stored. Cancel leaves
    /// the editor open.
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

        var title: String { impact.changes.sentence.isEmpty ? "Its numbers change" : impact.changes.sentence }
    }

    func body(content: Content) -> some View {
        content
            .onChange(of: save != nil) {
                guard let pending = save else { return }
                save = nil
                Task {
                    do {
                        let impact = try await store.impact(of: pending.edit, keeping: pending.found)
                        if let scope = impact.unasked { return await write(pending, scope) }
                        if impact.scopes.isEmpty {
                            toasts.show("Something logged is counted in a size this leaves out")
                        } else {
                            question = Question(save: pending, impact: impact)
                        }
                    } catch {
                        failed(error)
                    }
                }
            }
            .alert(question?.title ?? "", isPresented: .isPresent($question), presenting: question) { question in
                ForEach(question.impact.scopes, id: \.self) { scope in
                    Button(scope.title) { Task { await write(question.save, scope) } }
                }
                Button("Cancel", role: .cancel) {}
            } message: { question in
                Text(question.impact.days == 1 ? "1 logged day uses it." : "\(question.impact.days) logged days use it.")
            }
    }

    private func write(_ save: FoodSave, _ scope: FoodEdit.Scope) async {
        do {
            guard let food = try await store.save(save.edit, scope, keeping: save.found).value else { throw FoodError("No food \(save.edit.food)") }
            if food.food.id != save.edit.food { toasts.show("\(food.food.displayName) is now a food of its own") }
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
