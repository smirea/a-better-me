import Foundation

/// Create Place and Edit Place's fields as typed, so the form binds plain text and the checks are pure.
struct PlaceDraft: Codable, Equatable, Sendable {
    enum Field: Hashable, Sendable {
        case name, mapsURL, url, notes
    }

    struct Valid: Equatable, Sendable {
        var name: String
        var kind: PlaceKind?
        var icon: String?
        var image: String?
        var mapsURL: String?
        var url: String?
        var notes: String
    }

    var name = ""
    var kind: PlaceKind?
    var icon: String?
    var image: String?
    var mapsURL = ""
    var url = ""
    var notes = ""

    init(name: String = "") {
        self.name = name
    }

    init(_ place: Place) {
        name = place.name
        kind = place.kind
        icon = place.icon
        image = place.image
        mapsURL = place.mapsURL ?? ""
        url = place.url ?? ""
        notes = place.notes
    }

    var issues: [Field: String] { validate().issues }
    var valid: Valid? { validate().valid }

    private func validate() -> (valid: Valid?, issues: [Field: String]) {
        var issues: [Field: String] = [:]
        let name = name.trimmingCharacters(in: .whitespacesAndNewlines)
        if name.isEmpty { issues[.name] = "Name is required" }
        let maps = Self.link(mapsURL)
        if maps == nil { issues[.mapsURL] = "Field must be a valid URL" }
        let url = Self.link(url)
        if url == nil { issues[.url] = "Field must be a valid URL" }
        guard issues.isEmpty, let maps, let url else { return (nil, issues) }
        let notes = notes.trimmingCharacters(in: .whitespacesAndNewlines)
        return (Valid(name: name, kind: kind, icon: icon, image: image, mapsURL: maps, url: url, notes: notes), [:])
    }

    /// Blank is `.some(nil)`. A link without a scheme gets https, as a pasted "maps.app.goo.gl/abc" should work.
    static func link(_ text: String, trimming: CharacterSet = .whitespacesAndNewlines) -> String?? {
        let trimmed = text.trimmingCharacters(in: trimming)
        if trimmed.isEmpty { return .some(nil) }
        let full = trimmed.contains("://") ? trimmed : "https://\(trimmed)"
        guard let url = URL(string: full), let scheme = url.scheme, ["http", "https"].contains(scheme), (url.port ?? 0) <= UInt16.max,
              let host = url.host(percentEncoded: false), host.contains("."), isAddress(host) else { return nil }
        return .some(full)
    }

    /// `URL` takes some hosts nothing can open and the server's `z.url()` refuses: one with a space or a slash escaped into
    /// it, and one that ends in a number without being an IP address, such as "menu.2024".
    private static func isAddress(_ host: String) -> Bool {
        guard host.rangeOfCharacter(from: CharacterSet(charactersIn: " %/:?#@<>[]\\^|")) == nil else { return false }
        let labels = host.split(separator: ".")
        return labels.last.flatMap { Int($0) } == nil || labels.count == 4 && labels.allSatisfy { UInt8($0) != nil }
    }
}

extension PlaceDraft.Valid {
    func write(into place: inout Place) {
        place.name = name
        place.kind = kind
        place.icon = icon
        place.image = image
        place.mapsURL = mapsURL
        place.url = url
        place.notes = notes
    }

    func newPlace() -> Place {
        var place = Place(name: name)
        write(into: &place)
        return place
    }
}
