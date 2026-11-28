import Foundation
import Observation

/// The app's one toast: "Deleted Chili · Undo", "Logged Banana to Lunch · Undo". A delete never asks first; it happens
/// at once and this offers the way back for a few seconds. A new toast replaces the one showing. The app draws it in a
/// window of its own (`ToastWindow`), so it shows over any sheet and stays when the sheet that deleted something closes.
@MainActor @Observable
final class Toasts {
    struct Toast: Identifiable, Equatable {
        let id = UUID()
        let message: String
        let undo: (@MainActor () -> Void)?

        static func == (lhs: Toast, rhs: Toast) -> Bool { lhs.id == rhs.id }
    }

    static let shared = Toasts()

    /// How long a toast stays.
    static let duration: Duration = .seconds(4)

    private(set) var current: Toast?
    /// The window y of the bars on screen the toast stays above, by who reported them: the live workout's bar over the
    /// tabs, the Food Log's selection.
    private(set) var bars: [String: Double] = [:]

    @discardableResult
    func show(_ message: String, undo: (@MainActor () -> Void)? = nil) -> Toast.ID {
        let toast = Toast(message: message, undo: undo)
        current = toast
        return toast.id
    }

    /// "Deleted <name>", whose Undo restores everything the delete removed.
    func deleted(_ name: String, _ point: RestorePoint, in store: LocalStore) {
        show("Deleted \(name)") { store.restore(point) }
    }

    func undo() {
        guard let toast = current else { return }
        current = nil
        toast.undo?()
    }

    /// Ends the toast when its time is up, unless a newer one replaced it.
    func expire(_ id: Toast.ID) {
        if current?.id == id { current = nil }
    }

    func bar(_ key: String, top: Double?) {
        if bars[key] != top { bars[key] = top }
    }
}
