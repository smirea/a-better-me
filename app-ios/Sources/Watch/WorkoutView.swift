import SwiftUI

/// The workout in three pages, like the Workout app: controls, the current set or rest, and stats. It opens on the
/// middle page and comes back to it whenever a rest starts or ends.
struct WorkoutView: View {
    let workout: WatchWorkout

    private enum Page { case controls, main, stats }

    @State private var page = Page.main
    @State private var showingExercises = false

    var body: some View {
        TabView(selection: $page) {
            ControlsPage(workout: workout, showingExercises: $showingExercises) { page = .main }.tag(Page.controls)
            MainPage(workout: workout, showingExercises: $showingExercises).tag(Page.main)
            StatsPage(workout: workout).tag(Page.stats)
        }
        .tabViewStyle(.page)
        .onChange(of: workout.rest) { page = .main }
        .sheet(isPresented: $showingExercises) { ExerciseListView(workout: workout) }
    }
}

/// The current set, or rest while it runs. The rest ends here on its own time; `WatchModel` taps the wrist.
private struct MainPage: View {
    let workout: WatchWorkout
    @Binding var showingExercises: Bool
    @State private var restOver = false

    private var resting: LiveRest? { workout.pausedAt == nil && !restOver ? workout.rest : nil }

    var body: some View {
        NavigationStack {
            Group {
                if workout.pausedAt != nil {
                    PausedView(workout: workout)
                } else if resting != nil {
                    RestView(workout: workout)
                } else if let path = workout.currentRow {
                    SetView(workout: workout, path: path) { showingExercises = true }
                } else {
                    AllLoggedView()
                }
            }
            .watchGlow(resting != nil ? Theme.lavender : Theme.accent)
            .toolbar {
                // Paused shows the clock large in the middle.
                if workout.pausedAt == nil {
                    ToolbarItem(placement: .topBarLeading) {
                        WorkoutClock(workout: workout, size: 15).foregroundStyle(Theme.amber)
                    }
                }
                // The rest is only its countdown, across from the workout clock; the system time moves between them.
                if let resting {
                    ToolbarItem(placement: .topBarTrailing) { RestCountdown(rest: resting) }
                }
            }
        }
        .task(id: workout.rest) {
            restOver = false
            guard let rest = workout.rest else { return }
            try? await Task.sleep(for: .seconds(max(0, rest.endsAt.timeIntervalSinceNow)))
            guard !Task.isCancelled else { return }
            restOver = true
        }
    }
}

/// The rest's countdown inside a ring that fills as the rest elapses.
private struct RestCountdown: View {
    let rest: LiveRest

    var body: some View {
        ZStack {
            Circle().stroke(Theme.lavender.opacity(0.25), lineWidth: 3)
            TimelineView(.animation(minimumInterval: 0.25)) { context in
                Circle()
                    .trim(from: 0, to: elapsed(at: context.date))
                    .stroke(Theme.lavender, style: StrokeStyle(lineWidth: 3, lineCap: .round))
                    .rotationEffect(.degrees(-90))
            }
            Text(timerInterval: rest.startedAt...rest.endsAt, countsDown: true)
                .font(AppFont.number(12))
                .monospacedDigit()
                .minimumScaleFactor(0.7)
                .lineLimit(1)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 5)
        }
        .foregroundStyle(Theme.lavender)
        .frame(width: 38, height: 38)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Rest left")
        .accessibilityValue(Text(timerInterval: rest.startedAt...rest.endsAt, countsDown: true))
    }

    private func elapsed(at date: Date) -> CGFloat {
        let duration = rest.endsAt.timeIntervalSince(rest.startedAt)
        guard duration > 0 else { return 1 }
        return CGFloat(min(max(date.timeIntervalSince(rest.startedAt) / duration, 0), 1))
    }
}

private struct PausedView: View {
    let workout: WatchWorkout

    var body: some View {
        VStack(spacing: 8) {
            Text("PAUSED").font(AppFont.display(13)).foregroundStyle(Theme.amber)
            WorkoutClock(workout: workout, size: 34)
            Button {
                WatchModel.shared.act(.resume)
            } label: {
                Label("Resume", systemImage: "play.fill").font(AppFont.headline(16)).frame(maxWidth: .infinity)
            }
            .buttonStyle(.glassProminent)
            .tint(Theme.amber)
        }
    }
}

private struct AllLoggedView: View {
    @State private var confirming = false

    var body: some View {
        VStack(spacing: 10) {
            Image(systemName: "checkmark.seal.fill").font(.system(size: 36)).foregroundStyle(Theme.green)
            Text("Every set is logged").font(AppFont.headline(15)).multilineTextAlignment(.center)
            Button {
                confirming = true
            } label: {
                Label("Finish", systemImage: "flag.checkered").font(AppFont.headline(16)).frame(maxWidth: .infinity)
            }
            .buttonStyle(.glassProminent)
            .tint(Theme.accent)
        }
        .confirmationDialog("Finish workout?", isPresented: $confirming) {
            Button("Finish") { WatchModel.shared.act(.finish) }
        }
    }
}

/// The workout clock, frozen while paused.
struct WorkoutClock: View {
    let workout: WatchWorkout
    var size: CGFloat = 15

    var body: some View {
        Text(timerInterval: workout.pauseAdjustedStart...Date.distantFuture, pauseTime: workout.pausedAt, countsDown: false, showsHours: true)
            .font(AppFont.number(size))
            .monospacedDigit()
            .accessibilityLabel("Elapsed time")
    }
}
