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
    private nonisolated static let directory = URL.cachesDirectory.appending(path: "WatchMotion")

    static let frames = 24
    /// Twice the 120 × 80 pt the rest screen gives it on a 45 mm watch.
    static let pixelSize = (width: 240, height: 160)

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
            guard let (url, strip) = await Self.draw(id), let jpeg = try? Data(contentsOf: url) else { return }
            let parts = stride(from: 0, to: jpeg.count, by: MotionStrip.partBytes).map { jpeg[$0..<min($0 + MotionStrip.partBytes, jpeg.count)] }
            for (index, part) in parts.enumerated() {
                WatchBridge.shared.deliver(.motionPart(strip, index: index, count: parts.count, Data(part)))
            }
        }
    }

    /// The rep as the app's tiles show it, at the owner's stage, skin, and tint, from the inline camera. Nil when the rep
    /// isn't on disk or the GPU refused.
    private static func draw(_ id: ExerciseID) async -> (URL, MotionStrip)? {
        guard let player = await MotionLibrary.shared.player(for: id) else { return nil }
        let settings = MotionSettings.shared
        let scene = player.scene
        let (width, height) = pixelSize
        let camera = MotionCamera(view: nil, scene: scene)
        let base = MotionFrame(
            position: 0, eye: camera.eye(scene: scene, aspect: Float(width) / Float(height)), target: camera.target,
            width: width, height: height, stage: settings.stage, skin: settings.skin, tint: settings.tint, underside: camera.underside
        )
        let count = min(frames, scene.frames)
        let strip = MotionStrip(exerciseID: id, frames: count, seconds: Double(scene.frames) / scene.fps, frameWidth: width, frameHeight: height)
        let url = directory.appending(path: "\(id).jpg")
        let ok = await withCheckedContinuation { continuation in
            player.engine.queue.async {
                continuation.resume(returning: Self.write(strip, url: url) { index in
                    var frame = base
                    frame.position = Double(index) * Double(scene.frames) / Double(count)
                    return player.engine.still(frame, scene: scene, buffers: player.buffers)
                })
            }
        }
        if !ok { log.error("Drawing rep \(id, privacy: .public) for the watch failed") }
        return ok ? (url, strip) : nil
    }

    private nonisolated static func write(_ strip: MotionStrip, url: URL, still: (Int) -> CGImage?) -> Bool {
        let (width, height) = (strip.frameWidth, strip.frameHeight)
        guard let context = CGContext(
            data: nil, width: width, height: height * strip.frames, bitsPerComponent: 8, bytesPerRow: 0,
            space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue
        ) else { return false }
        for index in 0..<strip.frames {
            guard let image = still(index) else { return false }
            // Core Graphics counts from the bottom, and the strip reads top to bottom.
            context.draw(image, in: CGRect(x: 0, y: (strip.frames - 1 - index) * height, width: width, height: height))
        }
        guard let image = context.makeImage() else { return false }
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        guard let destination = CGImageDestinationCreateWithURL(url as CFURL, UTType.jpeg.identifier as CFString, 1, nil) else { return false }
        CGImageDestinationAddImage(destination, image, [kCGImageDestinationLossyCompressionQuality: 0.75] as CFDictionary)
        return CGImageDestinationFinalize(destination)
    }
}
