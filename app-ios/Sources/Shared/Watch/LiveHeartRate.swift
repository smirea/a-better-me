import Foundation
import Observation

/// One sensor's heart rate while it keeps coming: nil again `lifetime` after the last reading, so a strap out of range
/// or a watch that died stops showing instead of freezing on its last number.
@MainActor @Observable
final class LiveHeartRate {
    private(set) var bpm: Double?
    @ObservationIgnored private let lifetime: TimeInterval
    @ObservationIgnored private var expiry: Task<Void, Never>?

    init(lifetime: TimeInterval) { self.lifetime = lifetime }

    func receive(_ bpm: Double, measuredAt: Date = .now) {
        let remaining = measuredAt.timeIntervalSinceNow + lifetime
        guard remaining > 0 else { return clear() }
        if self.bpm != bpm { self.bpm = bpm }
        expiry?.cancel()
        expiry = Task { [weak self] in
            try? await Task.sleep(for: .seconds(remaining))
            guard !Task.isCancelled else { return }
            self?.bpm = nil
        }
    }

    func clear() {
        expiry?.cancel()
        bpm = nil
    }

    /// WHOOP sends about one reading a second, which the phone passes to the watch every few seconds.
    static func whoop() -> LiveHeartRate { LiveHeartRate(lifetime: 10) }

    /// The recording device's own sensor, which measures every few seconds.
    static func recorded() -> LiveHeartRate { LiveHeartRate(lifetime: 30) }

    func receive(_ stats: WorkoutStats) {
        if let bpm = stats.heartRate { receive(bpm, measuredAt: stats.heartRateAt ?? .now) }
    }
}
