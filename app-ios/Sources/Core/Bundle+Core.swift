import Foundation

extension Bundle {
    /// Where `Sources/CoreResources` lands: the app's bundle, which Xcode copies them into, or the package's under `swift test`.
    static var core: Bundle {
        #if SWIFT_PACKAGE
        .module
        #else
        .main
        #endif
    }

    func decodedJSON<T: Decodable>(_ name: String) -> T {
        guard let url = url(forResource: name, withExtension: "json") else {
            fatalError("Missing \(name).json in the app bundle.")
        }
        do {
            return try JSONDecoder().decode(T.self, from: Data(contentsOf: url))
        } catch {
            fatalError("\(name).json does not match \(T.self): \(error)")
        }
    }
}
