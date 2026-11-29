import Feedback
import SwiftUI

/// The Instructions · Details · History sheet. `action` adds the bottom button ("Add Exercise" from the picker).
struct ExerciseDetailSheet: View {
    let exerciseID: ExerciseID
    var action: (label: String, perform: () -> Void)?
    @Environment(ExerciseCatalog.self) private var catalog
    @Environment(\.dismiss) private var dismiss
    @State private var tab = DetailTab.instructions

    enum DetailTab: String, CaseIterable, Identifiable {
        case instructions = "Instructions", details = "Details", history = "History"
        var id: Self { self }
    }

    var body: some View {
        NavigationStack {
            Group {
                if let exercise = catalog.exercise(exerciseID) {
                    ScrollView {
                        switch tab {
                        case .instructions: InstructionsTab(exercise: exercise)
                        case .details: DetailsTab(exercise: exercise)
                        case .history: ExerciseHistoryTab(exercise: exercise)
                        }
                    }
                    .safeAreaBar(edge: .top) {
                        Picker("Section", selection: $tab) {
                            ForEach(DetailTab.allCases) { Text($0.rawValue).tag($0) }
                        }
                        .pickerStyle(.segmented)
                        .padding(.horizontal, Theme.margin)
                        .padding(.bottom, 8)
                    }
                    .navigationTitle(exercise.name)
                } else {
                    ContentUnavailableView("Exercise not found", systemImage: "questionmark.circle")
                }
            }
            .background(Theme.background)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) { dismiss() }
                }
            }
            .pinnedActions {
                if let action {
                    Button(action.label) {
                        action.perform()
                        dismiss()
                    }
                    .primaryPill()
                }
            }
        }
        .feedback(self)
    }
}

/// The poster frames stand in for MF's video, which it streams behind Firebase App Check (see docs/decisions/workouts.md).
/// The thumbnails on the right switch frames the way MF's switch camera angles. An exercise with a baked rep
/// (docs/decisions/exercise-motion.md) leads with it playing; a tap opens it fullscreen.
private struct InstructionsTab: View {
    let exercise: Exercise
    @Environment(ExerciseCatalog.self) private var catalog
    @State private var frame = 0
    @AppStorage("workouts.instructions.showsRep") private var prefersRep = true
    @State private var isFullscreen = false
    @State private var content: InstructionSource.Content?

    var body: some View {
        let hasRep = MotionPaths.hasRep(exercise.id)
        let showsRep = hasRep && (prefersRep || exercise.images.isEmpty)
        VStack(alignment: .leading, spacing: 20) {
            if hasRep || !exercise.images.isEmpty {
                Group {
                    if showsRep {
                        Button { isFullscreen = true } label: {
                            MotionClip(exerciseID: exercise.id) { ExerciseImage(exercise: exercise, frame: frame) }
                                .overlay(alignment: .bottomLeading) {
                                    Image(systemName: "arrow.up.left.and.arrow.down.right")
                                        .font(.footnote.weight(.semibold))
                                        .padding(8)
                                        .glassEffect(in: .circle)
                                        .padding(10)
                                        .accessibilityHidden(true)
                                }
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel("Open 3D Rep")
                    } else {
                        ExerciseImage(exercise: exercise, frame: frame)
                    }
                }
                    .frame(maxWidth: .infinity)
                    .frame(height: 420)
                    .clipped()
                    .overlay(alignment: .topTrailing) {
                        if exercise.images.count + (hasRep ? 1 : 0) > 1 {
                            VStack(spacing: 8) {
                                if hasRep {
                                    thumbnail("3D rep", isSelected: showsRep, tile: ExerciseTile(exercise: exercise)) { prefersRep = true }
                                }
                                ForEach(exercise.images.indices, id: \.self) { index in
                                    thumbnail(
                                        "Frame \(index + 1)", isSelected: !showsRep && index == frame,
                                        tile: ExerciseTile(exercise: exercise, frame: index, showsRep: false)
                                    ) {
                                        frame = index
                                        prefersRep = false
                                    }
                                }
                            }
                            .padding(10)
                        }
                    }
                    .clipShape(.rect(cornerRadius: Theme.smallCornerRadius))
                    .feedback(showsRep ? "3D Rep" : "Photo", data: (frame: frame, of: exercise.images.count))
                    .fullScreenCover(isPresented: $isFullscreen) { MotionFullscreen(exercise: exercise) }
            }
            if let content = content?.source == source ? content : nil {
                if content.sections.isEmpty && exercise.articleIDs.isEmpty {
                    Text("No instructions for this exercise.").foregroundStyle(Theme.textSecondary)
                }
                ForEach(content.sections) { CollapsibleSection(section: $0, startsExpanded: true) }
                ForEach(content.articles) { CollapsibleSection(section: $0, startsExpanded: false) }
            }
        }
        .padding(Theme.margin)
        .task(id: source) { content = await source.load() }
        .feedback(self)
    }

    private func thumbnail(_ label: String, isSelected: Bool, tile: ExerciseTile, select: @escaping () -> Void) -> some View {
        Button(action: select) {
            tile.overlay {
                RoundedRectangle(cornerRadius: Theme.tinyCornerRadius)
                    .strokeBorder(isSelected ? Theme.textPrimary : .clear, lineWidth: 2)
            }
        }
        .accessibilityLabel(label)
    }

    private var source: InstructionSource {
        InstructionSource(
            about: exercise.isCustom ? exercise.about ?? "" : nil,
            instructions: exercise.isCustom || !exercise.hasInstructions ? nil : exercise.id,
            articles: exercise.articleIDs.compactMap { catalog.articles[$0] }
        )
    }
}

/// The bundled Markdown an exercise's Instructions tab shows, read and parsed off main.
struct InstructionSource: Hashable, Sendable {
    /// A custom exercise's own description, which replaces the bundled instructions.
    let about: String?
    let instructions: ExerciseID?
    let articles: [Article]

    struct Content {
        let source: InstructionSource
        let sections: [MarkdownSection]
        /// One section per article the pack holds.
        let articles: [MarkdownSection]
    }

    /// Nil means the bundled pack, resolved here rather than in a default argument, which the caller's actor evaluates.
    @concurrent func load(from pack: MarkdownPack? = nil) async -> Content {
        let pack = pack ?? .bundled
        let markdown = about ?? instructions.flatMap(pack.instructions) ?? ""
        return Content(
            source: self,
            sections: MarkdownSection.parse(markdown).map { $0.title.isEmpty ? MarkdownSection(title: "Description", body: $0.body) : $0 },
            articles: articles.compactMap { article in
                pack.article(article.id).map { MarkdownSection(title: article.title, body: $0) }
            }
        )
    }
}

private struct CollapsibleSection: View {
    let section: MarkdownSection
    @AppStorage private var isExpanded: Bool

    /// Keyed by title, so collapsing "Execution" or an article collapses it on every exercise that shows it.
    init(section: MarkdownSection, startsExpanded: Bool) {
        self.section = section
        _isExpanded = AppStorage(wrappedValue: startsExpanded, "workouts.instructions.expanded.\(section.title)")
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(alignment: .firstTextBaseline) {
                SectionTitle(section.title)
                Spacer()
                Button(isExpanded ? "Collapse" : "Expand") { withAnimation { isExpanded.toggle() } }
                    .font(AppFont.medium(13))
                    .underline()
                    .foregroundStyle(Theme.textPrimary)
            }
            if isExpanded { MarkdownBlocks(markdown: section.body) }
        }
        .feedback(self)
    }
}

private struct DetailsTab: View {
    let exercise: Exercise
    @Environment(ExerciseCatalog.self) private var catalog

    var body: some View {
        VStack(alignment: .leading, spacing: 24) {
            VStack(alignment: .leading, spacing: 12) {
                SectionTitle("Target Muscles")
                ScrollView(.horizontal) {
                    HStack(spacing: 8) {
                        ForEach(exercise.primaryMuscles) { MuscleTileCard(muscle: $0, details: ["Primary"]) }
                        ForEach(exercise.secondaryMuscles) { MuscleTileCard(muscle: $0, details: ["Secondary"]) }
                    }
                }
                .scrollIndicators(.hidden)
            }
            if exercise.rangeOfMotion != nil || exercise.stability != nil {
                VStack(alignment: .leading, spacing: 4) {
                    SectionTitle("Properties")
                    if let rom = exercise.rangeOfMotion { RatingRow(title: "Range of Motion", value: rom) }
                    if let stability = exercise.stability { RatingRow(title: "Stability", value: stability) }
                }
                .feedback("Properties", data: (rangeOfMotion: exercise.rangeOfMotion, stability: exercise.stability))
            }
            EquipmentOptions(title: "Resistance Equipment", names: exercise.resistanceEquipment, ids: exercise.resistanceEquipmentIDs)
            EquipmentOptions(title: "Support Equipment", names: exercise.supportEquipment, ids: exercise.supportEquipmentIDs)
            VStack(alignment: .leading, spacing: 0) {
                SectionTitle("Details").padding(.bottom, 8)
                ForEach(details, id: \.title) { item in
                    VStack(alignment: .leading, spacing: 2) {
                        Text(item.title).font(AppFont.chip)
                        Text(item.value).font(AppFont.caption(13)).foregroundStyle(Theme.textSecondary)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(.vertical, 10)
                    .accessibilityElement(children: .combine)
                    Divider().overlay(Theme.separator)
                }
            }
            .feedback("Details")
        }
        .padding(Theme.margin)
        .feedback(self)
    }

    private var details: [(title: String, value: String)] {
        let rows: [(String, String)] = [
            ("Alternative Names", exercise.alternativeNames.joined(separator: ", ")),
            ("Type", exercise.restCategory.displayName),
            ("Body Weight Contribution", exercise.bodyweightFraction > 0 ? (exercise.bodyweightFraction).formatted(.percent.precision(.fractionLength(0))) : ""),
            ("Metrics", exercise.metricsLine),
            ("Laterality", exercise.laterality.displayName),
            ("Primary Joint Action", exercise.primaryJointActions.joined(separator: ", ")),
            ("Secondary Joint Action", exercise.secondaryJointActions.joined(separator: ", ")),
        ]
        return rows.filter { !$0.1.isEmpty }
    }
}

private struct RatingRow: View {
    let title: String
    let value: Int

    var body: some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(AppFont.chip)
                Text("\(value)/5").font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary)
            }
            Spacer()
            RatingBar(value: value)
        }
        .padding(.vertical, 8)
        .accessibilityElement(children: .combine)
    }
}

struct EquipmentOptions: View {
    let title: String
    let names: [String]
    let ids: [[String]]
    @Environment(ExerciseCatalog.self) private var catalog

    /// The reference names an option by its equipment ("Flat Bench, Power Rack") rather than the group's own name.
    private func optionName(_ index: Int, fallback: String) -> String {
        let names = (ids[safe: index] ?? []).compactMap { catalog.equipment[$0]?.name }
        return names.isEmpty ? fallback : names.joined(separator: ", ")
    }

    var body: some View {
        if !names.isEmpty {
            VStack(alignment: .leading, spacing: 10) {
                if !title.isEmpty { SectionTitle(title) }
                ForEach(Array(names.enumerated()), id: \.offset) { index, name in
                    VStack(alignment: .leading, spacing: 8) {
                        HStack(spacing: 8) {
                            ForEach(ids[safe: index] ?? [], id: \.self) { EquipmentImage(equipmentID: $0).frame(width: 32, height: 32) }
                        }
                        Text(optionName(index, fallback: name)).font(AppFont.chip)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(12)
                    .overlay { RoundedRectangle(cornerRadius: Theme.smallCornerRadius).strokeBorder(Theme.surfaceRaised) }
                    .feedback("Equipment Option", data: ids[safe: index] ?? [])
                }
            }
            .feedback(self)
        }
    }
}
