import SwiftUI

/// The 2:3 tile for an exercise, at one of two sizes: its rep playing when it has one baked, otherwise its studio photo.
/// Until a photo is on disk, and for custom exercises, which have none, it shows the name's initials stacked, as in
/// the reference.
struct ExerciseTile: View {
    enum Size {
        case small, regular, custom(CGFloat)

        var width: CGFloat {
            switch self {
            case .small: 30
            case .regular: 44
            case .custom(let width): width
            }
        }
    }

    enum Badge { case superset, done }

    let exercise: Exercise?
    var size = Size.regular
    var badge: Badge?
    var frame = 0
    /// False where the tile stands for one photo, as the detail sheet's frame thumbnails do.
    var showsRep = true

    var body: some View {
        Group {
            if showsRep, let exercise, MotionPaths.hasRep(exercise.id) {
                MotionClip(exerciseID: exercise.id) { photo }
            } else {
                photo
            }
        }
        .frame(width: size.width, height: size.width * 1.5)
        .clipShape(.rect(cornerRadius: Theme.tinyCornerRadius))
        .overlay(alignment: badge == .superset ? .bottomTrailing : .center) {
            switch badge {
            case .superset:
                Image(systemName: "arrow.left.arrow.right")
                    .font(AppFont.title(9))
                    .foregroundStyle(Theme.textPrimary)
                    .frame(width: 18, height: 18)
                    .background(Theme.background, in: .rect(cornerRadius: Theme.tinyCornerRadius))
                    .offset(x: -3, y: -3)
            case .done:
                Image(systemName: "checkmark.circle.fill")
                    .font(.title3)
                    .foregroundStyle(Theme.onPrimary, Theme.textPrimary)
            case nil:
                EmptyView()
            }
        }
    }

    private var photo: some View {
        AssetImage(path: exercise?.images[safe: frame].map { "ExerciseImages/\($0).webp" }, contentMode: .fill) {
            initials
        }
    }

    private var initials: some View {
        VStack(spacing: 0) {
            ForEach(Array((exercise?.name ?? "").split(separator: " ").prefix(2).enumerated()), id: \.offset) { _, word in
                Text(word.prefix(1).uppercased())
            }
        }
        .font(AppFont.headline(size.width * 0.4))
        .foregroundStyle(Theme.textSecondary)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Theme.surfaceRaised)
        .accessibilityHidden(true)
    }
}

/// Flush-left vertical bar grouping exercises inside a superset or circuit without indenting their thumbnails.
struct SupersetBar: View {
    var body: some View {
        UnevenRoundedRectangle(topLeadingRadius: 0, bottomLeadingRadius: 0, bottomTrailingRadius: 2, topTrailingRadius: 2)
            .fill(Theme.textTertiary)
            .frame(width: 4)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}
