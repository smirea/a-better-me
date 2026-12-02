import Feedback
import SwiftUI

/// The workout detail body that a library workout, Create Workout, and a program day share: Target Muscles, the exercise
/// list, and every edit menu. The caller adds the title, the toolbar, and the pinned button. A program day passes
/// `program`, which adds the Day / Cycle toggle, Program Note, and per-cycle targets in Exercise Options.
struct WorkoutEditor: View {
    @Binding var blocks: [WorkoutBlock]
    var program: ProgramDayContext?

    @Environment(ExerciseCatalog.self) private var catalog
    @Observe(ExerciseSettings.all) private var settings
    @Observe(AppSettings.current) private var defaults
    @State private var sheet: EditorSheet?
    @State private var fullscreenExercise: Exercise?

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
                    .plainRow()
            }
        }
        .flatPlainList()
        .sheet(item: $sheet) { sheet in
            switch sheet {
            case .picker(let request):
                ExercisePicker(mode: request.mode) { apply($0, for: request) }
            case .targets(let id):
                if let binding = binding(for: id) { SetTargetsSheet(exercise: binding, allowsWarmUp: false) }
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
            ScrollView(.horizontal) {
                HStack(spacing: 8) {
                    ForEach(targets) { target in
                        MuscleTileCard(muscle: target.muscle, details: [
                            target.exercises == 1 ? "1 exercise" : "\(target.exercises) exercises",
                            "\(target.sets.formatted(.number.precision(.fractionLength(0...1)))) sets",
                        ])
                    }
                }
                .padding(.horizontal)
            }
            .padding(.horizontal, -16)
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
        .padding(.top, 12)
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
    case info(ExerciseID)

    var id: Self { self }
}

/// One exercise, or a superset with its header and members. A block is one list row, so a reorder moves a superset whole.
private struct BlockView: View {
    let block: WorkoutBlock
    @Binding var blocks: [WorkoutBlock]
    @Binding var sheet: EditorSheet?
    @Binding var fullscreenExercise: Exercise?
    let program: ProgramDayContext?

    var body: some View {
        if block.isSuperset {
            VStack(alignment: .leading, spacing: 0) {
                supersetHeader
                ForEach(Array(block.exercises.enumerated()), id: \.element.id) { index, item in
                    if index > 0 {
                        Divider()
                            .overlay(Theme.separator)
                            .padding(.leading, ExerciseTile.Size.regular.width + 16)
                    }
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
            .padding(.leading, 15)
            .overlay(alignment: .leading) {
                Capsule()
                    .fill(Theme.textTertiary)
                    .frame(width: 3)
                    .padding(.top, 4)
                    .accessibilityHidden(true)
            }
            .padding(.vertical, 14)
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

    private var supersetHeader: some View {
        let rounds = block.exercises.map(\.sets.count).max() ?? 0
        return HStack {
            VStack(alignment: .leading, spacing: 0) {
                Text(block.groupName).font(AppFont.rowTitle)
                Text(rounds == 1 ? "1 round" : "\(rounds) rounds")
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
            }
            Spacer()
            Menu {
                Button("Add Exercises", systemImage: "plus") { sheet = .picker(.addToSuperset(block.id)) }
                Button("Ungroup Exercises", systemImage: "rectangle.split.1x2") { blocks.ungroup(block.id) }
                Button(role: .destructive) {
                    blocks.removeBlock(block.id)
                } label: {
                    Label("Remove Superset", systemImage: "minus.circle")
                    Text("Also removes all exercises from workout")
                }
            } label: {
                OptionsLabel(title: "Superset Options")
            }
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

    var body: some View {
        let exercise = catalog.exercise(item.exerciseID)
        let name = catalog.name(item.exerciseID)
        let hasRep = exercise.map { MotionPaths.hasRep($0.id) } ?? false
        let hasTargets = item.sets.contains { $0.target != nil }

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
                        if program == nil {
                            if hasTargets {
                                ForEach(Array(item.sets.enumerated()), id: \.element.id) { index, set in
                                    TargetLine(set: set, number: item.sets.number(at: index))
                                }
                            } else {
                                Text("No target set").font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary)
                            }
                        }
                        if let exercise { MuscleTags(exercise: exercise) }
                    }
                    .padding(.leading, 16)
                    .frame(maxWidth: .infinity, minHeight: ExerciseTile.Size.regular.width * 1.5, alignment: .topLeading)
                    .contentShape(.rect)
                }
                .buttonStyle(.borderless)
                .accessibilityLabel(name)
                .accessibilityHint("Opens exercise info")

                optionsMenu(hasTargets: hasTargets, program: program)
            }

            if program != nil, let note = item.note, !note.isEmpty {
                ProgramNoteView(note: note)
                    .padding(.trailing, 8)
            }
        }
        .padding(.top, inSuperset ? (isFirstInSuperset ? 6 : 10) : 10)
        .padding(.bottom, inSuperset ? (isLastInSuperset ? 0 : 10) : 10)
        .feedback(self)
    }

    private func optionsMenu(hasTargets: Bool, program: ProgramDayContext?) -> some View {
        Menu {
            Section(catalog.name(item.exerciseID)) {
                Button { sheet = .info(item.exerciseID) } label: {
                    Label("Info", systemImage: "chart.bar.fill")
                }
                if let program {
                    programTargetsMenu(program, hasTargets: hasTargets)
                } else {
                    Button { sheet = .targets(item.id) } label: {
                        Label("Targets", systemImage: "scope")
                        Text(hasTargets ? "Edit targets" : "No target set")
                    }
                }
                Menu {
                    Button("Superset with previous", systemImage: "circle.lefthalf.filled") { blocks.superset(item.id, with: .previous) }
                        .disabled(!blocks.canSuperset(item.id, with: .previous))
                    Button("Superset with next", systemImage: "circle.righthalf.filled") { blocks.superset(item.id, with: .next) }
                        .disabled(!blocks.canSuperset(item.id, with: .next))
                    if inSuperset {
                        Button("Remove from superset", systemImage: "rectangle.portrait.and.arrow.right") { blocks.detach(item.id) }
                    }
                } label: {
                    Label("Superset", systemImage: "arrow.left.arrow.right")
                }
                Button { sheet = .picker(.swap(item.id, item.exerciseID)) } label: {
                    Label("Swap", systemImage: "arrow.triangle.2.circlepath")
                }
                if let program {
                    Button { program.move(item.id) } label: {
                        Label("Move to a different day", systemImage: "arrow.up.and.down.and.arrow.left.and.right")
                    }
                    Button { program.editNote(item.id) } label: {
                        Label("Program Note", systemImage: "pin")
                    }
                }
                Button("Duplicate Exercise", systemImage: "plus.square.on.square") { blocks.duplicate(item.id) }
                Button("Remove from workout", systemImage: "minus.circle", role: .destructive) { blocks.remove(item.id) }
            }
        } label: {
            OptionsLabel(title: "Exercise Options")
        }
    }

    @ViewBuilder
    private func programTargetsMenu(_ program: ProgramDayContext, hasTargets: Bool) -> some View {
        let cards = ProgramEditorRules.cards(of: program.program)
        if cards.count == 1, let card = cards.first {
            Button { program.openCard(item.id, card) } label: {
                Label("Targets", systemImage: "scope")
                Text(hasTargets ? "Edit targets" : "No target set")
            }
        } else {
            Menu {
                ForEach(cards) { card in
                    let sets = program.program.sets(of: item, cycle: card.cycle)
                    Button { program.openCard(item.id, card) } label: {
                        Text(card.title)
                        Text(sets.map { $0.count == 1 ? "1 set" : "\($0.count) sets" } ?? "Skipped")
                    }
                }
            } label: {
                Label("Targets", systemImage: "scope")
                Text("Edit targets")
            }
        }
    }
}

struct TargetLine: View {
    let set: WorkoutSet
    let number: Int

    var body: some View {
        HStack(spacing: 6) {
            SetBadge(type: set.type, number: number, size: .compact)
            Text(set.targets.repsText)
                .font(AppFont.rowDetail)
                .foregroundStyle(Theme.textSecondary)
            Spacer()
            if let rir = set.target?.rir { RIRBadge(rir: rir) }
        }
    }
}

extension View {
    /// A full-bleed list row with no separator, for lists laid out flat without table cell chrome.
    func plainRow() -> some View {
        listRowSeparator(.hidden)
            .listRowInsets(EdgeInsets(top: 0, leading: 16, bottom: 0, trailing: 8))
            .listRowBackground(Color.clear)
    }
}
