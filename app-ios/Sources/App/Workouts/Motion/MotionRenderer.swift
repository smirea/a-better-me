import Metal
import os
import QuartzCore
import simd

/// Mirrors of the structs in `MotionShaders.metal`; the two change together.
struct FrameUniforms {
    var viewProjection = matrix_identity_float4x4
    var view = matrix_identity_float4x4
    var cameraPosition = SIMD4<Float>.zero
    var lightDirection = (SIMD4<Float>(0, 1, 0, 0), SIMD4<Float>(0, 1, 0, 0), SIMD4<Float>(0, 1, 0, 0), SIMD4<Float>(0, 1, 0, 0))
    var lightColor = (SIMD4<Float>.zero, SIMD4<Float>.zero, SIMD4<Float>.zero, SIMD4<Float>.zero)
    var hemisphereSky = SIMD4<Float>.zero
    var hemisphereGround = SIMD4<Float>.zero
    var ambient = SIMD4<Float>.zero
    var fogColor = SIMD4<Float>.zero
    var fogAndEnvironment = SIMD4<Float>.zero
    var mapping = SIMD4<Float>.zero
}

struct SurfaceUniforms {
    var model: simd_float4x4
    var normalMatrix: (SIMD4<Float>, SIMD4<Float>, SIMD4<Float>)
    var color: SIMD4<Float>
    var emissive: SIMD4<Float>
    var flags: SIMD4<Float>
}

struct EquipmentUniforms {
    var unpack: SIMD4<Float>
    var rootRotation: SIMD4<Float>
    var rootPosition: SIMD4<Float>
}

enum MotionTint: String, CaseIterable, Sendable {
    case off, engagement, stretch
}

/// One frame to draw, decided on the main thread and drawn off it.
struct MotionFrame: Equatable, Sendable {
    /// Where in the rep, in frames, with a fraction.
    var position: Double
    var eye: SIMD3<Float>
    var target: SIMD3<Float>
    var width: Int
    var height: Int
    var stage: String
    var skin: String
    var tint: MotionTint
    /// A lying lifter seen from below: the stage and the machines are hidden and a light shines up.
    var underside: Bool
}

/// The Metal side of the rep player: a native renderer of our own, because the lifter needs the viewer's
/// centre-of-rotation skinning and per-plate tint in its shaders, which RealityKit's materials can't express, and
/// because many small inline players share one device, one lifter mesh and one set of pipelines this way
/// (docs/decisions/exercise-motion.md). Everything here runs on `queue`, never on main.
final class MotionEngine: @unchecked Sendable {
    /// Nil on a device without Metal, or if the pipelines failed to build, which is logged: reps then fall back to photos.
    static let shared: MotionEngine? = {
        do {
            return try MotionEngine()
        } catch {
            Logger(subsystem: "com.stefan.a-better-me", category: "motion")
                .error("The rep player could not start: \(String(describing: error), privacy: .public)")
            return nil
        }
    }()

    static let colorFormat = MTLPixelFormat.bgra8Unorm_srgb
    private static let depthFormat = MTLPixelFormat.depth32Float
    private static let samples = 4

    let device: MTLDevice
    let commands: MTLCommandQueue
    let queue = DispatchQueue(label: "motion.render", qos: .userInteractive)
    private let figurePipeline: MTLRenderPipelineState
    private let equipmentPipeline: MTLRenderPipelineState
    private let surfacePipeline: MTLRenderPipelineState
    private let linePipeline: MTLRenderPipelineState
    private let depth: MTLDepthStencilState
    /// Multisample and depth targets by drawable size. Players draw one after another, so players of one size share them.
    private var targets: [SIMD2<Int>: (color: MTLTexture, depth: MTLTexture)] = [:]

    private init() throws {
        guard let device = MTLCreateSystemDefaultDevice(), let commands = device.makeCommandQueue() else { throw MotionError.metal("device") }
        guard let library = device.makeDefaultLibrary() else { throw MotionError.metal("library") }
        self.device = device
        self.commands = commands

        func pipeline(_ name: String, stride: Int, _ attributes: [(MTLVertexFormat, Int)]) throws -> MTLRenderPipelineState {
            let descriptor = MTLRenderPipelineDescriptor()
            descriptor.vertexFunction = library.makeFunction(name: "\(name)Vertex")
            descriptor.fragmentFunction = library.makeFunction(name: "\(name)Fragment")
            descriptor.colorAttachments[0].pixelFormat = Self.colorFormat
            descriptor.depthAttachmentPixelFormat = Self.depthFormat
            descriptor.rasterSampleCount = Self.samples
            let vertex = MTLVertexDescriptor()
            for (index, attribute) in attributes.enumerated() {
                vertex.attributes[index].format = attribute.0
                vertex.attributes[index].offset = attribute.1
                vertex.attributes[index].bufferIndex = 0
            }
            vertex.layouts[0].stride = stride
            descriptor.vertexDescriptor = vertex
            return try device.makeRenderPipelineState(descriptor: descriptor)
        }
        figurePipeline = try pipeline("figure", stride: 32, [
            (.short4Normalized, 0), (.short4Normalized, 8), (.int1010102Normalized, 16), (.ushort2Normalized, 20),
            (.uchar4, 24), (.uchar4Normalized, 28),
        ])
        equipmentPipeline = try pipeline("equipment", stride: 16, [
            (.short3Normalized, 0), (.ushort, 6), (.int1010102Normalized, 8), (.uchar, 12),
        ])
        surfacePipeline = try pipeline("surface", stride: MemoryLayout<SurfaceVertex>.stride, [(.float3, 0), (.float3, 16), (.float2, 32)])
        linePipeline = try pipeline("line", stride: 32, [(.float3, 0), (.float3, 16)])
        let depthDescriptor = MTLDepthStencilDescriptor()
        depthDescriptor.depthCompareFunction = .less
        depthDescriptor.isDepthWriteEnabled = true
        guard let depth = device.makeDepthStencilState(descriptor: depthDescriptor) else { throw MotionError.metal("depth") }
        self.depth = depth
    }

    private func target(width: Int, height: Int) -> (color: MTLTexture, depth: MTLTexture)? {
        let key = SIMD2(width, height)
        if let hit = targets[key] { return hit }
        if targets.count >= 8 { targets.removeAll() }
        func texture(_ format: MTLPixelFormat) -> MTLTexture? {
            let descriptor = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: format, width: width, height: height, mipmapped: false)
            descriptor.textureType = .type2DMultisample
            descriptor.sampleCount = Self.samples
            descriptor.usage = .renderTarget
            // Neither target outlives its pass, so a phone's tile memory holds them. The simulator has no such mode.
            #if targetEnvironment(simulator)
            descriptor.storageMode = .private
            #else
            descriptor.storageMode = .memoryless
            #endif
            return device.makeTexture(descriptor: descriptor)
        }
        guard let color = texture(Self.colorFormat), let depth = texture(Self.depthFormat) else { return nil }
        targets[key] = (color, depth)
        return (color, depth)
    }

    /// Draws one frame into the layer's next drawable and calls `done` with whether a frame actually presented.
    func draw(_ frame: MotionFrame, scene: MotionScene, buffers: MotionFrameBuffers, into layer: CAMetalLayer, done: @escaping @Sendable (Bool) -> Void) {
        guard frame.width > 0, frame.height > 0, let drawable = layer.nextDrawable(),
              drawable.texture.width == frame.width, drawable.texture.height == frame.height,
              let commandBuffer = commands.makeCommandBuffer(),
              encode(frame, scene: scene, buffers: buffers, into: drawable.texture, on: commandBuffer) else { return done(false) }
        commandBuffer.present(drawable)
        commandBuffer.addCompletedHandler { buffer in done(buffer.status == .completed) }
        commandBuffer.commit()
    }

    /// One frame as an image, for the watch, which has no Metal. It waits for the GPU, so it runs on `queue`, and only
    /// while the app is active: iOS refuses GPU work from the background. Alpha is dropped, which lays a transparent
    /// stage over black.
    func still(_ frame: MotionFrame, scene: MotionScene, buffers: MotionFrameBuffers) -> CGImage? {
        dispatchPrecondition(condition: .onQueue(queue))
        let descriptor = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: Self.colorFormat, width: frame.width, height: frame.height, mipmapped: false)
        descriptor.usage = .renderTarget
        descriptor.storageMode = .shared
        guard frame.width > 0, frame.height > 0, let texture = device.makeTexture(descriptor: descriptor),
              let commandBuffer = commands.makeCommandBuffer(),
              encode(frame, scene: scene, buffers: buffers, into: texture, on: commandBuffer) else { return nil }
        commandBuffer.commit()
        commandBuffer.waitUntilCompleted()
        guard commandBuffer.status == .completed else { return nil }
        let bytesPerRow = frame.width * 4
        var pixels = Data(count: bytesPerRow * frame.height)
        pixels.withUnsafeMutableBytes { bytes in
            texture.getBytes(bytes.baseAddress!, bytesPerRow: bytesPerRow, from: MTLRegionMake2D(0, 0, frame.width, frame.height), mipmapLevel: 0)
        }
        guard let provider = CGDataProvider(data: pixels as CFData), let space = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        return CGImage(
            width: frame.width, height: frame.height, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: bytesPerRow, space: space,
            bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue),
            provider: provider, decode: nil, shouldInterpolate: true, intent: .defaultIntent
        )
    }

    /// Encodes one frame resolving into `texture`, which must be `frame`'s size. False when nothing was encoded.
    private func encode(_ frame: MotionFrame, scene: MotionScene, buffers: MotionFrameBuffers, into texture: MTLTexture, on commandBuffer: MTLCommandBuffer) -> Bool {
        guard let target = target(width: frame.width, height: frame.height) else { return false }
        let shared = scene.shared
        let styles = shared.styles
        let stage = styles.stage(frame.stage)
        let buffer = buffers.next()
        var writer = UniformWriter(buffer: buffer)

        let background = stage.background.map { SIMD3<Float>(hex: $0) }
        let pass = MTLRenderPassDescriptor()
        pass.colorAttachments[0].texture = target.color
        pass.colorAttachments[0].resolveTexture = texture
        pass.colorAttachments[0].loadAction = .clear
        pass.colorAttachments[0].storeAction = .multisampleResolve
        pass.colorAttachments[0].clearColor = background.map { MTLClearColor(red: Double($0.x), green: Double($0.y), blue: Double($0.z), alpha: 1) }
            ?? MTLClearColor(red: 0, green: 0, blue: 0, alpha: 0)
        pass.depthAttachment.texture = target.depth
        pass.depthAttachment.loadAction = .clear
        pass.depthAttachment.storeAction = .dontCare
        pass.depthAttachment.clearDepth = 1
        guard let encoder = commandBuffer.makeRenderCommandEncoder(descriptor: pass) else { return false }
        encoder.setFrontFacing(.counterClockwise)
        encoder.setDepthStencilState(depth)

        let frameOffset = writer.write(frameUniforms(frame, stage: stage, shared: shared))
        encoder.setVertexBuffer(buffer, offset: frameOffset, index: 1)
        encoder.setFragmentBuffer(buffer, offset: frameOffset, index: 1)
        encoder.setFragmentTexture(shared.environment, index: 2)
        encoder.setFragmentTexture(shared.dfg, index: 3)

        let count = scene.frames
        let whole = Int(frame.position.rounded(.down))
        let i = ((whole % count) + count) % count
        let j = (i + 1) % count
        let t = Float(frame.position - Double(whole))

        if !frame.underside, let geometry = shared.stages[stage.id] {
            encoder.setRenderPipelineState(surfacePipeline)
            encoder.setCullMode(.back)
            for surface in geometry.surfaces {
                let offset = writer.write(surface.uniforms)
                encoder.setVertexBuffer(surface.vertices, offset: 0, index: 0)
                encoder.setVertexBuffer(buffer, offset: offset, index: 2)
                encoder.setFragmentBuffer(buffer, offset: offset, index: 2)
                encoder.setFragmentTexture(surface.texture, index: 0)
                encoder.drawPrimitives(type: .triangle, vertexStart: 0, vertexCount: surface.vertexCount)
            }
            if let grid = geometry.grid {
                encoder.setRenderPipelineState(linePipeline)
                encoder.setVertexBuffer(grid.vertices, offset: 0, index: 0)
                encoder.drawPrimitives(type: .line, vertexStart: 0, vertexCount: grid.count)
            }
        }

        let skin = styles.skin(frame.skin)
        if let slots = shared.slotMaterials[skin.id] {
            encoder.setRenderPipelineState(equipmentPipeline)
            encoder.setFragmentBuffer(slots, offset: 0, index: 4)
            for instance in scene.instances where !(frame.underside && instance.hidesWithStage) {
                let mesh = instance.equipment.mesh
                let root = Self.pose(instance.root, i, j, t)
                let offset = writer.write(EquipmentUniforms(
                    unpack: mesh.unpack, rootRotation: root.rotation, rootPosition: SIMD4(root.position, instance.scale)
                ))
                let nodes = writer.reserve(SIMD4<Float>.self, count: instance.equipment.nodes * 2)
                for node in 0..<instance.equipment.nodes {
                    nodes.pointer[node * 2] = SIMD4(0, 0, 0, 1)
                    nodes.pointer[node * 2 + 1] = .zero
                }
                for node in instance.nodes {
                    let pose = Self.pose(node.poses, i, j, t)
                    nodes.pointer[node.index * 2] = pose.rotation
                    nodes.pointer[node.index * 2 + 1] = SIMD4(pose.position, 0)
                }
                encoder.setCullMode(instance.equipment.doubleSided ? .none : .back)
                encoder.setVertexBuffer(mesh.vertices, offset: 0, index: 0)
                encoder.setVertexBuffer(buffer, offset: offset, index: 2)
                encoder.setVertexBuffer(buffer, offset: nodes.offset, index: 3)
                encoder.drawIndexedPrimitives(type: .triangle, indexCount: mesh.indexCount, indexType: mesh.indexType, indexBuffer: mesh.indices, indexBufferOffset: 0)
            }
        }

        if !scene.tethers.isEmpty, let looks = shared.slotLooks[skin.id] {
            encoder.setRenderPipelineState(surfacePipeline)
            encoder.setCullMode(.none)
            encoder.setVertexBuffer(shared.cylinder.vertices, offset: 0, index: 0)
            for tether in scene.tethers {
                let look = looks[tether.slot]
                for segment in 0..<tether.points - 1 {
                    func point(_ index: Int) -> SIMD3<Float> {
                        simd_mix(tether.values[i * tether.points + index], tether.values[j * tether.points + index], SIMD3(repeating: t))
                    }
                    let a = point(segment), b = point(segment + 1)
                    let length = simd_distance(a, b)
                    guard length >= 1e-4 else { continue }
                    let turn = simd_float3x3(simd_quatf(from: SIMD3(0, 1, 0), to: (b - a) / length))
                    let scale = SIMD3(tether.radius, length, tether.radius)
                    let columns = (turn.columns.0 * scale.x, turn.columns.1 * scale.y, turn.columns.2 * scale.z)
                    let model = simd_float4x4(SIMD4(columns.0, 0), SIMD4(columns.1, 0), SIMD4(columns.2, 0), SIMD4((a + b) / 2, 1))
                    // A stretched cylinder's normals take the inverse scale.
                    let offset = writer.write(SurfaceUniforms(
                        model: model,
                        normalMatrix: (SIMD4(turn.columns.0 / scale.x, 0), SIMD4(turn.columns.1 / scale.y, 0), SIMD4(turn.columns.2 / scale.z, 0)),
                        color: look.color, emissive: SIMD4(0, 0, 0, look.metalness), flags: .zero
                    ))
                    encoder.setVertexBuffer(buffer, offset: offset, index: 2)
                    encoder.setFragmentBuffer(buffer, offset: offset, index: 2)
                    encoder.drawPrimitives(type: .triangle, vertexStart: 0, vertexCount: shared.cylinder.count)
                }
            }
        }

        let figure = writer.reserve(SIMD4<Float>.self, count: 2 + 64 * 3)
        figure.pointer[0] = shared.figure.unpack
        figure.pointer[1] = SIMD4(styles.figure.roughness, styles.figure.metalness, styles.figure.rise[0], styles.figure.rise[1])
        let palette = figure.pointer + 2
        palette[0] = SIMD4(shared.bodyColor, styles.figure.bumpScale)
        let levels = frame.tint == .stretch ? scene.stretch : scene.engagement
        let ramp = frame.tint == .stretch ? shared.ramps.stretch : shared.ramps.engagement
        for plate in 0..<scene.plates {
            var color = shared.plateColor
            if frame.tint != .off, ramp.count > 1 {
                let a = levels[i * scene.plates + plate], b = levels[j * scene.plates + plate]
                let at = min(1, max(0, a + (b - a) * t)) * Float(ramp.count - 1)
                let stop = min(ramp.count - 2, Int(at))
                color = simd_mix(ramp[stop], ramp[stop + 1], SIMD3(repeating: at - Float(stop)))
            }
            palette[plate + 1] = SIMD4(color, 1)
        }
        let rotation = figure.pointer + 2 + 64
        let translation = figure.pointer + 2 + 128
        for joint in 0..<scene.rigJoints {
            let a = scene.rotations[i * scene.rigJoints + joint]
            var b = scene.rotations[j * scene.rigJoints + joint]
            if simd_dot(a, b) < 0 { b = -b }
            rotation[joint] = simd_normalize(simd_mix(a, b, SIMD4(repeating: t)))
            let p = simd_mix(scene.translations[i * scene.rigJoints + joint], scene.translations[j * scene.rigJoints + joint], SIMD3(repeating: t))
            translation[joint] = SIMD4(p, 0)
        }
        // A finger bone's skin transform is its wrist's followed by its own fixed one.
        for (index, finger) in scene.fingers.enumerated() {
            let parent = simd_quatf(vector: rotation[finger.parent])
            rotation[scene.rigJoints + index] = (parent * finger.rotation).vector
            let moved = parent.act(finger.translation) + SIMD3(translation[finger.parent].x, translation[finger.parent].y, translation[finger.parent].z)
            translation[scene.rigJoints + index] = SIMD4(moved, 0)
        }
        encoder.setRenderPipelineState(figurePipeline)
        encoder.setCullMode(.back)
        encoder.setVertexBuffer(shared.figure.vertices, offset: 0, index: 0)
        encoder.setVertexBuffer(buffer, offset: figure.offset, index: 2)
        encoder.setFragmentBuffer(buffer, offset: figure.offset, index: 2)
        encoder.setFragmentTexture(shared.plates, index: 0)
        encoder.setFragmentTexture(shared.relief, index: 1)
        encoder.drawIndexedPrimitives(
            type: .triangle, indexCount: shared.figure.indexCount, indexType: shared.figure.indexType,
            indexBuffer: shared.figure.indices, indexBufferOffset: 0
        )

        encoder.endEncoding()
        return true
    }

    private static func pose(_ poses: MotionScene.Poses, _ i: Int, _ j: Int, _ t: Float) -> (position: SIMD3<Float>, rotation: SIMD4<Float>) {
        let a = poses.rotations[i]
        var b = poses.rotations[j]
        if simd_dot(a, b) < 0 { b = -b }
        return (simd_mix(poses.positions[i], poses.positions[j], SIMD3(repeating: t)), simd_normalize(simd_mix(a, b, SIMD4(repeating: t))))
    }

    private func frameUniforms(_ frame: MotionFrame, stage: MotionStyles.Stage, shared: MotionShared) -> FrameUniforms {
        let styles = shared.styles
        let camera = styles.camera
        var uniforms = FrameUniforms()
        let view = MotionCamera.lookAt(eye: frame.eye, target: frame.target)
        let projection = MotionCamera.perspective(
            fov: camera.fov * .pi / 180, aspect: Float(frame.width) / Float(frame.height), near: camera.near, far: camera.far
        )
        uniforms.view = view
        uniforms.viewProjection = projection * view
        uniforms.cameraPosition = SIMD4(frame.eye, 1)

        func light(_ color: String?, _ intensity: Float?, _ position: [Float]?) -> (SIMD4<Float>, SIMD4<Float>) {
            let direction = simd_normalize(SIMD3(position ?? [0, 1, 0]))
            return (SIMD4(direction, 0), SIMD4(SIMD3<Float>(hex: color ?? "#ffffff") * (intensity ?? 0), 0))
        }
        let lights = styles.lights
        var all = [
            light(lights.key.color, stage.key, lights.key.position),
            light(stage.rim.color, stage.rim.intensity, lights.rim.position),
        ]
        if let fill = stage.fill { all.append(light(fill.color, fill.intensity, fill.position)) }
        if frame.underside { all.append(light(lights.underside.color, lights.underside.intensity, lights.underside.position)) }
        withUnsafeMutableBytes(of: &uniforms.lightDirection) { directions in
            withUnsafeMutableBytes(of: &uniforms.lightColor) { colors in
                for (index, item) in all.prefix(4).enumerated() {
                    directions.storeBytes(of: item.0, toByteOffset: index * 16, as: SIMD4<Float>.self)
                    colors.storeBytes(of: item.1, toByteOffset: index * 16, as: SIMD4<Float>.self)
                }
            }
        }
        uniforms.hemisphereSky = SIMD4(SIMD3<Float>(hex: stage.hemisphere.sky) * stage.hemisphere.intensity, 0)
        uniforms.hemisphereGround = SIMD4(SIMD3<Float>(hex: stage.hemisphere.ground) * stage.hemisphere.intensity, 0)
        uniforms.ambient = SIMD4(SIMD3<Float>(hex: lights.ambient.color ?? "#ffffff") * (lights.ambient.intensity ?? 0), 0)
        let fog = stage.background == nil ? nil : stage.fog
        uniforms.fogColor = SIMD4(stage.background.map { SIMD3<Float>(hex: $0) } ?? .zero, 0)
        let header = shared.environmentHeader
        uniforms.fogAndEnvironment = SIMD4(fog?.near ?? 0, fog?.far ?? 0, stage.environmentIntensity, Float(header.levels - 1))
        uniforms.mapping = SIMD4(Float(header.firstMip), Float(header.maxLod), Float(shared.plates.width), Float(shared.plates.height))
        return uniforms
    }
}

/// A player's uniforms. Three buffers in turn, since the GPU may still be reading the frame before last.
final class MotionFrameBuffers: @unchecked Sendable {
    private let buffers: [MTLBuffer]
    private var index = 0

    init?(scene: MotionScene, device: MTLDevice) {
        let aligned = { (size: Int) in (size + 255) & ~255 }
        let surfaces = scene.shared.stages.values.map(\.surfaces.count).max() ?? 0
        let segments = scene.tethers.reduce(0) { $0 + max(0, $1.points - 1) }
        var size = aligned(MemoryLayout<FrameUniforms>.stride) + aligned(16 * (2 + 64 * 3))
        size += (surfaces + segments) * aligned(MemoryLayout<SurfaceUniforms>.stride)
        for instance in scene.instances {
            size += aligned(MemoryLayout<EquipmentUniforms>.stride) + aligned(instance.equipment.nodes * 32)
        }
        let made = (0..<3).compactMap { _ in device.makeBuffer(length: size, options: .storageModeShared) }
        guard made.count == 3 else { return nil }
        buffers = made
    }

    func next() -> MTLBuffer {
        index = (index + 1) % buffers.count
        return buffers[index]
    }
}

/// Lays one frame's uniforms out in a buffer, each on the 256-byte boundary Metal wants for a bound offset.
private struct UniformWriter {
    let buffer: MTLBuffer
    private var offset = 0

    init(buffer: MTLBuffer) { self.buffer = buffer }

    mutating func write<Value>(_ value: Value) -> Int {
        let at = offset
        precondition(at + MemoryLayout<Value>.stride <= buffer.length, "MotionFrameBuffers sized too small")
        buffer.contents().advanced(by: at).storeBytes(of: value, as: Value.self)
        offset = (at + MemoryLayout<Value>.stride + 255) & ~255
        return at
    }

    mutating func reserve<Value>(_ type: Value.Type, count: Int) -> (offset: Int, pointer: UnsafeMutablePointer<Value>) {
        let at = offset
        precondition(at + MemoryLayout<Value>.stride * count <= buffer.length, "MotionFrameBuffers sized too small")
        offset = (at + MemoryLayout<Value>.stride * count + 255) & ~255
        return (at, buffer.contents().advanced(by: at).bindMemory(to: Value.self, capacity: count))
    }
}

/// The viewer's camera: an orbit around the rep's fit centre.
struct MotionCamera: Equatable, Sendable {
    /// Where the camera looks, the direction from there to the camera, and its distance as a multiple of the fit distance.
    var target: SIMD3<Float>
    var azimuth: Float
    var polar: Float
    var zoom: Float = 1
    var underside = false

    var direction: SIMD3<Float> {
        SIMD3(sin(polar) * sin(azimuth), cos(polar), sin(polar) * cos(azimuth))
    }

    /// A named view, or with none the camera the rep opens on.
    init(view: String?, scene: MotionScene) {
        let fit = scene.fit
        let offsets = scene.shared.styles.views[view ?? fit.view] ?? scene.shared.styles.views[fit.view]
        let named = simd_normalize(SIMD3(fit.lying ? offsets?.lying ?? [0, 0, 1] : offsets?.upright ?? [0, 0, 1]))
        let offset = view == nil ? fit.direction ?? named : named
        target = fit.center
        polar = acos(max(-1, min(1, offset.y)))
        azimuth = atan2(offset.x, offset.z)
        if view == nil { zoom = 1 / fit.zoom }
        underside = fit.lying && (view ?? fit.view) == "Back"
    }

    /// The distance at which the rep fills a view of this shape, as `fitDistance` in the viewer.
    static func fitDistance(scene: MotionScene, aspect: Float) -> Float {
        let fov = scene.shared.styles.camera.fov * .pi / 180
        return scene.fit.radius / sin(fov / 2) * 1.04 / min(1, aspect * 1.15)
    }

    func distance(scene: MotionScene, aspect: Float) -> Float {
        let camera = scene.shared.styles.camera
        return min(camera.maxDistance, max(camera.minDistance, zoom * Self.fitDistance(scene: scene, aspect: aspect)))
    }

    func eye(scene: MotionScene, aspect: Float) -> SIMD3<Float> {
        target + direction * distance(scene: scene, aspect: aspect)
    }

    /// The most the camera may tip: just above the floor, or nearly straight up from below it.
    var polarLimit: Float { (underside ? .pi : .pi / 2) - 0.02 }

    static func lookAt(eye: SIMD3<Float>, target: SIMD3<Float>) -> simd_float4x4 {
        let z = simd_normalize(eye - target)
        var x = simd_cross(SIMD3(0, 1, 0), z)
        // Looking straight down or up leaves no sideways from the world's up.
        x = simd_length(x) < 1e-5 ? SIMD3(1, 0, 0) : simd_normalize(x)
        let y = simd_cross(z, x)
        return simd_float4x4(
            SIMD4(x.x, y.x, z.x, 0), SIMD4(x.y, y.y, z.y, 0), SIMD4(x.z, y.z, z.z, 0),
            SIMD4(-simd_dot(x, eye), -simd_dot(y, eye), -simd_dot(z, eye), 1)
        )
    }

    /// A right-handed projection onto Metal's 0 to 1 depth.
    static func perspective(fov: Float, aspect: Float, near: Float, far: Float) -> simd_float4x4 {
        let y = 1 / tan(fov / 2)
        return simd_float4x4(
            SIMD4(y / aspect, 0, 0, 0), SIMD4(0, y, 0, 0), SIMD4(0, 0, far / (near - far), -1), SIMD4(0, 0, near * far / (near - far), 0)
        )
    }
}
