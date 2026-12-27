import GRDB
import os
import UIKit
import WidgetKit

/// Keeps the widgets' snapshots current. One observation over the log, the plans, the goals, and the settings rebuilds
/// the nutrition snapshot off the main thread; the steps snapshot joins the daily steps, read from `HealthData`,
/// with the goal; the WHOOP snapshot is the latest cycle's scores. A changed snapshot is written to the app group and reloads its widgets.
@MainActor
final class WidgetPublisher {
    static let shared = WidgetPublisher()
    nonisolated private static let log = Logger(subsystem: "com.stefan.a-better-me", category: "widgets")

    private var store: LocalStore?
    private var observation: AnyDatabaseCancellable?
    private var activation: (any NSObjectProtocol)?
    private var published: NutritionSnapshot?
    private var stepsObservation: AnyDatabaseCancellable?
    private var stepGoal: Int?
    /// Nil until Health is copied, so a launch that never reads it (in the background, or locked) keeps the last file.
    private var healthSteps: [DatedValue]?
    private var publishedSteps: StepSources?
    private var publishedWhoop: WhoopSnapshot?
    private var whoopObservation: AnyDatabaseCancellable?
    private var writing: Task<Void, Never>?
    private var workoutReloads: Task<Void, Never>?

    func start(store: LocalStore, health: HealthData) {
        guard self.store == nil else { return }
        self.store = store
        observe()
        trackHealth(health)
        // The snapshot starts on the day it was read, and a new day changes no table, so each activation reads again.
        activation = NotificationCenter.default.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.observe() }
        }
        trackWorkout()
    }

    /// A live workout keeps the app running, so it reloads the step widgets on the moving cadence. On its own a widget
    /// learns the owner is moving only from steps it already counted, and a gym session counts few.
    private func trackWorkout() {
        let live = withObservationTracking { LiveWorkoutController.shared.status != nil } onChange: { [weak self] in
            Task { @MainActor in self?.trackWorkout() }
        }
        guard live else {
            workoutReloads?.cancel()
            workoutReloads = nil
            return
        }
        guard workoutReloads == nil else { return }
        workoutReloads = Task {
            while (try? await Task.sleep(for: .seconds(StepsCadence.moving))) != nil {
                for kind in WidgetKind.allSteps { WidgetCenter.shared.reloadTimelines(ofKind: kind) }
            }
        }
    }

    private func observe() {
        guard let store else { return }
        observation = ValueObservation.tracking { try NutritionSnapshot.fetch($0, today: .today) }.removeDuplicates().start(
            in: store.database.pool,
            onError: { Self.log.error("Observing the widget snapshot failed: \(String(describing: $0))") },
            onChange: { [weak self] in self?.publish($0) }
        )
        stepsObservation = ValueObservation.tracking { try AppSettings.current.fetch($0).profile.dailyStepGoal }.removeDuplicates().start(
            in: store.database.pool,
            onError: { Self.log.error("Observing the steps snapshot failed: \(String(describing: $0))") },
            onChange: { [weak self] in
                self?.stepGoal = $0
                self?.publishSteps()
            }
        )
        whoopObservation = ValueObservation.tracking { try WhoopSnapshot.latest($0) }.removeDuplicates().start(
            in: store.database.pool,
            onError: { Self.log.error("Observing the WHOOP snapshot failed: \(String(describing: $0))") },
            onChange: { [weak self] in
                guard let self, let snapshot = $0, snapshot != publishedWhoop else { return }
                publishedWhoop = snapshot
                write(kinds: WidgetKind.whoop) { _ = try snapshot.keepingNewest() }
            }
        )
    }

    private func trackHealth(_ health: HealthData) {
        healthSteps = withObservationTracking { health.hasRead ? health.steps : nil } onChange: { [weak self] in
            Task { @MainActor in self?.trackHealth(health) }
        }
        publishSteps()
    }

    private func publishSteps() {
        guard let stepGoal, let healthSteps else { return }
        let sources = StepSources(steps: healthSteps, goal: stepGoal)
        guard sources != publishedSteps else { return }
        publishedSteps = sources
        // Merging and keying years of days is data work, so it runs in the write's task.
        write(kinds: WidgetKind.allSteps) { try sources.snapshot().save() }
    }

    private func publish(_ snapshot: NutritionSnapshot) {
        guard snapshot != published else { return }
        published = snapshot
        write(kinds: WidgetKind.nutrition) { try snapshot.save() }
    }

    private func write(kinds: [String], _ save: @escaping @Sendable () throws -> Void) {
        let previous = writing
        writing = Task.detached(priority: .utility) {
            // Chained, so a slow write can't land after a newer one and leave stale totals on disk.
            await previous?.value
            do {
                try save()
                for kind in kinds { WidgetCenter.shared.reloadTimelines(ofKind: kind) }
            } catch {
                Self.log.error("Writing a widget snapshot failed: \(String(describing: error))")
            }
        }
    }
}

private struct StepSources: Equatable, Sendable {
    let steps: [DatedValue]
    let goal: Int

    func snapshot() -> StepsSnapshot { StepsSnapshot(goal: goal, steps: steps, calendar: .current) }
}
