import CoreGraphics
import Foundation
import ImageIO
import Observation
import SwiftUI

/// The reps the phone drew for this watch, one `MotionStrip` JPEG per exercise in Application Support. The watch has
/// no Metal to draw them itself.
@MainActor @Observable
final class WatchMotion {
    static let shared = WatchMotion()

    private(set) var strips: [ExerciseID: MotionStrip]
    /// When each rep was last asked of the phone. An ask can be lost, or the phone can be locked when it comes, so a
    /// rep still missing is asked again after a while, not on every change.
    @ObservationIgnored private var asked: [ExerciseID: Date] = [:]

    /// Versioned, so reps drawn before the clear stage and full-width size are dropped and asked for again.
    private nonisolated static let directory = URL.applicationSupportDirectory.appending(path: "Motion-2")

    private init() {
        try? FileManager.default.removeItem(at: URL.applicationSupportDirectory.appending(path: "Motion"))
        let files = (try? FileManager.default.contentsOfDirectory(at: Self.directory, includingPropertiesForKeys: nil)) ?? []
        let strips = files.filter { $0.pathExtension == "json" }.compactMap { url in
            (try? Data(contentsOf: url)).flatMap { try? JSONDecoder().decode(MotionStrip.self, from: $0) }
        }
        self.strips = Dictionary(strips.map { ($0.exerciseID, $0) }, uniquingKeysWith: { _, last in last })
        // Pieces of a send that never finished.
        let day = Date.now.addingTimeInterval(-86_400)
        for file in files where file.pathExtension.hasPrefix("part") {
            let modified = (try? file.resourceValues(forKeys: [.contentModificationDateKey]))?.contentModificationDate
            if (modified ?? .distantPast) < day { try? FileManager.default.removeItem(at: file) }
        }
    }

    /// The ids among `ids` with no strip that the phone wasn't asked for in the last two minutes, which now count as asked.
    func missing(from ids: [ExerciseID]) -> [ExerciseID] {
        var seen = Set<ExerciseID>()
        let recent = Date.now.addingTimeInterval(-120)
        let missing = ids.filter { strips[$0] == nil && (asked[$0] ?? .distantPast) < recent && seen.insert($0).inserted }
        for id in missing { asked[id] = .now }
        return missing
    }

    func forgetAsks() { asked = [:] }

    /// Saves one piece of a strip, and joins them into the JPEG, with the strip beside it, once every piece is on disk.
    /// Pieces can arrive out of order or across a relaunch.
    func receive(_ strip: MotionStrip, part index: Int, of count: Int, _ data: Data) {
        Self.files.async {
            guard Self.save(strip, part: index, of: count, data) else { return }
            Task { @MainActor in WatchMotion.shared.strips[strip.exerciseID] = strip }
        }
    }

    /// One at a time, so two pieces landing together don't both join the strip.
    private nonisolated static let files = DispatchQueue(label: "com.stefan.a-better-me.motion-files", qos: .utility)

    /// True once this piece completed the strip and it is on disk.
    private nonisolated static func save(_ strip: MotionStrip, part index: Int, of count: Int, _ data: Data) -> Bool {
        let manager = FileManager.default
        let id = strip.exerciseID
        let part = { (index: Int) in directory.appending(path: "\(id).\(strip.transfer).part\(index)") }
        do {
            try manager.createDirectory(at: directory, withIntermediateDirectories: true)
            try data.write(to: part(index), options: .atomic)
            guard (0..<count).allSatisfy({ manager.fileExists(atPath: part($0).path) }) else { return false }
            var jpeg = Data()
            for index in 0..<count { jpeg.append(try Data(contentsOf: part(index))) }
            for index in 0..<count { try? manager.removeItem(at: part(index)) }
            guard let source = CGImageSourceCreateWithData(jpeg as CFData, nil), CGImageSourceCreateImageAtIndex(source, 0, nil) != nil else {
                WorkoutRecording.log.error("Rep \(id) arrived unreadable")
                return false
            }
            try jpeg.write(to: directory.appending(path: "\(id).jpg"), options: .atomic)
            try JSONEncoder().encode(strip).write(to: directory.appending(path: "\(id).json"), options: .atomic)
            return true
        } catch {
            WorkoutRecording.log.error("Saving rep \(id) failed: \(String(describing: error))")
            return false
        }
    }

    /// The strip's frames, decoded once into memory and cut apart. Runs off the main thread.
    nonisolated static func frames(of strip: MotionStrip) async -> [CGImage]? {
        let url = directory.appending(path: "\(strip.exerciseID).jpg")
        guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
              let image = CGImageSourceCreateImageAtIndex(source, 0, [kCGImageSourceShouldCacheImmediately: true] as CFDictionary)
        else { return nil }
        let height = strip.frameHeight
        guard image.height >= height * strip.frames else { return nil }
        return (0..<strip.frames).compactMap { index in
            image.cropping(to: CGRect(x: 0, y: index * height, width: strip.frameWidth, height: height)).flatMap(keyed)
        }
    }

    /// The phone draws on a clear stage, which a JPEG stores as black. Each pixel's brightest channel becomes its alpha
    /// with the colour kept as premultiplied, so over black it reads exactly as drawn and over the glow the black is gone.
    private nonisolated static func keyed(_ frame: CGImage) -> CGImage? {
        guard let context = CGContext(
            data: nil, width: frame.width, height: frame.height, bitsPerComponent: 8, bytesPerRow: frame.width * 4,
            space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
        ) else { return nil }
        context.draw(frame, in: CGRect(x: 0, y: 0, width: frame.width, height: frame.height))
        guard let pixels = context.data?.assumingMemoryBound(to: UInt8.self) else { return nil }
        for offset in stride(from: 0, to: frame.width * frame.height * 4, by: 4) {
            pixels[offset + 3] = max(pixels[offset], pixels[offset + 1], pixels[offset + 2])
        }
        return context.makeImage()
    }
}

/// An exercise's rep looping, as the phone's tiles play it, or a figure while the phone hasn't sent it. It holds still
/// in Always On, with Reduce Motion, and while scrolled or paged out of sight.
struct MotionLoop: View {
    let exerciseID: ExerciseID

    @Environment(\.isLuminanceReduced) private var isDimmed
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var isVisible = true
    @State private var loaded: (id: ExerciseID, strip: MotionStrip, frames: [CGImage])?

    private var strip: MotionStrip? { WatchMotion.shared.strips[exerciseID] }

    var body: some View {
        Group {
            if let loaded, loaded.id == exerciseID, !loaded.frames.isEmpty {
                let interval = loaded.strip.seconds / Double(loaded.frames.count)
                TimelineView(.animation(minimumInterval: interval, paused: isDimmed || reduceMotion || !isVisible)) { context in
                    let index = Int(context.date.timeIntervalSinceReferenceDate / interval) % loaded.frames.count
                    Image(decorative: loaded.frames[index], scale: 2)
                        .resizable()
                        .scaledToFit()
                }
            } else {
                Image(systemName: "figure.strengthtraining.traditional")
                    .font(.system(size: 34))
                    .foregroundStyle(Theme.lavender.opacity(0.7))
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
        .accessibilityHidden(true)
        .onScrollVisibilityChange(threshold: 0.2) { isVisible = $0 }
        .onAppear { isVisible = true }
        .onDisappear { isVisible = false }
        .task(id: strip) {
            guard let strip else { return loaded = nil }
            guard let frames = await WatchMotion.frames(of: strip), !Task.isCancelled else { return }
            loaded = (exerciseID, strip, frames)
        }
    }
}
