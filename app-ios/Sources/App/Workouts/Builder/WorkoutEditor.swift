import Feedback
import SwiftUI

/// The workout detail body that a library workout, Create Workout, and a program day share: Target Muscles, the exercise
/// list, and every edit action. The caller adds the title, the toolbar, and the pinned button. A program day passes
/// `program`, which adds the Day / Cycle toggle, Program Note, Move, and per-cycle targets.
struct WorkoutEditor: View {
    @Binding var blocks: [WorkoutBlock]
    var program: ProgramDayContext?

    @Environment(ExerciseCatalog.self) private var catalog
    @Environment(Toasts.self) private var toasts
    @Observe(ExerciseSettings.all) private var settings
    @Observe(AppSettings.current) private var defaults
    @State private var sheet: EditorSheet?
    @State private var fullscreenExercise: Exercise?
    @State private var pendingAfterSheet: (@MainActor () -> Void)?

    var body: some View {
        // `blocks` decodes the template's JSON on every read, so one render reads it once.
        let current = blocks
        let targets = program?.targets(current) ?? MuscleTarget.of(current, catalog: catalog)
        List {
            if !targets.isEmpty || program != nil {
                targetMuscles(targets).plainRow()
            }
            exercisesHeader(current).plainRow()
            ForEach(current) { block in
                BlockView(
                    block: block,
                    blocks: $blocks,
                    sheet: $sheet,
                    fullscreenExercise: $fullscreenExercise,
                    program: program
                )
                .plainRow()
            }
            .onMove { blocks.move(fromOffsets: $0, toOffset: $1) }
            if current.isEmpty {
                ContentUnavailableView("No Exercises", systemImage: "dumbbell", description: Text("Tap Add Exercises."))
                    .padding(.horizontal, Theme.margin)
                    .plainRow()
            }
        }
        .flatPlainList()
        .sheet(item: $sheet, onDismiss: runPending) { sheet in
            switch sheet {
            case .picker(let request):
                ExercisePicker(mode: request.mode) { apply($0, for: request) }
            case .targets(let id):
                if let binding = binding(for: id) { SetTargetsSheet(exercise: binding, allowsWarmUp: false) }
            case .cycleTargets(let id):
                if let program, let item = blocks.item(id) {
                    CycleTargetsSheet(program: program.program, item: item) { card in
                        dismissAndRun { program.openCard(id, card) }
                    }
                }
            case .actions(let id):
                if let at = blocks.locate(id) {
                    let block = blocks[at.block]
                    let item = block.exercises[at.item]
                    ExerciseActionsSheet(
                        item: item,
                        block: block,
                        blocks: $blocks,
                        program: program,
                        afterDismiss: dismissAndRun,
                        onOpenTargets: { openTargets(for: item) },
                        onSwap: { self.sheet = .picker(.swap(item.id, item.exerciseID)) },
                        onAddToSuperset: { self.sheet = .picker(.addToSuperset($0)) },
                        onRemoveExercise: { removeExercise(item) },
                        onRemoveBlock: { removeBlock(block) }
                    )
                }
            case .info(let exerciseID):
                ExerciseDetailSheet(exerciseID: exerciseID)
            }
        }
        .fullScreenCover(item: $fullscreenExercise) { exercise in
            MotionFullscreen(exercise: exercise)
        }
        .feedback(self)
    }

    private func targetMuscles(_ targets: [MuscleTarget]) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                Text("Target Muscles").font(AppFont.sectionTitle)
                Spacer()
                if let program {
                    Picker("Target Muscles span", selection: program.span) {
                        Text("Day").tag(TargetSpan.day)
                        Text(program.program.cycleNoun).tag(TargetSpan.week)
                    }
                    .pickerStyle(.segmented)
                    .fixedSize()
                }
            }
            .padding(.horizontal, Theme.margin)
            ScrollView(.horizontal) {
                HStack(spacing: 8) {
                    ForEach(targets) { target in
                        MuscleTileCard(muscle: target.muscle, details: [
                            target.exercises == 1 ? "1 exercise" : "\(target.exercises) exercises",
                            "\(target.sets.formatted(.number.precision(.fractionLength(0...1)))) sets",
                        ])
                    }
                }
                .padding(.horizontal, Theme.margin)
            }
            .scrollIndicators(.hidden)
        }
        .padding(.top, 8)
    }

    private func exercisesHeader(_ current: [WorkoutBlock]) -> some View {
        let count = current.exerciseCount
        let minutes = WorkoutEstimate.minutes(current) { item, set in
            item.restSeconds(after: set, exercise: catalog.exercise(item.exerciseID), settings: .of(item.exerciseID, in: settings), defaults: defaults)
        }
        return VStack(alignment: .leading, spacing: 2) {
            SectionHeader(count == 1 ? "1 Exercise" : "\(count) Exercises") {
                Button("Add Exercises") { sheet = .picker(.add) }
            }
            if program == nil {
                Text("~\(minutes) min")
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
            }
        }
        .padding(.horizontal, Theme.margin)
        .padding(.top, 12)
        .padding(.bottom, 4)
    }

    private func binding(for id: BlockExercise.ID) -> Binding<BlockExercise>? {
        guard let at = blocks.locate(id) else { return nil }
        let fallback = blocks[at.block].exercises[at.item]
        return Binding {
            blocks.locate(id).map { blocks[$0.block].exercises[$0.item] } ?? fallback
        } set: { newValue in
            guard let at = blocks.locate(id) else { return }
            blocks[at.block].exercises[at.item] = newValue
        }
    }

    private func apply(_ pick: ExercisePick, for request: PickerRequest) {
        switch request {
        case .add: blocks.add(pick)
        case .addToSuperset(let blockID): blocks.add(pick.exerciseIDs, toBlock: blockID)
        case .swap(let id, _):
            if let exerciseID = pick.exerciseIDs.first { blocks.swap(id, to: exerciseID) }
        }
    }

    private func openTargets(for item: BlockExercise) {
        if let program {
            let cards = ProgramEditorRules.cards(of: program.program)
            if cards.count == 1, let card = cards.first {
                program.openCard(item.id, card)
            } else {
                sheet = .cycleTargets(item.id)
            }
        } else {
            sheet = .targets(item.id)
        }
    }

    private func removeExercise(_ item: BlockExercise) {
        guard let removed = withAnimation(.snappy, { blocks.removeCapturingUndo(item.id) }) else { return }
        let name = catalog.name(item.exerciseID)
        toasts.show("Removed \(name)") { blocks.restore(removed) }
    }

    private func removeBlock(_ block: WorkoutBlock) {
        guard let removed = withAnimation(.snappy, { blocks.removeBlockCapturingUndo(block.id) }) else { return }
        let label = block.groupName.lowercased()
        toasts.show("Removed \(label)") { blocks.restore(removed) }
    }

    private func dismissAndRun(_ action: @escaping @MainActor () -> Void) {
        pendingAfterSheet = action
        sheet = nil
    }

    private func runPending() {
        guard let action = pendingAfterSheet else { return }
        pendingAfterSheet = nil
        action()
    }
}

enum PickerRequest: Hashable {
    case add
    case addToSuperset(WorkoutBlock.ID)
    case swap(BlockExercise.ID, ExerciseID)

    var mode: ExercisePickerMode {
        if case .swap(_, let exerciseID) = self { .swap(exerciseID) } else { .add }
    }
}

enum EditorSheet: Hashable, Identifiable {
    case picker(PickerRequest)
    case targets(BlockExercise.ID)
    case cycleTargets(BlockExercise.ID)
    case actions(BlockExercise.ID)
    case info(ExerciseID)

    var id: Self { self }
}

/// One exercise, or a superset grouped by a flush-left bar. A block is one list row, so a reorder moves a superset whole.
private struct BlockView: View {
    let block: WorkoutBlock
    @Binding var blocks: [WorkoutBlock]
    @Binding var sheet: EditorSheet?
    @Binding var fullscreenExercise: Exercise?
    let program: ProgramDayContext?

    var body: some View {
        if block.isSuperset {
            VStack(alignment: .leading, spacing: 0) {
                ForEach(Array(block.exercises.enumerated()), id: \.element.id) { index, item in
                    ExerciseRow(
                        item: item,
                        inSuperset: true,
                        isFirstInSuperset: index == 0,
                        isLastInSuperset: index == block.exercises.count - 1,
                        blocks: $blocks,
                        sheet: $sheet,
                        fullscreenExercise: $fullscreenExercise,
                        program: program
                    )
                }
            }
            .overlay(alignment: .leading) { SupersetBar() }
            .padding(.vertical, 12)
            .feedback(self)
        } else if let item = block.exercises.first {
            ExerciseRow(
                item: item,
                inSuperset: false,
                isFirstInSuperset: false,
                isLastInSuperset: false,
                blocks: $blocks,
                sheet: $sheet,
                fullscreenExercise: $fullscreenExercise,
                program: program
            )
        }
    }
}

private struct ExerciseRow: View {
    let item: BlockExercise
    let inSuperset: Bool
    let isFirstInSuperset: Bool
    let isLastInSuperset: Bool
    @Binding var blocks: [WorkoutBlock]
    @Binding var sheet: EditorSheet?
    @Binding var fullscreenExercise: Exercise?
    let program: ProgramDayContext?

    @Environment(ExerciseCatalog.self) private var catalog
    @Environment(Toasts.self) private var toasts
    @State private var summaryMemo = ViewMemo<ExerciseSummaryKey, String>()

    var body: some View {
        let exercise = catalog.exercise(item.exerciseID)
        let name = catalog.name(item.exerciseID)
        let hasRep = exercise.map { MotionPaths.hasRep($0.id) } ?? false
        let summary = summaryMemo(ExerciseSummaryKey(item: item, program: program?.program)) {
            item.setsSummary(in: program?.program)
        }

        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .top, spacing: 0) {
                Button {
                    if let exercise, MotionPaths.hasRep(exercise.id) {
                        fullscreenExercise = exercise
                    } else {
                        sheet = .info(item.exerciseID)
                    }
                } label: {
                    ExerciseTile(exercise: exercise, badge: inSuperset ? .superset : nil)
                        .contentShape(.rect)
                }
                .buttonStyle(.borderless)
                .accessibilityLabel(hasRep ? "\(name) 3D Rep" : "\(name) Preview")

                Button {
                    sheet = .info(item.exerciseID)
                } label: {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(name)
                            .font(AppFont.rowTitle)
                            .foregroundStyle(Theme.textPrimary)
                            .multilineTextAlignment(.leading)
                            .fixedSize(horizontal: false, vertical: true)
                        Text(summary)
                            .font(AppFont.rowDetail)
                            .foregroundStyle(Theme.textSecondary)
                        if let exercise { MuscleTags(exercise: exercise) }
                    }
                    .padding(.leading, 16)
                    .frame(maxWidth: .infinity, minHeight: ExerciseTile.Size.regular.width * 1.5, alignment: .topLeading)
                    .contentShape(.rect)
                }
                .buttonStyle(.borderless)
                .accessibilityLabel(name)
                .accessibilityValue(summary)
                .accessibilityHint("Opens exercise info")
            }

            if program != nil, let note = item.note, !note.isEmpty {
                ProgramNoteView(note: note)
            }
        }
        .padding(.horizontal, Theme.margin)
        .padding(.top, inSuperset ? (isFirstInSuperset ? 0 : 6) : 10)
        .padding(.bottom, inSuperset ? (isLastInSuperset ? 0 : 6) : 10)
        .background(Theme.background)
        .rowSwipeActions(
            leading: [
                SwipeAction(title: "Swap", systemImage: "arrow.triangle.2.circlepath", tint: Theme.accent) {
                    sheet = .picker(.swap(item.id, item.exerciseID))
                },
            ],
            trailing: [
                .destructive("Remove") { remove(name: name) },
                SwipeAction(title: "Targets", systemImage: "scope") { openTargets() },
                SwipeAction(title: "More", systemImage: "ellipsis") { sheet = .actions(item.id) },
            ],
            fullSwipe: true
        )
        .clipped()
        .feedback(self)
    }

    private func openTargets() {
        if let program {
            let cards = ProgramEditorRules.cards(of: program.program)
            if cards.count == 1, let card = cards.first {
                program.openCard(item.id, card)
            } else {
                sheet = .cycleTargets(item.id)
            }
        } else {
            sheet = .targets(item.id)
        }
    }

    private func remove(name: String) {
        guard let removed = withAnimation(.snappy, { blocks.removeCapturingUndo(item.id) }) else { return }
        toasts.show("Removed \(name)") { blocks.restore(removed) }
    }
}

extension View {
    /// A full-bleed list row with no separator or insets, for flat lists whose rows manage their own margins.
    func plainRow() -> some View {
        listRowSeparator(.hidden)
            .listRowInsets(EdgeInsets())
            .listRowBackground(Color.clear)
    }
}
