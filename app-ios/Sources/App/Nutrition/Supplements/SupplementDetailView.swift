import Feedback
import QuickLook
import SwiftUI

/// A supplement's page. It leads with the plan ("Every Monday · Evening · 2.4 mg") and the next dose, with Pause or
/// Resume and Stop or Start Again under them; then the schedule's rows, which change it from today on, and the dose,
/// which changes from now on or for the next dose only; the doses logged; the Supplement Facts; the notes; and the
/// plans it had before. A picture opens all of them in Quick Look, where a label can be zoomed and read.
struct SupplementDetailView: View {
    /// The dose of the Food Log day it was opened from; nil from the library.
    private let servings: Double?
    private let today = CalendarDay.today
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Environment(\.dismiss) private var dismiss
    @Observe private var supplement: Supplement?
    @Observe private var log: SupplementPageLog
    @Observe(Tag.byID) private var tags
    @State private var nextDue = ViewMemo<NextDueKey, CalendarDay?>()
    @State private var editing: Supplement?
    @State private var changingDose = false
    @State private var pickingResume = false
    @State private var viewing: URL?
    @State private var viewable: [URL] = []

    private struct NextDueKey: Equatable {
        let supplement: Supplement
        let log: SupplementPageLog
    }

    init(supplementID: UUID, servings: Double?) {
        self.servings = servings
        _supplement = Observe(Supplement.one(supplementID))
        _log = Observe(SupplementPageLog.of(supplementID, today: .today))
    }

    var body: some View {
        if let supplement {
            content(supplement).feedback(self)
        } else {
            // Deleting from here or the editor leaves this page behind; it pops once its supplement is gone.
            ContentUnavailableView("Supplement deleted", systemImage: "trash")
                .onAppear { dismiss() }
        }
    }

    private func content(_ supplement: Supplement) -> some View {
        let next = nextDue(NextDueKey(supplement: supplement, log: log)) {
            supplement.nextDue(from: today, lastDose: log.lastDose, settled: log.settled)
        }
        let current = supplement.currentRegimen(on: today).map { supplement.regimens[$0] }
        return Form {
            header(supplement, current: current, next: next)
            if let current {
                ThemedSection("Schedule") {
                    SupplementScheduleFields(plan: Binding { current.plan } set: { store.setSupplementPlan(supplement.id, $0, from: today) })
                    Button { changingDose = true } label: {
                        HStack {
                            Text("Dose").foregroundStyle(Theme.textPrimary)
                            Spacer()
                            Text(SupplementFormat.amount(supplement.serving, count: current.count)).foregroundStyle(Theme.textSecondary).monospacedDigit()
                            Image(systemName: "chevron.right").font(.system(size: 11, weight: .semibold)).foregroundStyle(Theme.textSecondary)
                        }
                        .contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                    .accessibilityHint("Changes the dose from now on or for the next dose only")
                    LabeledContent(current.start > today ? "Starts" : "Since", value: SupplementFormat.day(current.start, on: today))
                    if let end = current.end {
                        LabeledContent("Last Day", value: SupplementFormat.day(end, on: today))
                    }
                }
            }
            if !log.recent.isEmpty {
                Section {
                    TruncatedList("Doses", items: log.recent, total: log.total) { dose in
                        DoseRow(dose: dose, serving: supplement.serving).padding(.vertical, 10)
                    } destination: {
                        SupplementDosesView(supplementID: supplement.id)
                    }
                }
                .listRowInsets(EdgeInsets(top: 16, leading: Theme.margin, bottom: 0, trailing: Theme.margin))
                .listRowBackground(Color.clear)
            }
            if !supplement.components.isEmpty {
                let count = servings ?? 1
                ThemedSection(
                    "Supplement Facts",
                    subtitle: "\(servings == nil ? "Per serving" : "Per dose"), \(SupplementFormat.amount(supplement.serving, count: count))"
                ) {
                    ForEach(Array(supplement.components.enumerated()), id: \.offset) { _, component in
                        LabeledContent(component.name, value: SupplementFormat.component(component, count: count) ?? "")
                    }
                }
            }
            if !supplement.note.isEmpty {
                ThemedSection("Notes") {
                    Text(supplement.note).font(AppFont.body(15))
                }
            }
            let past = PastRegimen.all(of: supplement, on: today)
            if !past.isEmpty {
                Section {
                    TruncatedList("History", items: past) { item in
                        PastRegimenRow(item: item, serving: supplement.serving).padding(.vertical, 10)
                    } destination: {
                        SupplementHistoryView(supplementID: supplement.id)
                    }
                }
                .listRowInsets(EdgeInsets(top: 16, leading: Theme.margin, bottom: 0, trailing: Theme.margin))
                .listRowBackground(Color.clear)
            }
        }
        .flatList()
        .detailTitle(supplement.name)
        .toolbar {
            ToolbarItemGroup(placement: .primaryAction) {
                Button("Edit") { editing = supplement }
                Menu("Supplement Options", systemImage: "ellipsis") {
                    Button("Delete", systemImage: "trash", role: .destructive) { delete(supplement) }
                }
            }
        }
        .sheet(item: $editing) { SupplementEditor(supplement: $0) }
        .sheet(isPresented: $changingDose) {
            SupplementDoseSheet(supplement: supplement, instance: next.map { instance(of: supplement, on: $0) }, from: today)
        }
        .sheet(isPresented: $pickingResume) {
            ResumeDaySheet { store.pauseSupplement(supplement.id, .until($0)) }
        }
        .quickLookPreview($viewing, in: viewable)
    }

    /// The picture beside the brand, the plan, and the next dose, then the status actions, the other pictures, and the
    /// product page.
    @ViewBuilder
    private func header(_ supplement: Supplement, current: SupplementRegimen?, next: CalendarDay?) -> some View {
        ThemedSection {
            HStack(spacing: 14) {
                picture(supplement.images.first, of: supplement, side: 96, cornerRadius: Theme.cornerRadius)
                VStack(alignment: .leading, spacing: 4) {
                    if let brand = supplement.brand {
                        Text(brand).font(AppFont.body(15)).foregroundStyle(Theme.textSecondary)
                    }
                    if let current {
                        Text(SupplementFormat.plan(current.plan, of: supplement.serving)).font(AppFont.headline())
                    }
                    Text(SupplementFormat.state(supplement, nextDue: next, on: today)).font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary)
                    TagChips(tags: supplement.tags.compactMap { tags[$0] })
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityElement(children: .combine)
            }
            .listRowSeparator(.hidden)
            statusActions(supplement).listRowSeparator(.hidden)
            if supplement.images.count > 1 {
                ScrollView(.horizontal) {
                    HStack(spacing: 8) {
                        ForEach(supplement.images.dropFirst(), id: \.self) { picture($0, of: supplement, side: 72, cornerRadius: Theme.smallCornerRadius) }
                    }
                }
                .scrollIndicators(.hidden)
                .listRowSeparator(.hidden)
            }
            if let url = supplement.url.flatMap(URL.init(string:)) {
                Link(destination: url) {
                    HStack {
                        Label("Product Page", systemImage: "safari")
                        Spacer()
                        Text(url.host() ?? url.absoluteString).foregroundStyle(Theme.textSecondary).lineLimit(1)
                        Image(systemName: "arrow.up.right").font(.system(size: 11, weight: .semibold)).foregroundStyle(Theme.textSecondary)
                    }
                }
                .foregroundStyle(Theme.textPrimary)
            }
        }
    }

    /// Pause or Resume and Stop while it is taken, Start Again once stopped: one tap each, a pause's length a second.
    private func statusActions(_ supplement: Supplement) -> some View {
        let id = supplement.id
        return HStack(spacing: 8) {
            switch supplement.status(on: today) {
            case .taking:
                Menu {
                    Button("For a Week") { store.pauseSupplement(id, .week) }
                    Button("Until Next Week") { store.pauseSupplement(id, .untilNextWeek) }
                    Button("Until a Day…") { pickingResume = true }
                    Button("Indefinitely") { store.pauseSupplement(id, .indefinitely) }
                } label: {
                    Label("Pause", systemImage: "pause")
                }
                .chipButton()
                Button("Stop", systemImage: "stop") { store.stopSupplement(id) }.chipButton()
            case .paused:
                Button("Resume", systemImage: "play") { store.resumeSupplement(id) }.chipButton()
                Button("Stop", systemImage: "stop") { store.stopSupplement(id) }.chipButton()
            case .upcoming:
                Button("Cancel Start", systemImage: "stop") { store.stopSupplement(id) }.chipButton()
            case .stopped:
                Button("Start Again", systemImage: "play") { store.startSupplement(id) }.chipButton()
            }
            Spacer(minLength: 0)
        }
    }

    /// The next dose as a Food Log row would hold it, for the dose sheet's Only.
    private func instance(of supplement: Supplement, on day: CalendarDay) -> DaySupplement {
        let plan = supplement.plan(on: day)
        return DaySupplement(
            supplement: supplement, day: day, amount: log.upcoming[day]?.amount ?? plan.count, due: plan.count, timing: plan.timing, state: .open
        )
    }

    /// No question asked: the toast's Undo puts it back with its pictures and doses.
    private func delete(_ supplement: Supplement) {
        toasts.deleted(supplement.name, store.deleteSupplement(supplement.id), in: store)
        dismiss()
    }
}

extension SupplementDetailView {
    /// One of the supplement's pictures as a button that opens all of them in Quick Look, on this one.
    @ViewBuilder
    private func picture(_ image: UUID?, of supplement: Supplement, side: CGFloat, cornerRadius: CGFloat) -> some View {
        let view = SupplementPicture(image: image, name: supplement.name, cornerRadius: cornerRadius).frame(width: side, height: side)
        if let image {
            Button {
                Task {
                    let files = await SupplementPictures.files(of: supplement.images, named: supplement.name)
                    guard let opened = files.first(where: { $0.id == image }) else { return }
                    viewable = files.map(\.url)
                    viewing = opened.url
                }
            } label: { view }
                .buttonStyle(.plain)
                .accessibilityLabel(supplement.images.count > 1 ? "Photo \((supplement.images.firstIndex(of: image) ?? 0) + 1) of \(supplement.images.count)" : "Photo")
                .accessibilityHint("Opens the photos")
        } else {
            view
        }
    }
}

/// Pause's Until a Day: the day it is back on.
private struct ResumeDaySheet: View {
    let onPick: (CalendarDay) -> Void
    @Environment(\.dismiss) private var dismiss
    @State private var date = CalendarDay.today.adding(days: 7).date

    var body: some View {
        NavigationStack {
            DatePicker("Back On", selection: $date, in: CalendarDay.today.adding(days: 1).date..., displayedComponents: .date)
                .datePickerStyle(.graphical)
                .padding(.horizontal, Theme.margin)
                .detailTitle("Pause Until")
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button(role: .close) { dismiss() }
                    }
                    ToolbarItem(placement: .confirmationAction) {
                        Button(role: .confirm) {
                            onPick(CalendarDay(date))
                            dismiss()
                        }
                    }
                }
        }
        .presentationDetents([.medium, .large])
        .feedback("ResumeDaySheet")
    }
}

/// A supplement's or a regimen's tags, each a dot in its color beside its name. Nothing when there are none.
private struct TagChips: View {
    let tags: [Tag]

    var body: some View {
        if !tags.isEmpty {
            HStack(spacing: 6) {
                ForEach(tags) { tag in
                    HStack(spacing: 5) {
                        Circle().fill(tag.swatch).frame(width: 8, height: 8)
                        Text(tag.name).font(AppFont.badge).foregroundStyle(Theme.textPrimary).lineLimit(1)
                    }
                    .padding(.horizontal, 8)
                    .padding(.vertical, 4)
                    .background(Theme.surfaceRaised, in: .capsule)
                }
            }
            .padding(.top, 2)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Tags: \(tags.map(\.name).joined(separator: ", "))")
        }
    }
}

private extension Tag {
    /// The stored `#rrggbb`, or the accent when it is not one.
    var swatch: Color {
        guard color.hasPrefix("#"), color.count == 7, let hex = UInt32(color.dropFirst(), radix: 16) else { return Theme.accent }
        return Color(hex: hex)
    }
}

/// "Mon, Nov 30" over "2.4 mg · Taken".
private struct DoseRow: View {
    let dose: SupplementDose
    let serving: Supplement.Serving

    var body: some View {
        RowLabel(
            title: "\(SupplementFormat.weekdayShort[dose.day.weekday - 1]), \(SupplementFormat.day(dose.day, on: .today))",
            detail: "\(SupplementFormat.amount(serving, count: dose.amount)) · \(dose.status == .skipped ? "Skipped" : "Taken")"
        )
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// Every dose taken or skipped, newest first, pushed by Doses' See All.
private struct SupplementDosesView: View {
    @Observe private var supplement: Supplement?
    @Observe private var doses: [SupplementDose]

    init(supplementID: UUID) {
        _supplement = Observe(Supplement.one(supplementID))
        _doses = Observe(SupplementDose.history(of: supplementID), async: true)
    }

    var body: some View {
        List {
            if let supplement {
                ThemedSection {
                    ForEach(doses) { DoseRow(dose: $0, serving: supplement.serving) }
                }
            }
        }
        .flatList()
        .detailTitle("Doses", subtitle: supplement?.name)
        .feedback(self)
    }
}

/// A plan it had before, newest first: every regimen but the current one.
private struct PastRegimen: Identifiable, Hashable {
    let id: Int
    let regimen: SupplementRegimen

    static func all(of supplement: Supplement, on today: CalendarDay) -> [PastRegimen] {
        let current = supplement.currentRegimen(on: today)
        return supplement.regimens.enumerated().filter { $0.offset != current }.reversed().map { PastRegimen(id: $0.offset, regimen: $0.element) }
    }
}

private struct PastRegimenRow: View {
    let item: PastRegimen
    let serving: Supplement.Serving

    var body: some View {
        RowLabel(title: SupplementFormat.span(item.regimen, on: .today), detail: SupplementFormat.plan(item.regimen.plan, of: serving))
            .frame(maxWidth: .infinity, alignment: .leading)
    }
}

/// Every past plan of a supplement, pushed by History's See All.
private struct SupplementHistoryView: View {
    @Observe private var supplement: Supplement?

    init(supplementID: UUID) {
        _supplement = Observe(Supplement.one(supplementID))
    }

    var body: some View {
        List {
            if let supplement {
                ThemedSection {
                    ForEach(PastRegimen.all(of: supplement, on: .today)) {
                        PastRegimenRow(item: $0, serving: supplement.serving)
                    }
                }
            }
        }
        .flatList()
        .detailTitle("History", subtitle: supplement?.name)
        .feedback(self)
    }
}
