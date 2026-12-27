import CoreBluetooth
import os
import WidgetKit

/// What the WHOOP strap says over Bluetooth: its battery whenever the app opens, which WHOOP's servers don't carry and
/// a widget can't read, so it goes to the app group; and its heart rate for as long as a workout is in progress.
///
/// The WHOOP app keeps the strap connected and paired with this iPhone, and iOS lets a second app join that connection
/// and use the standard Bluetooth services. This only reads: it never pairs and never sends the strap a command.
@MainActor
@Observable
final class WhoopStrap: NSObject {
    static let shared = WhoopStrap()

    private static let log = Logger(subsystem: "com.stefan.a-better-me", category: "whoop-strap")
    /// WHOOP's own services, which tell its straps from other sensors: the 5.0 and MG share one, the 4.0 has another.
    private static let whoop5 = CBUUID(string: "FD4B0001-CCE1-4033-93CE-002D5875F58A")
    private static let whoop4 = CBUUID(string: "61080001-8D6D-82B8-614A-1C8CB0F8DCC6")
    private static let batteryService = CBUUID(string: "180F")
    private static let batteryLevel = CBUUID(string: "2A19")
    private static let heartRateService = CBUUID(string: "180D")
    private static let heartRateMeasurement = CBUUID(string: "2A37")

    private(set) var battery = WhoopBattery.current()
    let heartRate = LiveHeartRate.whoop()

    @ObservationIgnored private var isStreaming = false
    @ObservationIgnored private var central: CBCentralManager?
    @ObservationIgnored private var peripheral: CBPeripheral?
    @ObservationIgnored private var answered: [CheckedContinuation<Void, Never>] = []

    /// Asks for Bluetooth on the first launch and returns once it is answered; the first read follows on its own.
    func requestAccess() async {
        guard central == nil else { return }
        await withCheckedContinuation { continuation in
            answered.append(continuation)
            startCentral()
        }
    }

    private func startCentral() {
        central = CBCentralManager(delegate: self, queue: .main, options: [CBCentralManagerOptionShowPowerAlertKey: false])
    }

    /// Streams the heart rate while a workout is in progress, with or without Health recording it.
    func followWorkouts() {
        let isWorkingOut = withObservationTracking { LiveWorkoutController.shared.status != nil } onChange: {
            Task { @MainActor in WhoopStrap.shared.followWorkouts() }
        }
        streamHeartRate(isWorkingOut)
    }

    /// A workout started on the watch can launch this app in the background, where nothing has asked for Bluetooth yet.
    private func streamHeartRate(_ streams: Bool) {
        guard streams != isStreaming else { return }
        isStreaming = streams
        #if DEBUG && targetEnvironment(simulator)
        standIn?.cancel()
        standIn = streams ? Task { await standInHeartRate() } : nil
        #endif
        if !streams {
            heartRate.clear()
            release()
        } else if central == nil, CBCentralManager.authorization == .allowedAlways {
            startCentral()
        } else {
            refresh()
        }
    }

    #if DEBUG && targetEnvironment(simulator)
    @ObservationIgnored private var standIn: Task<Void, Never>?

    private func standInHeartRate() async {
        while !Task.isCancelled {
            receive(heartRate: Double(Int.random(in: 112...118)))
            try? await Task.sleep(for: .seconds(1))
        }
    }
    #endif

    private func receive(heartRate bpm: Double) {
        heartRate.receive(bpm)
        WatchBridge.shared.sendHeartRate(bpm)
    }

    func refresh() {
        #if DEBUG && targetEnvironment(simulator)
        // A simulator has no Bluetooth, so it stands in a strap for the header and the widgets.
        finish(80)
        #else
        battery = WhoopBattery.current()
        guard let central, central.state == .poweredOn else { return }
        guard let found = central.retrieveConnectedPeripherals(withServices: [Self.whoop5, Self.whoop4]).first else {
            Self.log.info("No WHOOP strap is connected to this iPhone")
            // Mid-workout, iOS says when the WHOOP app has the strap back.
            if isStreaming { central.registerForConnectionEvents(options: [.serviceUUIDs: [Self.whoop5, Self.whoop4]]) }
            return
        }
        peripheral = found
        found.delegate = self
        if found.state == .connected { discover(found) } else { central.connect(found) }
        #endif
    }

    private func discover(_ peripheral: CBPeripheral) {
        peripheral.discoverServices([Self.whoop5, Self.batteryService] + (isStreaming ? [Self.heartRateService] : []))
    }

    private func release() {
        if let peripheral { central?.cancelPeripheralConnection(peripheral) }
        peripheral = nil
    }

    private func fail(_ step: String, _ error: (any Error)? = nil) {
        Self.log.warning("WHOOP strap: \(step, privacy: .public)\(error.map { ": \($0)" } ?? "", privacy: .public)")
        if !isStreaming { release() }
    }

    private func finish(_ percent: Int) {
        if !isStreaming { release() }
        let fresh = WhoopBattery(percent: percent, readAt: .now)
        let changed = fresh.percent != battery?.percent
        battery = fresh
        do {
            try fresh.save()
            if changed { WidgetKind.whoop.forEach(WidgetCenter.shared.reloadTimelines) }
        } catch {
            Self.log.error("Saving the strap's battery failed: \(String(describing: error))")
        }
    }
}

// The manager runs on the main queue, so each callback is already on the main actor.
extension WhoopStrap: @preconcurrency CBCentralManagerDelegate, @preconcurrency CBPeripheralDelegate {
    func centralManagerDidUpdateState(_ central: CBCentralManager) {
        answered.forEach { $0.resume() }
        answered = []
        refresh()
    }

    func centralManager(_ central: CBCentralManager, connectionEventDidOccur event: CBConnectionEvent, for peripheral: CBPeripheral) {
        if event == .peerConnected, isStreaming, self.peripheral == nil { refresh() }
    }

    func centralManager(_ central: CBCentralManager, didConnect peripheral: CBPeripheral) {
        discover(peripheral)
    }

    /// Out of range or off mid-workout: a connection request waits, in the background too, until the strap is back.
    func centralManager(_ central: CBCentralManager, didDisconnectPeripheral peripheral: CBPeripheral, error: (any Error)?) {
        guard isStreaming, peripheral === self.peripheral else { return }
        Self.log.info("The strap disconnected mid-workout: \(String(describing: error), privacy: .public)")
        central.connect(peripheral)
    }

    func centralManager(_ central: CBCentralManager, didFailToConnect peripheral: CBPeripheral, error: (any Error)?) {
        fail("connecting failed", error)
        guard isStreaming else { return }
        // Nothing is pending anymore, so ask again rather than lose the strap for the rest of the workout.
        self.peripheral = nil
        Task {
            try? await Task.sleep(for: .seconds(5))
            if isStreaming, self.peripheral == nil { refresh() }
        }
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverServices error: (any Error)?) {
        let services = peripheral.services ?? []
        // A 4.0 answers 100 as its battery whatever its charge, so only a 5.0 or MG is asked.
        let readsBattery = services.contains { $0.uuid == Self.whoop5 }
        let wanted = services.filter { ($0.uuid == Self.batteryService && readsBattery) || ($0.uuid == Self.heartRateService && isStreaming) }
        guard !wanted.isEmpty else { return fail("nothing to read, services \(services.map(\.uuid))", error) }
        for service in wanted {
            peripheral.discoverCharacteristics([Self.batteryLevel, Self.heartRateMeasurement], for: service)
        }
    }

    func peripheral(_ peripheral: CBPeripheral, didDiscoverCharacteristicsFor service: CBService, error: (any Error)?) {
        if let error { return fail("discovering \(service.uuid) failed", error) }
        for characteristic in service.characteristics ?? [] {
            switch characteristic.uuid {
            case Self.batteryLevel: peripheral.readValue(for: characteristic)
            case Self.heartRateMeasurement where isStreaming: peripheral.setNotifyValue(true, for: characteristic)
            default: break
            }
        }
    }

    func peripheral(_ peripheral: CBPeripheral, didUpdateNotificationStateFor characteristic: CBCharacteristic, error: (any Error)?) {
        if let error { return fail("following the heart rate failed", error) }
        Self.log.info("Following the strap's heart rate: \(characteristic.isNotifying, privacy: .public)")
    }

    func peripheral(_ peripheral: CBPeripheral, didUpdateValueFor characteristic: CBCharacteristic, error: (any Error)?) {
        if let error { return fail("reading \(characteristic.uuid) failed", error) }
        guard let value = characteristic.value else { return }
        if characteristic.uuid == Self.heartRateMeasurement {
            // Without a readable value, such as off the wrist, the last one expires.
            if isStreaming, let bpm = HeartRateMeasurement.bpm(value) { receive(heartRate: bpm) }
        } else {
            guard let percent = value.first.map(Int.init), percent <= 100 else { return fail("unreadable battery level") }
            finish(percent)
        }
    }
}
