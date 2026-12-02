import Foundation

/// Sizing for the live workout's horizontal exercise strip.
///
/// Sized from the 393 pt reference phone width (353 pt inside the 20 pt margins) so five exercise tiles plus the
/// half-width "+" tile fill the strip without scrolling, and six or more exercises scroll with the sixth tile cut in
/// half at 5.5 tiles wide. Wider screens cap at that tile height so more tiles fit across the strip instead of growing
/// taller.
struct ExerciseStripLayout: Equatable, Sendable {
    static let referenceContainerWidth: Double = 393
    static let horizontalMargin: Double = 20
    static let fullExerciseSlots: Int = 5
    static let visibleExerciseSlots: Double = 5.5
    static let aspectRatio: Double = 1.5
    static let innerSpacing: Double = 4
    static let blockSpacing: Double = 8

    static let maxTileWidth: Double = tileWidth(forContentWidth: referenceContainerWidth - 2 * horizontalMargin)
    static let maxTileHeight: Double = maxTileWidth * aspectRatio

    let contentWidth: Double
    let tileWidth: Double

    var tileHeight: Double { tileWidth * Self.aspectRatio }
    var addTileWidth: Double { tileWidth / 2 }

    init(containerWidth: Double, horizontalMargin: Double = Self.horizontalMargin) {
        let available = max(0, containerWidth - 2 * horizontalMargin)
        contentWidth = available
        tileWidth = min(Self.maxTileWidth, Self.tileWidth(forContentWidth: available))
    }

    private static func tileWidth(forContentWidth contentWidth: Double) -> Double {
        let gaps = Double(fullExerciseSlots) * blockSpacing
        return max(0, (contentWidth - gaps) / visibleExerciseSlots)
    }

    /// Total width of all non-empty blocks plus the trailing half-width "+" tile.
    func totalWidth(for blocks: [WorkoutBlock]) -> Double {
        let nonEmpty = blocks.filter { !$0.exercises.isEmpty }
        guard !nonEmpty.isEmpty else { return addTileWidth }
        let blocksWidth = nonEmpty.reduce(0.0) { sum, block in
            let count = block.exercises.count
            return sum + Double(count) * tileWidth + Double(max(0, count - 1)) * Self.innerSpacing
        }
        return blocksWidth + Double(nonEmpty.count) * Self.blockSpacing + addTileWidth
    }

    /// Whether the strip exceeds the visible content width and scrolls horizontally.
    func scrolls(for blocks: [WorkoutBlock]) -> Bool {
        totalWidth(for: blocks) > contentWidth + 0.001
    }

    /// Leading x-offset of the 0-based exercise across non-empty blocks, relative to the strip's leading edge.
    func leadingOffset(ofExerciseAt index: Int, in blocks: [WorkoutBlock]) -> Double? {
        var remaining = index
        var x = 0.0
        for (blockIndex, block) in blocks.filter({ !$0.exercises.isEmpty }).enumerated() {
            if blockIndex > 0 { x += Self.blockSpacing }
            if remaining < block.exercises.count {
                return x + Double(remaining) * (tileWidth + Self.innerSpacing)
            }
            x += Double(block.exercises.count) * tileWidth + Double(block.exercises.count - 1) * Self.innerSpacing
            remaining -= block.exercises.count
        }
        return nil
    }
}
