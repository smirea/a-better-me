import SwiftUI
import UIKit

extension View {
    /// Draws `Toasts.shared` for the whole app. Applied once, at the root.
    func toastWindow() -> some View {
        background(ToastWindowAnchor().allowsHitTesting(false))
    }

    /// Keeps the toast above this bar while it is on screen. `key` names the bar, so a second report replaces the first.
    func toastStaysAbove(_ key: String) -> some View {
        modifier(ToastBarReport(key: key))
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
            do { try await Task.sleep(for: Toasts.duration) } catch { return }
            toasts.expire(toast.id)
        }
    }
}

private struct ToastBarReport: ViewModifier {
    let key: String

    func body(content: Content) -> some View {
        content
            .onGeometryChange(for: Double.self) { $0.frame(in: .global).minY } action: { top in
                Toasts.shared.bar(key, top: top)
            }
            .onDisappear { Toasts.shared.bar(key, top: nil) }
    }
}

/// Installs the toast's window once the root view has a window scene.
private struct ToastWindowAnchor: UIViewRepresentable {
    func makeUIView(context: Context) -> AnchorView { AnchorView() }
    func updateUIView(_: AnchorView, context: Context) {}

    final class AnchorView: UIView {
        private var toastWindow: ToastWindow?

        override func didMoveToWindow() {
            super.didMoveToWindow()
            if let window, toastWindow?.host === window { return }
            toastWindow?.invalidate()
            if let window, let scene = window.windowScene {
                toastWindow = ToastWindow(host: window, scene: scene)
            } else {
                toastWindow = nil
            }
        }

        override func layoutSubviews() {
            super.layoutSubviews()
            toastWindow?.layout()
        }

        override func safeAreaInsetsDidChange() {
            super.safeAreaInsetsDidChange()
            setNeedsLayout()
        }
    }
}

/// A window of its own above the app's, sized to the toast and hidden without one, so the toast shows over any sheet,
/// stays when the sheet that deleted something closes, and never takes a touch outside itself. It sits 72 points over the
/// home indicator, which clears the tab bar and the logger's bottom field, and higher when a bar that reported itself is
/// on screen: the live workout's bar over the tabs, the Food Log's selection. A tab's bottom safe area would not do, since
/// it reserves about 80 points more than the tab bar shows.
@MainActor
private final class ToastWindow {
    private(set) weak var host: UIWindow?
    private var observation: Task<Void, Never>?
    private let window: UIWindow
    private let hosting = UIHostingController(rootView: AnyView(EmptyView()))
    private let toasts = Toasts.shared

    init(host: UIWindow, scene: UIWindowScene) {
        self.host = host
        window = UIWindow(windowScene: scene)
        window.windowLevel = UIWindow.Level(UIWindow.Level.normal.rawValue + 1)
        window.backgroundColor = .clear
        window.overrideUserInterfaceStyle = .dark
        hosting.view.backgroundColor = .clear
        window.rootViewController = hosting
        window.isHidden = true
        observation = Task { [weak self] in
            guard let toasts = self?.toasts else { return }
            for await state in Observations({ (toasts.current?.id, toasts.bars) }) {
                guard let self, !Task.isCancelled else { return }
                update(showing: state.0 != nil)
            }
        }
    }

    func invalidate() {
        observation?.cancel()
        window.isHidden = true
        window.windowScene = nil
    }

    private func update(showing: Bool) {
        guard showing, let toast = toasts.current else {
            UIView.animate(withDuration: 0.25) { self.window.alpha = 0 } completion: { _ in
                if self.toasts.current == nil { self.window.isHidden = true }
            }
            return
        }
        hosting.rootView = AnyView(ToastBar(toast: toast, toasts: toasts).font(AppFont.body()).tint(Theme.textPrimary))
        layout()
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

    func layout() {
        guard toasts.current != nil, let host else { return }
        var frame = host.safeAreaLayoutGuide.layoutFrame
        // Only take the horizontal bounds. A bottom tab bar already has its own clearance below.
        if let tabs = host.rootViewController?.tabContainer {
            let content = tabs.view.convert(tabs.contentLayoutGuide.layoutFrame, to: host)
            if content.width > 0 {
                frame = frame.intersection(CGRect(x: content.minX, y: frame.minY, width: content.width, height: frame.height))
            }
        }
        guard frame.width > 2 * Theme.margin else { return }
        let width = min(Theme.actionWidth, frame.width - 2 * Theme.margin)
        let height = max(44, hosting.sizeThatFits(in: CGSize(width: width, height: 200)).height)
        let lowest = toasts.bars.values.min() ?? .infinity
        let bottom = min(frame.maxY - 72, lowest - 8)
        window.bounds.size = CGSize(width: width, height: height)
        window.center = CGPoint(x: frame.midX, y: max(frame.minY, bottom - height) + height / 2)
    }
}

private extension UIViewController {
    var tabContainer: UITabBarController? {
        if let tabs = self as? UITabBarController { return tabs }
        return children.lazy.compactMap(\.tabContainer).first
    }
}
