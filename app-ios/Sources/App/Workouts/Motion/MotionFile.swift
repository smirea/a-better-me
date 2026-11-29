import Foundation
import simd

/// One file of `app-ios/Assets/ExerciseMotion/`, as `exercise-motion/scripts/export-app.ts` writes it: a JSON header
/// and the binary sections it points into, deflated together.
struct MotionFile: Sendable {
    /// The format `export-app.ts` wrote. A file from a newer exporter is refused instead of being misread.
    static let format = 1

    private let raw: Data
    private let base: Int
    private let headerBytes: Data

    init(contentsOf url: URL) throws {
        let packed = try Data(contentsOf: url)
        raw = try (packed as NSData).decompressed(using: .zlib) as Data
        guard raw.count >= 4 else { throw MotionError.malformed(url.lastPathComponent) }
        let headerLength = Int(raw.withUnsafeBytes { $0.loadUnaligned(as: UInt32.self) })
        guard raw.count >= 4 + headerLength else { throw MotionError.malformed(url.lastPathComponent) }
        headerBytes = raw.subdata(in: 4..<4 + headerLength)
        base = 4 + headerLength
    }

    func header<Header: Decodable>(_ type: Header.Type) throws -> Header {
        let header = try JSONDecoder().decode(type, from: headerBytes)
        let format = try JSONDecoder().decode(Versioned.self, from: headerBytes).format
        guard format == Self.format else { throw MotionError.format(format) }
        return header
    }

    func withBytes<Result>(at offset: Int, count: Int, _ body: (UnsafeRawBufferPointer) throws -> Result) throws -> Result {
        guard offset >= 0, count >= 0, base + offset + count <= raw.count else { throw MotionError.malformed("section") }
        return try raw.withUnsafeBytes { try body(UnsafeRawBufferPointer(rebasing: $0[base + offset..<base + offset + count])) }
    }

    /// A track back as `frames` rows of `channels` values: each channel is stored as 16-bit changes in its step, which
    /// two running sums undo. The sums wrap, as the exporter's did.
    func track(_ track: Track, frames: Int, channels: Int) throws -> [Float] {
        try withBytes(at: track.offset, count: frames * channels * 2) { bytes in
            let steps = bytes.bindMemory(to: Int16.self)
            let unit = Float(track.scale) / 32767
            var out = [Float](repeating: 0, count: frames * channels)
            for channel in 0..<channels {
                var value: Int16 = 0
                var step: Int16 = 0
                for frame in 0..<frames {
                    step &+= Int16(littleEndian: steps[channel * frames + frame])
                    value &+= step
                    out[frame * channels + channel] = Float(value) * unit
                }
            }
            return out
        }
    }

    struct Track: Decodable, Sendable {
        let offset: Int
        let scale: Double
    }

    private struct Versioned: Decodable {
        let format: Int
    }
}

enum MotionError: Error {
    case malformed(String)
    case format(Int)
    case missing(String)
    case metal(String)
}

struct MotionMeshHeader: Decodable, Sendable {
    struct Vertices: Decodable, Sendable {
        let offset: Int
        let count: Int
        let stride: Int
    }

    struct Indices: Decodable, Sendable {
        let offset: Int
        let count: Int
        let wide: Bool?
    }

    struct Position: Decodable, Sendable {
        let scale: Float
        let offset: [Float]
    }

    let vertices: Vertices
    let indices: Indices
    let position: Position
    /// Equipment only: how many moving parts its vertices name, each material's slot name, and whether back faces show.
    let nodes: Int?
    let slots: [String]?
    let doubleSided: Bool?
    /// The lifter only.
    let joints: Int?
    let plates: Int?
}

struct MotionRepHeader: Decodable, Sendable {
    struct Camera: Decodable, Sendable {
        let center: [Float]
        let radius: Float
        let view: String
        let lying: Bool
        /// The spec's own opening camera, where no named view shows the exercise best: the unit direction from the
        /// centre to the camera, and how many times closer than the fit.
        let direction: [Float]?
        let zoom: Float?
    }

    struct Finger: Decodable, Sendable {
        let parent: Int
        let rotation: [Float]
        let translation: [Float]
    }

    struct Pose: Decodable, Sendable {
        let position: MotionFile.Track
        let rotation: MotionFile.Track
    }

    struct Node: Decodable, Sendable {
        let node: Int
        let position: MotionFile.Track
        let rotation: MotionFile.Track
    }

    struct Instance: Decodable, Sendable {
        /// A shared mesh under `equipment/`, or an index into `inline`.
        let asset: String?
        let inline: Int?
        /// Hidden with the stage when a lying lifter is seen from below.
        let equipment: Bool
        let scale: Float
        let root: Pose
        let nodes: [Node]
    }

    struct Tether: Decodable, Sendable {
        let material: String
        let radius: Float
        let points: Int
        let track: MotionFile.Track
    }

    let id: String
    let name: String
    let fps: Double
    let frames: Int
    let joints: Int
    let fingers: [Finger]
    let plates: Int
    let camera: Camera
    let rotation: MotionFile.Track
    let translation: MotionFile.Track
    let engagement: MotionFile.Track
    let stretch: MotionFile.Track
    let instances: [Instance]
    let inline: [MotionMeshHeader]
    let tethers: [Tether]
}

struct MotionEnvironmentHeader: Decodable {
    struct Section: Decodable {
        let offset: Int
        let size: Int?
    }

    let size: Int
    let levels: Int
    let firstMip: Int
    let maxLod: Int
    let cube: Section
    let dfg: Section
}

/// `styles.json`: every colour and number of the look, written from the viewer's own (`exercise-motion/viewer/look.ts`).
struct MotionStyles: Decodable, Sendable {
    struct MaterialLook: Decodable, Sendable {
        let color: String
        let roughness: Float
        let metalness: Float
    }

    struct Skin: Decodable, Sendable, Identifiable {
        let id: String
        let label: String
        let materials: [String: MaterialLook]
    }

    struct Stage: Decodable, Sendable, Identifiable {
        struct Fog: Decodable, Sendable {
            let near: Float
            let far: Float
        }

        struct Light: Decodable, Sendable {
            let color: String
            let intensity: Float
            let position: [Float]?
        }

        struct Hemisphere: Decodable, Sendable {
            let sky: String
            let ground: String
            let intensity: Float
        }

        struct Surface: Decodable, Sendable {
            struct Texture: Decodable, Sendable {
                let name: String
                let `repeat`: Float
            }

            struct Emissive: Decodable, Sendable {
                let color: String
                let intensity: Float
            }

            let shape: String
            let size: [Float]
            let position: [Float]
            let rotationX: Float
            let color: String
            let texture: Texture?
            let roughness: Float
            let metalness: Float
            let emissive: Emissive?
        }

        struct Grid: Decodable, Sendable {
            let size: Float
            let divisions: Int
            let center: String
            let line: String
            let y: Float
        }

        let id: String
        let label: String
        let background: String?
        let fog: Fog?
        let environmentIntensity: Float
        let hemisphere: Hemisphere
        let key: Float
        let rim: Light
        let fill: Light?
        let surfaces: [Surface]
        let grid: Grid?
    }

    struct Lights: Decodable, Sendable {
        struct Fixed: Decodable, Sendable {
            let color: String?
            let intensity: Float?
            let position: [Float]?
        }

        let ambient: Fixed
        let key: Fixed
        let rim: Fixed
        let underside: Fixed
    }

    struct Figure: Decodable, Sendable {
        let body: String
        let plate: String
        let roughness: Float
        let metalness: Float
        let bumpScale: Float
        let rise: [Float]
    }

    struct Ramps: Decodable, Sendable {
        let engagement: [String]
        let stretch: [String]
    }

    struct Camera: Decodable, Sendable {
        let fov: Float
        let near: Float
        let far: Float
        let minDistance: Float
        let maxDistance: Float
    }

    struct ViewOffset: Decodable, Sendable {
        let upright: [Float]
        let lying: [Float]
    }

    let format: Int
    let slots: [String]
    let skins: [Skin]
    let defaultSkin: String
    let partMaterials: [String: MaterialLook]
    let stages: [Stage]
    let defaultStage: String
    let lights: Lights
    let figure: Figure
    let ramps: Ramps
    let camera: Camera
    let views: [String: ViewOffset]
    let tetherSides: Int

    func stage(_ id: String) -> Stage { stages.first { $0.id == id } ?? stages.first { $0.id == defaultStage } ?? stages[0] }
    func skin(_ id: String) -> Skin { skins.first { $0.id == id } ?? skins.first { $0.id == defaultSkin } ?? skins[0] }
}

extension SIMD3 where Scalar == Float {
    init(_ values: [Float]) { self.init(values[0], values[1], values[2]) }

    /// A `#rrggbb` colour in linear light, which is what three.js works in and what an sRGB drawable expects.
    init(hex: String) {
        let value = UInt32(hex.dropFirst(), radix: 16) ?? 0
        func linear(_ shift: UInt32) -> Float {
            let c = Float((value >> shift) & 0xFF) / 255
            return c <= 0.04045 ? c / 12.92 : pow((c + 0.055) / 1.055, 2.4)
        }
        self.init(linear(16), linear(8), linear(0))
    }
}
