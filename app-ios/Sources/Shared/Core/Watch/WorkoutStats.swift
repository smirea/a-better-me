import Foundation

/// A recording workout's live readings, which the watch sends the phone.
struct WorkoutStats: Codable, Equatable, Sendable {
    var heartRate: Double?
    /// When the sensor measured it. Health repeats the last heart rate with every energy update.
    var heartRateAt: Date?
    var averageHeartRate: Double?
    var maxHeartRate: Double?
    var activeEnergyKcal: Double?
    var basalEnergyKcal: Double?
}
