import SwiftUI

extension View {
    /// Every prominent glass button. `.glassProminent` fills with the tint and the app's tint is white, so the native
    /// style alone draws white text on a white fill; this sets the label to `Theme.onPrimary` on the white fill.
    func prominentButton(tint: Color = Theme.textPrimary) -> some View {
        buttonStyle(.glassProminent)
            .tint(tint)
            .foregroundStyle(tint == Theme.textPrimary ? Theme.onPrimary : Theme.textPrimary)
    }

    func primaryPill() -> some View {
        prominentButton()
            .buttonSizing(.flexible)
            .controlSize(.large)
            .font(AppFont.headline())
    }

    func secondaryPill() -> some View {
        buttonStyle(.glass)
            .buttonSizing(.flexible)
            .controlSize(.large)
            .foregroundStyle(Theme.textPrimary)
            .font(AppFont.headline())
    }
}

extension View {
    /// A small capsule action beside a row's value or a card's content: Edit, Change, Edit Icon.
    func chipButton() -> some View {
        buttonStyle(.glass).buttonBorderShape(.capsule).font(AppFont.chip).labelStyle(ChipLabelStyle())
    }
}

/// A chip's icon and title, as close as `Chip` draws them: the system's title-and-icon style leaves a gap sized for
/// toolbars and menus, which the owner read as too much space inside a small capsule.
private struct ChipLabelStyle: LabelStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: 6) {
            configuration.icon.imageScale(.small)
            configuration.title
        }
    }
}

/// The primary pill of a screen's `pinnedActions`: Next, Save to Library, Activate Program, Save.
struct PinnedActionButton: View {
    let title: String
    let action: () -> Void

    init(_ title: String, action: @escaping () -> Void) {
        self.title = title
        self.action = action
    }

    var body: some View {
        Button(title, action: action).primaryPill()
    }
}

extension View {
    /// A screen's bottom actions, inset by the margins: secondary pills first, the primary pill last. A bar rather than an
    /// inset, so content scrolling under it gets the system's edge blur, as a wizard's summary line needs.
    func pinnedActions<Actions: View>(@ViewBuilder _ actions: () -> Actions) -> some View {
        safeAreaBar(edge: .bottom) { PinnedStack { actions() }.frame(maxWidth: Theme.actionWidth + 2 * Theme.margin) }
    }
}

extension View {
    /// A lone action floating over a scrolling list in a large glass capsule, with no band behind it: the list runs under
    /// it and its bottom inset is the button's height, so the last row scrolls clear. Start Workout on a workout or
    /// program day. A nil title shows nothing and takes no room.
    func floatingAction(_ title: String?, action: @escaping () -> Void) -> some View {
        safeAreaInset(edge: .bottom, spacing: 0) {
            if let title { FloatingActionButton(title: title, action: action) }
        }
    }
}

private struct FloatingActionButton: View {
    let title: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Text(title)
                .font(AppFont.headline())
                .foregroundStyle(Theme.textPrimary)
                .frame(maxWidth: .infinity, minHeight: 60)
                .contentShape(.capsule)
        }
        .buttonStyle(.plain)
        .glassEffect(.regular.interactive(), in: .capsule)
        .frame(maxWidth: Theme.actionWidth)
        .padding(.horizontal, Theme.margin)
        .padding(.bottom, 8)
    }
}

/// Stacks a screen's bottom actions inside the margins, and takes no room at all when a state shows none, such as an
/// exercise's detail opened without an action or an active program's rest day.
private struct PinnedStack: Layout {
    private let spacing: CGFloat = 8
    private let inset = EdgeInsets(top: 8, leading: Theme.margin, bottom: 8, trailing: Theme.margin)

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        guard !subviews.isEmpty else { return .zero }
        let width = proposal.width ?? 0
        let heights = heights(subviews, width: width)
        let content = heights.reduce(0, +) + spacing * CGFloat(heights.count - 1)
        return CGSize(width: width, height: content + inset.top + inset.bottom)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let width = bounds.width - inset.leading - inset.trailing
        var y = bounds.minY + inset.top
        for (subview, height) in zip(subviews, heights(subviews, width: bounds.width)) {
            subview.place(at: CGPoint(x: bounds.minX + inset.leading, y: y), proposal: ProposedViewSize(width: width, height: height))
            y += height + spacing
        }
    }

    private func heights(_ subviews: Subviews, width: CGFloat) -> [CGFloat] {
        let inner = ProposedViewSize(width: max(0, width - inset.leading - inset.trailing), height: nil)
        return subviews.map { $0.sizeThatFits(inner).height }
    }
}

/// A detail page's action as MacroFactor lays them out in a row: an icon in a raised circle over its title. The entry
/// editor's Remove and Duplicate and the recipe page's Prepare and Edit.
struct ActionLabel: View {
    let title: String
    let systemImage: String
    /// The glyph's color when it marks a state, such as a saved favorite's heart; the title stays white.
    var tint: Color?

    var body: some View {
        VStack(spacing: 6) {
            Image(systemName: systemImage)
                .font(.system(size: 16, weight: .semibold))
                .foregroundStyle(tint ?? Theme.textPrimary)
                .frame(width: 40, height: 40)
                .background(Theme.surfaceRaised, in: .circle)
            Text(title).font(AppFont.rowDetail)
        }
        .foregroundStyle(Theme.textPrimary)
        .frame(maxWidth: .infinity)
    }
}

/// The small circle at a row's trailing edge that acts on the row without opening it: add a food to the plate, add or
/// swap an exercise, take one out of a selection. It fills white while on. The hit area is the full 44 pt.
struct RowActionButton: View {
    let title: String
    let systemImage: String
    var isOn = false
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Image(systemName: systemImage)
                .font(.system(size: 12, weight: .bold))
                .foregroundStyle(isOn ? Theme.onPrimary : Theme.textPrimary)
                .contentTransition(.symbolEffect(.replace))
                .frame(width: 28, height: 28)
                .background(isOn ? Theme.textPrimary : Theme.surfaceRaised, in: .circle)
                .frame(width: 44, height: 44)
                .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(title)
    }
}

/// Every key of the app's own keypads, the quantity keypad and the live workout's set keypad, pressed like the system
/// keyboard's: the key lights up while the finger is down and plays a light tap on touch-down, not on release, so a fast
/// typist feels each key land. A white key (Add, →, ✓) dims instead, since white can't light up.
struct KeypadKeyStyle: ButtonStyle {
    var fill: Color = Theme.surfaceRaised
    var cornerRadius: CGFloat = Theme.smallCornerRadius

    @Environment(\.isEnabled) private var isEnabled

    func makeBody(configuration: Configuration) -> some View {
        let prominent = fill == Theme.textPrimary
        let shape = RoundedRectangle(cornerRadius: cornerRadius)
        return configuration.label
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .foregroundStyle(prominent ? Theme.onPrimary : Theme.textPrimary)
            .background(fill, in: shape)
            .overlay {
                if configuration.isPressed {
                    shape.fill(prominent ? Theme.background.opacity(0.25) : Color.white.opacity(0.2))
                }
            }
            .opacity(isEnabled ? 1 : 0.4)
            .contentShape(shape)
            .sensoryFeedback(.impact(weight: .light), trigger: configuration.isPressed) { _, pressed in pressed }
    }
}

extension ButtonStyle where Self == KeypadKeyStyle {
    static func keypadKey(_ fill: Color = Theme.surfaceRaised, cornerRadius: CGFloat = Theme.smallCornerRadius) -> KeypadKeyStyle {
        KeypadKeyStyle(fill: fill, cornerRadius: cornerRadius)
    }
}
