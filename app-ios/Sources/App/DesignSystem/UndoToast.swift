import SwiftUI
import UIKit

extension View {
    /// Draws `Toasts.shared` for the whole app. Applied once, at the root.
    func toastWindow() -> some View {
        background(ToastWindowAnchor().frame(width: 0, height: 0))
    }

    /// Keeps the toast above this bar while it is on screen. `key` names the bar, so a second report replaces the first.
    func toastStaysAbove(_ key: String) -> some View {
        modifier(ToastBarReport(key: key, clearsOnDisappear: true) { $0.frame(in: .global).minY })
    }

    /// Keeps the toast above the bars under this screen's bottom safe area: the tab bar and its accessory.
    func toastStaysAboveBottomBars() -> some View {
        // The frame stops at the bottom safe area unless the view ignores it, so either way this is the bars' top.
        modifier(ToastBarReport(key: "bottom bars", clearsOnDisappear: false) { $0.frame(in: .global).maxY - $0.safeAreaInsets.bottom })
    }
}

/// "Deleted Chili · Undo", in a glass capsule.
private struct ToastBar: View {
    let toast: Toasts.Toast
    let toasts: Toasts

    var body: some View {
        HStack(spacing: 12) {
            Text(toast.message).font(AppFont.chip).lineLimit(2)
            Spacer(minLength: 0)
            if toast.undo != nil {
                Button("Undo") { withAnimation(.snappy) { toasts.undo() } }
                    .font(AppFont.headline(14))
                    .buttonStyle(.plain)
            }
        }
        .padding(.horizontal, 18)
        .frame(minHeight: 44)
        .glassEffect(.regular, in: .capsule)
        .foregroundStyle(Theme.textPrimary)
        .task(id: toast.id) {
            try? await Task.sleep(for: Toasts.duration)
            toasts.expire(toast.id)
        }
    }
}

private struct ToastBarReport: ViewModifier {
    let key: String
    /// The tab bar stays when one tab's screen goes for another's, so its report does too.
    let clearsOnDisappear: Bool
    let top: @Sendable (GeometryProxy) -> Double

    func body(content: Content) -> some View {
        content
            .onGeometryChange(for: Double.self, of: top) { top in
                Toasts.shared.bar(key, top: top)
            }
            .onDisappear { if clearsOnDisappear { Toasts.shared.bar(key, top: nil) } }
    }
}

/// Installs the toast's window once the root view has a window scene.
private struct ToastWindowAnchor: UIViewRepresentable {
    func makeUIView(context: Context) -> AnchorView { AnchorView() }
    func updateUIView(_: AnchorView, context: Context) {}

    final class AnchorView: UIView {
        override func didMoveToWindow() {
            super.didMoveToWindow()
            if let scene = window?.windowScene { ToastWindow.install(in: scene) }
        }
    }
}

/// A window of its own above the app's, sized to the toast and hidden without one, so the toast shows over any sheet,
/// stays when the sheet that deleted something closes, and never takes a touch outside itself. It sits above the
/// lowest bar on screen that reported itself (the tab bar with its accessory, the Food Log's selection) and at least as
/// high as the logger's bottom field.
@MainActor
private final class ToastWindow {
    private static var installed: ToastWindow?

    static func install(in scene: UIWindowScene) {
        guard installed == nil else { return }
        installed = ToastWindow(scene: scene)
    }

    private let window: UIWindow
    private let hosting = UIHostingController(rootView: AnyView(EmptyView()))
    private let toasts = Toasts.shared

    private init(scene: UIWindowScene) {
        window = UIWindow(windowScene: scene)
        window.windowLevel = UIWindow.Level(UIWindow.Level.normal.rawValue + 1)
        window.backgroundColor = .clear
        window.overrideUserInterfaceStyle = .dark
        hosting.view.backgroundColor = .clear
        window.rootViewController = hosting
        window.isHidden = true
        Task { [weak self] in
            guard let toasts = self?.toasts else { return }
            for await state in Observations({ (toasts.current?.id, toasts.bars) }) {
                self?.update(showing: state.0 != nil)
            }
        }
    }

    private func update(showing: Bool) {
        guard showing, let toast = toasts.current else {
            UIView.animate(withDuration: 0.25) { self.window.alpha = 0 } completion: { _ in
                if self.toasts.current == nil { self.window.isHidden = true }
            }
            return
        }
        hosting.rootView = AnyView(ToastBar(toast: toast, toasts: toasts).font(AppFont.body()).tint(Theme.textPrimary))
        let screen = window.windowScene?.screen.bounds ?? .zero
        let safeBottom = window.windowScene?.windows.first?.safeAreaInsets.bottom ?? 0
        let width = screen.width - 2 * Theme.margin
        let height = max(44, hosting.sizeThatFits(in: CGSize(width: width, height: 200)).height)
        let lowest = toasts.bars.values.min() ?? .infinity
        let bottom = min(screen.height - safeBottom - 72, lowest - 8)
        window.transform = .identity
        window.frame = CGRect(x: Theme.margin, y: bottom - height, width: width, height: height)
        if window.isHidden || window.alpha < 1 {
            window.alpha = 0
            window.transform = CGAffineTransform(translationX: 0, y: 12)
            window.isHidden = false
            UIView.animate(withDuration: 0.3, delay: 0, usingSpringWithDamping: 0.85, initialSpringVelocity: 0) {
                self.window.alpha = 1
                self.window.transform = .identity
            }
        }
    }
}
