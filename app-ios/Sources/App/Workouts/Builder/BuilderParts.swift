import Feedback
import SwiftUI

/// Action sheet opened from an exercise row's `More` swipe button, holding every secondary exercise and superset edit
/// that previously lived behind the per-row `⋮` menus.
struct ExerciseActionsSheet: View {
    let item: BlockExercise
    let block: WorkoutBlock
    @Binding var blocks: [WorkoutBlock]
    let program: ProgramDayContext?
    let afterDismiss: (@escaping @MainActor () -> Void) -> Void
    let onOpenTargets: @MainActor () -> Void
    let onSwap: @MainActor () -> Void
    let onAddToSuperset: @MainActor (WorkoutBlock.ID) -> Void
    let onRemoveExercise: @MainActor () -> Void
    let onRemoveBlock: @MainActor () -> Void

    @Environment(ExerciseCatalog.self) private var catalog
    @Environment(\.dismiss) private var dismiss
    @State private var contentHeight: CGFloat = 320

    private var canPrevious: Bool { blocks.canSuperset(item.id, with: .previous) }
    private var canNext: Bool { blocks.canSuperset(item.id, with: .next) }
    private var showsSupersetSection: Bool { block.isSuperset || canPrevious || canNext }

    var body: some View {
        let name = catalog.name(item.exerciseID)
        let cards = program.map { ProgramEditorRules.cards(of: $0.program) } ?? []
        NavigationStack {
            List {
                ThemedSection {
                    if let program, cards.count > 1 {
                        NavigationLink {
                            CycleTargetsList(program: program.program, item: item) { card in
                                afterDismiss { program.openCard(item.id, card) }
                            }
                            .detailTitle("Targets", subtitle: name)
                        } label: {
                            RowLabel(title: "Targets", detail: item.setsSummary(in: program.program), systemImage: "scope")
                        }
                    } else {
                        actionRow("Targets", detail: item.setsSummary(in: program?.program), systemImage: "scope") {
                            afterDismiss(onOpenTargets)
                        }
                    }
                    actionRow("Swap", systemImage: "arrow.triangle.2.circlepath") {
                        afterDismiss(onSwap)
                    }
                    if let program {
                        actionRow("Move to a different day", systemImage: "arrow.up.and.down.and.arrow.left.and.right") {
                            afterDismiss { program.move(item.id) }
                        }
                        actionRow("Program Note", detail: item.note?.isEmpty == false ? item.note : nil, systemImage: "pin") {
                            afterDismiss { program.editNote(item.id) }
                        }
                        .lineLimit(2)
                    }
                    actionRow("Duplicate Exercise", systemImage: "plus.square.on.square") {
                        blocks.duplicate(item.id)
                        dismiss()
                    }
                    destructiveRow("Remove from workout", systemImage: "trash") {
                        afterDismiss(onRemoveExercise)
                    }
                }

                if showsSupersetSection {
                    ThemedSection(block.isSuperset ? block.groupName : "Superset") {
                        if block.isSuperset {
                            actionRow("Remove from superset", systemImage: "rectangle.portrait.and.arrow.right") {
                                blocks.detach(item.id)
                                dismiss()
                            }
                            actionRow("Add Exercises to \(block.groupName)", systemImage: "plus") {
                                afterDismiss { onAddToSuperset(block.id) }
                            }
                            actionRow("Ungroup \(block.groupName)", systemImage: "rectangle.split.1x2") {
                                blocks.ungroup(block.id)
                                dismiss()
                            }
                            destructiveRow("Remove \(block.groupName)", systemImage: "minus.circle") {
                                afterDismiss(onRemoveBlock)
                            }
                        } else {
                            if canPrevious {
                                actionRow("Superset with previous", systemImage: "circle.lefthalf.filled") {
                                    blocks.superset(item.id, with: .previous)
                                    dismiss()
                                }
                            }
                            if canNext {
                                actionRow("Superset with next", systemImage: "circle.righthalf.filled") {
                                    blocks.superset(item.id, with: .next)
                                    dismiss()
                                }
                            }
                        }
                    }
                }
            }
            .flatList()
            .onScrollGeometryChange(for: CGFloat.self) { $0.contentSize.height } action: { _, height in
                if height > 0 { contentHeight = height }
            }
            .detailTitle(name)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) { dismiss() }
                }
            }
        }
        .presentationDetents([.height(max(contentHeight + 76, 220)), .large])
        .feedback(self)
    }

    private func actionRow(_ title: String, detail: String? = nil, systemImage: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            RowLabel(title: title, detail: detail, systemImage: systemImage)
                .frame(maxWidth: .infinity, alignment: .leading)
                .contentShape(.rect)
        }
        .foregroundStyle(Theme.textPrimary)
    }

    private func destructiveRow(_ title: String, systemImage: String, action: @escaping () -> Void) -> some View {
        Button(role: .destructive, action: action) {
            RowLabel(title: Text(title), systemImage: systemImage, iconTint: Theme.destructive, titleColor: Theme.destructive)
                .frame(maxWidth: .infinity, alignment: .leading)
                .contentShape(.rect)
        }
    }
}

/// Compact cycle picker opened directly from the `Targets` swipe button when a program has periodization or a deload.
struct CycleTargetsSheet: View {
    let program: Program
    let item: BlockExercise
    let onSelect: (WeekCard) -> Void

    @Environment(ExerciseCatalog.self) private var catalog
    @Environment(\.dismiss) private var dismiss
    @State private var contentHeight: CGFloat = 240

    var body: some View {
        NavigationStack {
            CycleTargetsList(program: program, item: item, onSelect: onSelect)
                .onScrollGeometryChange(for: CGFloat.self) { $0.contentSize.height } action: { _, height in
                    if height > 0 { contentHeight = height }
                }
                .detailTitle("Targets", subtitle: catalog.name(item.exerciseID))
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button(role: .close) { dismiss() }
                    }
                }
        }
        .presentationDetents([.height(max(contentHeight + 76, 200)), .large])
        .feedback(self)
    }
}

struct CycleTargetsList: View {
    let program: Program
    let item: BlockExercise
    let onSelect: (WeekCard) -> Void

    var body: some View {
        let cards = ProgramEditorRules.cards(of: program)
        List {
            ThemedSection {
                ForEach(cards) { card in
                    let summary = program.sets(of: item, cycle: card.cycle).map(WorkoutSet.setsSummary) ?? "Skipped"
                    Button { onSelect(card) } label: {
                        HStack {
                            RowLabel(title: card.title, detail: summary)
                            Spacer()
                            if card.cycle == program.currentCycle {
                                Text("Current")
                                    .font(AppFont.rowDetail)
                                    .foregroundStyle(Theme.textSecondary)
                            }
                        }
                        .contentShape(.rect)
                    }
                    .foregroundStyle(Theme.textPrimary)
                }
            }
        }
        .flatList()
    }
}
