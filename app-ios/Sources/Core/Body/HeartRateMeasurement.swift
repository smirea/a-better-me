import Foundation

/// A Bluetooth Heart Rate Measurement (characteristic `2A37`), as any standard heart rate sensor sends it.
enum HeartRateMeasurement {
    /// Beats per minute, or nil when the sensor says it has no skin contact, or the value is no heart rate: a strap off
    /// the wrist keeps sending, with 0 or its contact flag cleared.
    static func bpm(_ data: Data) -> Double? {
        let bytes = [UInt8](data)
        guard let flags = bytes.first else { return nil }
        let isWide = flags & 0b1 != 0
        guard bytes.count >= (isWide ? 3 : 2) else { return nil }
        let reportsContact = flags & 0b100 != 0, hasContact = flags & 0b10 != 0
        guard !reportsContact || hasContact else { return nil }
        let value = isWide ? Int(bytes[1]) | Int(bytes[2]) << 8 : Int(bytes[1])
        return (30...220).contains(value) ? Double(value) : nil
    }
}
