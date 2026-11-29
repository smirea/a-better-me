import CoreGraphics
import Foundation
import ImageIO
import Metal
import simd

/// A mesh on the GPU, as its file laid it out.
struct MotionMesh: @unchecked Sendable {
    let vertices: MTLBuffer
    let indices: MTLBuffer
    let indexCount: Int
    let indexType: MTLIndexType
    /// xyz the quantised positions' offset, w their scale.
    let unpack: SIMD4<Float>

    init(file: MotionFile, header: MotionMeshHeader, device: MTLDevice) throws {
        let indexSize = header.indices.wide == true ? 4 : 2
        let vertices = try file.withBytes(at: header.vertices.offset, count: header.vertices.count * header.vertices.stride) {
            device.makeBuffer(bytes: $0.baseAddress!, length: $0.count)
        }
        let indices = try file.withBytes(at: header.indices.offset, count: header.indices.count * indexSize) {
            device.makeBuffer(bytes: $0.baseAddress!, length: $0.count)
        }
        guard let vertices, let indices else { throw MotionError.metal("buffer") }
        self.vertices = vertices
        self.indices = indices
        indexCount = header.indices.count
        indexType = indexSize == 4 ? .uint32 : .uint16
        unpack = SIMD4(SIMD3(header.position.offset), header.position.scale)
    }
}

/// A machine or prop: one mesh whose vertices each name the moving part they ride on and the material they wear.
struct MotionEquipment: @unchecked Sendable {
    let mesh: MotionMesh
    let nodes: Int
    let doubleSided: Bool

    init(file: MotionFile, header: MotionMeshHeader, device: MTLDevice, slots: [String]) throws {
        guard header.slots == slots, let nodes = header.nodes else { throw MotionError.malformed("equipment") }
        mesh = try MotionMesh(file: file, header: header, device: device)
        self.nodes = max(nodes, 1)
        doubleSided = header.doubleSided ?? false
    }
}

/// A stage's floor and walls, built once from `styles.json`.
struct MotionStageGeometry: @unchecked Sendable {
    struct Surface {
        let vertices: MTLBuffer
        let vertexCount: Int
        let uniforms: SurfaceUniforms
        let texture: MTLTexture?
    }

    let surfaces: [Surface]
    let grid: (vertices: MTLBuffer, count: Int)?
}

struct SurfaceVertex {
    var position: SIMD3<Float>
    var normal: SIMD3<Float>
    var uv: SIMD2<Float>
}

/// What every player shares: the lifter, its muscle map, the environment lighting, the look, and the stages.
final class MotionShared: @unchecked Sendable {
    let styles: MotionStyles
    let figure: MotionMesh
    let joints: Int
    let plateCount: Int
    let plates: MTLTexture
    let relief: MTLTexture
    let environment: MTLTexture
    let environmentHeader: MotionEnvironmentHeader
    let dfg: MTLTexture
    let cylinder: (vertices: MTLBuffer, count: Int)
    let stages: [String: MotionStageGeometry]
    /// Per skin, each slot's colour, roughness and metalness, in `styles.slots` order.
    let slotMaterials: [String: MTLBuffer]
    /// The same per skin for what the CPU colours itself: a cable's segments.
    let slotLooks: [String: [(color: SIMD4<Float>, metalness: Float)]]
    let bodyColor: SIMD3<Float>
    let plateColor: SIMD3<Float>
    let ramps: (engagement: [SIMD3<Float>], stretch: [SIMD3<Float>])

    struct URLs: Sendable {
        let styles: URL
        let figure: URL
        let muscleMap: URL
        let environment: URL
    }

    init(urls: URLs, device: MTLDevice, queue: MTLCommandQueue) throws {
        let styles = try JSONDecoder().decode(MotionStyles.self, from: Data(contentsOf: urls.styles))
        guard styles.format == MotionFile.format else { throw MotionError.format(styles.format) }
        self.styles = styles

        let figureFile = try MotionFile(contentsOf: urls.figure)
        let figureHeader = try figureFile.header(MotionMeshHeader.self)
        guard let joints = figureHeader.joints, let plateCount = figureHeader.plates, joints <= 64, plateCount < 64 else {
            throw MotionError.malformed("figure")
        }
        figure = try MotionMesh(file: figureFile, header: figureHeader, device: device)
        self.joints = joints
        self.plateCount = plateCount

        (plates, relief) = try Self.muscleMap(urls.muscleMap, device: device, queue: queue)

        let environmentFile = try MotionFile(contentsOf: urls.environment)
        let header = try environmentFile.header(MotionEnvironmentHeader.self)
        environmentHeader = header
        environment = try Self.cube(environmentFile, header: header, device: device)
        let table = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .rg16Float, width: header.dfg.size ?? 16, height: header.dfg.size ?? 16, mipmapped: false)
        guard let dfg = device.makeTexture(descriptor: table) else { throw MotionError.metal("dfg") }
        try environmentFile.withBytes(at: header.dfg.offset, count: table.width * table.height * 4) {
            dfg.replace(region: MTLRegionMake2D(0, 0, table.width, table.height), mipmapLevel: 0, withBytes: $0.baseAddress!, bytesPerRow: table.width * 4)
        }
        self.dfg = dfg

        cylinder = try Self.buffer(Self.cylinder(sides: styles.tetherSides), device: device)
        var textures: [String: MTLTexture] = [:]
        stages = try Dictionary(uniqueKeysWithValues: styles.stages.map { stage in
            (stage.id, try Self.geometry(stage, device: device, queue: queue, textures: &textures))
        })
        var buffers: [String: MTLBuffer] = [:]
        var looks: [String: [(color: SIMD4<Float>, metalness: Float)]] = [:]
        for skin in styles.skins {
            let slots = try styles.slots.map { slot -> (color: SIMD4<Float>, metalness: Float) in
                // A cable is drawn from primitives but wears the skin's cable colour, like the viewer's.
                let look = skin.materials[slot] ?? (slot == "cable" ? skin.materials["mat_cable"] : nil) ?? styles.partMaterials[slot]
                guard let look else { throw MotionError.malformed("slot \(slot)") }
                return (SIMD4(SIMD3(hex: look.color), look.roughness), look.metalness)
            }
            let values = slots.flatMap { [$0.color, SIMD4($0.metalness, 0, 0, 0)] }
            guard let buffer = device.makeBuffer(bytes: values, length: values.count * MemoryLayout<SIMD4<Float>>.stride) else {
                throw MotionError.metal("slots")
            }
            buffers[skin.id] = buffer
            looks[skin.id] = slots
        }
        slotMaterials = buffers
        slotLooks = looks
        bodyColor = SIMD3(hex: styles.figure.body)
        plateColor = SIMD3(hex: styles.figure.plate)
        ramps = (styles.ramps.engagement.map { SIMD3(hex: $0) }, styles.ramps.stretch.map { SIMD3(hex: $0) })
    }

    /// The map's green channel names each texel's muscle plate and its red is the relief. They become two textures:
    /// plates read exactly, texel by texel, and a mipmapped relief that also bumps the surface.
    private static func muscleMap(_ url: URL, device: MTLDevice, queue: MTLCommandQueue) throws -> (MTLTexture, MTLTexture) {
        guard let source = CGImageSourceCreateWithURL(url as CFURL, nil), let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
            throw MotionError.malformed("muscle map")
        }
        let width = image.width
        let height = image.height
        var pixels = [UInt8](repeating: 0, count: width * height * 4)
        // Drawn in the image's own colour space, so no conversion touches the plate numbers.
        let space = image.colorSpace ?? CGColorSpaceCreateDeviceRGB()
        try pixels.withUnsafeMutableBytes { bytes in
            guard let context = CGContext(
                data: bytes.baseAddress, width: width, height: height, bitsPerComponent: 8, bytesPerRow: width * 4,
                space: space, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue
            ) else { throw MotionError.malformed("muscle map") }
            context.interpolationQuality = .none
            context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
        }
        var plateBytes = [UInt8](repeating: 0, count: width * height)
        var reliefBytes = [UInt8](repeating: 0, count: width * height)
        for i in 0..<width * height {
            reliefBytes[i] = pixels[i * 4]
            plateBytes[i] = pixels[i * 4 + 1]
        }
        let plateDescriptor = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .r8Unorm, width: width, height: height, mipmapped: false)
        let reliefDescriptor = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .r8Unorm, width: width, height: height, mipmapped: true)
        guard let plates = device.makeTexture(descriptor: plateDescriptor), let relief = device.makeTexture(descriptor: reliefDescriptor) else {
            throw MotionError.metal("muscle map")
        }
        let region = MTLRegionMake2D(0, 0, width, height)
        plates.replace(region: region, mipmapLevel: 0, withBytes: plateBytes, bytesPerRow: width)
        relief.replace(region: region, mipmapLevel: 0, withBytes: reliefBytes, bytesPerRow: width)
        try mipmap(relief, queue: queue)
        return (plates, relief)
    }

    private static func mipmap(_ texture: MTLTexture, queue: MTLCommandQueue) throws {
        guard let commands = queue.makeCommandBuffer(), let blit = commands.makeBlitCommandEncoder() else { throw MotionError.metal("blit") }
        blit.generateMipmaps(for: texture)
        blit.endEncoding()
        commands.commit()
    }

    private static func cube(_ file: MotionFile, header: MotionEnvironmentHeader, device: MTLDevice) throws -> MTLTexture {
        let descriptor = MTLTextureDescriptor.textureCubeDescriptor(pixelFormat: .rgba16Float, size: header.size, mipmapped: true)
        descriptor.mipmapLevelCount = header.levels
        guard let texture = device.makeTexture(descriptor: descriptor) else { throw MotionError.metal("environment") }
        var offset = header.cube.offset
        for level in 0..<header.levels {
            let size = header.size >> level
            let bytes = size * size * 8
            for face in 0..<6 {
                try file.withBytes(at: offset, count: bytes) {
                    texture.replace(
                        region: MTLRegionMake2D(0, 0, size, size), mipmapLevel: level, slice: face,
                        withBytes: $0.baseAddress!, bytesPerRow: size * 8, bytesPerImage: bytes
                    )
                }
                offset += bytes
            }
        }
        return texture
    }

    private static func buffer(_ vertices: [SurfaceVertex], device: MTLDevice) throws -> (vertices: MTLBuffer, count: Int) {
        guard let buffer = device.makeBuffer(bytes: vertices, length: vertices.count * MemoryLayout<SurfaceVertex>.stride) else {
            throw MotionError.metal("buffer")
        }
        return (buffer, vertices.count)
    }

    /// three's `CylinderGeometry(1, 1, 1, sides)`: along Y, capped, with smooth sides.
    private static func cylinder(sides: Int) -> [SurfaceVertex] {
        var out: [SurfaceVertex] = []
        func rim(_ i: Int) -> SIMD3<Float> {
            let angle = Float(i) / Float(sides) * 2 * .pi
            return SIMD3(sin(angle), 0, cos(angle))
        }
        for i in 0..<sides {
            let a = rim(i), b = rim(i + 1)
            let top = SIMD3<Float>(0, 0.5, 0), bottom = SIMD3<Float>(0, -0.5, 0)
            for (position, normal) in [(a + bottom, a), (b + bottom, b), (b + top, b), (a + bottom, a), (b + top, b), (a + top, a)] {
                out.append(SurfaceVertex(position: position, normal: normal, uv: .zero))
            }
            for (position, normal) in [(top, top * 2), (a + top, top * 2), (b + top, top * 2), (bottom, bottom * 2), (b + bottom, bottom * 2), (a + bottom, bottom * 2)] {
                out.append(SurfaceVertex(position: position, normal: normal, uv: .zero))
            }
        }
        return out
    }

    private static func geometry(
        _ stage: MotionStyles.Stage, device: MTLDevice, queue: MTLCommandQueue, textures: inout [String: MTLTexture]
    ) throws -> MotionStageGeometry {
        let surfaces = try stage.surfaces.map { surface -> MotionStageGeometry.Surface in
            var vertices: [SurfaceVertex] = []
            let normal = SIMD3<Float>(0, 0, 1)
            if surface.shape == "circle" {
                let radius = surface.size[0]
                let segments = Int(surface.size[1])
                for i in 0..<segments {
                    let a = Float(i) / Float(segments) * 2 * .pi, b = Float(i + 1) / Float(segments) * 2 * .pi
                    for p in [SIMD3<Float>.zero, SIMD3(radius * cos(a), radius * sin(a), 0), SIMD3(radius * cos(b), radius * sin(b), 0)] {
                        vertices.append(SurfaceVertex(position: p, normal: normal, uv: .zero))
                    }
                }
            } else {
                let half = SIMD2(surface.size[0], surface.size[1]) / 2
                let scale = surface.texture?.repeat ?? 1
                // The texture's rows run top first here and bottom first in the viewer, so v is turned over.
                for (x, y) in [(-1, -1), (1, -1), (1, 1), (-1, -1), (1, 1), (-1, 1)] as [(Float, Float)] {
                    let uv = SIMD2((x + 1) / 2, 1 - (y + 1) / 2) * scale
                    vertices.append(SurfaceVertex(position: SIMD3(x * half.x, y * half.y, 0), normal: normal, uv: uv))
                }
            }
            let turn = simd_quatf(angle: surface.rotationX, axis: SIMD3(1, 0, 0))
            var model = simd_float4x4(turn)
            model.columns.3 = SIMD4(SIMD3(surface.position), 1)
            let rotation = simd_float3x3(turn)
            var texture: MTLTexture?
            if let name = surface.texture?.name {
                if textures[name] == nil { textures[name] = try MotionStageTexture.make(name, device: device, queue: queue) }
                texture = textures[name]
            }
            let emissive = surface.emissive.map { SIMD3<Float>(hex: $0.color) * $0.intensity } ?? .zero
            let uniforms = SurfaceUniforms(
                model: model,
                normalMatrix: (SIMD4(rotation.columns.0, 0), SIMD4(rotation.columns.1, 0), SIMD4(rotation.columns.2, 0)),
                color: SIMD4(SIMD3(hex: surface.color), surface.roughness),
                emissive: SIMD4(emissive, surface.metalness),
                flags: SIMD4(texture == nil ? 0 : 1, 0, 0, 0)
            )
            let buffer = try Self.buffer(vertices, device: device)
            return MotionStageGeometry.Surface(vertices: buffer.vertices, vertexCount: buffer.count, uniforms: uniforms, texture: texture)
        }
        var grid: (MTLBuffer, Int)?
        if let lines = stage.grid {
            // three's `GridHelper`: lines both ways across a square, the middle ones in their own colour.
            var points: [SIMD3<Float>] = []
            let half = lines.size / 2
            let center = SIMD3<Float>(hex: lines.center), other = SIMD3<Float>(hex: lines.line)
            for i in 0...lines.divisions {
                let at = -half + Float(i) * lines.size / Float(lines.divisions)
                let color = i == lines.divisions / 2 ? center : other
                points += [SIMD3(-half, lines.y, at), color, SIMD3(half, lines.y, at), color]
                points += [SIMD3(at, lines.y, -half), color, SIMD3(at, lines.y, half), color]
            }
            guard let buffer = device.makeBuffer(bytes: points, length: points.count * MemoryLayout<SIMD3<Float>>.stride) else {
                throw MotionError.metal("grid")
            }
            grid = (buffer, points.count / 2)
        }
        return MotionStageGeometry(surfaces: surfaces, grid: grid)
    }
}

/// The stages' floor textures, drawn the way `exercise-motion/viewer/settings.ts` draws them on a canvas.
enum MotionStageTexture {
    private static let size = 256

    static func make(_ name: String, device: MTLDevice, queue: MTLCommandQueue) throws -> MTLTexture {
        var canvas = Canvas(size: size)
        switch name {
        case "rubber":
            canvas.fill(0x1C1E22, x: 0, y: 0, width: size, height: size)
            for i in 0..<4200 {
                let color: UInt32 = i % 11 == 0 ? 0x4A5364 : i % 5 == 0 ? 0x2A2E36 : 0x14161A
                canvas.fill(color, x: (i * 73) % size, y: (i * 151) % size, width: 2, height: 2)
            }
            for edge in [(0, 0, size, 2), (0, size - 2, size, 2), (0, 2, 2, size - 4), (size - 2, 2, 2, size - 4)] {
                canvas.fill(0x000000, alpha: 0.45, x: edge.0, y: edge.1, width: edge.2, height: edge.3)
            }
        case "turf":
            canvas.fill(0x1F2E24, x: 0, y: 0, width: size, height: size)
            for i in 0..<5000 {
                canvas.fill(i % 3 == 0 ? 0x293D30 : 0x18241C, x: (i * 97) % size, y: (i * 193) % size, width: 2, height: 3)
            }
            canvas.fill(0xEBF0E8, alpha: 0.25, x: 0, y: 124, width: size, height: 6)
        case "wood":
            canvas.fill(0xB89670, x: 0, y: 0, width: size, height: size)
            let planks = 6
            for i in 0..<planks {
                let top = i * size / planks, bottom = (i + 1) * size / planks
                canvas.fill(i % 2 == 0 ? 0xBE9C76 : 0xAF8C66, x: 0, y: top, width: size, height: bottom - top - 1)
                canvas.fill(0x50371E, alpha: 0.22, x: 0, y: bottom - 1, width: size, height: 1)
            }
        default:
            throw MotionError.malformed("stage texture \(name)")
        }
        let descriptor = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .rgba8Unorm_srgb, width: size, height: size, mipmapped: true)
        guard let texture = device.makeTexture(descriptor: descriptor), let commands = queue.makeCommandBuffer(),
              let blit = commands.makeBlitCommandEncoder() else { throw MotionError.metal("stage texture") }
        texture.replace(region: MTLRegionMake2D(0, 0, size, size), mipmapLevel: 0, withBytes: canvas.pixels, bytesPerRow: size * 4)
        blit.generateMipmaps(for: texture)
        blit.endEncoding()
        commands.commit()
        return texture
    }

    private struct Canvas {
        let size: Int
        var pixels: [UInt8]

        init(size: Int) {
            self.size = size
            pixels = [UInt8](repeating: 255, count: size * size * 4)
        }

        mutating func fill(_ color: UInt32, alpha: Float = 1, x: Int, y: Int, width: Int, height: Int) {
            let rgb = [Float((color >> 16) & 0xFF), Float((color >> 8) & 0xFF), Float(color & 0xFF)]
            for row in max(0, y)..<min(size, y + height) {
                for column in max(0, x)..<min(size, x + width) {
                    let at = (row * size + column) * 4
                    for channel in 0..<3 {
                        pixels[at + channel] = UInt8((Float(pixels[at + channel]) * (1 - alpha) + rgb[channel] * alpha).rounded())
                    }
                }
            }
        }
    }
}

/// One exercise's rep, ready to draw: every frame's joints, tint, prop, machine-part and cable positions.
final class MotionScene: @unchecked Sendable {
    struct Instance {
        let equipment: MotionEquipment
        let hidesWithStage: Bool
        let scale: Float
        let root: Poses
        let nodes: [(index: Int, poses: Poses)]
    }

    struct Poses {
        let positions: [SIMD3<Float>]
        let rotations: [SIMD4<Float>]
    }

    struct Tether {
        let slot: Int
        let radius: Float
        let points: Int
        let values: [SIMD3<Float>]
    }

    struct Fit {
        let center: SIMD3<Float>
        let radius: Float
        let view: String
        let lying: Bool
        let direction: SIMD3<Float>?
        let zoom: Float
    }

    let shared: MotionShared
    let frames: Int
    let fps: Double
    let rigJoints: Int
    let fingers: [(parent: Int, rotation: simd_quatf, translation: SIMD3<Float>)]
    let plates: Int
    let rotations: [SIMD4<Float>]
    let translations: [SIMD3<Float>]
    let engagement: [Float]
    let stretch: [Float]
    let fit: Fit
    let instances: [Instance]
    let tethers: [Tether]

    /// The shared meshes a rep names, which the caller loads before building the scene.
    static func assets(of header: MotionRepHeader) -> [String] { header.instances.compactMap(\.asset) }

    init(file: MotionFile, header: MotionRepHeader, shared: MotionShared, equipment: [String: MotionEquipment], device: MTLDevice) throws {
        guard header.joints + header.fingers.count == shared.joints, header.plates == shared.plateCount, header.frames > 0 else {
            throw MotionError.malformed(header.id)
        }
        self.shared = shared
        frames = header.frames
        fps = header.fps
        rigJoints = header.joints
        plates = header.plates
        fingers = header.fingers.map {
            ($0.parent, simd_quatf(vector: SIMD4($0.rotation[0], $0.rotation[1], $0.rotation[2], $0.rotation[3])), SIMD3($0.translation))
        }
        let frames = header.frames
        func vectors3(_ track: MotionFile.Track, per: Int) throws -> [SIMD3<Float>] {
            let values = try file.track(track, frames: frames, channels: per * 3)
            return (0..<frames * per).map { SIMD3(values[$0 * 3], values[$0 * 3 + 1], values[$0 * 3 + 2]) }
        }
        func vectors4(_ track: MotionFile.Track, per: Int) throws -> [SIMD4<Float>] {
            let values = try file.track(track, frames: frames, channels: per * 4)
            return (0..<frames * per).map { SIMD4(values[$0 * 4], values[$0 * 4 + 1], values[$0 * 4 + 2], values[$0 * 4 + 3]) }
        }
        func poses(_ position: MotionFile.Track, _ rotation: MotionFile.Track) throws -> Poses {
            Poses(positions: try vectors3(position, per: 1), rotations: try vectors4(rotation, per: 1))
        }
        rotations = try vectors4(header.rotation, per: header.joints)
        translations = try vectors3(header.translation, per: header.joints)
        engagement = try file.track(header.engagement, frames: frames, channels: header.plates)
        stretch = try file.track(header.stretch, frames: frames, channels: header.plates)
        fit = Fit(
            center: SIMD3(header.camera.center), radius: header.camera.radius, view: header.camera.view, lying: header.camera.lying,
            direction: header.camera.direction.map { SIMD3($0) }, zoom: header.camera.zoom ?? 1
        )
        let inline = try header.inline.map { try MotionEquipment(file: file, header: $0, device: device, slots: shared.styles.slots) }
        instances = try header.instances.map { instance in
            let mesh = instance.asset.flatMap { equipment[$0] } ?? instance.inline.flatMap { inline.indices.contains($0) ? inline[$0] : nil }
            guard let mesh else { throw MotionError.missing(instance.asset ?? "inline") }
            return Instance(
                equipment: mesh,
                hidesWithStage: instance.equipment,
                scale: instance.scale,
                root: try poses(instance.root.position, instance.root.rotation),
                nodes: try instance.nodes.map {
                    guard $0.node < mesh.nodes else { throw MotionError.malformed(header.id) }
                    return ($0.node, try poses($0.position, $0.rotation))
                }
            )
        }
        tethers = try header.tethers.map {
            guard let slot = shared.styles.slots.firstIndex(of: $0.material) else { throw MotionError.malformed(header.id) }
            return Tether(slot: slot, radius: $0.radius, points: $0.points, values: try vectors3($0.track, per: $0.points))
        }
    }
}
