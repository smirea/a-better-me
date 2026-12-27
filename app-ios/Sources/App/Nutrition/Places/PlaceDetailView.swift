import Feedback
import SwiftUI

struct PlaceDetailView: View {
    private static let shownAtFirst = 6

    private let session: LoggerSession?
    private let open: ((LoggerPick) -> Void)?
    @Environment(LocalStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    private let placeID: UUID
    @Observe private var stored: PlacePage?
    @State private var chain: GlobalMenu?
    @State private var reading = Reading.now
    @State private var attempt = 0
    @State private var merged = ViewMemo<Sources, PlacePage?>()
    @State private var showsAll = false
    @State private var editing = false
    @State private var sheet: LibraryEditorSheet?
    @State private var openedFood: PlaceMenuItem?
    @FocusState private var searching: Bool
    @State private var searchVisible = true
    @State private var focusOnReturn = false
    @State private var query = ""
    @State private var visitStats = ViewMemo<[PlaceVisit], (days: Int, average: Double)>()
    @State private var filtered = ViewMemo<MenuFilter, [PlaceMenuItem]>()

    /// What the chain's menu is up to. `failed` with nothing to show from before.
    private enum Reading { case now, done, failed }

    private struct Sources: Equatable {
        let stored: PlacePage?
        let chain: GlobalMenu?
    }

    private struct MenuFilter: Equatable {
        let items: [PlaceMenuItem]
        let query: String
    }

    init(placeID: UUID, session: LoggerSession? = nil, open: ((LoggerPick) -> Void)? = nil) {
        self.session = session
        self.open = open
        self.placeID = placeID
        _stored = Observe(Place.page(placeID))
    }

    var body: some View {
        Group {
            if let page = merged(Sources(stored: stored, chain: chain), { PlacePage.of(stored, chain: chain) }) {
                ScrollViewReader { proxy in
                    content(page, proxy: proxy)
                }
                .feedback(self)
            } else if reading == .now {
                ProgressView()
            } else {
                ContentUnavailableView {
                    Label("Couldn’t load this place", systemImage: "wifi.slash")
                } actions: {
                    Button("Try Again") { attempt += 1 }
                }
            }
        }
        .task(id: attempt) {
            reading = .now
            do {
                if let menus = try await FoodDatabaseClient.live.menu(of: placeID) { for try await menu in menus { chain = menu } }
                reading = .done
            } catch {
                if !Task.isCancelled { reading = .failed }
            }
        }
        // The editor's Delete leaves this page behind.
        .onChange(of: stored == nil) { _, isGone in
            if isGone { dismiss() }
        }
    }

    private func content(_ page: PlacePage, proxy: ScrollViewProxy) -> some View {
        let place = page.place
        return Form {
            ThemedSection {
                links(place)
                if !page.visits.isEmpty { stats(page) }
                if !place.notes.isEmpty { Text(place.notes).font(AppFont.body(15)).foregroundStyle(Theme.textSecondary) }
            }
            menu(page)
            if !page.visits.isEmpty {
                Section {
                    TruncatedList("Visits", items: page.visits) { visit in
                        PlaceVisitRow(visit: visit).padding(.vertical, 10)
                    } destination: {
                        PlaceVisitsView(place: place, visits: page.visits)
                    }
                }
                .listRowInsets(EdgeInsets(top: 16, leading: Theme.margin, bottom: 0, trailing: Theme.margin))
                .listRowBackground(Color.clear)
            }
        }
        .flatList()
        .listSectionSpacing(.compact)
        .contentMargins(.top, 0, for: .scrollContent)
        .detailTitle(place.name)
        .scrollDismissesKeyboard(.immediately)
        .onScrollPhaseChange { _, phase in
            if phase == .interacting { focusOnReturn = false }
        }
        .toolbar {
            ToolbarItem(placement: .title) {
                HStack(spacing: 8) {
                    Text(place.name).font(AppFont.rowTitle)
                    PlaceIcon(place, size: 28)
                }
                .accessibilityElement(children: .ignore)
                .accessibilityLabel(place.name)
                .accessibilityValue(place.kind?.label ?? "")
                .accessibilityAddTraits(.isHeader)
            }
            ToolbarItem(placement: .primaryAction) {
                Button("Search menu", systemImage: "magnifyingglass") {
                    focusOnReturn = true
                    withAnimation { proxy.scrollTo("menuSearch", anchor: .top) }
                }
            }
            .hidden(searchVisible || page.menu.isEmpty)
            ToolbarItem(placement: .primaryAction) {
                Button("Edit", systemImage: "pencil") { editing = true }
            }
        }
        .sheet(isPresented: $editing) { PlaceEditor(place: place, deletable: chain == nil) }
        .sheet(item: $sheet) { $0.editor }
        .navigationDestination(item: $openedFood) { FoodPage(food: $0.id, found: $0.found) }
    }

    @ViewBuilder private func links(_ place: Place) -> some View {
        let maps = place.mapsURL.flatMap(URL.init(string:))
        let site = place.url.flatMap(URL.init(string:))
        if maps != nil || site != nil {
            HStack(spacing: 10) {
                if let maps { Link(destination: maps) { Label("Google Maps", systemImage: "map") }.secondaryPill() }
                if let site { Link(destination: site) { Label(site.host() ?? "Website", systemImage: "link") }.secondaryPill() }
            }
        }
    }

    private func stats(_ page: PlacePage) -> some View {
        let (days, average) = visitStats(page.visits) {
            let total = page.visits.reduce(0) { $0 + ($1.totals[.energy] ?? 0) }
            return (Set(page.visits.map(\.day)).count, total / Double(page.visits.count))
        }
        return HStack(spacing: 0) {
            StatView(title: "Visits", value: "\(days)", size: .compact).frame(maxWidth: .infinity, alignment: .leading)
            StatView(title: "Last Visit", value: NutritionFormat.shortDay(page.visits[0].day), size: .compact).frame(maxWidth: .infinity, alignment: .leading)
            StatView(title: "Per Visit", value: NutritionFormat.amount(average), unit: "cal", size: .compact).frame(maxWidth: .infinity, alignment: .leading)
        }
    }

    private func menu(_ page: PlacePage) -> some View {
        let items = filtered(MenuFilter(items: page.menu, query: query)) {
            LibraryFilter.menu(page.menu, matching: query)
        }
        // A chain sells hundreds, and the visits come after them.
        let isCut = !showsAll && query.isEmpty && items.count > Self.shownAtFirst
        return ThemedSection("Menu") {
            if page.menu.isEmpty {
                if reading == .done {
                    Text("Save what you order here as items, so the next visit is a tap.")
                        .font(AppFont.rowDetail)
                        .foregroundStyle(Theme.textSecondary)
                }
            } else {
                GlassSearchField(text: $query, prompt: "Search menu", inList: true)
                    .focused($searching)
                    .listRowSeparator(.hidden)
                    .onScrollVisibilityChange { visible in
                        withAnimation { searchVisible = visible }
                        if visible && focusOnReturn {
                            focusOnReturn = false
                            searching = true
                        }
                    }
                    .id("menuSearch")
            }
            if !page.menu.isEmpty && items.isEmpty {
                Text("No matching menu items").font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary)
                    .listRowSeparator(.hidden)
            }
            ForEach(isCut ? Array(items.prefix(Self.shownAtFirst)) : items) { item in
                menuRow(item, place: page.place)
                    .listRowSeparator(item.id == items.first?.id ? .hidden : .automatic, edges: .top)
            }
            if isCut {
                Button("Show all \(items.count)") { showsAll = true }.font(AppFont.rowTitle)
            }
            if reading == .failed {
                LabeledContent("Couldn’t load the published menu") { Button("Try Again") { attempt += 1 } }
                    .font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary)
            }
        } actions: {
            Menu("Add Item") {
                Button("Create Food", systemImage: "carrot") { create(.newFood(foodDraft(page.place)), at: page.place) }
                Button("Create Recipe", systemImage: "frying.pan") { create(.newRecipe(recipeDraft(page.place)), at: page.place) }
            }
            .accessibilityLabel("Add Menu Item")
        }
    }

    private func menuRow(_ item: PlaceMenuItem, place: Place) -> some View {
        let pick = LoggerPick(item.helping, found: item.found, placeID: item.found == nil ? nil : place.id)
        let food = item.helping.food
        return HStack(spacing: 8) {
            Button { tap(item, pick: pick) } label: {
                VStack(alignment: .leading, spacing: 2) {
                    FoodRow(helping: item.helping, name: food.brand == place.name ? food.name : nil)
                    if item.timesLogged > 0 {
                        Text("Ordered \(item.timesLogged)×")
                            .font(AppFont.caption(11))
                            .foregroundStyle(Theme.textSecondary)
                            .padding(.leading, 40)
                    }
                }
            }
            .buttonStyle(.plain)
            if let session {
                AddFoodButton(food: food) { session.add(pick) }
            }
        }
        .swipeActions(edge: .leading) {
            if let session {
                Button("Add", systemImage: "plus") { session.add(pick) }.tint(Theme.accent)
            }
        }
        .swipeActions {
            Button("Edit", systemImage: "pencil") { sheet = LibraryEditorSheet(.edit(item.helping.asMade, found: item.found)) }.tint(Theme.surfaceRaised)
        }
    }

    private func tap(_ item: PlaceMenuItem, pick: LoggerPick) {
        if let open { return open(pick) }
        openedFood = item
    }

    /// A chain is stored first, so what is saved names a place that is here.
    private func create(_ kind: LibraryEditorSheet.Kind, at place: Place) {
        store.keep(place)
        sheet = LibraryEditorSheet(kind, add: session.map { session in { session.add($0) } })
    }

    private func foodDraft(_ place: Place) -> FoodDraft {
        var draft = FoodDraft()
        draft.placeID = place.id
        return draft
    }

    private func recipeDraft(_ place: Place) -> RecipeDraft {
        var draft = RecipeDraft()
        draft.placeID = place.id
        return draft
    }
}

/// A visit in a place's history: its day and meal on the left with its totals right, and what was eaten under it.
struct PlaceVisitRow: View {
    let visit: PlaceVisit
    @Environment(\.summaryNutrients) private var columns

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack(spacing: 8) {
                Text(visitTitle(visit)).font(AppFont.rowTitle).foregroundStyle(Theme.textPrimary).lineLimit(1)
                Spacer(minLength: 8)
                MacroColumns(amounts: visit.totals, columns: columns)
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
                    .layoutPriority(1)
            }
            Text(items).font(AppFont.rowDetail).foregroundStyle(Theme.textSecondary).lineLimit(2)
        }
        .accessibilityElement(children: .combine)
        .feedback(self)
    }

    /// "Al Pastor Taco (3 tacos), Horchata": what was eaten in order, with how much when it isn't one.
    private var items: String {
        visit.entries.map { entry in
            entry.helping.amount.quantity == 1 ? entry.helping.fullName : "\(entry.helping.name) (\(entry.helping.eatenText))"
        }
        .joined(separator: ", ")
    }
}

/// Every visit to a place, newest first.
struct PlaceVisitsView: View {
    let place: Place
    let visits: [PlaceVisit]

    var body: some View {
        List {
            ForEach(visits) { visit in
                PlaceVisitRow(visit: visit)
                    .listRowBackground(Color.clear)
            }
        }
        .flatPlainList()
        .detailTitle("Visits", subtitle: place.name)
        .feedback(self)
    }
}
