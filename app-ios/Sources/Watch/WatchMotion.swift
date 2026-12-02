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
    /// Asked of the phone this launch, so an ask isn't repeated on every change.
    @ObservationIgnored private var asked: Set<ExerciseID> = []

    private nonisolated static let directory = URL.applicationSupportDirectory.appending(path: "Motion")

    private init() {
        let files = (try? FileManager.default.contentsOfDirectory(at: Self.directory, includingPropertiesForKeys: nil)) ?? []
        let strips = files.filter { $0.pathExtension == "json" }.compactMap { url in
            (try? Data(contentsOf: url)).flatMap { try? JSONDecoder().decode(MotionStrip.self, from: $0) }
        }
        self.strips = Dictionary(strips.map { ($0.exerciseID, $0) }, uniquingKeysWith: { _, last in last })
    }

    /// The ids among `ids` with no strip that the phone hasn't been asked for yet this launch, which now count as asked.
    func missing(from ids: [ExerciseID]) -> [ExerciseID] {
        var seen = Set<ExerciseID>()
        let missing = ids.filter { strips[$0] == nil && !asked.contains($0) && seen.insert($0).inserted }
        asked.formUnion(missing)
        return missing
    }

    /// Saves one piece of a strip, and joins them into the JPEG, with the strip beside it, once every piece is on disk.
    /// Pieces can arrive out of order or across a relaunch.
    func receive(_ strip: MotionStrip, part index: Int, of count: Int, _ data: Data) {
        let manager = FileManager.default
        let id = strip.exerciseID
        let part = { (index: Int) in Self.directory.appending(path: "\(id).part\(index)") }
        do {
            try manager.createDirectory(at: Self.directory, withIntermediateDirectories: true)
            try data.write(to: part(index), options: .atomic)
            guard (0..<count).allSatisfy({ manager.fileExists(atPath: part($0).path) }) else { return }
            var jpeg = Data()
            for index in 0..<count { jpeg.append(try Data(contentsOf: part(index))) }
            try jpeg.write(to: Self.directory.appending(path: "\(id).jpg"), options: .atomic)
            try JSONEncoder().encode(strip).write(to: Self.directory.appending(path: "\(id).json"), options: .atomic)
            for index in 0..<count { try? manager.removeItem(at: part(index)) }
            strips[id] = strip
        } catch {
            WorkoutRecording.log.error("Saving rep \(id) failed: \(String(describing: error))")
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
            image.cropping(to: CGRect(x: 0, y: index * height, width: strip.frameWidth, height: height))
        }
    }
}

/// An exercise's rep looping, as the phone's tiles play it, or a figure while the phone hasn't sent it. It holds still
/// in Always On.
struct MotionLoop: View {
    let exerciseID: ExerciseID

    @Environment(\.isLuminanceReduced) private var isDimmed
    @State private var loaded: (id: ExerciseID, strip: MotionStrip, frames: [CGImage])?

    private var strip: MotionStrip? { WatchMotion.shared.strips[exerciseID] }

    var body: some View {
        Group {
            if let loaded, loaded.id == exerciseID, !loaded.frames.isEmpty {
                let interval = loaded.strip.seconds / Double(loaded.frames.count)
                TimelineView(.animation(minimumInterval: interval, paused: isDimmed)) { context in
                    let index = Int(context.date.timeIntervalSinceReferenceDate / interval) % loaded.frames.count
                    Image(decorative: loaded.frames[index], scale: 2)
                        .resizable()
                        .scaledToFit()
                        .clipShape(.rect(cornerRadius: 12))
                }
            } else {
                Image(systemName: "figure.strengthtraining.traditional")
                    .font(.system(size: 34))
                    .foregroundStyle(Theme.lavender.opacity(0.7))
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
            }
        }
        .accessibilityHidden(true)
        .task(id: strip) {
            guard let strip else { return loaded = nil }
            guard let frames = await WatchMotion.frames(of: strip), !Task.isCancelled else { return }
            loaded = (exerciseID, strip, frames)
        }
    }
}
