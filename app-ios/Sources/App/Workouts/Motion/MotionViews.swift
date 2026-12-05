import Feedback
import SwiftUI

/// An exercise's rep playing in place of its photo. The photo shows until the first frame is drawn, so a tile never
/// flashes empty while its rep loads.
struct MotionClip<Fallback: View>: View {
    let exerciseID: ExerciseID
    var interactive = false
    @ViewBuilder var fallback: Fallback
    @State private var ready: ExerciseID?

    var body: some View {
        ZStack {
            // Non-interactive clips sit inside rows or buttons, where a hosted UIView would swallow taps.
            MotionPlayer(exerciseID: exerciseID, interactive: interactive, onReady: { ready = $0 })
                .allowsHitTesting(interactive)
            // Keep the fallback above the Metal layer until the current exercise draws its first frame, so a recycled
            // cell never flashes the previous exercise's drawable while the new rep loads.
            if ready != exerciseID {
                fallback
                    .allowsHitTesting(false)
            }
        }
        .contentShape(.rect)
        // Decorative unless interactive, as the photo it replaces is: a row or button around it carries the name.
        .accessibilityHidden(!interactive)
    }
}

/// The rep fullscreen: drag to orbit, pinch to zoom, two fingers to pan, double tap to reset. Display Options holds
/// the styles, which every player then follows.
struct MotionFullscreen: View {
    let exercise: Exercise
    @Environment(\.dismiss) private var dismiss
    @State private var playback = MotionPlayback()

    private static let speeds = [0.25, 0.5, 1.0]
    private static let views = ["Front", "Back", "Side", "Angle", "Top"]

    var body: some View {
        NavigationStack {
            MotionPlayer(exerciseID: exercise.id, playback: playback)
                .ignoresSafeArea()
                .background(Theme.background)
                .navigationTitle(exercise.name)
                .navigationBarTitleDisplayMode(.inline)
                // The rep runs under the bar, where a title would cover it.
                .toolbar(removing: .title)
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button(role: .close) { dismiss() }
                    }
                    ToolbarItem(placement: .primaryAction) { options }
                }
                .safeAreaBar(edge: .bottom) { MotionTransport(playback: playback) }
        }
        // A light stage runs under the status bar, whose text is white in this dark-only app.
        .statusBarHidden()
        .feedback(self)
    }

    @ViewBuilder private var options: some View {
        let settings = MotionSettings.shared
        // `frames` is what tells this view the scene, and so the styles, arrived.
        let styles = playback.frames > 0 ? playback.scene?.shared.styles : nil
        Menu("Display Options", systemImage: "slider.horizontal.3") {
            if let styles {
                Picker("Equipment", selection: Binding(get: { styles.skin(settings.skin).id }, set: { settings.skin = $0 })) {
                    ForEach(styles.skins) { Text($0.label).tag($0.id) }
                }
                Picker("Muscles", selection: Binding(get: { settings.tint }, set: { settings.tint = $0 })) {
                    Text("Engagement").tag(MotionTint.engagement)
                    Text("Stretch").tag(MotionTint.stretch)
                    Text("Off").tag(MotionTint.off)
                }
                Picker("Speed", selection: Binding(get: { settings.speed }, set: { settings.speed = $0 })) {
                    ForEach(Self.speeds, id: \.self) { Text("\($0.formatted())×").tag($0) }
                }
                Picker("View", selection: Binding(get: { playback.view ?? "" }, set: { playback.show($0) })) {
                    ForEach(Self.views.filter { styles.views[$0] != nil }, id: \.self) { Text($0).tag($0) }
                }
            }
        }
        .pickerStyle(.menu)
        .disabled(styles == nil)
    }
}

/// Play, pause and the scrubber. A view of its own, because the frame it reads changes sixty times a second and only
/// this bar should be redrawn for it.
private struct MotionTransport: View {
    let playback: MotionPlayback

    var body: some View {
        HStack(spacing: 12) {
            Button(playback.isPlaying ? "Pause" : "Play", systemImage: playback.isPlaying ? "pause.fill" : "play.fill") {
                playback.isPlaying.toggle()
            }
            .labelStyle(.iconOnly)
            .frame(width: 32, height: 32)
            Slider(
                value: Binding(get: { playback.frame }, set: { playback.frame = $0 }),
                in: 0...Double(max(1, playback.frames - 1))
            ) { editing in
                if editing { playback.isPlaying = false }
            }
            .accessibilityLabel("Position")
        }
        .padding(.leading, 12)
        .padding(.trailing, 18)
        .padding(.vertical, 8)
        .glassEffect(.regular.interactive(), in: .capsule)
        .padding(.horizontal, Theme.margin)
        .padding(.bottom, 8)
        .feedback("Transport")
    }
}
