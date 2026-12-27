import XCTest

/// Set by the Darwin notification the watch app posts once Health access is settled. The observer callback is a C
/// function pointer and can't capture, so the flag lives at file scope.
nonisolated(unsafe) private var healthSettled = false

/// Answers the watch's Health sheet, so a fresh watch simulator starts with Health granted (`scripts/run` runs it
/// whenever the watch app hasn't recorded settled access). Carousel draws the sheet: Review, then every type to write,
/// Next, every type to read, Continue, and all recorded data ("Full History" before watchOS 27.2), Done.
@MainActor
final class WatchPermissionsGrant: XCTestCase {
    private let app = XCUIApplication()
    private let sheet = XCUIApplication(bundleIdentifier: "com.apple.Carousel")
    private var pickedHistory = false

    func testGrantHealth() {
        healthSettled = false
        CFNotificationCenterAddObserver(CFNotificationCenterGetDarwinNotifyCenter(), nil, { _, _, _, _, _ in healthSettled = true },
            "com.stefan.a-better-me.watch-health-settled" as CFString, nil, .deliverImmediately)
        app.launchArguments = ["-grantHealth"]
        app.launch()
        let deadline = Date.now.addingTimeInterval(120)
        while !healthSettled, Date.now < deadline {
            RunLoop.current.run(until: .now.addingTimeInterval(0.5))
            answerNextStep()
        }
        XCTAssertTrue(healthSettled, "The watch app never reported Health access settled.")
    }

    /// One step per pass, each read afresh: the sheet swaps screens between taps. Every element is read through
    /// `snapshot()` and tapped at its captured frame, since a query re-resolved after Carousel swapped the element
    /// records a failure and ends the grant, as `PermissionsGrant` found on the phone.
    private func answerNextStep() {
        let id = "UIA.Health.WatchAuthSheet."
        if tapIfVisible(sheet.buttons["\(id)ReviewButton"].read()) { return }
        if let all = sheet.cells["\(id)SwitchCellALL_REQUESTED_DATA"].read(),
           all.all.first(where: { $0.elementType == .switch })?.value as? String == "0", tapIfVisible(all) { return }
        if let history = sheet.cells["All Recorded Data and Future Data"].read() {
            if !pickedHistory, tapIfVisible(history) {
                pickedHistory = true
                return
            }
            if pickedHistory, tapIfVisible(sheet.cells["\(id)TimeBoundedDone.Button"].read()) { return }
            sheet.swipeUp()
            return
        }
        if tapIfVisible(sheet.cells["\(id)ConfigureCell.Button"].read()) { return }
        // Next and Continue join the tree only once scrolled into view.
        if sheet.navigationBars.firstMatch.read() != nil { sheet.swipeUp() }
    }

    /// Taps an element only while its top edge is on screen, on the part that is: the sheet keeps rows scrolled out of
    /// view in its tree, and its bottom button hangs past the screen.
    private func tapIfVisible(_ element: XCUIElementSnapshot?) -> Bool {
        guard let element, let screen = try? sheet.snapshot().frame else { return false }
        let frame = element.frame
        guard frame.minY >= 0, frame.minY < screen.maxY else { return false }
        print("WatchPermissionsGrant: tap \(element.identifier) \(element.label)")
        let y = (frame.minY + min(frame.maxY, screen.maxY)) / 2
        sheet.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: frame.midX, dy: y)).tap()
        return true
    }
}

private extension XCUIElement {
    /// The element now, or nil when it is gone, without the failure a property read records.
    func read() -> XCUIElementSnapshot? {
        guard exists else { return nil }
        return try? snapshot()
    }
}

private extension XCUIElementSnapshot {
    /// This element and everything under it.
    var all: [XCUIElementSnapshot] {
        [self] + children.flatMap(\.all)
    }
}
