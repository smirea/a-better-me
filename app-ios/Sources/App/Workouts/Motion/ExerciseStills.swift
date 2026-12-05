import ImageIO
import UIKit
import UniformTypeIdentifiers

/// The one way an exercise becomes a picture outside a live player: its rep as the tiles play it, on the same clear
/// stage with the owner's skin and tint, from the inline camera. Every surface that can't run the Metal renderer takes
/// its picture from here: the watch's rep loop, the Live Activity's thumbnail, and the rest notification's image.
@MainActor
enum ExerciseStills {
    /// Clear, so a picture sits on whatever surface shows it. The phone's players use it too.
    nonisolated static let stage = "transparent"

    /// `count` frames evenly through one rep, each `width` × `height` px with alpha, and how long the rep takes. Nil when
    /// the rep isn't on disk, or the app isn't active, since iOS refuses GPU work from the background.
    static func frames(of id: ExerciseID, width: Int, height: Int, count: Int) async -> (frames: [CGImage], seconds: Double)? {
        guard UIApplication.shared.applicationState == .active, let player = await MotionLibrary.shared.player(for: id) else { return nil }
        let settings = MotionSettings.shared
        let scene = player.scene
        let camera = MotionCamera(view: nil, scene: scene)
        let base = MotionFrame(
            position: 0, eye: camera.eye(scene: scene, aspect: Float(width) / Float(height)), target: camera.target,
            width: width, height: height, stage: stage, skin: settings.skin, tint: settings.tint, underside: camera.underside
        )
        let count = max(1, min(count, scene.frames))
        let frames = await withCheckedContinuation { continuation in
            player.engine.queue.async {
                continuation.resume(returning: (0..<count).compactMap { index -> CGImage? in
                    var frame = base
                    frame.position = Double(index) * Double(scene.frames) / Double(count)
                    return player.engine.still(frame, scene: scene, buffers: player.buffers)
                })
            }
        }
        guard frames.count == count else { return nil }
        return (frames, Double(scene.frames) / scene.fps)
    }

    /// The rep's first frame in a `side` px square, as a PNG with alpha.
    static func thumbnail(of id: ExerciseID, side: Int) async -> Data? {
        guard let frame = await frames(of: id, width: side, height: side, count: 1)?.frames.first else { return nil }
        let data = NSMutableData()
        guard let destination = CGImageDestinationCreateWithData(data, UTType.png.identifier as CFString, 1, nil) else { return nil }
        CGImageDestinationAddImage(destination, frame, nil)
        return CGImageDestinationFinalize(destination) ? data as Data : nil
    }
}
