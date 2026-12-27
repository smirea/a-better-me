import Foundation

/// The container the app shares with the widget extension, for what the widgets draw that they can't compute.
enum AppGroup {
    static let id = "group.com.stefan.a-better-me"

    static func url(_ path: String) -> URL? {
        FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: id)?.appending(path: path)
    }
}

/// A value the app and its widgets share as a JSON file in the app group.
protocol AppGroupFile: Codable {
    static var url: URL? { get }
}

extension AppGroupFile {
    static func load() -> Self? {
        guard let url, let data = try? Data(contentsOf: url) else { return nil }
        return try? JSONDecoder().decode(Self.self, from: data)
    }

    func save() throws {
        guard let url = Self.url else { throw CocoaError(.fileNoSuchFile) }
        try FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
        try JSONEncoder().encode(self).write(to: url, options: .atomic)
    }
}

/// Widget kinds, shared so the app reloads exactly the widgets a write changes.
enum WidgetKind {
    static let currentAndRemaining = "nutrition.currentAndRemaining"
    static let nutrientFocus = "nutrition.nutrientFocus"
    static let nutrientCollection = "nutrition.nutrientCollection"
    static let nutrition = [currentAndRemaining, nutrientFocus, nutrientCollection]
    static let steps = "steps.today"
    static let stepsWeek = "steps.week"
    static let allSteps = [steps, stepsWeek]
    static let whoopRings = "whoop.rings"
    static let whoopRecoveryStrain = "whoop.recoveryStrain"
    static let whoop = [whoopRings, whoopRecoveryStrain]
    static let quickActions = "quickActions"
    static let quickActionControl = "quickActionControl"
}
