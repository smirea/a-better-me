import SwiftUI

/// A tap on the tab bar item of the tab already shown, as iOS apps answer it: a tab with screens pushed pops back to
/// its root, and a tab at its root scrolls its content to the top. `RootView` counts the taps per tab, the tab decides
/// between the two (`onTabReselect`), and its root scroll view does the scroll (`scrollsToTopOnTabReselect`).
struct ScrollToTopRequest: Equatable {
    var count = 0
    /// The shown day of a day-paged tab, so only that day's page scrolls and the days beside it keep their place.
    var day: CalendarDay?
}

extension EnvironmentValues {
    /// How many times this tab's bar item was tapped while the tab showed.
    @Entry var tabReselections = 0
    @Entry var scrollToTopRequest = ScrollToTopRequest()
}

extension View {
    /// Pops to the root when the tab's item is tapped again with screens pushed, and otherwise asks the root's scroll
    /// view to scroll to the top. Applied around the tab's `NavigationStack`.
    func onTabReselect(atRoot: Bool, day: CalendarDay? = nil, popToRoot: @escaping () -> Void) -> some View {
        modifier(TabReselectHandler(atRoot: atRoot, day: day, popToRoot: popToRoot))
    }

    /// Scrolls this scroll view to its top when its tab's item is tapped at the tab's root. A day pager's page passes its
    /// day, so only the shown day's page moves.
    func scrollsToTopOnTabReselect(day: CalendarDay? = nil) -> some View {
        modifier(ScrollToTopOnReselect(day: day))
    }
}

private struct TabReselectHandler: ViewModifier {
    let atRoot: Bool
    let day: CalendarDay?
    let popToRoot: () -> Void

    @Environment(\.tabReselections) private var reselections
    @State private var request = ScrollToTopRequest()

    func body(content: Content) -> some View {
        content
            .environment(\.scrollToTopRequest, request)
            .onChange(of: reselections) {
                if atRoot {
                    request = ScrollToTopRequest(count: request.count + 1, day: day)
                } else {
                    popToRoot()
                }
            }
    }
}

private struct ScrollToTopOnReselect: ViewModifier {
    let day: CalendarDay?

    @Environment(\.scrollToTopRequest) private var request
    @State private var position = ScrollPosition()

    func body(content: Content) -> some View {
        content
            .scrollPosition($position)
            .onChange(of: request) { _, request in
                guard request.day == nil || request.day == day else { return }
                withAnimation(.snappy) { position.scrollTo(edge: .top) }
            }
    }
}
