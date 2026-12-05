import SwiftUI

/// What the Digital Crown edits on a page: the set to do next, the set after a rest, or one logged set in the list under
/// it. Nothing focused leaves the crown to scroll the page.
enum CrownTarget: Hashable {
    case current
    case upNext
    case logged(UUID)
}

/// A set's values as pills, with RIR as the phone's circle on the reps pill's corner. Tapping a pill or the circle picks
/// what the crown changes; `focus` is outlined. Without `onTap` it only shows the values.
struct SetPills: View {
    let set: LiveSet
    let values: LiveValues
    let unit: WeightUnit
    var focus: LiveField?
    var height: CGFloat = SetMetrics.pillHeight
    var onTap: ((LiveField) -> Void)?
    /// VoiceOver's swipe up or down on one value, by a step.
    var onAdjust: ((LiveField, Int) -> Void)?

    var body: some View {
        HStack(spacing: 6) {
            ForEach(set.pills, id: \.self) { field in
                MetricPill(field: field, values: values, unit: unit, height: height, isFocused: field == focus, action: onTap.map { tap in { tap(field) } })
                    .adjustable(onAdjust.map { adjust in { adjust(field, $0) } })
                    .overlay(alignment: .bottomTrailing) {
                        if field == .reps, set.showsRIR(values) { badge }
                    }
            }
        }
        // The circle hangs off the reps pill's corner, as on the phone's set table.
        .padding(.trailing, set.pills.last == .reps && set.showsRIR(values) ? 6 : 0)
    }

    private var badge: some View {
        let isFocused = focus == .rir
        let size: CGFloat = height < 36 ? 18 : 22
        let circle = RIRBadge(rir: values.rir, size: size)
            .padding(2)
            .overlay { if isFocused { Circle().strokeBorder(Theme.textPrimary, lineWidth: 2) } }
            .scaleEffect(isFocused ? 1.2 : 1)
            // A bigger target than the circle, which is small for a fingertip.
            .padding(6)
            .contentShape(.circle)
        return Group {
            // A disabled button would dim the read-only circle.
            if let onTap {
                Button { onTap(.rir) } label: { circle }.buttonStyle(.plain)
            } else {
                circle
            }
        }
        .adjustable(onAdjust.map { adjust in { adjust(.rir, $0) } })
        .offset(x: 12, y: 12)
        .animation(.snappy(duration: 0.15), value: isFocused)
    }
}

private extension View {
    @ViewBuilder func adjustable(_ step: ((Int) -> Void)?) -> some View {
        if let step {
            accessibilityAdjustableAction { step($0 == .increment ? 1 : -1) }
        } else {
            self
        }
    }
}

/// `SetPills` with the crown wired in: tap a pill or the RIR circle, then turn the crown to change it. Weight steps
/// through what the exercise's equipment loads in the gym, else 2.5 lb or 1.25 kg; RIR runs 0 to 6+.
struct EditablePills: View {
    let set: LiveSet
    @Binding var values: LiveValues
    @Binding var focus: LiveField
    let unit: WeightUnit
    let loadableKg: [Double]?
    let target: CrownTarget
    var crownTarget: FocusState<CrownTarget?>.Binding
    var height: CGFloat = SetMetrics.pillHeight

    @State private var crown = 0.0
    /// The scale index the shown value sits nearest, so focusing a pill doesn't snap an untidy value.
    @State private var crownIndex = 0
    /// A rest's next set and a logged set take the crown only once tapped. watchOS hands the crown to the first
    /// focusable view, and a rest screen's logged sets took it from the page's scrolling.
    @State private var wantsCrown = false

    private var scale: [Double] { MetricScale.values(for: focus, unit: unit, loadableKg: loadableKg) }
    private var isActive: Bool { crownTarget.wrappedValue == target }

    var body: some View {
        SetPills(set: set, values: values, unit: unit, focus: isActive ? focus : nil, height: height, onTap: { field in
            focus = field
            wantsCrown = true
            syncCrown()
            // Focus lands once the view is focusable, which this tap just made it.
            Task { crownTarget.wrappedValue = target }
        }, onAdjust: { field, delta in
            focus = field
            adjust(field, by: delta)
        })
        .focusable(target == .current || wantsCrown)
        .focused(crownTarget, equals: target)
        .onChange(of: crownTarget.wrappedValue) { _, focused in
            if focused != target { wantsCrown = false }
        }
        .digitalCrownRotation(
            $crown, from: 0, through: Double(max(scale.count - 1, 0)), by: 1,
            sensitivity: .medium, isContinuous: false, isHapticFeedbackEnabled: true
        )
        .accessibilityElement(children: .contain)
        .onAppear { syncCrown() }
        .onChange(of: set.id) { syncCrown() }
        .onChange(of: focus) { syncCrown() }
        // The bar button changes the loadable weights under the crown, which would otherwise jump from its old index.
        .onChange(of: loadableKg) { syncCrown() }
        .onChange(of: crown) { _, crown in
            let index = min(max(Int(crown.rounded()), 0), scale.count - 1)
            guard index != crownIndex, scale.indices.contains(index) else { return }
            crownIndex = index
            MetricScale.set(scale[index], of: focus, in: &values)
        }
    }

    private func syncCrown() {
        let current = MetricScale.value(of: focus, in: values) ?? 0
        let nearest = scale.indices.min { abs(scale[$0] - current) < abs(scale[$1] - current) } ?? 0
        crownIndex = nearest
        crown = Double(nearest)
    }

    /// Steps one value without the crown, which follows once `focus` changes.
    private func adjust(_ field: LiveField, by delta: Int) {
        let scale = MetricScale.values(for: field, unit: unit, loadableKg: loadableKg)
        let current = MetricScale.value(of: field, in: values) ?? 0
        guard let nearest = scale.indices.min(by: { abs(scale[$0] - current) < abs(scale[$1] - current) }) else { return }
        MetricScale.set(scale[min(max(nearest + delta, 0), scale.count - 1)], of: field, in: &values)
        syncCrown()
    }
}

/// What the crown steps through for each value. Weight steps through what the exercise's equipment loads in the gym,
/// else 2.5 lb or 1.25 kg at a time; RIR runs 0 to 6, where 6 means 6 or more.
enum MetricScale {
    static func values(for field: LiveField, unit: WeightUnit, loadableKg: [Double]?) -> [Double] {
        switch field {
        case .weight:
            if let loadableKg, !loadableKg.isEmpty { return [0] + loadableKg }
            let step = unit.plateIncrement / 2
            return (0...400).map { unit.toKg(Double($0) * step) }
        case .reps: return (0...100).map(Double.init)
        case .rir: return (0...6).map(Double.init)
        case .duration: return (0...720).map { Double($0 * 5) }
        case .distance: return (0...1000).map { Double($0 * 10) }
        }
    }

    static func value(of field: LiveField, in values: LiveValues) -> Double? {
        switch field {
        case .weight: values.weightKg
        case .reps: values.reps.map(Double.init)
        case .rir: values.rir.map(Double.init)
        case .duration: values.durationSeconds.map(Double.init)
        case .distance: values.distanceMeters
        }
    }

    static func set(_ value: Double?, of field: LiveField, in values: inout LiveValues) {
        switch field {
        case .weight: values.weightKg = value
        case .reps: values.reps = value.map(Int.init)
        case .rir: values.rir = value.map(Int.init)
        case .duration: values.durationSeconds = value.map(Int.init)
        case .distance: values.distanceMeters = value
        }
    }

    /// The pill's number and caption: "175" over "LB".
    static func text(_ field: LiveField, in values: LiveValues, unit: WeightUnit) -> (value: String, caption: String) {
        switch field {
        case .weight: (values.weightKg.map { unit.fromKg($0).formatted(.number.precision(.fractionLength(0...1))) } ?? "–", unit.rawValue.uppercased())
        case .reps: (values.reps.map(String.init) ?? "–", "REPS")
        case .rir: (values.rir.map(RIR.text) ?? "–", "RIR")
        case .duration: (values.durationSeconds.map { $0.minuteSecond } ?? "–", "TIME")
        case .distance: (values.distanceMeters.map { $0.formatted(.number.precision(.fractionLength(0))) } ?? "–", "M")
        }
    }
}

struct MetricPill: View {
    let field: LiveField
    let values: LiveValues
    let unit: WeightUnit
    var height: CGFloat = SetMetrics.pillHeight
    var isFocused = false
    var action: (() -> Void)?

    var body: some View {
        let text = MetricScale.text(field, in: values, unit: unit)
        let isSmall = height < 36
        let pill = VStack(spacing: 0) {
            Text(text.value)
                .font(AppFont.number(isSmall ? 16 : SetMetrics.isCompact ? 20 : 22))
                .lineLimit(1)
                .minimumScaleFactor(0.5)
            Text(text.caption).font(AppFont.headline(isSmall ? 8 : 9)).foregroundStyle(isFocused ? Theme.accent : Theme.textSecondary)
        }
        .frame(maxWidth: .infinity, minHeight: height)
        .background(Theme.accent.opacity(isFocused ? 0.32 : 0.14), in: RoundedRectangle(cornerRadius: isSmall ? 10 : 14))
        .overlay(RoundedRectangle(cornerRadius: isSmall ? 10 : 14).strokeBorder(isFocused ? Theme.accent : .clear, lineWidth: 2))
        Group {
            // A disabled button would dim the read-only pill.
            if let action {
                Button(action: action) { pill }.buttonStyle(.plain)
            } else {
                pill
            }
        }
        .accessibilityLabel("\(text.caption.capitalized) \(text.value)")
    }
}

extension LiveSet {
    /// The values the row logs as pills, in MF's order: weight, then reps, time, or distance. RIR is the circle on the
    /// reps pill.
    var pills: [LiveField] {
        [LiveField.weight, .reps, .duration, .distance].filter(fields.contains)
    }

    /// Everything the crown can change on this row.
    var editable: [LiveField] { pills + (fields.contains(.reps) ? [.rir] : []) }

    /// The phone's rule for the circle: on every reps row with an RIR, and empty on working sets without one.
    func showsRIR(_ values: LiveValues) -> Bool {
        fields.contains(.reps) && (values.rir != nil || (!isSubRow && setType != .warmUp))
    }
}
