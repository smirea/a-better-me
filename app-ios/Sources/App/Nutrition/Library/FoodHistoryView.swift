import Feedback
import SwiftUI

/// The last row of a food's page once its numbers were ever changed from a day on: how many versions it has, and the list
/// of them. Nothing for a food that is as it always was.
struct FoodHistoryRow: View {
    private let food: String
    /// On the logger's path, so its banner's Back pops the list and not the food under it too.
    private let inLogger: Bool
    @Observe private var versions: Int

    init(food: String, inLogger: Bool = false) {
        self.food = food
        self.inLogger = inLogger
        _versions = Observe(Food.versionCount(of: food))
    }

    var body: some View {
        if versions > 1 {
            ThemedSection {
                let label = LabeledContent("History", value: "\(versions) versions")
                if inLogger {
                    NavigationLink(value: LoggerRoute.history(food: food)) { label }
                } else {
                    NavigationLink { FoodHistoryView(food: food) } label: { label }
                }
            }
            .feedback(self)
        }
    }
}

/// A food's versions, newest first: the days each counted for and what changed from the one before. Read only.
struct FoodHistoryView: View {
    @Observe private var revisions: [FoodRevision]

    init(food: String) { _revisions = Observe(Food.history(of: food), async: true) }

    var body: some View {
        List {
            ForEach(revisions) { revision in
                VStack(alignment: .leading, spacing: 4) {
                    Text(revision.days).font(AppFont.rowTitle).foregroundStyle(Theme.textPrimary)
                    if revision.id == revisions.last?.id {
                        Text("As first saved")
                    } else if revision.changes.isEmpty {
                        Text("Same numbers")
                    } else {
                        ForEach(revision.changes, id: \.self) { Text($0) }
                    }
                }
                .font(AppFont.rowDetail)
                .foregroundStyle(Theme.textSecondary)
                .padding(.vertical, 4)
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityElement(children: .combine)
                .listRowBackground(Color.clear)
            }
        }
        .flatPlainList()
        .detailTitle("History")
        .feedback(self)
    }
}

/// Over the editor of an older version, which can only be corrected: the days its numbers count for.
struct PastVersionSection: View {
    private let version: String
    @Observe private var revisions: [FoodRevision]

    init(_ helping: Helping) {
        version = helping.version.id
        _revisions = Observe(Food.history(of: helping.version.foodID), async: true)
    }

    var body: some View {
        if let revision = revisions.first(where: { $0.id == version }) {
            ThemedSection {
                Label("These numbers count for \(revision.days)", systemImage: "clock.arrow.circlepath")
                    .font(AppFont.body(15))
                    .foregroundStyle(Theme.textSecondary)
            }
            .feedback(self)
        }
    }
}
