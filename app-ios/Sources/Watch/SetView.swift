import SwiftUI
import WatchKit

/// The set to do next: the exercise, its sets as dots, a pill per value with the RIR circle, and the plates for
/// plate-loaded equipment. Tap a pill and turn the Digital Crown to change it; the big button logs the set with those
/// values, and the one beside it skips the set unlogged. Below the fold, the exercise's rep loops full width, then its
/// logged sets edit the same way.
struct SetView: View {
    let workout: WatchWorkout
    let path: RowPath
    let showExercises: () -> Void

    @State private var rowID: UUID?
    @State private var values: LiveValues
    @State private var focus: LiveField
    @State private var plan: PlatePlan?
    @FocusState private var crownTarget: CrownTarget?

    /// The row's values from the start, so the pills set the crown from them rather than from blanks.
    init(workout: WatchWorkout, path: RowPath, showExercises: @escaping () -> Void) {
        self.workout = workout
        self.path = path
        self.showExercises = showExercises
        let row = workout.set(at: path)
        _rowID = State(initialValue: row.id)
        _values = State(initialValue: row.values)
        _focus = State(initialValue: row.editable.first ?? .reps)
    }

    private var row: LiveSet { workout.set(at: path) }
    private var item: BlockExercise { workout.blocks[path.block].exercises[path.exercise] }

    var body: some View {
        ScrollView {
            VStack(spacing: 0) {
                VStack(spacing: 0) {
                    VStack(spacing: SetMetrics.spacing) {
                        Button(action: showExercises) {
                            SetHeader(workout: workout, path: path, row: row)
                        }
                        .buttonStyle(.plain)
                        .accessibilityHint("Shows the workout's exercises")
                        EditablePills(
                            set: row, values: $values, focus: $focus, unit: workout.unit,
                            loadableKg: workout.exercise(item.exerciseID).loadableWeightsKg, target: .current, crownTarget: $crownTarget
                        )
                        if let plan, let plates = row.plates { PlatesRow(plan: plan, plates: plates, unit: workout.unit) }
                    }
                    Spacer(minLength: 4)
                    actions
                }
                .pageHeight()
                RepUnderFold(exerciseID: item.exerciseID)
                LoggedSets(workout: workout, block: path.block, exercise: path.exercise, crownTarget: $crownTarget)
            }
        }
        .scrollIndicators(.hidden)
        .onAppear {
            updatePlan()
            crownTarget = .current
        }
        .onChange(of: row.id) { load() }
        // A draft from the rest screen, which can land just after this screen appears, or from the phone's set table.
        // Fields changed here keep their values.
        .onChange(of: row.values) { old, drafted in
            guard row.id == rowID else { return }
            for field in row.editable where MetricScale.value(of: field, in: values) == MetricScale.value(of: field, in: old) {
                MetricScale.set(MetricScale.value(of: field, in: drafted), of: field, in: &values)
            }
        }
        .onChange(of: values.weightKg) { updatePlan() }
        .onChange(of: row.plates) { updatePlan() }
    }

    /// In the page itself rather than the bottom toolbar, which pinned them to the screen's rounded bottom edge over the
    /// page dots. Glass button styles hold a 52 pt minimum on watchOS that `controlSize` doesn't lower, so these are
    /// plain buttons drawn as glass, shorter: the plates line needed the room.
    private var actions: some View {
        HStack(spacing: 6) {
            GlassButton(label: "Skip set", width: 48, action: skipSet) {
                Image(systemName: "forward.end.fill").font(.system(size: 15, weight: .semibold))
            }
            GlassButton(label: "Log set", tint: Theme.accent, action: logSet) {
                Label(logTitle, systemImage: "checkmark")
                    .font(AppFont.headline(16))
                    .lineLimit(1)
                    .minimumScaleFactor(0.7)
                    .padding(.horizontal, 8)
            }
        }
    }

    private var logTitle: String {
        switch row.setType {
        case .warmUp: "Log Warm-Up"
        case .drop where row.isSubRow: "Log Drop"
        default: "Log Set"
        }
    }

    private func logSet() {
        WatchModel.shared.act(.log(rowID: row.id, values: values))
    }

    private func skipSet() {
        WatchModel.shared.act(.skip(rowID: row.id))
    }

    private func load() {
        guard row.id != rowID else { return }
        let sameExercise = rowID.flatMap { workout.blocks.path(of: $0) }.map { workout.blocks[$0.block].exercises[$0.exercise].id == item.id } ?? false
        rowID = row.id
        values = row.values
        if !sameExercise || !row.editable.contains(focus) { focus = row.editable.first ?? .reps }
        crownTarget = .current
        updatePlan()
    }

    private func updatePlan() {
        let next = row.platePlan(values: values, unit: workout.unit)
        if next != plan { plan = next }
    }
}

/// A capsule of glass at the set screen's button height, with a tint for the primary one.
struct GlassButton<Label: View>: View {
    let label: String
    var tint: Color?
    var width: CGFloat?
    let action: () -> Void
    @ViewBuilder var content: Label

    var body: some View {
        Button(action: action) {
            content
                .frame(width: width)
                .frame(maxWidth: width == nil ? .infinity : nil, minHeight: SetMetrics.buttonHeight)
                .contentShape(.capsule)
        }
        .buttonStyle(.plain)
        .glassEffect(tint.map { .regular.tint($0).interactive() } ?? .regular.interactive(), in: .capsule)
        .accessibilityLabel(label)
    }
}

/// The plates for the shown weight, with the bar button beside them where the session's gym keeps that choice.
struct PlatesRow: View {
    let plan: PlatePlan
    let plates: LivePlates
    let unit: WeightUnit
    var size: CGFloat = SetMetrics.isCompact ? 13 : 14
    var togglesBase = true

    var body: some View {
        HStack(spacing: 6) {
            if togglesBase, plates.togglesBase, let baseID = plates.baseID {
                BarToggle(counts: plates.countsBase, isBar: plates.isBar) {
                    WatchModel.shared.act(.countBase(baseID: baseID, counts: !plates.countsBase))
                }
            }
            PlateLine(plan: plan, unit: unit, size: size)
        }
    }
}

/// The rep at the screen's full width, first under the fold of the set and rest screens, clear of the page dots.
struct RepUnderFold: View {
    let exerciseID: ExerciseID

    var body: some View {
        MotionLoop(exerciseID: exerciseID)
            .aspectRatio(CGFloat(3) / 2, contentMode: .fit)
            .frame(maxWidth: .infinity)
            .padding(.top, 30)
    }
}

extension View {
    /// The page's first screen: the set or rest fills the visible height, so what scrolls in below sits under the fold.
    /// The page container proposes no height, so a flexible frame stayed at the content's size, centered.
    func pageHeight() -> some View {
        containerRelativeFrame(.vertical, alignment: .top) { height, _ in height + SetMetrics.bottomOverhang }
    }
}

extension LiveSet {
    func platePlan(values: LiveValues, unit: WeightUnit) -> PlatePlan? {
        plates?.plan(weightKg: values.weightKg, unit: unit)
    }
}

/// The exercise, then one row with a superset member's letter, the exercise's sets as dots, and the set type.
struct SetHeader: View {
    let workout: WatchWorkout
    let path: RowPath
    let row: LiveSet

    var body: some View {
        let block = workout.blocks[path.block]
        let item = block.exercises[path.exercise]
        VStack(spacing: 4) {
            Text(row.exerciseName)
                .font(AppFont.headline(15))
                .multilineTextAlignment(.center)
                .lineLimit(SetMetrics.isCompact ? 1 : 2)
                .minimumScaleFactor(SetMetrics.isCompact ? 0.7 : 0.8)
                .fixedSize(horizontal: false, vertical: true)
            HStack(spacing: 5) {
                if block.isSuperset { MemberBadge(member: path.exercise) }
                SetDots(sets: item.sets, current: path.set)
                if let title = row.setType.title(isSubRow: row.isSubRow) {
                    Text(title).font(AppFont.headline(9)).foregroundStyle(row.setType.tint).lineLimit(1)
                }
            }
        }
    }
}

/// The set screen's sizes. Under 230 pt tall (40 to 44 mm) the name takes one line and the pills and buttons slim down,
/// so the plates line and both buttons fit; 45 mm and up keep the full sizes.
enum SetMetrics {
    static let screenHeight = WKInterfaceDevice.current().screenBounds.height
    static let isCompact = screenHeight < 230
    static let spacing: CGFloat = isCompact ? 4 : 5
    static let pillHeight: CGFloat = isCompact ? 38 : 44
    static let buttonHeight: CGFloat = isCompact ? 36 : 40
    /// How far the page runs into the bottom safe area. From 45 mm up it reserves about 35 pt for the page dots, twice
    /// what they need; on smaller screens it is already tight.
    static let bottomOverhang: CGFloat = isCompact ? 0 : 14
}

/// A superset or circuit member's letter, A for the first.
struct MemberBadge: View {
    let member: Int

    var body: some View {
        Text(String(UnicodeScalar(UInt8(65 + member))))
            .font(AppFont.headline(10))
            .foregroundStyle(.black)
            .frame(width: 18, height: 18)
            .background(Theme.lavender, in: RoundedRectangle(cornerRadius: 5))
            .accessibilityLabel("Superset exercise \(String(UnicodeScalar(UInt8(65 + member))))")
    }
}

/// One dot per set: logged ones filled, skipped ones dim, the current one white with its number, warm-ups marked W.
struct SetDots: View {
    let sets: [WorkoutSet]
    let current: Int

    var body: some View {
        HStack(spacing: 4) {
            ForEach(Array(sets.prefix(8).enumerated()), id: \.element.id) { index, set in
                let isCurrent = index == current
                let isSkipped = set.skipped == true && !set.isCompleted
                Text(set.type.badge ?? "\(sets.number(at: index))")
                    .font(AppFont.headline(10))
                    .foregroundStyle(isCurrent ? .black : isSkipped ? Theme.textTertiary : set.isDone ? Theme.textPrimary : Theme.textSecondary)
                    .strikethrough(isSkipped && !isCurrent)
                    .frame(width: 18, height: 18)
                    .background(isCurrent ? Theme.textPrimary : set.isDone && !isSkipped ? Theme.accent : Theme.surfaceRaised, in: Circle())
                    .opacity(isSkipped && !isCurrent ? 0.6 : 1)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Set \(current + 1) of \(sets.count)")
    }
}

extension SetType {
    /// The caption beside a set that isn't a standard one, as on MF's rest card.
    func title(isSubRow: Bool = false) -> String? {
        switch self {
        case .standard: nil
        case .warmUp: "WARM-UP"
        case .drop: isSubRow ? "DROP" : "DROP SET"
        case .myo: isSubRow ? "MYO REP" : "MYO SET"
        case .failure: "TO FAILURE"
        }
    }

    var tint: Color {
        switch self {
        case .warmUp: Theme.amber
        case .failure: Theme.destructive
        default: Theme.accent
        }
    }
}

/// Whether the plate math counts the bar (or a machine's base), the watch's tap on the phone calculator's struck-through
/// bar. It writes the same setting for that machine in the session's gym, so both devices follow it. A barbell drawn
/// like the calculator's sleeve, lit while the bar counts.
struct BarToggle: View {
    let counts: Bool
    let isBar: Bool
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: 1.5) {
                plate(9)
                plate(13)
                Rectangle().frame(width: 9, height: 2)
                plate(13)
                plate(9)
            }
            .foregroundStyle(counts ? Theme.textPrimary : Theme.textTertiary)
            .frame(width: 40, height: SetMetrics.isCompact ? 20 : 24)
            .background(counts ? Theme.accent.opacity(0.32) : Theme.surfaceRaised, in: .capsule)
            .contentShape(.capsule)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(isBar ? "Bar" : "Base")
        .accessibilityValue(counts ? "Counted" : "Left out")
        .accessibilityHint(counts ? "Leaves it out so the plates make the weight" : "Counts it again")
    }

    private func plate(_ height: CGFloat) -> some View {
        RoundedRectangle(cornerRadius: 1).frame(width: 2.5, height: height)
    }
}
