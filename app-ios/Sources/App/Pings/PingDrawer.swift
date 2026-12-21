import Feedback
import SwiftUI

/// The Pings tab's controls, in a glass drawer that takes the tab bar's place. "+" grows it out of the bar's own frame
/// while the bar leaves, and a drag down shrinks it back; it has no title and no close button, to keep its height for
/// the timeline. The system draws the tab bar, so the drawer cannot share its glass: it starts as a copy of the bar's
/// shape, measured on iOS 27 (a 60 pt capsule, 22 pt from the sides and the bottom of the screen).
struct PingDrawer<Content: View>: View {
    @Binding var isOpen: Bool
    /// How much of the screen's bottom the open drawer covers.
    let covers: (CGFloat) -> Void
    @ViewBuilder let content: Content

    @State private var drag: CGFloat = 0
    @State private var contentHeight: CGFloat = 0

    /// Whether every control shows without scrolling, which is when a drag anywhere on the drawer closes it. When they
    /// scroll, a drag on them scrolls and the grabber closes.
    private var fits: Bool { contentHeight <= maxContentHeight }

    private static var barHeight: CGFloat { 60 }
    private static var barInset: CGFloat { 22 }
    private static var inset: CGFloat { 8 }
    @State private var maxContentHeight: CGFloat = 360

    var body: some View {
        // Closed, the shape is the bar's: narrower and higher than the drawer. The controls keep the drawer's width
        // throughout, so they never reflow while it grows.
        let shape = DrawerShape(inset: isOpen ? 0 : Self.barInset - Self.inset, radius: isOpen ? 34 : Self.barHeight / 2)
        VStack(spacing: 0) {
            // Built only while open: closed, the drawer is an empty copy of the bar, with nothing for VoiceOver to find.
            if isOpen {
                Capsule().fill(Theme.textTertiary).frame(width: 36, height: 5).frame(maxWidth: .infinity, minHeight: 22)
                    .contentShape(.rect)
                    .onTapGesture { isOpen = false }
                    .gesture(dismissDrag)
                    .accessibilityElement()
                    .accessibilityLabel("Close")
                    .accessibilityAddTraits(.isButton)
                    .transition(.opacity)
                // More controls than the drawer may take scroll inside it, and the grabber stays above them.
                ScrollView {
                    content.onGeometryChange(for: CGFloat.self) { $0.size.height } action: { contentHeight = $0 }
                }
                .scrollDisabled(fits)
                .scrollIndicators(.hidden)
                .frame(height: min(contentHeight, maxContentHeight))
                .transition(.opacity)
            }
        }
        .padding(.horizontal, 14)
        // Clear of the home indicator, which draws over the drawer's bottom edge.
        .padding(.bottom, 22)
        .frame(maxWidth: .infinity)
        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { covers($0 + Self.inset) }
        .frame(height: isOpen ? nil : Self.barHeight, alignment: .top)
        .clipShape(shape)
        .contentShape(shape)
        .glassEffect(.regular, in: shape)
        .padding([.horizontal, .bottom], Self.inset)
        // The timeline scrolls under the drawer and would show in the gap below it, so it fades out behind the glass.
        .background {
            LinearGradient(colors: [Theme.background.opacity(0), Theme.background], startPoint: .top, endPoint: UnitPoint(x: 0.5, y: 0.4))
                .allowsHitTesting(false)
        }
        .offset(y: isOpen ? drag : Self.inset - Self.barInset)
        .opacity(isOpen ? 1 : 0)
        .allowsHitTesting(isOpen)
        // Over the chips' own taps: the drawer follows the finger, so a drag that began on a chip would end inside it
        // and log it.
        .highPriorityGesture(dismissDrag, including: fits ? .all : .subviews)
        .animation(.spring(duration: 0.45, bounce: 0.18), value: isOpen)
        // The controls report their height a frame after they are built, and again when a chip opens into its steps.
        .animation(.spring(duration: 0.3, bounce: 0.1), value: contentHeight)
        .frame(maxHeight: .infinity, alignment: .bottom)
        .onGeometryChange(for: CGFloat.self) { min(360, $0.size.height / 2) } action: { maxContentHeight = $0 }
        // The keyboard covers the drawer while a row's note is typed, instead of lifting it over the timeline.
        .ignoresSafeArea(.keyboard)
        .ignoresSafeArea(.container, edges: .bottom)
    }

    private var dismissDrag: some Gesture {
        DragGesture(minimumDistance: 8)
            .onChanged { value in
                let pulled = value.translation.height
                drag = pulled > 0 ? pulled : pulled / 8
            }
            .onEnded { value in
                let closes = value.translation.height > 70 || value.predictedEndTranslation.height > 200
                withAnimation(.spring(duration: 0.35, bounce: 0.15)) {
                    drag = 0
                    if closes { isOpen = false }
                }
            }
    }
}

private struct DrawerShape: Shape {
    var inset: CGFloat
    var radius: CGFloat

    var animatableData: AnimatablePair<CGFloat, CGFloat> {
        get { AnimatablePair(inset, radius) }
        set { (inset, radius) = (newValue.first, newValue.second) }
    }

    func path(in rect: CGRect) -> Path {
        RoundedRectangle(cornerRadius: radius, style: .continuous).path(in: rect.insetBy(dx: inset, dy: 0))
    }
}

/// Keep up to three short scales open in manual order. A native menu leaves the full chip as the Yes
/// target and doesn't move the other chips under the finger when picking a different answer.
struct PingControls: View {
    let log: (Ping, Int) -> Void
    let write: () -> Void
    let create: (() -> Void)?

    @Observe private var statuses: [PingStatus]
    @State private var open: UUID?
    @AppStorage("pings.usedAnswerMenu") private var usedMenu = false

    init(day: CalendarDay, log: @escaping (Ping, Int) -> Void, write: @escaping () -> Void, create: (() -> Void)?) {
        self.log = log
        self.write = write
        self.create = create
        _statuses = Observe(PingStatus.on(day))
    }

    var body: some View {
        let direct = statuses.lazy.filter { (2...5).contains($0.ping.kind.steps.count) }.prefix(3)
        let ids = Set(direct.map(\.id))
        VStack(alignment: .leading, spacing: 4) {
            ForEach(Array(direct)) { status in
                steps(status)
            }
            FlowLayout(spacing: 8) {
                ForEach(statuses.filter { !ids.contains($0.id) }) { status in
                    let ping = status.ping
                    if ping.kind == .boolean {
                        answerMenu(status)
                    } else if open == ping.id {
                        steps(status)
                            .padding(.horizontal, 12)
                            .frame(maxWidth: .infinity)
                            .background(Theme.surfaceRaised, in: .rect(cornerRadius: 20))
                            .contentShape(.rect)
                            .onTapGesture { open = nil }
                    } else {
                        Button { open = ping.id } label: {
                            chip(ping.icon, ping.tint, ping.name, status.step.map(String.init))
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel("Log \(ping.name)")
                    }
                }
                if let create {
                    Button(action: create) { chip("plus", Theme.textSecondary, "New Ping") }.buttonStyle(.plain)
                }
                Button(action: write) { chip("character.cursor.ibeam", Theme.textSecondary, "Text") }
                    .buttonStyle(.plain)
                    .accessibilityLabel("Write a note")
            }
            if !usedMenu, statuses.contains(where: { $0.ping.kind == .boolean && $0.ping.answers != .appetite }) {
                Text(statuses.contains { $0.ping.answers == .severity } ? "Hold a ping for No or severity" : "Hold a ping for No")
                    .font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary)
                    .frame(maxWidth: .infinity).padding(.top, 4)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .animation(.snappy(duration: 0.25), value: open)
        .feedback(self)
    }

    private func steps(_ status: PingStatus) -> some View {
        PingStepsBesideTitle(ping: status.ping, picked: nil, ringed: status.step, fill: Theme.textPrimary.opacity(0.12)) { value in
            log(status.ping, value)
            open = nil
        }
    }

    private func answerMenu(_ status: PingStatus) -> some View {
        let ping = status.ping
        let badge = status.last.map { log in
            ping.symptom != nil || log.value != 1 ? log.answer(for: ping) : String(status.count)
        }
        let label = chip(ping.icon, ping.tint, ping.name, badge)
        return Group {
            if ping.answers == .appetite {
                Menu { choices(ping) } label: { label }
            } else {
                Menu { choices(ping) } label: { label } primaryAction: { log(ping, 1) }
                    .accessibilityHint("Hold for more answers")
            }
        }
        .menuOrder(.priority)
        .buttonStyle(.plain)
        .accessibilityLabel("Log \(ping.name)")
        .accessibilityValue(badge ?? "")
    }

    @ViewBuilder private func choices(_ ping: Ping) -> some View {
        ForEach(ping.answers.labels.indices, id: \.self) { index in
            Button(ping.answers.label(index)) {
                log(ping, index)
                if ping.answers != .appetite { usedMenu = true }
            }
        }
    }

    private func chip(_ icon: String, _ tint: Color, _ name: String, _ badge: String? = nil) -> some View {
        HStack(spacing: 6) {
            Image(systemName: icon).font(.system(size: 14, weight: .semibold)).foregroundStyle(tint)
            Text(name).font(AppFont.chip).lineLimit(1)
            if let badge {
                Text(badge).font(AppFont.number(13)).foregroundStyle(Theme.textSecondary).fixedSize()
            }
        }
        .foregroundStyle(Theme.textPrimary)
        .padding(.horizontal, 14)
        .frame(height: 44)
        .background(Theme.surfaceRaised, in: .capsule)
        .contentShape(.capsule)
    }
}
