import AVFoundation
import Feedback
import SwiftUI
import VisionKit

private typealias ScanPhoto = @MainActor () async -> UIImage?

/// Scan (`log-12-scan-barcode.jpg`): the camera reads a barcode with VisionKit's data scanner, and the keyboard button
/// takes a typed one (Manual Barcode). A barcode opens its food, ready to log. One nobody knows, or whose numbers can't be
/// right, opens Create Food, which says why, with what is known filled in and the package photo already being read.
struct ScanTab: View {
    let session: LoggerSession
    let open: (LoggerPick) -> Void
    @State private var typing = false
    @State private var typed = ""
    @State private var looking = false
    @State private var problem: String?
    @State private var choosing: StoreChoice?
    @State private var creating: NewFood?
    /// The scanner only reads while this tab is on screen, so a scan never pushes a second detail over the first.
    @State private var visible = false
    @State private var gate = ScanGate()
    /// `DataScannerViewController.isAvailable` stays false until camera access is granted, and nothing else asks.
    @State private var cameraWorks = false

    var body: some View {
        ZStack {
            if cameraWorks {
                // Removed under Create Food, not just stopped: `stopScanning()` isn't documented to end the camera
                // session, and a second session interrupts the first, so Create Food's Camera must hold the only one.
                if creating == nil {
                    BarcodeScanner(running: visible, paused: gate.held != nil || typing) { barcode, photo in
                        lookup(barcode, photo: photo)
                    }
                    .ignoresSafeArea(edges: .bottom)
                }
            } else {
                ContentUnavailableView {
                    Label("Camera unavailable", systemImage: "camera")
                } description: {
                    Text("Type the barcode number instead.")
                } actions: {
                    Button("Enter Barcode") { typing = true }.primaryPill().fixedSize()
                }
            }
            if looking {
                ProgressView("Looking up barcode").padding(Theme.margin).glassEffect(in: .rect(cornerRadius: Theme.cornerRadius))
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(alignment: .topTrailing) {
            RoundIconButton("Manual Barcode", systemImage: "keyboard") { typing = true }
                .padding(16)
        }
        .onAppear { visible = true }
        .onDisappear { visible = false }
        .onChange(of: idle) { if idle { gate.release(at: .now) } }
        .task {
            guard DataScannerViewController.isSupported else { return }
            if AVCaptureDevice.authorizationStatus(for: .video) == .notDetermined {
                _ = await AVCaptureDevice.requestAccess(for: .video)
            }
            cameraWorks = DataScannerViewController.isAvailable
        }
        .alert("Manual Barcode", isPresented: $typing) {
            TextField("Enter the barcode number", text: $typed).keyboardType(.numberPad)
            Button("Lookup Barcode") { lookup(typed, photo: nil) }
            Button("Cancel", role: .cancel) {}
        }
        .alert("Barcode", isPresented: .isPresent($problem)) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(problem ?? "")
        }
        .alert("Which store is it from?", isPresented: .isPresent($choosing), presenting: choosing) { choice in
            ForEach(choice.foods, id: \.helping.portion.product) { pick in
                Button("\(pick.helping.product?.store ?? "No store") · \(pick.helping.food.name)") { show(pick) }
            }
            Button("New Food") {
                looking = true
                Task {
                    await create(choice.barcode, nil, photo: choice.photo)
                    looking = false
                }
            }
            Button("Cancel", role: .cancel) {}
        } message: { _ in
            Text("Stores number their own items, so this code names a food at each of these stores.")
        }
        .sheet(item: $creating) { new in
            FoodEditor(draft: new.draft, photos: new.photos, onSave: { food in
                Task {
                    do { show(try await session.search.made(food, new.barcode)) } catch { problem = "The food was saved, but it can't be opened here." }
                }
            })
        }
        .feedback(self)
    }

    /// Nothing the scan opened is up: no lookup, question, alert, Create Food, or detail. Only then is its barcode done.
    private var idle: Bool { visible && !looking && choosing == nil && creating == nil && problem == nil }

    /// A detail covers the tab from the moment it is pushed, so the scanner stops now rather than once the push ends.
    private func show(_ pick: LoggerPick) {
        visible = false
        var pick = pick
        pick.package = pick.helping.portion.product
        open(pick)
    }

    private func lookup(_ text: String, photo: ScanPhoto?) {
        guard gate.admit(text.trimmingCharacters(in: .whitespaces), at: .now) else { return }
        looking = true
        Task {
            let outcome = await session.lookup(barcode: text)
            switch outcome {
            case let .found(pick):
                looking = false
                typed = ""
                show(pick)
            case let .stores(foods, barcode):
                looking = false
                choosing = StoreChoice(foods: foods, barcode: barcode, photo: photo)
            case let .unknown(barcode, answer):
                typed = ""
                await create(barcode, answer, photo: photo)
                looking = false
            case .invalid:
                looking = false
                problem = "A barcode has 8 to 14 digits."
            case .unreachable:
                looking = false
                problem = "The food database can't be reached. Check the connection and try again."
            }
        }
    }

    /// Create Food for a barcode without a food, reading the scanner's photo of the package straight away.
    private func create(_ barcode: ScannedBarcode, _ answer: FoodAnswer?, photo: ScanPhoto?) async {
        let image = await photo?()
        let upload = await Task.detached { image.flatMap(PhotoUpload.init) }.value
        var draft = FoodDraft()
        draft.barcode = barcode.code
        if let answer { draft = draft.reading(answer) }
        creating = NewFood(barcode: barcode, draft: draft, photos: FoodPhotoReader(
            photos: upload.map { [$0] } ?? [], barcode: barcode.productID(), reason: "\(answer?.problem ?? "No food database knows this barcode"). Photograph the nutrition label."
        ))
    }
}

/// A store item code several stores' foods share, waiting for the owner to pick the store.
private struct StoreChoice {
    let foods: [LoggerPick]
    let barcode: ScannedBarcode
    let photo: ScanPhoto?
}

private struct NewFood: Identifiable {
    let id = UUID()
    let barcode: ScannedBarcode
    let draft: FoodDraft
    let photos: FoodPhotoReader
}

/// VisionKit's `DataScannerViewController` reading retail barcodes, reporting the first one it recognizes while not
/// paused. Keep the scanner running through lookup and store selection in case Create Food needs a photo.
private struct BarcodeScanner: UIViewControllerRepresentable {
    let running: Bool
    let paused: Bool
    let found: (String, @escaping ScanPhoto) -> Void

    func makeUIViewController(context: Context) -> DataScannerViewController {
        let scanner = DataScannerViewController(
            recognizedDataTypes: [.barcode(symbologies: [.ean8, .ean13, .upce, .itf14, .code128, .gs1DataBar, .gs1DataBarExpanded, .gs1DataBarLimited])],
            qualityLevel: .balanced, isHighlightingEnabled: true
        )
        scanner.delegate = context.coordinator
        return scanner
    }

    func updateUIViewController(_ scanner: DataScannerViewController, context: Context) {
        context.coordinator.parent = self
        guard running else {
            if scanner.isScanning { scanner.stopScanning() }
            return
        }
        guard !scanner.isScanning else { return }
        do {
            try scanner.startScanning()
        } catch {
            FoodSearch.log.error("The barcode scanner did not start: \(String(describing: error))")
        }
    }

    func makeCoordinator() -> Coordinator { Coordinator(parent: self) }

    final class Coordinator: NSObject, DataScannerViewControllerDelegate {
        var parent: BarcodeScanner

        init(parent: BarcodeScanner) {
            self.parent = parent
        }

        func dataScanner(_ dataScanner: DataScannerViewController, didAdd addedItems: [RecognizedItem], allItems: [RecognizedItem]) {
            guard parent.running, !parent.paused else { return }
            for case let .barcode(barcode) in addedItems {
                if let payload = barcode.payloadStringValue {
                    parent.found(payload) { [weak dataScanner] in
                        guard let dataScanner, dataScanner.isScanning else { return nil }
                        return try? await dataScanner.capturePhoto()
                    }
                    return
                }
            }
        }
    }
}
