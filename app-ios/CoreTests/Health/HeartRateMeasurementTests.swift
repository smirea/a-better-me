@testable import Core
import Foundation
import Testing

struct HeartRateMeasurementTests {
    @Test("A Bluetooth heart rate is read in both widths, and never from a sensor off the skin", arguments: [
        ([0x00, 72], 72), ([0x10, 72, 0x34, 0x03], 72), ([0x01, 0x90, 0x00], 144), ([0x06, 95], 95),
        ([0x04, 95], nil), ([0x00, 0], nil), ([0x00, 255], nil), ([0x01, 72], nil), ([], nil),
    ] as [([UInt8], Double?)])
    func bpm(bytes: [UInt8], expected: Double?) {
        #expect(HeartRateMeasurement.bpm(Data(bytes)) == expected)
    }
}
