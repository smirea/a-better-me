import CoreBluetooth
import os
import WidgetKit

/// Reads the WHOOP strap's battery over Bluetooth whenever the app opens. WHOOP's servers don't carry it, and a widget
/// can't use Bluetooth, so the reading goes to the app group for the widgets.
///
/// The WHOOP app keeps the strap connected and paired with this iPhone, and iOS lets a second app join that connection
/// and read the standard battery level. A WHOOP 4.0 answers 100 there whatever its charge, so only the 5.0 and MG,
/// which share the service below, are read.
@MainActor
@Observable
final class StrapBattery: NSObject {
    static let shared = StrapBattery()

    private static let log = Logger(subsystem: "com.stefan.a-better-me", category: "strap-battery")
    private static let strap = CBUUID(string: "FD4B0001-CCE1-4033-93CE-002D5875F58A")
    private static let batteryService = CBUUID(string: "180F")
    private static let batteryLevel = CBUUID(string: "2A19")

    private(set) var reading = WhoopBattery.current()

    @ObservationIgnored private var central: CBCentralManager?
    @ObservationIgnored private var peripheral: CBPeripheral?
    @ObservationIgnored private var answered: [CheckedContinuation<Void, Never>] = []

    /// Asks for Bluetooth on the first launch and returns once it is answered; the first read follows on its own.
    func requestAccess() async {
        guard central == nil else { return }
        await withCheckedContinuation { continuation in
            answered.append(continuation)
            central = CBCentralManager(delegate: self, queue: .main, options: [CBCentralManagerOptionShowPowerAlertKey: false])
        }
    }

    func refresh() {
        #if DEBUG && targetEnvironment(simulator)
        // A simulator has no Bluetooth, so it stands in a strap for the header and the widgets.
        finish(80)
        #else
        reading = WhoopBattery.current()
        guard let central, central.state == .poweredOn else { return }
        guard let found = central.retrieveConnectedPeripherals(withServices: [Self.strap]).first else {
            Self.log.info("No WHOOP strap is connected to this iPhone")
            return
        }
        peripheral = found
        found.delegate = self
        central.connect(found)
        #endif
    }

    private func finish(_ percent: Int?) {
        if let peripheral { central?.cancelPeripheralConnection(peripheral) }
        peripheral = nil
        guard let percent, (0...100).contains(percent) else { return }
        let fresh = WhoopBattery(percent: percent, readAt: .now)
        let changed = fresh.percent != reading?.percent
        reading = fresh
        do {
            try fresh.save()
            if changed { WidgetKind.whoop.forEach(WidgetCenter.shared.reloadTimelines) }
        } catch {
            Self.log.error("Saving the strap's battery failed: \(String(describing: error))")
        }
    }
}

// The manager runs on the main queue, so each callback is already on the main actor.
extension StrapBattery: @preconcurrency CBCentralManagerDelegate, @preconcurrency CBPeripheralDelegate {
    func centralManagerDidUpdateState(_ central: CBCentralManager) {
        answered.forEach { $0.resume() }
        answered = []
        refresh()
    }

    func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) {
        peripheral.discoverServices([Self.batteryService])
    }

    func centralManager(_ central: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: (any Error)?) {
        Self.log.warning("Connecting to the strap failed: \(String(describing: error))")
        finish(nil)
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: (any Error)?) {
        guard let service = peripheral.services?.first(where: { $0.uuid == Self.batteryService }) else { return finish(nil) }
        peripheral.discoverCharacteristics([Self.batteryLevel], for: service)
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: (any Error)?) {
        guard let level = service.characteristics?.first(where: { $0.uuid == Self.batteryLevel }) else { return finish(nil) }
        peripheral.readValue(for: level)
    }

    func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: (any Error)?) {
        if let error {
            Self.log.warning("Reading the strap's battery failed: \(String(describing: error))")
            return finish(nil)
        }
        finish(characteristic.value?.first.map(Int.init))
    }
}
