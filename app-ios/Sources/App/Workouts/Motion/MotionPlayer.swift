import Metal
import Observation
import os
import QuartzCore
import SwiftUI
import UIKit
import simd

/// Where the baked reps live among the downloaded assets (`exercise-motion/scripts/export-app.ts` writes them).
@MainActor
enum MotionPaths {
    static func url(_ path: String) -> URL? { AssetStore.shared.url("ExerciseMotion/\(path)") }

    /// Whether this exercise has a rep on disk, with the lifter and the look it needs. Dictionary lookups only, and a
    /// miss re-renders its caller when the assets arrive.
    static func hasRep(_ exerciseID: ExerciseID) -> Bool {
        url("reps/\(exerciseID).bin") != nil && sharedURLs != nil
    }

    static var sharedURLs: MotionShared.URLs? {
        guard let styles = url("styles.json"), let figure = url("figure.bin"), let map = url("muscle-map.png"),
              let environment = url("environment.bin") else { return nil }
        return MotionShared.URLs(styles: styles, figure: figure, muscleMap: map, environment: environment)
    }
}

/// How reps are shown, which the owner picks in the fullscreen player and every player follows, across launches.
@MainActor @Observable
final class MotionSettings {
    static let shared = MotionSettings()

    /// Every rep stands on a clear stage, on the phone as on every other surface (`ExerciseStills`), so it sits on the
    /// screen's own background. The owner chose this over the pickable stages (2026-12-05).
    let stage = ExerciseStills.stage
    /// A skin id from `styles.json`; empty means its default, so a new default reaches whoever never chose.
    var skin: String { didSet { defaults.set(skin, forKey: "motion.skin") } }
    var tint: MotionTint { didSet { defaults.set(tint.rawValue, forKey: "motion.tint") } }
    var speed: Double { didSet { defaults.set(speed, forKey: "motion.speed") } }

    @ObservationIgnored private let defaults = UserDefaults.standard

    private init() {
        skin = defaults.string(forKey: "motion.skin") ?? ""
        tint = defaults.string(forKey: "motion.tint").flatMap(MotionTint.init) ?? .engagement
        let speed = defaults.double(forKey: "motion.speed")
        self.speed = speed > 0 ? speed : 1
    }
}

/// Loads reps and what they share, each once, off the main thread.
actor MotionLibrary {
    static let shared = MotionLibrary()

    struct Player: Sendable {
        let engine: MotionEngine
        let scene: MotionScene
        let buffers: MotionFrameBuffers
    }

    private var sharedAssets: Task<MotionShared, Error>?
    private var equipment: [String: Task<MotionEquipment, Error>] = [:]
    private var scenes: [ExerciseID: Task<MotionScene, Error>] = [:]
    /// The scenes kept, oldest first. A scene past the limit stays alive only while a player shows it.
    private var recent: [ExerciseID] = []
    private static let kept = 24
    private static let log = Logger(subsystem: "com.stefan.a-better-me", category: "motion")

    /// Nil when the rep or something it needs isn't on disk yet, the caller was cancelled, or the device has no Metal.
    func player(for exerciseID: ExerciseID) async -> Player? {
        guard !Task.isCancelled, let engine = MotionEngine.shared,
              let scene = await scene(for: exerciseID, engine: engine),
              !Task.isCancelled,
              let buffers = MotionFrameBuffers(scene: scene, device: engine.device) else { return nil }
        return Player(engine: engine, scene: scene, buffers: buffers)
    }

    private func scene(for exerciseID: ExerciseID, engine: MotionEngine) async -> MotionScene? {
        recent.removeAll { $0 == exerciseID }
        recent.append(exerciseID)
        if recent.count > Self.kept { scenes[recent.removeFirst()] = nil }
        let task = scenes[exerciseID] ?? Task { try await load(exerciseID, engine: engine) }
        scenes[exerciseID] = task
        do {
            return try await task.value
        } catch {
            // A rep whose pack is still downloading is tried again the next time a player asks.
            scenes[exerciseID] = nil
            recent.removeAll { $0 == exerciseID }
            if case MotionError.missing = error { return nil }
            Self.log.error("Rep \(exerciseID, privacy: .public) failed to load: \(String(describing: error), privacy: .public)")
            return nil
        }
    }

    private func load(_ exerciseID: ExerciseID, engine: MotionEngine) async throws -> MotionScene {
        let shared = try await assets(engine: engine)
        guard let url = await MotionPaths.url("reps/\(exerciseID).bin") else { throw MotionError.missing(exerciseID) }
        let (file, header) = try await Self.read(url)
        var meshes: [String: MotionEquipment] = [:]
        for asset in Set(MotionScene.assets(of: header)) {
            meshes[asset] = try await mesh(asset, slots: shared.styles.slots, engine: engine)
        }
        return try await Self.build(file: file, header: header, shared: shared, equipment: meshes, device: engine.device)
    }

    // Each of these stores its task before it first suspends. An actor lets another caller in at every await, and a
    // second caller that found nothing stored would load the lifter or a machine a second time.

    private func assets(engine: MotionEngine) async throws -> MotionShared {
        if let sharedAssets { return try await sharedAssets.value }
        let task = Task {
            guard let urls = await MotionPaths.sharedURLs else { throw MotionError.missing("shared") }
            return try await Self.shared(urls: urls, engine: engine)
        }
        sharedAssets = task
        do {
            return try await task.value
        } catch {
            sharedAssets = nil
            throw error
        }
    }

    private func mesh(_ asset: String, slots: [String], engine: MotionEngine) async throws -> MotionEquipment {
        if let task = equipment[asset] { return try await task.value }
        let task = Task {
            guard let url = await MotionPaths.url("equipment/\(asset).bin") else { throw MotionError.missing(asset) }
            return try await Self.equipment(url, slots: slots, device: engine.device)
        }
        equipment[asset] = task
        do {
            return try await task.value
        } catch {
            equipment[asset] = nil
            throw error
        }
    }

    @concurrent nonisolated private static func shared(urls: MotionShared.URLs, engine: MotionEngine) async throws -> MotionShared {
        try MotionShared(urls: urls, device: engine.device, queue: engine.commands)
    }

    @concurrent nonisolated private static func read(_ url: URL) async throws -> (MotionFile, MotionRepHeader) {
        let file = try MotionFile(contentsOf: url)
        return (file, try file.header(MotionRepHeader.self))
    }

    @concurrent nonisolated private static func equipment(_ url: URL, slots: [String], device: MTLDevice) async throws -> MotionEquipment {
        let file = try MotionFile(contentsOf: url)
        return try MotionEquipment(file: file, header: file.header(MotionMeshHeader.self), device: device, slots: slots)
    }

    @concurrent nonisolated private static func build(
        file: MotionFile, header: MotionRepHeader, shared: MotionShared, equipment: [String: MotionEquipment], device: MTLDevice
    ) async throws -> MotionScene {
        try MotionScene(file: file, header: header, shared: shared, equipment: equipment, device: device)
    }
}

/// The fullscreen player's transport and camera. An inline player has none: it loops on the wall clock, so every
/// inline player of one exercise is in step and scrolling one off screen and back costs nothing.
@MainActor @Observable
final class MotionPlayback {
    var frame = 0.0
    var isPlaying = true
    private(set) var frames = 0
    /// The view the camera was last put to, until a gesture moves it.
    private(set) var view: String?

    @ObservationIgnored var camera: MotionCamera?
    @ObservationIgnored private(set) var scene: MotionScene?

    func attach(_ scene: MotionScene, startingAt frame: Double) {
        self.scene = scene
        frames = scene.frames
        self.frame = frame
        show(nil)
    }

    /// A named view, or with none the camera the rep opens on, which carries a view's name only when it is exactly one.
    func show(_ view: String?) {
        guard let scene else { return }
        camera = MotionCamera(view: view, scene: scene)
        self.view = view ?? (scene.fit.direction == nil ? scene.fit.view : nil)
    }

    func cameraMoved() {
        if view != nil { view = nil }
    }
}

/// One display link for every player in a window.
@MainActor
final class MotionClock: NSObject {
    static let shared = MotionClock()

    private var link: CADisplayLink?
    private let players = NSHashTable<MotionPlayerView>.weakObjects()

    func add(_ player: MotionPlayerView) {
        players.add(player)
        guard link == nil else { return }
        let link = CADisplayLink(target: self, selector: #selector(tick))
        link.preferredFrameRateRange = CAFrameRateRange(minimum: 30, maximum: 60, preferred: 60)
        link.add(to: .main, forMode: .common)
        self.link = link
    }

    func remove(_ player: MotionPlayerView) {
        players.remove(player)
        stopIfEmpty()
    }

    private func stopIfEmpty() {
        guard players.allObjects.isEmpty else { return }
        link?.invalidate()
        link = nil
    }

    @objc private func tick(_ link: CADisplayLink) {
        let active = players.allObjects
        guard !active.isEmpty else {
            stopIfEmpty()
            return
        }
        for player in active { player.tick(now: link.targetTimestamp) }
    }
}

/// A Metal layer showing one exercise's rep. Loads lazily only once visible in the viewport, releases GPU buffers when
/// detached, hidden, or scrolled far off-screen, and pauses while a covering modal sits above it.
final class MotionPlayerView: UIView, UIGestureRecognizerDelegate {
    override class var layerClass: AnyClass { CAMetalLayer.self }

    private enum LoadState {
        case idle
        case loading(Task<Void, Never>)
        case loaded(MotionLibrary.Player)
        case failed
    }

    var exerciseID: ExerciseID? {
        didSet {
            guard exerciseID != oldValue else { return }
            reset()
            prepareIfVisible()
        }
    }

    var playback: MotionPlayback?
    var onReady: ((ExerciseID) -> Void)?
    /// The asset store's phase when this player last tried to load, so a finished download retries.
    var assetPhase = AssetPhase.off {
        didSet {
            guard assetPhase != oldValue else { return }
            if case .failed = loadState {
                loadState = .idle
                prepareIfVisible()
            }
        }
    }

    private var loadState = LoadState.idle
    private var generation = 0
    private var inlineCamera: MotionCamera?
    private var cameraDirty = false
    private var inFlight = 0
    private var lastDraw: CFTimeInterval = 0
    private var lastTick: CFTimeInterval = 0
    private var lastFrame: MotionFrame?
    private var reported = false
    private weak var owner: UIViewController?
    private weak var panRecognizer: UIPanGestureRecognizer?
    private weak var pinchRecognizer: UIPinchGestureRecognizer?
    private weak var resetRecognizer: UITapGestureRecognizer?

    private var metalLayer: CAMetalLayer { layer as! CAMetalLayer }

    private var loadedPlayer: MotionLibrary.Player? {
        if case .loaded(let player) = loadState { player } else { nil }
    }

    init(interactive: Bool) {
        super.init(frame: .zero)
        metalLayer.pixelFormat = MotionEngine.colorFormat
        metalLayer.framebufferOnly = true
        metalLayer.isOpaque = false
        isUserInteractionEnabled = interactive
        guard interactive else { return }
        let orbit = UIPanGestureRecognizer(target: self, action: #selector(orbit))
        orbit.maximumNumberOfTouches = 1
        let pan = UIPanGestureRecognizer(target: self, action: #selector(pan))
        pan.minimumNumberOfTouches = 2
        let pinch = UIPinchGestureRecognizer(target: self, action: #selector(pinch))
        let reset = UITapGestureRecognizer(target: self, action: #selector(resetCamera))
        reset.numberOfTapsRequired = 2
        panRecognizer = pan
        pinchRecognizer = pinch
        resetRecognizer = reset
        for recognizer in [orbit, pan, pinch, reset] {
            recognizer.delegate = self
            addGestureRecognizer(recognizer)
        }
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    private func reset() {
        generation += 1
        cancelLoading()
        loadState = .idle
        inlineCamera = nil
        cameraDirty = false
        reported = false
        lastFrame = nil
    }

    private func cancelLoading() {
        if case .loading(let task) = loadState {
            task.cancel()
            loadState = .idle
        }
    }

    /// Releases GPU frame buffers while keeping `MotionLibrary`'s shared LRU scene cache warm and preserving an
    /// interactive player's orbited camera if it scrolls back into view.
    private func unload() {
        cancelLoading()
        if case .idle = loadState { return }
        generation += 1
        loadState = .idle
        lastFrame = nil
        reported = false
    }

    private func startLoading() {
        guard case .idle = loadState, let exerciseID else { return }
        let generation = self.generation
        let task = Task { [weak self] in
            let player = await MotionLibrary.shared.player(for: exerciseID)
            guard let self, !Task.isCancelled, self.generation == generation, self.exerciseID == exerciseID else { return }
            guard let player else {
                self.loadState = .failed
                return
            }
            self.metalLayer.device = player.engine.device
            self.loadState = .loaded(player)
            if self.inlineCamera == nil {
                self.inlineCamera = MotionCamera(view: Self.initialView, scene: player.scene)
            }
            if let playback = self.playback, playback.scene == nil {
                playback.attach(player.scene, startingAt: self.loopFrame(player.scene, now: CACurrentMediaTime()))
            }
        }
        loadState = .loading(task)
    }

    private func resolveOwner() -> UIViewController? {
        if let owner { return owner }
        var responder = next
        while let current = responder, !(current is UIViewController) { responder = current.next }
        owner = responder as? UIViewController
        return owner
    }

    private var isCoveredByModal: Bool {
        var chains: [[MotionPresentedLayer]] = []
        var ancestor = resolveOwner()
        while let controller = ancestor {
            if var current = controller.presentedViewController {
                var chain: [MotionPresentedLayer] = []
                while true {
                    chain.append(Self.presentedLayer(for: current))
                    guard let next = current.presentedViewController else { break }
                    current = next
                }
                chains.append(chain)
            }
            ancestor = controller.parent
        }
        return !chains.isEmpty && MotionPresentation.isCovered(ancestorChains: chains)
    }

    private static func presentedLayer(for controller: UIViewController) -> MotionPresentedLayer {
        if let search = controller as? UISearchController {
            let showsResults = search.searchResultsController?.viewIfLoaded.map { $0.window != nil && !$0.isHidden } ?? false
            return MotionPresentedLayer(
                isBeingDismissed: controller.isBeingDismissed,
                isSearchController: true,
                obscuresBackground: search.obscuresBackgroundDuringPresentation && search.isActive,
                showsSearchResults: showsResults
            )
        }
        return MotionPresentedLayer(isBeingDismissed: controller.isBeingDismissed)
    }

    private func currentDemand() -> MotionPlayerDemand {
        guard let window else {
            return MotionPlayerDemand.evaluate(
                inWindow: false, isHiddenInHierarchy: isHidden, isCoveredByModal: false,
                hasDrawableSize: false, intersectsViewport: false, intersectsRetentionZone: false
            )
        }
        var hidden = isHidden
        var clipped = bounds
        var current: UIView = self
        while !hidden, let parent = current.superview {
            if parent.isHidden {
                hidden = true
                break
            }
            clipped = current.convert(clipped, to: parent)
            if parent.clipsToBounds {
                clipped = clipped.intersection(parent.bounds)
            }
            current = parent
        }
        if hidden {
            return MotionPlayerDemand.evaluate(
                inWindow: true, isHiddenInHierarchy: true, isCoveredByModal: false,
                hasDrawableSize: false, intersectsViewport: false, intersectsRetentionZone: false
            )
        }
        let size = metalLayer.drawableSize
        let hasSize = size.width >= 1 && size.height >= 1
        let intersectsViewport = hasSize && !clipped.isNull && !clipped.isEmpty && clipped.intersects(window.bounds)
        let retention = window.bounds.insetBy(dx: -window.bounds.width * 0.5, dy: -window.bounds.height * 0.5)
        let intersectsRetention = hasSize && convert(bounds, to: window).intersects(retention)
        return MotionPlayerDemand.evaluate(
            inWindow: true,
            isHiddenInHierarchy: false,
            isCoveredByModal: isCoveredByModal,
            hasDrawableSize: hasSize,
            intersectsViewport: intersectsViewport,
            intersectsRetentionZone: intersectsRetention
        )
    }

    private func prepareIfVisible() {
        switch currentDemand() {
        case .active: startLoading()
        case .pause: cancelLoading()
        case .unload: unload()
        }
    }

    override func didMoveToSuperview() {
        super.didMoveToSuperview()
        owner = nil
        if superview == nil { unload() }
    }

    override func didMoveToWindow() {
        super.didMoveToWindow()
        owner = nil
        if window == nil {
            MotionClock.shared.remove(self)
            unload()
        } else {
            _ = resolveOwner()
            updateDrawableSize()
            MotionClock.shared.add(self)
            prepareIfVisible()
        }
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        updateDrawableSize()
        prepareIfVisible()
    }

    private func updateDrawableSize() {
        // The viewer caps its pixel ratio at 2; a small tile is cheap enough to draw at the screen's own.
        let scale = bounds.width > 200 ? min(traitCollection.displayScale, 2) : traitCollection.displayScale
        guard scale > 0 else { return }
        metalLayer.contentsScale = scale
        metalLayer.drawableSize = CGSize(width: (bounds.width * scale).rounded(), height: (bounds.height * scale).rounded())
    }

    private func loopFrame(_ scene: MotionScene, now: CFTimeInterval) -> Double {
        #if DEBUG
        if let frozen = Self.frozenFrame { return min(frozen, Double(scene.frames - 1)) }
        #endif
        return (now * scene.fps * MotionSettings.shared.speed).truncatingRemainder(dividingBy: Double(scene.frames))
    }

    #if DEBUG
    /// `-motionFrame 54 -motionView Angle` at launch holds every inline player on one frame and view, to compare a rep
    /// with the web viewer at the same frame and camera (`exercise-motion/AGENTS.md`).
    private static let frozenFrame = UserDefaults.standard.object(forKey: "motionFrame") as? Double
        ?? (UserDefaults.standard.string(forKey: "motionFrame")).flatMap(Double.init)
    private static let frozenView = UserDefaults.standard.string(forKey: "motionView")
    #endif

    private static var initialView: String? {
        #if DEBUG
        frozenView
        #else
        nil
        #endif
    }

    fileprivate func tick(now: CFTimeInterval) {
        let elapsed = min(0.1, max(0, now - lastTick))
        lastTick = now
        guard UIApplication.shared.applicationState != .background else { return }
        switch currentDemand() {
        case .unload:
            unload()
            return
        case .pause:
            cancelLoading()
            return
        case .active:
            break
        }
        guard let player = loadedPlayer else {
            startLoading()
            return
        }
        guard inFlight < 2 else { return }
        let size = metalLayer.drawableSize
        let scene = player.scene
        let settings = MotionSettings.shared

        let position: Double
        if let playback {
            if playback.isPlaying {
                playback.frame = (playback.frame + elapsed * scene.fps * settings.speed).truncatingRemainder(dividingBy: Double(scene.frames))
            }
            position = playback.frame
        } else {
            // An inline player draws at the rep's own rate, half the display's, except while a gesture moves its camera.
            guard cameraDirty || now - lastDraw > 1 / scene.fps - 0.004 else { return }
            position = loopFrame(scene, now: now)
        }
        guard let camera = playback?.camera ?? inlineCamera else { return }
        let aspect = Float(size.width / size.height)
        let frame = MotionFrame(
            position: position, eye: camera.eye(scene: scene, aspect: aspect), target: camera.target,
            width: Int(size.width), height: Int(size.height),
            stage: settings.stage, skin: settings.skin, tint: settings.tint, underside: camera.underside
        )
        guard frame != lastFrame else {
            cameraDirty = false
            return
        }
        cameraDirty = false
        lastFrame = frame
        lastDraw = now
        let opaque = scene.shared.styles.stage(settings.stage).background != nil
        if metalLayer.isOpaque != opaque { metalLayer.isOpaque = opaque }

        inFlight += 1
        let generation = self.generation
        let layer = Unchecked(metalLayer)
        let view = Unchecked(self)
        player.engine.queue.async {
            player.engine.draw(frame, scene: scene, buffers: player.buffers, into: layer.value) { presented in
                DispatchQueue.main.async { MainActor.assumeIsolated { view.value.drawn(generation: generation, presented: presented) } }
            }
        }
    }

    private func drawn(generation: Int, presented: Bool) {
        inFlight -= 1
        guard generation == self.generation else { return }
        if !presented {
            lastFrame = nil
            return
        }
        guard !reported, let exerciseID else { return }
        reported = true
        onReady?(exerciseID)
    }

    // The viewer's OrbitControls: a drag turns the camera about its target by a full turn per view height, two
    // fingers slide the target across the view, and a pinch moves the camera along its line of sight.

    private func withCamera(_ change: (inout MotionCamera, MotionScene) -> Void) {
        guard let scene = loadedPlayer?.scene else { return }
        if let playback {
            guard var camera = playback.camera else { return }
            change(&camera, scene)
            playback.camera = camera
            playback.cameraMoved()
        } else {
            guard var camera = inlineCamera else { return }
            change(&camera, scene)
            inlineCamera = camera
            cameraDirty = true
        }
    }

    @objc private func orbit(_ recognizer: UIPanGestureRecognizer) {
        let moved = recognizer.translation(in: self)
        recognizer.setTranslation(.zero, in: self)
        withCamera { camera, _ in
            let turn = 2 * Float.pi / Float(max(bounds.height, 1))
            camera.azimuth -= Float(moved.x) * turn
            camera.polar = min(camera.polarLimit, max(0.01, camera.polar - Float(moved.y) * turn))
        }
    }

    @objc private func pan(_ recognizer: UIPanGestureRecognizer) {
        let moved = recognizer.translation(in: self)
        recognizer.setTranslation(.zero, in: self)
        withCamera { camera, scene in
            let aspect = Float(bounds.width / max(bounds.height, 1))
            let fov = scene.shared.styles.camera.fov * .pi / 180
            let perPoint = 2 * camera.distance(scene: scene, aspect: aspect) * tan(fov / 2) / Float(max(bounds.height, 1))
            let forward = -camera.direction
            var right = simd_cross(forward, SIMD3(0, 1, 0))
            right = simd_length(right) < 1e-5 ? SIMD3(1, 0, 0) : simd_normalize(right)
            let up = simd_cross(right, forward)
            camera.target += (-right * Float(moved.x) + up * Float(moved.y)) * perPoint
        }
    }

    @objc private func pinch(_ recognizer: UIPinchGestureRecognizer) {
        let scale = Float(recognizer.scale)
        recognizer.scale = 1
        guard scale > 0 else { return }
        withCamera { camera, scene in
            let limits = scene.shared.styles.camera
            let fit = MotionCamera.fitDistance(scene: scene, aspect: Float(bounds.width / max(bounds.height, 1)))
            camera.zoom = min(limits.maxDistance / fit, max(limits.minDistance / fit, camera.zoom / scale))
        }
    }

    @objc private func resetCamera() {
        if let playback {
            playback.show(nil)
        } else if let scene = loadedPlayer?.scene {
            inlineCamera = MotionCamera(view: Self.initialView, scene: scene)
            cameraDirty = true
        }
    }

    func gestureRecognizer(_ first: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith second: UIGestureRecognizer) -> Bool {
        // Two fingers slide and pinch at once; one finger only ever orbits, and never alongside a parent scroll or sheet.
        (first === panRecognizer && second === pinchRecognizer)
            || (first === pinchRecognizer && second === panRecognizer)
    }

    func gestureRecognizer(_ recognizer: UIGestureRecognizer, shouldBeRequiredToFailBy other: UIGestureRecognizer) -> Bool {
        // Enclosing scroll views and sheet dismissal pans wait for camera gestures so drags orbit instead of scrolling
        // or dismissing the sheet.
        guard recognizer !== resetRecognizer, other.view !== self else { return false }
        return other is UIPanGestureRecognizer || other is UIPinchGestureRecognizer || other.view is UIScrollView
    }
}

/// A reference handed to the render queue, which only ever reads the layer or calls back onto main.
private struct Unchecked<Value>: @unchecked Sendable {
    let value: Value
    init(_ value: Value) { self.value = value }
}

/// An exercise's rep as a looping 3D clip. It follows the owner's saved stage, skin, tint and speed. With `playback`
/// or `interactive`, it also takes orbit, pan, pinch, and double-tap reset gestures.
struct MotionPlayer: UIViewRepresentable {
    let exerciseID: ExerciseID
    var playback: MotionPlayback?
    var interactive = false
    var onReady: ((ExerciseID) -> Void)?

    func makeUIView(context: Context) -> MotionPlayerView {
        MotionPlayerView(interactive: interactive || playback != nil)
    }

    func updateUIView(_ view: MotionPlayerView, context: Context) {
        view.playback = playback
        view.onReady = onReady
        view.assetPhase = AssetStore.shared.phase
        view.exerciseID = exerciseID
    }
}
