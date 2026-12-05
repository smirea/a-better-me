import Foundation

/// A presented view controller observed along an ancestor's presentation chain, reduced to what decides whether it
/// obscures a 3D rep player underneath.
struct MotionPresentedLayer: Equatable, Sendable {
    var isBeingDismissed = false
    var isSearchController = false
    var obscuresBackground = false
    var showsSearchResults = false

    /// Non-search modals (sheets, full-screen covers, alerts) cover players underneath until they begin dismissing.
    /// A `UISearchController` covers players only when it dims the background or presents its own results controller;
    /// SwiftUI's inline `.searchable` keeps the list visible beneath it.
    var coversContent: Bool {
        guard !isBeingDismissed else { return false }
        if isSearchController { return obscuresBackground || showsSearchResults }
        return true
    }
}

/// Evaluates whether any ancestor's presentation chain covers a player. Checking every ancestor in the parent chain
/// matters because a child `UINavigationController` can present a non-obscuring `UISearchController` while its
/// enclosing sheet controller simultaneously presents a covering sheet on top.
enum MotionPresentation {
    static func isCovered(ancestorChains: [[MotionPresentedLayer]]) -> Bool {
        ancestorChains.contains { chain in chain.contains(where: \.coversContent) }
    }
}

/// What a 3D rep player should do on a layout pass or display-link tick, keeping off-screen and prefetched rows free
/// of `.bin` decodes and GPU buffers while avoiding reload flicker near the viewport edge.
enum MotionPlayerDemand: Equatable, Sendable {
    /// Visible, uncovered, and sized: load if idle and draw when loaded.
    case active
    /// Temporarily paused (covered by a modal, zero-sized, or just outside the viewport within the hysteresis margin):
    /// cancel any unfinished load, but keep an already-loaded player's GPU buffers warm so resuming doesn't reload.
    case pause
    /// Detached, hidden (including `UICollectionView` reuse-pool cells), or far outside the viewport: cancel any
    /// unfinished load and release GPU buffers.
    case unload

    static func evaluate(
        inWindow: Bool,
        isHiddenInHierarchy: Bool,
        isCoveredByModal: Bool,
        hasDrawableSize: Bool,
        intersectsViewport: Bool,
        intersectsRetentionZone: Bool
    ) -> MotionPlayerDemand {
        guard inWindow, !isHiddenInHierarchy else { return .unload }
        if isCoveredByModal { return .pause }
        guard hasDrawableSize else { return .pause }
        if intersectsViewport { return .active }
        return intersectsRetentionZone ? .pause : .unload
    }
}
