import Feedback
import SwiftUI

extension SessionEditor {
    private static let checkboxWidth: CGFloat = 32

    func setTable(block: Int, exercise index: Int, fields: [SetField]) -> some View {
        let item = blocks[block].exercises[index]
        let previous = previousSets[item.exerciseID] ?? []
        let rows = blocks.rows(block: block, exercise: index).filter { !isHidden($0) }
        return VStack(spacing: 8) {
            HStack(spacing: 8) {
                Text("Set").frame(width: 36)
                referenceHeader.frame(maxWidth: .infinity)
                ForEach(fields, id: \.self) { Text($0.header(unit: unit)).frame(maxWidth: .infinity) }
                Button { toggleAll(block: block, exercise: index, previous: previous) } label: {
                    checkbox(item.isDone)
                }
                .frame(width: Self.checkboxWidth)
                .accessibilityLabel("Complete all sets")
            }
            .font(AppFont.medium(13))
            .foregroundStyle(Theme.textSecondary)
            if item.sets.isEmpty {
                Text("No sets yet").font(AppFont.rowDetail).foregroundStyle(Theme.textTertiary).padding(.vertical, 8)
            }
            ForEach(rows, id: \.self) { path in
                row(path, number: item.sets.number(at: path.set), fields: fields, previous: previous)
            }
            RoundIconButton("Add Set", systemImage: "plus") { addSet(block: block, exercise: index) }
                .frame(maxWidth: .infinity, alignment: .leading)
        }
        .foregroundStyle(Theme.textPrimary)
    }

    /// Warm-ups have no number; every other set counts from 1, so "W, D, +, 2, 3" as in the reference. Swiping a row
    /// left removes it, as MacroFactor Workouts' sets do.
    private func row(_ path: RowPath, number: Int, fields: [SetField], previous: [WorkoutSet]) -> some View {
        let isLogged = blocks.log(at: path) != nil
        let isSkipped = !isLogged && blocks.isSkipped(at: path)
        let value = entry(path, previous: previous)
        return HStack(spacing: 8) {
            badge(path, number: number)
            Group {
                if isSkipped {
                    Text("Skipped").font(AppFont.rowDetail).foregroundStyle(Theme.textTertiary)
                } else {
                    referenceText(path, previous: previous)
                }
            }
            .frame(maxWidth: .infinity)
            ForEach(fields, id: \.self) { field in
                cell(path, field: field, value: value)
            }
            Button { toggle(path, previous: previous) } label: { checkbox(isLogged) }
                .frame(width: Self.checkboxWidth)
                .accessibilityLabel(isLogged ? "Uncheck set" : "Check set")
        }
        .opacity((isLogged || isSkipped) && focus?.row != path ? 0.45 : 1)
        .background(Theme.background)
        .id(path)
        .rowSwipeActions(trailing: [.destructive(path.sub == nil ? "Remove Set" : "Remove") { removeRow(path) }], fullSwipe: true)
        .feedback("SetRow", data: (number: number, row: path, entry: value, logged: isLogged, skipped: isSkipped))
    }

    @ViewBuilder
    private func badge(_ path: RowPath, number: Int) -> some View {
        let set = blocks[path.block].exercises[path.exercise].sets[path.set]
        if path.sub != nil {
            Menu {
                Button("Remove", systemImage: "trash", role: .destructive) { removeRow(path) }
            } label: {
                Text("+").font(AppFont.headline(15)).frame(width: 36, height: 36).background(Theme.surfaceRaised, in: Circle())
            }
            .accessibilityLabel("Sub-set options")
        } else {
            Menu {
                Picker("Set Type", selection: setTypeBinding(path)) {
                    ForEach(SetType.allCases, id: \.self) { Text($0.title).tag($0) }
                }
                if set.type.hasSubSets {
                    Button(set.type == .drop ? "Add Drop" : "Add Myo Rep Set", systemImage: "plus") { addSubSet(path) }
                }
                if mode == .live, set.log == nil {
                    if set.skipped == true {
                        Button("Unskip Set", systemImage: "arrow.uturn.backward") { perform(.unlog(rowID: set.id), at: .now) }
                    } else {
                        Button("Skip Set", systemImage: "forward.end") { perform(.skip(rowID: set.id), at: .now) }
                    }
                }
                Button("Remove Set", systemImage: "trash", role: .destructive) { removeRow(path) }
            } label: {
                SetBadge(type: set.type, number: number)
            }
            .accessibilityLabel("Set \(set.type.badge ?? "\(number)") options")
        }
    }

    /// "Auto ⇄" or "Previous ⇄"; tapping switches. A past session has no suggestions, so its header is plain.
    @ViewBuilder
    private var referenceHeader: some View {
        if mode == .live {
            Button {
                store.referenceColumn = reference == .auto ? .previous : .auto
            } label: {
                HStack(spacing: 4) {
                    Text(reference == .auto ? "Auto" : "Previous")
                    Image(systemName: "arrow.left.arrow.right").imageScale(.small)
                }
            }
            .accessibilityLabel("Reference column")
            .accessibilityValue(reference == .auto ? "Auto" : "Previous")
        } else {
            Text("Previous")
        }
    }

    private func referenceText(_ path: RowPath, previous: [WorkoutSet]) -> some View {
        let auto = reference == .auto ? suggestion(for: path) : nil
        let isEstimatedAuto = auto?.isEstimated == true && isEstimatedWeight(path)
        let lines: (main: String?, rir: Int?, empty: String) = switch reference {
        case .auto:
            auto.map { suggestion in
                var values = suggestion
                values.rir = nil
                return (values.autoText(unit: unit), suggestion.rir, "No Target")
            } ?? (nil, nil, "No Target")
        case .previous:
            SessionFlow.previousLog(for: path, in: blocks, previous: previous).map { (Self.summary(of: $0, unit: unit), $0.rir, "") } ?? (nil, nil, "No Previous")
        }
        return VStack(spacing: 0) {
            if isEstimatedAuto, let auto, let weight = auto.weight {
                HStack(spacing: 0) {
                    Text("\(SetSuggestion.format(weight)) \(unit.rawValue)").font(AppFont.rowDetailItalic)
                    if let reps = SetSuggestion.repsText(min: auto.repsMin, max: auto.repsMax) {
                        Text(" · \(reps)")
                    }
                }
                if let rir = lines.rir { Text("\(RIR.text(rir)) RIR").foregroundStyle(Theme.textSecondary) }
            } else if let main = lines.main {
                Text(main)
                if let rir = lines.rir { Text("\(RIR.text(rir)) RIR").foregroundStyle(Theme.textSecondary) }
            } else {
                Text(lines.empty).foregroundStyle(Theme.textTertiary)
            }
        }
        .font(AppFont.rowDetail)
        .lineLimit(1)
        .minimumScaleFactor(0.8)
    }

    /// "40 kg · 8", "40 kg · 8 + 2" with partials, or the weight or the reps alone when only one was logged.
    static func summary(of log: SetLog, unit: WeightUnit) -> String {
        let weight = log.weightKg.map { "\(unit.label(kg: $0))" }
        let reps = log.reps.map { full in
            if let partial = log.partialReps, partial > 0 { "\(full) + \(partial)" } else { String(full) }
        }
        let duration = log.durationSeconds.map { $0.minuteSecond }
        let distance = log.distanceMeters.map { Measurement(value: $0, unit: UnitLength.meters).formatted(.measurement(width: .abbreviated)) }
        return [weight, reps ?? duration, distance].compactMap { $0 }.joined(separator: " · ")
    }

    private func cell(_ path: RowPath, field: SetField, value: SetEntry) -> some View {
        let isFocused = focus?.row == path && focus?.field == field
        let text = if let focus, isFocused { focusText(focus, value: value) } else { field.display(value, unit: unit) }
        let isEstimated = field.isWeight && !text.isEmpty && isEstimatedWeight(path)
        return Button {
            focus = KeypadFocus(row: path, field: field, entry: value, unit: unit)
        } label: {
            Text(text)
                .font(isEstimated ? AppFont.mediumItalic(16) : AppFont.medium(16))
                .foregroundStyle(isFocused && focus?.replacesOnType == true ? Theme.accent : Theme.textPrimary)
                .frame(maxWidth: .infinity, minHeight: 36)
                .background(Theme.surfaceRaised, in: RoundedRectangle(cornerRadius: Theme.tinyCornerRadius))
                .overlay {
                    if isFocused { RoundedRectangle(cornerRadius: Theme.tinyCornerRadius).strokeBorder(Theme.textPrimary, lineWidth: 2) }
                }
                .overlay(alignment: .bottomTrailing) {
                    if field.isReps, value.rir != nil || (path.sub == nil && blocks[path.block].exercises[path.exercise].sets[path.set].type != .warmUp) {
                        RIRBadge(rir: value.rir).offset(x: 6, y: 6)
                    }
                }
        }
        .accessibilityLabel("\(field.header(unit: unit)) \(text)")
        .accessibilityValue(isEstimated ? "Estimated" : "")
    }

    /// While typing partials the full count stays visible: "8 + 2|".
    private func focusText(_ focus: KeypadFocus, value: SetEntry) -> String {
        focus.partial ? "\(value.reps.map(String.init) ?? "") + \(focus.text)" : focus.text
    }

    private func checkbox(_ isOn: Bool) -> some View {
        Image(systemName: isOn ? "checkmark.square.fill" : "square")
            .font(.title3)
            .foregroundStyle(isOn ? Theme.textPrimary : Theme.textSecondary)
            .frame(width: Self.checkboxWidth, height: 36)
    }

    /// Hide Completed Sets folds checked warm-ups behind the Warm Up chip's badge.
    func isHidden(_ path: RowPath) -> Bool {
        guard mode == .live, defaults.workout.warmUp.hideCompletedSets else { return false }
        let set = blocks[path.block].exercises[path.exercise].sets[path.set]
        return set.type == .warmUp && set.isCompleted
    }

    func hiddenWarmUpCount(block: Int, exercise index: Int) -> Int {
        blocks.rows(block: block, exercise: index).count(where: isHidden)
    }

    func entry(_ path: RowPath, previous: [WorkoutSet]) -> SetEntry {
        SessionFlow.entry(
            for: path, in: blocks, drafts: drafts, previous: previous,
            suggestions: mode == .live ? store.suggestions : [:], appliedRows: store.appliedRows, settings: defaults
        )
    }

    func suggestion(for path: RowPath) -> SetSuggestion? {
        guard mode == .live else { return nil }
        return store.suggestions[blocks[path.block].exercises[path.exercise].id]?[blocks.rowID(at: path)]
    }

    /// True while a row still shows its untouched cross-exercise estimated weight.
    func isEstimatedWeight(_ path: RowPath) -> Bool {
        guard mode == .live, defaults.workout.progression.initialFill == .smartProgression else { return false }
        guard blocks.log(at: path) == nil else { return false }
        let id = blocks.rowID(at: path)
        guard !store.confirmedWeightRows.contains(id) else { return false }
        guard let suggestion = suggestion(for: path), suggestion.isEstimated, suggestion.prefill.weight != nil else { return false }
        return true
    }

    /// Active estimate banner/note for an exercise with no logged working sets and at least one untouched estimated weight.
    func activeEstimate(block: Int, exercise index: Int) -> WeightEstimate? {
        guard mode == .live, defaults.workout.progression.initialFill == .smartProgression else { return nil }
        let item = blocks[block].exercises[index]
        let hasLoggedWorking = item.sets.contains { $0.type.isWorking && $0.isCompleted }
        guard !hasLoggedWorking, let estimate = store.estimates[item.id] else { return nil }
        return blocks.rows(block: block, exercise: index).contains(where: isEstimatedWeight) ? estimate : nil
    }

    private func update(_ path: RowPath, _ change: (inout SetEntry) -> Void) {
        guard blocks.contains(path) else { return }
        var value = entry(path, previous: previousSets(for: path))
        change(&value)
        if let log = blocks.log(at: path) {
            blocks.setLog(value.log(at: log.completedAt), at: path)
        } else {
            drafts[blocks.rowID(at: path)] = value
        }
    }

    /// `date` is when the set was done: now for a tap, earlier for a set the watch logged while the phone was away.
    private func toggle(_ path: RowPath, previous: [WorkoutSet], at date: Date = .now) {
        let id = blocks.rowID(at: path)
        let keypadOpen = focus != nil
        if let log = blocks.log(at: path) {
            drafts[id] = SetEntry(log)
            if mode == .live { store.confirmedWeightRows.insert(id) }
            blocks.setLog(nil, at: path)
            return
        }
        blocks.setLog(entry(path, previous: previous).log(at: date), at: path)
        drafts[id] = nil
        guard mode == .live else { return }
        applyProgression(to: blocks[path.block].exercises[path.exercise].id)
        let step = SessionFlow.afterCompleting(path, in: blocks, settings: defaults.workout.flow, rest: restSeconds)
        if let seconds = step.restSeconds { store.startRest(seconds: seconds, alerts: defaults.workout.rest, from: date) }
        if let next = step.next, next != current { withAnimation { current = next } }
        if keypadOpen { focus = SessionFlow.rowAfter(path, step: step, in: blocks).flatMap { firstFieldFocus($0) } }
    }

    private func firstFieldFocus(_ path: RowPath) -> KeypadFocus? {
        let exercise = catalog.exercise(blocks[path.block].exercises[path.exercise].exerciseID)
        guard let field = SetField.fields(for: exercise).first else { return nil }
        return KeypadFocus(row: path, field: field, entry: entry(path, previous: previousSets(for: path)), unit: unit)
    }

    func perform(_ command: LiveWorkoutCommand, at date: Date) {
        switch command {
        case .log(let id, let values):
            guard let path = blocks.path(of: id), blocks.log(at: path) == nil else { return }
            let previous = previousSets(for: path)
            drafts[id] = SetEntry(values, keeping: entry(path, previous: previous))
            toggle(path, previous: previous, at: date)
        case .unlog, .edit, .skip, .addSet:
            switch blocks.apply(command, at: date) {
            case .unlogged(let path, let log):
                let id = blocks.rowID(at: path)
                drafts[id] = SetEntry(log)
                if mode == .live { store.confirmedWeightRows.insert(id) }
            case .skipped(let path):
                guard mode == .live, let next = SessionFlow.afterSkipping(path, in: blocks, settings: defaults.workout.flow), next != current else { return }
                withAnimation { current = next }
            case .logged, .added, .none:
                break
            }
        case .select(let exerciseID):
            if blocks.locate(exerciseID) != nil { withAnimation { current = exerciseID } }
        case .adjustRest, .skipRest, .pause, .resume, .finish:
            return
        }
    }

    private func restSeconds(_ item: BlockExercise, _ set: WorkoutSet) -> Int {
        item.restSeconds(after: set, exercise: catalog.exercise(item.exerciseID), settings: .of(item.exerciseID, in: exerciseSettings), defaults: defaults)
    }

    /// The header checkbox logs every open row with its values, or reopens all of them when everything is logged or
    /// skipped. Skipped rows are never logged by it: reopening clears their skip, and logging the rest passes them by.
    private func toggleAll(block: Int, exercise index: Int, previous: [WorkoutSet]) {
        let rows = blocks.rows(block: block, exercise: index)
        if blocks[block].exercises[index].isDone {
            for path in rows {
                if blocks.log(at: path) != nil {
                    toggle(path, previous: previous)
                } else {
                    blocks.setSkipped(false, at: path)
                }
            }
            return
        }
        let now = Date.now
        for path in rows where blocks.log(at: path) == nil && !blocks.isSkipped(at: path) {
            blocks.setLog(entry(path, previous: previous).log(at: now), at: path)
            drafts[blocks.rowID(at: path)] = nil
        }
        let partner = blocks[block].exercises.first { !$0.isDone }
        guard mode == .live else { return }
        let next: BlockExercise.ID? = if let partner {
            defaults.workout.supersetAutoScroll ? partner.id : nil
        } else if defaults.workout.exerciseAutoNext {
            SessionFlow.nextIncomplete(after: block, in: blocks)
        } else {
            nil
        }
        if let next { withAnimation { current = next } }
    }

    private func setTypeBinding(_ path: RowPath) -> Binding<SetType> {
        Binding {
            blocks[path.block].exercises[path.exercise].sets[path.set].type
        } set: { type in
            blocks[path.block].exercises[path.exercise].sets[path.set].type = type
            if type.hasSubSets, blocks[path.block].exercises[path.exercise].sets[path.set].subSets.isEmpty {
                addSubSet(path)
            }
        }
    }

    private func addSubSet(_ path: RowPath) {
        blocks[path.block].exercises[path.exercise].sets[path.set].subSets.append(SubSet())
    }

    func addSet(block: Int, exercise index: Int) {
        blocks.addSet(to: blocks[block].exercises[index].id, id: UUID())
    }

    private func removeRow(_ path: RowPath) {
        focus = nil
        if let sub = path.sub {
            blocks[path.block].exercises[path.exercise].sets[path.set].subSets.remove(at: sub)
        } else {
            blocks[path.block].exercises[path.exercise].sets.remove(at: path.set)
        }
    }

    /// Warm-ups go after any existing ones, before the first working set.
    func addWarmUps(_ warmUps: [(weightKg: Double?, reps: Int?)], block: Int, exercise index: Int) {
        var sets = blocks[block].exercises[index].sets
        let insertAt = sets.firstIndex { $0.type.isWorking } ?? sets.count
        let new = warmUps.map { WorkoutSet(type: .warmUp, target: SetTarget(repsMin: $0.reps, repsMax: $0.reps, weightKg: $0.weightKg)) }
        sets.insert(contentsOf: new, at: insertAt)
        blocks[block].exercises[index].sets = sets
    }

    /// What the first working set would log, with the exercise's warm-up settings; the calculator scales from it.
    func warmUpContext(block: Int, exercise index: Int) -> WarmUpContext {
        let item = blocks[block].exercises[index]
        let exercise = catalog.exercise(item.exerciseID)
        let overrides = ExerciseSettings.of(item.exerciseID, in: exerciseSettings)?.overrides
        let settings = defaults.workout.warmUp
        var context = WarmUpContext(
            loadable: loadable(for: item),
            scheme: overrides?.warmUpScheme ?? settings.scheme(for: Exercise.restCategory(of: exercise)),
            automation: overrides?.warmUpAutomation ?? settings.automation,
            simplifyPlates: settings.simplifyPlates
        )
        if let set = item.sets.firstIndex(where: { $0.type.isWorking }) {
            let value = entry(RowPath(block: block, exercise: index, set: set), previous: previousSets[item.exerciseID] ?? [])
            context.workingWeightKg = value.weightKg
            context.reps = value.reps ?? item.sets[set].target?.repsMax
            context.rir = value.rir
        }
        let muscles = Set(exercise?.primaryMuscles ?? [])
        let earlier = blocks.flatMap(\.exercises).prefix { $0.id != item.id }
        context.isFresh = !earlier.contains { other in
            other.sets.contains { $0.type.isWorking && $0.isCompleted }
                && !muscles.isDisjoint(with: catalog.exercise(other.exerciseID)?.primaryMuscles ?? [])
        }
        return context
    }

    /// Warm-Up Automation: exercises that track weight and have no warm-ups yet get their calculated rows.
    func automateWarmUps() {
        guard mode == .live, !store.didAutomateWarmUps.contains(session.id) else { return }
        store.didAutomateWarmUps.insert(session.id)
        for (b, block) in blocks.enumerated() {
            for (e, item) in block.exercises.enumerated() {
                guard SetField.fields(for: catalog.exercise(item.exerciseID)).contains(where: \.isWeight),
                      !item.sets.contains(where: { $0.type == .warmUp }) else { continue }
                let context = warmUpContext(block: b, exercise: e)
                guard context.automation != .none else { continue }
                let rows = SessionFlow.warmUps(context, mode: context.automation == .smart ? .smart : .scheme, unit: unit)
                guard !rows.isEmpty else { continue }
                addWarmUps(rows.map { ($0.weightKg, $0.reps) }, block: b, exercise: e)
                store.invalidateSuggestions(for: item.id)
            }
        }
    }

    func remove(_ id: BlockExercise.ID) {
        blocks.remove(id)
        current = SessionFlow.initialExercise(in: blocks)
    }

    /// The builder's swap keeps sets and targets; mid-session it also drops what was logged against the old exercise.
    func swap(_ id: BlockExercise.ID, to exerciseID: ExerciseID) {
        store.invalidateSuggestions(for: id)
        blocks.swap(id, to: exerciseID)
        guard let at = blocks.locate(id) else { return }
        blocks[at.block].exercises[at.item].sets = blocks[at.block].exercises[at.item].sets.map(\.planned)
    }

    func add(_ pick: ExercisePick) {
        let existing = Set(blocks.flatMap(\.exercises).map(\.id))
        blocks.add(pick)
        current = blocks.flatMap(\.exercises).first { !existing.contains($0.id) }?.id ?? current
    }

    func keypad(for focus: KeypadFocus) -> some View {
        let rir = blocks.contains(focus.row) ? entry(focus.row, previous: previousSets(for: focus.row)).rir : nil
        let hasPlates = focus.field.isWeight && blocks.contains(focus.row) && loading(at: focus.row)?.plates != nil
        return Keypad(field: focus.field, rir: rir, partial: focus.partial, plates: hasPlates ? store.platesExpanded : nil) { handle($0) }
            .transition(.move(edge: .bottom))
    }

    private func previousSets(for path: RowPath) -> [WorkoutSet] {
        previousSets[blocks[path.block].exercises[path.exercise].exerciseID] ?? []
    }

    private func handle(_ key: KeypadKey) {
        guard var state = focus, blocks.contains(state.row) else { return focus = nil }
        switch key {
        case let .character(character): state.type(character)
        case .backspace: state.backspace()
        case .decrement, .increment:
            if let loading = loading(at: state.row) {
                guard let next = loading.step(from: Double(state.text) ?? 0, up: key.isIncrement) else { return }
                state.set(next)
            } else {
                let increment = unit.plateIncrement
                state.set((Double(state.text) ?? 0) + (key.isIncrement ? increment : -increment))
            }
        case .plates:
            store.platesExpanded.toggle()
            return
        case let .rir(value):
            update(state.row) { $0.rir = value }
            return
        case let .partial(partial):
            focus = KeypadFocus(row: state.row, field: state.field, entry: entry(state.row, previous: previousSets(for: state.row)), unit: unit, partial: partial)
            return
        case .dismiss:
            focus = nil
            return
        case .next:
            focus = nextFocus(after: state)
            return
        case .done:
            if blocks.log(at: state.row) == nil { toggle(state.row, previous: previousSets(for: state.row)) }
            if focus?.row == state.row { focus = nil }
            return
        }
        let before = entry(state.row, previous: previousSets(for: state.row))
        if mode == .live, state.field.isWeight { store.confirmedWeightRows.insert(blocks.rowID(at: state.row)) }
        update(state.row) { state.apply(to: &$0, unit: unit) }
        focus = state
        if !state.partial { propagate(state.field, from: state.row, before: before) }
    }

    /// Propagate Changes: the edited weight or reps also lands in the later open rows that showed the same value.
    private func propagate(_ field: SetField, from path: RowPath, before: SetEntry) {
        guard defaults.workout.propagateChanges, field.isWeight || field.isReps, blocks.log(at: path) == nil else { return }
        let previous = previousSets(for: path)
        let after = field.text(entry(path, previous: previous), unit: unit)
        let rows = blocks.rows(block: path.block, exercise: path.exercise)
        let targets = SessionFlow.propagationTargets(from: path, rows: rows, isOpen: { blocks.log(at: $0) == nil }) {
            $0 == path ? field.text(before, unit: unit) : field.text(entry($0, previous: previous), unit: unit)
        }
        for target in targets {
            if mode == .live, field.isWeight { store.confirmedWeightRows.insert(blocks.rowID(at: target)) }
            update(target) { field.apply(after, to: &$0, unit: unit) }
        }
    }

    /// → moves to the next field in the row, then to the first field of the next row.
    private func nextFocus(after state: KeypadFocus) -> KeypadFocus? {
        let item = blocks[state.row.block].exercises[state.row.exercise]
        let fields = SetField.fields(for: catalog.exercise(item.exerciseID))
        let rows = blocks.rows(block: state.row.block, exercise: state.row.exercise)
        var path = state.row
        var fieldIndex = (fields.firstIndex(of: state.field) ?? 0) + 1
        if fieldIndex == fields.count {
            guard let rowIndex = rows.firstIndex(of: path), let next = rows[safe: rowIndex + 1] else { return nil }
            path = next
            fieldIndex = 0
        }
        return KeypadFocus(row: path, field: fields[fieldIndex], entry: entry(path, previous: previousSets(for: path)), unit: unit)
    }
}

private extension KeypadKey {
    var isIncrement: Bool { if case .increment = self { true } else { false } }
}
