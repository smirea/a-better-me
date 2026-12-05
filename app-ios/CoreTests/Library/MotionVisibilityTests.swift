import Testing
@testable import Core

@Suite("MotionVisibility")
struct MotionVisibilityTests {
    @Test("Inline searchable presentation without obscuring background or results controller does not cover players")
    func inlineSearchDoesNotCoverPlayers() {
        let search = MotionPresentedLayer(isSearchController: true, obscuresBackground: false, showsSearchResults: false)
        #expect(!MotionPresentation.isCovered(ancestorChains: [[search], [search], []]))
    }

    @Test("Sheet presented on an enclosing controller still covers players while inline search is active")
    func sheetOnAncestorCoversPlayersDuringActiveSearch() {
        let search = MotionPresentedLayer(isSearchController: true, obscuresBackground: false, showsSearchResults: false)
        let detailSheet = MotionPresentedLayer()
        #expect(MotionPresentation.isCovered(ancestorChains: [[search], [search], [detailSheet]]))
    }

    @Test("Obscuring search controller or separate search results controller covers players underneath")
    func obscuringOrResultsSearchControllerCoversPlayers() {
        let obscuring = MotionPresentedLayer(isSearchController: true, obscuresBackground: true, showsSearchResults: false)
        let withResults = MotionPresentedLayer(isSearchController: true, obscuresBackground: false, showsSearchResults: true)
        #expect(MotionPresentation.isCovered(ancestorChains: [[obscuring]]))
        #expect(MotionPresentation.isCovered(ancestorChains: [[withResults]]))
    }

    @Test("A dismissing modal stops covering players underneath so they resume cleanly")
    func dismissingModalDoesNotCoverPlayers() {
        let dismissing = MotionPresentedLayer(isBeingDismissed: true)
        #expect(!MotionPresentation.isCovered(ancestorChains: [[dismissing]]))
    }

    @Test("Off-screen or prefetched players never activate, near-viewport pauses, and far or hidden cells unload")
    func demandControlsLazyLoadingAndOffscreenUnload() {
        #expect(
            MotionPlayerDemand.evaluate(
                inWindow: false, isHiddenInHierarchy: false, isCoveredByModal: false,
                hasDrawableSize: false, intersectsViewport: false, intersectsRetentionZone: false
            ) == .unload
        )
        #expect(
            MotionPlayerDemand.evaluate(
                inWindow: true, isHiddenInHierarchy: true, isCoveredByModal: false,
                hasDrawableSize: true, intersectsViewport: true, intersectsRetentionZone: true
            ) == .unload
        )
        #expect(
            MotionPlayerDemand.evaluate(
                inWindow: true, isHiddenInHierarchy: false, isCoveredByModal: false,
                hasDrawableSize: true, intersectsViewport: false, intersectsRetentionZone: true
            ) == .pause
        )
        #expect(
            MotionPlayerDemand.evaluate(
                inWindow: true, isHiddenInHierarchy: false, isCoveredByModal: false,
                hasDrawableSize: true, intersectsViewport: false, intersectsRetentionZone: false
            ) == .unload
        )
        #expect(
            MotionPlayerDemand.evaluate(
                inWindow: true, isHiddenInHierarchy: false, isCoveredByModal: true,
                hasDrawableSize: true, intersectsViewport: true, intersectsRetentionZone: true
            ) == .pause
        )
        #expect(
            MotionPlayerDemand.evaluate(
                inWindow: true, isHiddenInHierarchy: false, isCoveredByModal: false,
                hasDrawableSize: true, intersectsViewport: true, intersectsRetentionZone: true
            ) == .active
        )
    }
}
