import SwiftUI
import UIKit

extension Theme {
    static let cardWidth: CGFloat = 160
    static let columnWidth: CGFloat = 2 * cardWidth + 12
    static let actionWidth: CGFloat = 520
}

extension View {
    func screenTitle(_ title: String) -> some View {
        navigationTitle(title).toolbarTitleDisplayMode(.inlineLarge)
    }

    /// A pushed screen's or sheet's title, inline, with an optional line under it. The subtitle is always applied, empty
    /// when nil, so a screen whose subtitle comes and goes keeps its identity and scroll position.
    func detailTitle(_ title: String, subtitle: String? = nil) -> some View {
        navigationTitle(title).navigationSubtitle(subtitle ?? "").navigationBarTitleDisplayMode(.inline)
    }

    func card() -> some View {
        padding(14).background(Theme.surface, in: .rect(cornerRadius: Theme.cornerRadius))
    }

    /// Lists and forms draw on the app background instead of the system's black grouped background.
    func themedList() -> some View {
        scrollContentBackground(.hidden).background(Theme.background)
    }

    /// Asks for a name, as creating or renaming a section, program, or gym does. Blank names are ignored.
    func nameAlert(_ title: String, isPresented: Binding<Bool>, initial: String = "", placeholder: String = "Name", confirm: String = "Save", onSave: @escaping (String) -> Void) -> some View {
        modifier(NameAlert(title: title, isPresented: isPresented, initial: initial, placeholder: placeholder, confirm: confirm, onSave: onSave))
    }
}

enum NavigationAppearance {
    /// Native bars keep Liquid Glass. Only their title fonts change to the app's.
    @MainActor
    static func apply() {
        let bar = UINavigationBar.appearance()
        bar.largeTitleTextAttributes = [.font: UIFont(name: "DMSans-Bold", size: 30)!]
        bar.titleTextAttributes = [.font: UIFont(name: "DMSans-SemiBold", size: 17)!]
    }
}
