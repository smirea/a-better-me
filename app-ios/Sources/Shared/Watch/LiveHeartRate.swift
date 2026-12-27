import Foundation
import Observation

/// One sensor's heart rate while it keeps coming: nil again `lifetime` after the last reading, so a strap out of range
/// or a watch that died stops showing instead of freezing on its last number.
@MainActor @Observable
final class LiveHeartRate {
    private(set) var bpm: Double?
    @ObservationIgnored private let lifetime: Duration
    @ObservationIgnored private var expiry: Task<Void, Never>?

    init(lifetime: Duration) { self.lifetime = lifetime }

    func receive(_ bpm: Double) {
        if self.bpm != bpm { self.bpm = bpm }
        expiry?.cancel()
        expiry = Task { [weak self, lifetime] in
            try? await Task.sleep(for: lifetime)
            guard !Task.isCancelled else { return }
            self?.bpm = nil
        }
    }

    func clear() {
        expiry?.cancel()
        bpm = nil
    }

    /// WHOOP sends about one reading a second, which the phone passes to the watch every few seconds.
    static func whoop() -> LiveHeartRate { LiveHeartRate(lifetime: .seconds(10)) }
}
