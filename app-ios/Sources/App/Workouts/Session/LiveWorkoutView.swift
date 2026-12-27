import Feedback
import SwiftUI

/// The full-screen live workout. The root view presents it over the tab bar while `LiveWorkoutPresenter.isExpanded`.
struct LiveWorkoutView: View {
    @Observe(WorkoutSession.inProgress) private var session

    var body: some View {
        if let session { SessionEditor(session: session, mode: .live).id(session.id) }
    }
}

/// The set-logging screen. Live, it times rest and writes every change through to the session. Editing a past
/// session ("Edit Workout" on its summary) keeps changes local until Save.
struct SessionEditor: View {
    enum Mode { case live, editPast }

    enum Sheet: Identifiable {
        case info(ExerciseID), progression, warmUp, targets, swap(ExerciseID), add, note, restTimer, settings, gym, equipment, equipmentSettings
        var id: String { String(describing: self) }
    }

    let session: WorkoutSession
    let mode: Mode

    @Environment(ExerciseCatalog.self) var catalog
    @Environment(LiveWorkoutPresenter.self) var presenter
    @Environment(LocalStore.self) var localStore
    @Environment(SessionHistory.self) private var sessionHistory
    @Environment(\.dismiss) var dismiss
    @Observe(ExerciseSettings.all) var exerciseSettings
    @Observe(AppSettings.current) var defaults
    @Observe(GymProfile.all) var gyms
    @Observe(BodyWeight.latest) private var latestBodyWeight
    /// The session's row as it changes under the editor, which `session` cannot show once the cover is up.
    @Observe private var live: WorkoutSession?

    @State var blocks: [WorkoutBlock]
    @State var current: BlockExercise.ID?
    @State var focus: KeypadFocus?
    @State var sheet: Sheet?
    /// Each exercise's last logged sets, for the Previous column. Read once, since history can't change here.
    @State var previousSets: [ExerciseID: [WorkoutSet]] = [:]
    /// All earlier exercises' latest working sets, ignoring `withinProgram`, for cross-exercise weight estimation.
    @State var estimationHistory: [EstimationHistory] = []
    @State var loadings = LoadingCache()
    @State private var historyLoaded = false
    @State private var confirmingFinish = false
    @State private var confirmingDiscard = false
    @State private var confirmingExit = false
    @State private var isShowingSummary = false
    @State private var discardOnDisappear = false
    @State private var stripContainerWidth: CGFloat = ExerciseStripLayout.referenceContainerWidth

    /// Unlogged values typed while editing a past session stay in the editor, apart from the live session's store.
    @State private var pastDrafts: [UUID: SetEntry] = [:]

    var store: LiveSessionStore { .shared }
    var unit: WeightUnit { defaults.weightUnit }

    var reference: ReferenceColumn {
        guard mode == .live else { return .previous }
        return store.referenceColumn ?? (defaults.workout.progression.initialFill == .smartProgression ? .auto : .previous)
    }

    var drafts: [UUID: SetEntry] {
        get { mode == .live ? store.drafts : pastDrafts }
        nonmutating set { if mode == .live { store.drafts = newValue } else { pastDrafts = newValue } }
    }

    init(session: WorkoutSession, mode: Mode) {
        self.session = session
        self.mode = mode
        _live = Observe(WorkoutSession.one(session.id))
        let blocks = session.blocks
        _blocks = State(initialValue: blocks)
        let remembered = mode == .live ? LiveSessionStore.shared.currentExercise : nil
        _current = State(initialValue: remembered ?? SessionFlow.initialExercise(in: blocks))
    }

    var body: some View {
        Group {
            if isShowingSummary {
                WorkoutSummaryView(session: session, isFinishing: true)
            } else {
                editor
            }
        }
        .feedback(self)
    }

    private var editor: some View {
        VStack(spacing: 0) {
            header
            GeometryReader { space in
                let beside = space.size.width >= 2 * (Theme.columnWidth + 2 * Theme.margin)
                let layout = beside ? AnyLayout(HStackLayout(alignment: .bottom, spacing: 0)) : AnyLayout(VStackLayout(spacing: 0))
                layout {
                    exerciseList
                    if let focus {
                        VStack(spacing: 0) {
                            plateCalculator(for: focus)
                            keypad(for: focus)
                        }
                        .frame(width: beside ? space.size.width / 2 : nil)
                    }
                }
            }
        }
        .background(Theme.background)
        .animation(.snappy(duration: 0.2), value: focus == nil)
        .task {
            previousSets = sessionHistory.previousSets(for: session, reference: defaults.workout.previousReference)
            estimationHistory = sessionHistory.estimationHistory(for: session)
            historyLoaded = true
            ensureSuggestions()
            automateWarmUps()
        }
        .onChange(of: blocks) { _, blocks in
            guard mode == .live else { return }
            saveBlocks(blocks)
            ensureSuggestions()
        }
        .onChange(of: blocks.flatMap(\.exercises).map { loadable(for: $0) }) {
            guard mode == .live else { return }
            ensureSuggestions()
        }
        .onChange(of: latestBodyWeight) {
            guard mode == .live else { return }
            ensureSuggestions()
        }
        // A set logged on another device replaces the live copy while no write of this device's is still on its way.
        .onChange(of: live?.blocks) { _, remote in
            if mode == .live, let remote, localStore.pendingWrites == 0, remote != blocks { blocks = remote }
        }
        .onChange(of: current) { _, current in
            if mode == .live { store.currentExercise = current }
            // Logging a superset member moves the keypad along with the screen, so only a focus left behind closes.
            if let focus, blocks.indices.contains(focus.row.block), blocks[focus.row.block].exercises[safe: focus.row.exercise]?.id == current { return }
            focus = nil
        }
        .onAppear {
            UIApplication.shared.isIdleTimerDisabled = mode == .live && defaults.workout.display.keepAlive
            if mode == .live { LiveWorkoutController.shared.editor = { perform($0, at: $1) } }
        }
        .onChange(of: defaults.workout.display.keepAlive) { _, keepAlive in
            UIApplication.shared.isIdleTimerDisabled = mode == .live && keepAlive
        }
        .onDisappear {
            UIApplication.shared.isIdleTimerDisabled = false
            if mode == .live { LiveWorkoutController.shared.editor = nil }
            guard discardOnDisappear else { return }
            store.reset()
            localStore.delete(WorkoutSession.self, id: session.id)
        }
        .sheet(item: $sheet) { sheetContent($0) }
        .alert("Finish this workout?", isPresented: $confirmingFinish) {
            Button("Log All Sets") { finish(logAll: true) }
            Button("Log Only Completed Sets") { finish(logAll: false) }
            Button("Cancel", role: .cancel) {}
        } message: {
            let count = SessionFlow.loggedExerciseCount(in: blocks)
            Text("You've logged \(count.logged) of \(count.total) exercises. You can log both completed and unlogged sets using the current values, or log only completed sets.")
        }
        .alert("Discard this workout?", isPresented: $confirmingDiscard) {
            Button("Discard", role: .destructive) {
                discardOnDisappear = true
                presenter.isExpanded = false
            }
            Button("Cancel", role: .cancel) {}
        } message: {
            Text("Nothing from this workout will be saved.")
        }
        .alert("Exit the editor?", isPresented: $confirmingExit) {
            Button("Exit", role: .destructive) { dismiss() }
            Button("Stay", role: .cancel) {}
        } message: {
            Text("Changes you made to your workout will be discarded.")
        }
    }

    private var exerciseList: some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    exerciseStrip
                    if let position = currentPosition {
                        exerciseContent(block: position.block, exercise: position.exercise)
                    } else {
                        ContentUnavailableView("No exercises", systemImage: "dumbbell", description: Text("Add an exercise to start logging."))
                    }
                }
                .padding(.vertical, 12)
            }
            .scrollDismissesKeyboard(.never)
            // Checking a set moves the keypad to the next row, which the keypad would otherwise cover.
            .onChange(of: focus?.row) { _, row in
                guard let row else { return }
                withAnimation(.snappy(duration: 0.25)) { proxy.scrollTo(row, anchor: .center) }
            }
            // Opening the keypad shrinks the list after the focus change scrolled, so that scroll targeted the
            // full-height list and left a low row under the keypad. Scrolling again once the height settles fixes it.
            .onGeometryChange(for: CGSize.self, of: \.size) { _, _ in
                guard let row = focus?.row else { return }
                withAnimation(.snappy(duration: 0.25)) { proxy.scrollTo(row, anchor: .center) }
            }
        }
    }

    var currentPosition: (block: Int, exercise: Int)? {
        guard let current, let at = blocks.locate(current) else { return nil }
        return (at.block, at.item)
    }

    private var header: some View {
        HStack(spacing: 16) {
            switch mode {
            case .live:
                Menu {
                    if store.pausedAt == nil {
                        Button("Pause Workout", systemImage: "pause.fill") { store.pause() }
                    } else {
                        Button("Resume Workout", systemImage: "play.fill") { resumeWorkout() }
                    }
                    Button("Minimize Workout", systemImage: "rectangle.bottomhalf.inset.filled") { presenter.isExpanded = false }
                    Button("Finish Workout", systemImage: "flag.checkered") { requestFinish() }
                    Button("Workout Settings", systemImage: "dumbbell.fill") { sheet = .settings }
                    Button("Gym Settings", systemImage: "house.fill") { sheet = .gym }
                    Button("Discard Workout", systemImage: "trash", role: .destructive) { confirmingDiscard = true }
                } label: {
                    Image(systemName: "line.3.horizontal").font(.title3).frame(width: 32, height: 32)
                }
                .accessibilityLabel("Workout Options")
                if store.pausedAt != nil {
                    Chip(title: "Paused")
                        .accessibilityLabel("Workout paused")
                } else if defaults.workout.display.workoutTimer {
                    TimelineView(.periodic(from: .now, by: 1)) { context in
                        Text(Duration.seconds((live ?? session).elapsed(at: context.date, pausedAt: nil)).formatted(.time(pattern: .hourMinuteSecond)))
                            .font(AppFont.number(17))
                            .fixedSize()
                    }
                }
                LiveHeartRateLabel()
                // Gives way first, then the rest timer's bar, so a 375-point phone still fits the clock and heart rate.
                Spacer(minLength: 0).layoutPriority(-1)
                RestTimerPill { sheet = .restTimer }
            case .editPast:
                Button(role: .close) {
                    if blocks == session.blocks { dismiss() } else { confirmingExit = true }
                }
                .labelStyle(.iconOnly)
                Spacer()
                Text("Edit Workout").font(AppFont.headline())
                Spacer()
                Button("Save") {
                    saveBlocks(blocks)
                    dismiss()
                }
                .font(AppFont.headline())
            }
        }
        .foregroundStyle(Theme.textPrimary)
        .padding(.horizontal, Theme.margin)
        .frame(height: 52)
        .feedback("Top Bar", data: mode)
    }

    private var exerciseStrip: some View {
        let layout = ExerciseStripLayout(containerWidth: stripContainerWidth, horizontalMargin: Theme.margin)
        return ScrollViewReader { proxy in
            ScrollView(.horizontal) {
                HStack(spacing: ExerciseStripLayout.blockSpacing) {
                    ForEach(blocks.filter { !$0.exercises.isEmpty }) { block in
                        stripBlock(block, layout: layout)
                    }
                    addTile(layout: layout)
                }
            }
            .scrollIndicators(.hidden)
            .scrollBounceBehavior(.basedOnSize, axes: .horizontal)
            .onChange(of: stripContainerWidth) {
                if let current { proxy.scrollTo(current) }
            }
            .onChange(of: current) { _, id in
                guard let id else { return }
                withAnimation(.snappy(duration: 0.25)) { proxy.scrollTo(id) }
            }
        }
        .padding(.horizontal, Theme.margin)
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { stripContainerWidth = $0 }
        .feedback("Exercise Strip")
    }

    private func addTile(layout: ExerciseStripLayout) -> some View {
        Button { sheet = .add } label: {
            VStack(spacing: 6) {
                Image(systemName: "plus")
                    .font(.headline)
                    .frame(width: layout.addTileWidth, height: layout.tileHeight)
                    .background(Theme.surfaceRaised, in: .rect(cornerRadius: Theme.tinyCornerRadius))
                Capsule()
                    .fill(Theme.surfaceRaised)
                    .frame(width: layout.addTileWidth, height: 3)
            }
            .foregroundStyle(Theme.textSecondary)
            .contentShape(.rect)
        }
        .accessibilityLabel("Add Exercise")
    }

    private func stripBlock(_ block: WorkoutBlock, layout: ExerciseStripLayout) -> some View {
        HStack(spacing: ExerciseStripLayout.innerSpacing) {
            ForEach(block.exercises) { item in
                Button {
                    if item.id == current { sheet = .info(item.exerciseID) } else { current = item.id }
                } label: { stripTile(item, inSuperset: block.isSuperset, layout: layout) }
                    .id(item.id)
                    .accessibilityLabel(catalog.name(item.exerciseID))
                    .accessibilityHint(item.id == current ? "Shows exercise info" : "")
                    .accessibilityAddTraits(item.id == current ? .isSelected : [])
            }
        }
        .background(alignment: .bottom) {
            if block.isSuperset {
                Capsule()
                    .fill(Theme.textTertiary)
                    .frame(height: 3)
                    .accessibilityHidden(true)
            }
        }
    }

    private func stripTile(_ item: BlockExercise, inSuperset: Bool, layout: ExerciseStripLayout) -> some View {
        VStack(spacing: 6) {
            ExerciseTile(exercise: catalog.exercise(item.exerciseID), size: .custom(layout.tileWidth), badge: item.isDone ? .done : nil)
            Capsule()
                .fill(item.id == current ? Theme.textPrimary : (inSuperset ? .clear : Theme.surfaceRaised))
                .frame(width: layout.tileWidth, height: 3)
        }
        .contentShape(.rect)
    }

    private func exerciseContent(block: Int, exercise index: Int) -> some View {
        let item = blocks[block].exercises[index]
        let exercise = catalog.exercise(item.exerciseID)
        let pinned = exerciseSettings.first { $0.id == item.exerciseID }?.pinnedNote ?? ""
        return VStack(alignment: .leading, spacing: 16) {
            VStack(alignment: .leading, spacing: 2) {
                Text(catalog.name(item.exerciseID)).font(AppFont.sectionTitle)
                Text(SessionFlow.subtitle(for: (block, index), in: blocks))
                    .font(AppFont.caption(14))
                    .foregroundStyle(Theme.textSecondary)
            }
            .padding(.horizontal, Theme.margin)
            VStack(alignment: .leading, spacing: 6) {
                chips(item: item, isSuperset: blocks[block].isSuperset, hiddenWarmUps: hiddenWarmUpCount(block: block, exercise: index))
                if let estimate = activeEstimate(block: block, exercise: index) {
                    Text("Estimated from \(estimate.sourceExerciseName)")
                        .font(AppFont.rowDetail)
                        .foregroundStyle(Theme.textSecondary)
                        .lineLimit(1)
                        .truncationMode(.tail)
                        .padding(.horizontal, Theme.margin)
                        .feedback("Weight Estimate Note", data: estimate.sourceExerciseName)
                }
            }
            setTable(block: block, exercise: index, fields: SetField.fields(for: exercise))
                .feedback("Set Table", data: (exercise: catalog.name(item.exerciseID), sets: item.sets.count))
                .padding(.horizontal, Theme.margin)
            if let note = item.note, !note.isEmpty { noteCard("Session Note", note) }
            if !pinned.isEmpty { noteCard("Pinned Note", pinned) }
        }
        .feedback("Current Exercise", data: item)
    }

    private func noteCard(_ title: String, _ text: String) -> some View {
        FlatSection(spacing: 4) {
            Text(title).font(AppFont.headline(14))
            MarkdownBlocks(markdown: text, color: Theme.textSecondary)
        }
        .accessibilityElement(children: .combine)
        .feedback(title, data: text)
        .padding(.horizontal, Theme.margin)
    }

    private func chips(item: BlockExercise, isSuperset: Bool, hiddenWarmUps: Int) -> some View {
        ScrollView(.horizontal) {
            HStack(spacing: 8) {
                if mode == .live { progressionChip(item) }
                chip("Info", "chart.bar.fill") { sheet = .info(item.exerciseID) }
                Button { sheet = .warmUp } label: { chipLabel("Warm Up", "flame.fill", badge: hiddenWarmUps) }
                    .accessibilityLabel(hiddenWarmUps > 0 ? "Warm Up, \(hiddenWarmUps) completed hidden" : "Warm Up")
                chip("Targets", "scope") { sheet = .targets }
                chip("Note", "note.text") { sheet = .note }
                Menu {
                    Button("Swap", systemImage: "arrow.left.arrow.right") { sheet = .swap(item.exerciseID) }
                    if catalog.exercise(item.exerciseID)?.hasEquipmentChoice == true {
                        Button("Equipment", systemImage: "dumbbell.fill") { sheet = .equipment }
                    }
                    if isSuperset {
                        Button("Detach from Superset", systemImage: "link.badge.minus") { blocks.detach(item.id) }
                    }
                    Button("Remove from Workout", systemImage: "trash", role: .destructive) { remove(item.id) }
                } label: {
                    Image(systemName: "ellipsis")
                        .font(AppFont.chip)
                        .foregroundStyle(Theme.textPrimary)
                        .frame(width: 32, height: 32)
                        .background(Theme.surfaceRaised, in: .circle)
                }
                .accessibilityLabel("Exercise Options")
            }
            .padding(.horizontal, Theme.margin)
        }
        .scrollIndicators(.hidden)
    }

    /// The wand: a blue dot marks an exercise whose target rep range Expand Rep Range widened.
    private func progressionChip(_ item: BlockExercise) -> some View {
        let adjusted = store.suggestions[item.id]?.values.contains { $0.adjustedReps != nil } ?? false
        return Button { sheet = .progression } label: {
            Image(systemName: "wand.and.stars")
                .font(AppFont.chip)
                .foregroundStyle(Theme.textPrimary)
                .frame(width: 44, height: 32)
                .background(Theme.surfaceRaised, in: Capsule())
                .overlay(alignment: .bottomTrailing) {
                    if adjusted { Circle().fill(Theme.muscle).frame(width: 7, height: 7).offset(x: -3, y: -3) }
                }
        }
        .accessibilityLabel("Smart Progression")
    }

    private func chip(_ title: String, _ icon: String, action: @escaping () -> Void) -> some View {
        Button(action: action) { chipLabel(title, icon) }
    }

    private func chipLabel(_ title: String, _ icon: String, badge: Int = 0) -> some View {
        Chip(title: title, systemImage: icon)
            .overlay(alignment: .topTrailing) {
                if badge > 0 {
                    Text("\(badge)")
                        .font(AppFont.badge)
                        .foregroundStyle(Theme.textPrimary)
                        .frame(minWidth: 18, minHeight: 18)
                        .background(Theme.muscle, in: Circle())
                        .offset(x: 4, y: -4)
                }
            }
    }

    @ViewBuilder
    private func sheetContent(_ sheet: Sheet) -> some View {
        switch sheet {
        case let .info(id):
            ExerciseDetailSheet(exerciseID: id)
        case .progression:
            if let position = currentPosition {
                let item = blocks[position.block].exercises[position.exercise]
                SmartProgressionSheet(
                    exerciseName: catalog.name(item.exerciseID), sets: item.sets,
                    suggestions: store.suggestions[item.id] ?? [:], events: store.events[item.id] ?? [],
                    estimate: activeEstimate(block: position.block, exercise: position.exercise), unit: unit
                )
            }
        case .warmUp:
            if let position = currentPosition {
                WarmUpSheet(context: warmUpContext(block: position.block, exercise: position.exercise), unit: unit) { warmUps in
                    addWarmUps(warmUps, block: position.block, exercise: position.exercise)
                }
            }
        case .targets:
            if let position = currentPosition {
                SetTargetsSheet(exercise: $blocks[position.block].exercises[position.exercise], allowsWarmUp: true)
            }
        case let .swap(id):
            ExercisePicker(mode: .swap(id), gymID: sessionGym?.id) { pick in
                if let replacement = pick.exerciseIDs.first, let current { swap(current, to: replacement) }
            }
        case .add:
            ExercisePicker(mode: .add, gymID: sessionGym?.id) { add($0) }
        case .note:
            if let position = currentPosition {
                NoteSheet(
                    sessionNote: $blocks[position.block].exercises[position.exercise].note,
                    exerciseID: blocks[position.block].exercises[position.exercise].exerciseID
                )
            }
        case .restTimer:
            RestTimerSheet()
        case .settings:
            closableSheet { WorkoutSettingsView() }
        case .gym:
            closableSheet {
                if let gymID = sessionGym?.id { GymProfileEditor(gymID: gymID) } else { GymProfilesView() }
            }
        case .equipment:
            equipmentSheet()
        case .equipmentSettings:
            closableSheet { equipmentSettingsView() }
        }
    }

    /// The Settings screens, presented over the live workout with a Close button they don't need when pushed.
    private func closableSheet(@ViewBuilder content: () -> some View) -> some View {
        NavigationStack {
            content().toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) { sheet = nil }
                }
            }
        }
    }

    private func requestFinish() {
        let allDone = blocks.flatMap(\.exercises).allSatisfy { $0.sets.allSatisfy(\.isDone) }
        if allDone { finish(logAll: false) } else { confirmingFinish = true }
    }

    private func finish(logAll: Bool) {
        focus = nil
        if store.pausedAt != nil { resumeWorkout() }
        if logAll {
            let suggestions = defaults.workout.progression.initialFill == .smartProgression ? store.suggestions : [:]
            let prefills = SessionFlow.prefills(for: blocks, previous: previousSets, suggestions: suggestions, rirTracking: defaults.workout.rirTracking, unit: unit)
            blocks = SessionFlow.logAll(blocks, at: .now) { drafts[$0] ?? prefills[$0] ?? SetEntry() }
        }
        // The session ends on the summary's Done; saving now keeps the logged sets if the app dies before that.
        saveBlocks(blocks)
        store.stopRest()
        isShowingSummary = true
    }

    private func saveBlocks(_ blocks: [WorkoutBlock]) {
        localStore.modify(WorkoutSession.self, id: session.id) { $0.blocks = blocks }
    }

    private func resumeWorkout() {
        let paused = store.resume()
        localStore.modify(WorkoutSession.self, id: session.id) { $0.pausedSeconds += paused }
    }

    func progressionSettings(for exerciseID: ExerciseID) -> ProgressionSettings {
        var settings = defaults.workout.progression
        let overrides = ExerciseSettings.of(exerciseID, in: exerciseSettings)?.overrides
        if let expand = overrides?.expandRepRange { settings.expandRepRange = expand }
        if let match = overrides?.weightMatch { settings.weightMatch = match }
        return settings
    }

    /// Suggests every exercise whose basis changed since its last fill: a new exercise, a Targets edit, an added set, or
    /// equipment that loads different weights. Exercises with no own history estimate conservatively from the closest
    /// comparable logged lift. The Event Log keeps earlier fills.
    func ensureSuggestions() {
        guard mode == .live, historyLoaded else { return }
        let bodyWeightKg = latestBodyWeight?.weightKg ?? defaults.profile.bodyWeightKg
        let inSession = SessionFlow.estimationHistory(in: blocks, at: .now)
        let history = SessionFlow.mergingEstimationHistory(past: estimationHistory, inSession: inSession)
        for item in blocks.flatMap(\.exercises) {
            let previous = previousSets[item.exerciseID] ?? []
            let hasOwnHistory = previous.contains { $0.type.isWorking && $0.isCompleted }
            let hasLoggedWorking = item.sets.contains { $0.type.isWorking && $0.isCompleted }
            let basis = SuggestionBasis(
                planned: item.sets.map(\.planned),
                loadable: loadable(for: item),
                bodyWeightKg: hasOwnHistory ? nil : bodyWeightKg
            )
            let needsRetryForNewHistory = !hasOwnHistory
                && !hasLoggedWorking
                && store.estimates[item.id] == nil
                && !(store.suggestions[item.id]?.values.contains { $0.weight != nil } ?? false)
                && !inSession.isEmpty
            guard store.suggestionBasis[item.id] != basis || needsRetryForNewHistory else { continue }

            let estimate: WeightEstimate? = if !hasOwnHistory, !hasLoggedWorking, let exercise = catalog.exercise(item.exerciseID) {
                StartingWeightEstimator.estimate(
                    for: exercise,
                    targetEquipment: item.equipment,
                    targetSet: item.sets.first(where: { $0.type.isWorking })?.target,
                    history: history,
                    exercises: { catalog.exercise($0) },
                    equipment: catalog.equipment,
                    availability: availability,
                    bodyWeightKg: bodyWeightKg,
                    referenceDate: session.startedAt
                )
            } else {
                nil
            }

            let suggestions = SmartProgression.suggest(
                sets: item.sets, previous: previous, settings: progressionSettings(for: item.exerciseID),
                loadable: basis.loadable, rirTracking: defaults.workout.rirTracking, unit: unit,
                estimate: estimate
            )
            let usedEstimate = suggestions.values.contains(where: \.isEstimated) ? estimate : nil
            if store.suggestionBasis[item.id] == basis, usedEstimate == nil { continue }

            store.suggestions[item.id] = suggestions
            store.estimates[item.id] = usedEstimate
            store.suggestionBasis[item.id] = basis
            let note = usedEstimate.map { "Estimated from \($0.sourceExerciseName)" }
            store.events[item.id, default: []].append(SmartProgression.event(at: .now, sets: item.sets, suggestions: suggestions, note: note))
            applyProgression(to: item.id)
        }
    }

    /// Apply in session: the exercise's open rows take the fill its latest logged set predicts.
    func applyProgression(to id: BlockExercise.ID) {
        guard defaults.workout.progression.applyInSession, let at = blocks.locate(id), let current = store.suggestions[id] else { return }
        let item = blocks[at.block].exercises[at.item]
        let changed = SmartProgression.applyInSession(
            sets: item.sets, current: current, settings: progressionSettings(for: item.exerciseID),
            loadable: loadable(for: item), rirTracking: defaults.workout.rirTracking, unit: unit
        )
        guard !changed.isEmpty else { return }
        store.suggestions[id] = current.merging(changed) { $1 }
        for rowID in changed.keys {
            store.drafts[rowID] = nil
            store.confirmedWeightRows.remove(rowID)
        }
        store.appliedRows.formUnion(changed.keys)
        store.events[id, default: []].append(SmartProgression.event(at: .now, sets: item.sets, suggestions: changed))
    }
}
