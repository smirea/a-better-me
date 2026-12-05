import ImageIO
import os
import UIKit
import UniformTypeIdentifiers

/// Draws the reps the watch asks for and sends each as a `MotionStrip`. The watch has no Metal, so it plays the
/// stills the phone drew. iOS refuses GPU work from the background, so requests wait until the app is active.
@MainActor
final class WatchMotionSender {
    static let shared = WatchMotionSender()

    /// Asked for and not sent yet, oldest first.
    private var wanted: [ExerciseID] = []
    private var isDrawing = false
    private var activeObserver: NSObjectProtocol?
    private static let log = Logger(subsystem: "com.stefan.a-better-me", category: "motion")

    static let frames = 24
    /// About twice the full width the set and rest screens give it under the fold on a 46 mm watch.
    static let pixelSize = (width: 360, height: 240)

    func want(_ ids: [ExerciseID]) {
        for id in ids where !wanted.contains(id) { wanted.append(id) }
        if activeObserver == nil {
            activeObserver = NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { _ in
                MainActor.assumeIsolated { WatchMotionSender.shared.drawNext() }
            }
        }
        drawNext()
    }

    private func drawNext() {
        guard !isDrawing, UIApplication.shared.applicationState == .active, !wanted.isEmpty else { return }
        let id = wanted.removeFirst()
        isDrawing = true
        Task {
            defer {
                isDrawing = false
                drawNext()
            }
            guard let (strip, jpeg) = await Self.draw(id) else { return }
            let parts = stride(from: 0, to: jpeg.count, by: MotionStrip.partBytes).map { jpeg[$0..<min($0 + MotionStrip.partBytes, jpeg.count)] }
            for (index, part) in parts.enumerated() {
                WatchBridge.shared.deliver(.motionPart(strip, index: index, count: parts.count, Data(part)))
            }
        }
    }

    /// The rep from `ExerciseStills`, stacked into one JPEG. Nil when the rep isn't on disk or the GPU refused.
    private static func draw(_ id: ExerciseID) async -> (MotionStrip, Data)? {
        let (width, height) = pixelSize
        guard let rep = await ExerciseStills.frames(of: id, width: width, height: height, count: frames) else {
            log.error("Drawing rep \(id, privacy: .public) for the watch failed")
            return nil
        }
        let strip = MotionStrip(exerciseID: id, frames: rep.frames.count, seconds: rep.seconds, frameWidth: width, frameHeight: height)
        let frames = rep.frames
        // A 360 × 5760 composite and its JPEG take long enough to stall the workout screen on the main actor.
        guard let jpeg = await Task.detached(priority: .utility, operation: { encode(strip, frames: frames) }).value else { return nil }
        return (strip, jpeg)
    }

    /// The clear stage lands on black, which the watch keys out, since a JPEG has no alpha.
    private nonisolated static func encode(_ strip: MotionStrip, frames: [CGImage]) -> Data? {
        let (width, height) = (strip.frameWidth, strip.frameHeight)
        guard let context = CGContext(
            data: nil, width: width, height: height * strip.frames, bitsPerComponent: 8, bytesPerRow: 0,
            space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue
        ) else { return nil }
        for (index, image) in frames.enumerated() {
            // Core Graphics counts from the bottom, and the strip reads top to bottom.
            context.draw(image, in: CGRect(x: 0, y: (strip.frames - 1 - index) * height, width: width, height: height))
        }
        let data = NSMutableData()
        guard let image = context.makeImage(),
              let destination = CGImageDestinationCreateWithData(data, UTType.jpeg.identifier as CFString, 1, nil) else { return nil }
        CGImageDestinationAddImage(destination, image, [kCGImageDestinationLossyCompressionQuality: 0.75] as CFDictionary)
        return CGImageDestinationFinalize(destination) ? data as Data : nil
    }
}
