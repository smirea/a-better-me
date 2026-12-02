import Foundation
import Testing
@testable import Core

struct ExerciseStripLayoutTests {
    private static func standaloneBlocks(_ count: Int) -> [WorkoutBlock] {
        (0..<count).map { index in
            WorkoutBlock(exercises: [BlockExercise(exerciseID: "ex-\(index)", sets: [])])
        }
    }

    private static func groupedBlocks(_ sizes: [Int]) -> [WorkoutBlock] {
        var next = 0
        return sizes.map { size in
            let exercises = (0..<size).map { _ -> BlockExercise in
                defer { next += 1 }
                return BlockExercise(exerciseID: "ex-\(next)", sets: [])
            }
            return WorkoutBlock(exercises: exercises)
        }
    }

    @Test func fiveExercisesAndHalfWidthAddTileFitExactlyAtReferenceWidth() {
        let layout = ExerciseStripLayout(containerWidth: 393)
        let fiveStandalone = Self.standaloneBlocks(5)
        let withTwoSupersets = Self.groupedBlocks([1, 2, 2])

        #expect(abs(layout.tileHeight - layout.tileWidth * 1.5) < 0.001)
        #expect(abs(layout.addTileWidth - layout.tileWidth / 2) < 0.001)
        #expect(abs(layout.totalWidth(for: fiveStandalone) - layout.contentWidth) < 0.001)
        #expect(!layout.scrolls(for: fiveStandalone))
        #expect(layout.totalWidth(for: withTwoSupersets) <= layout.contentWidth)
        #expect(!layout.scrolls(for: withTwoSupersets))
    }

    @Test func moreThanFiveExercisesScrollWithSixthTileCutInHalf() throws {
        let layout = ExerciseStripLayout(containerWidth: 393)
        let sixStandalone = Self.standaloneBlocks(6)
        let sixthOffset = try #require(layout.leadingOffset(ofExerciseAt: 5, in: sixStandalone))
        let visibleSixth = layout.contentWidth - sixthOffset

        #expect(layout.scrolls(for: sixStandalone))
        #expect(abs(visibleSixth - layout.tileWidth / 2) < 0.001)
    }

    @Test func widerScreensCapTileHeightAndShowMoreExercises() throws {
        let reference = ExerciseStripLayout(containerWidth: 393)
        let proMax = ExerciseStripLayout(containerWidth: 440)
        let wide = ExerciseStripLayout(containerWidth: 768)

        #expect(proMax.tileWidth == reference.tileWidth)
        #expect(proMax.tileHeight == ExerciseStripLayout.maxTileHeight)
        #expect(wide.tileWidth == reference.tileWidth)
        #expect(wide.tileHeight == ExerciseStripLayout.maxTileHeight)

        let sixStandalone = Self.standaloneBlocks(6)
        let sixthOffset = try #require(proMax.leadingOffset(ofExerciseAt: 5, in: sixStandalone))
        #expect(sixthOffset + proMax.tileWidth <= proMax.contentWidth)
        #expect(!wide.scrolls(for: Self.standaloneBlocks(10)))
    }

    @Test func narrowerScreensScaleTilesDownProportionallyToKeepFiveAndHalfFit() throws {
        let reference = ExerciseStripLayout(containerWidth: 393)
        let narrow = ExerciseStripLayout(containerWidth: 375)
        let fiveStandalone = Self.standaloneBlocks(5)
        let sixStandalone = Self.standaloneBlocks(6)
        let sixthOffset = try #require(narrow.leadingOffset(ofExerciseAt: 5, in: sixStandalone))

        #expect(narrow.tileWidth < reference.tileWidth)
        #expect(abs(narrow.tileHeight - narrow.tileWidth * 1.5) < 0.001)
        #expect(abs(narrow.addTileWidth - narrow.tileWidth / 2) < 0.001)
        #expect(abs(narrow.totalWidth(for: fiveStandalone) - narrow.contentWidth) < 0.001)
        #expect(!narrow.scrolls(for: fiveStandalone))
        #expect(narrow.scrolls(for: sixStandalone))
        #expect(abs((narrow.contentWidth - sixthOffset) - narrow.tileWidth / 2) < 0.001)
    }
}
