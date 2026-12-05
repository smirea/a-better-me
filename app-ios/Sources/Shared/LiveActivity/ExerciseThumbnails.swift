import Foundation

/// Exercise pictures the app copies into the app group, since the widget extension can't read the app's bundle and
/// ActivityKit's 4 KB content state can't carry an image. The rep's first frame from `ExerciseStills`, on a clear
/// background, once the app has drawn it; the catalog photo until then, since drawing needs the app in the foreground.
enum ExerciseThumbnails {
    static let pixelSize = 120

    /// The drawn rep, a PNG with alpha.
    static func repURL(for catalogID: String) -> URL? {
        AppGroup.url("Thumbnails/\(catalogID).png")
    }

    static func photoURL(for catalogID: String) -> URL? {
        AppGroup.url("Thumbnails/\(catalogID).jpg")
    }

    /// The best picture on disk, and whether it is the drawn rep.
    static func existing(for catalogID: String) -> (url: URL, isRep: Bool)? {
        if let url = repURL(for: catalogID), FileManager.default.fileExists(atPath: url.path) { return (url, true) }
        if let url = photoURL(for: catalogID), FileManager.default.fileExists(atPath: url.path) { return (url, false) }
        return nil
    }
}
