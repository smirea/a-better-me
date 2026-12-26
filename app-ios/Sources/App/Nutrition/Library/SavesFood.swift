import SwiftUI

/// What an editor made on its way to the store.
struct FoodSave {
    enum Change {
        /// With the food its photos say it is. `add` takes it into the logger: Create & Add.
        case new(FoundFood, found: FoundFood? = nil, add: ((LoggerPick) -> Void)?)
        /// With what a database and then a photo say the food is (`LocalStore.save`).
        case edit(FoodEdit, found: [FoundFood] = [])
    }

    let change: Change
    let picture: NewPicture?

    init(_ change: Change, picture: NewPicture? = nil) {
        self.change = change
        self.picture = picture
    }
}

extension View {
    /// Saves `save` once it is set. An edit asks first when it would move days already logged: what changed, how many days use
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

    private struct Question: Sendable {
        let edit: FoodEdit
        let found: [FoundFood]
        let picture: NewPicture?
        let impact: FoodImpact
    }

    func body(content: Content) -> some View {
        content
            .onChange(of: save != nil) {
                guard let pending = save else { return }
                save = nil
                Task {
                    guard case let .edit(edit, found) = pending.change else { return await write(pending) }
                    do {
                        let impact = try await store.impact(of: edit, keeping: found)
                        if let scope = impact.unasked { return await write(pending, scope) }
                        if impact.scopes.isEmpty {
                            toasts.show("Something logged is counted in a size this leaves out")
                        } else {
                            question = Question(edit: edit, found: found, picture: pending.picture, impact: impact)
                        }
                    } catch {
                        failed(error)
                    }
                }
            }
            .alert(question?.impact.changes.sentence ?? "", isPresented: .isPresent($question), presenting: question) { question in
                ForEach(question.impact.scopes, id: \.self) { scope in
                    Button(scope.title) { Task { await write(FoodSave(.edit(question.edit, found: question.found), picture: question.picture), scope) } }
                }
                Button("Cancel", role: .cancel) {}
            } message: { question in
                Text(question.impact.days == 1 ? "1 logged day uses it." : "\(question.impact.days) logged days use it.")
            }
    }

    private func write(_ save: FoodSave, _ scope: FoodEdit.Scope = .fix) async {
        do {
            // A new picture's bytes are queued before the row names it (docs/decisions/images.md).
            if let picture = save.picture { try PictureFiles.shared.add(picture) }
            switch save.change {
            case let .new(made, found, add):
                // The food as stored: one that is already here by its name keeps its id.
                let food = try await store.create(made, keeping: found).value
                // The library doesn't list a plain food as the USDA has it, or shows it under the name it had.
                if food.product != nil, !food.food.hasName(of: made.food) {
                    toasts.show("Saved as a package of \(food.food.displayName)")
                } else if food.version.source == .usda, food.food.kind == .plain {
                    toasts.show("\(food.food.displayName) is there already. Search finds it.")
                }
                if let add { add(try await store.pick(food)) }
                saved(food)
            case let .edit(edit, found):
                guard let food = try await store.save(edit, scope, keeping: found).value else { throw FoodError("No food \(edit.food)") }
                if food.food.id != edit.food { toasts.show("\(food.food.displayName) is now a food of its own") }
                saved(food)
            }
        } catch {
            failed(error)
        }
    }

    private func failed(_ error: any Error) {
        LocalStore.log.error("Saving a food failed: \(String(describing: error))")
        toasts.show("Couldn't save it")
    }
}
