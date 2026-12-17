import Feedback
import SwiftUI

struct PlaceDetailView: View {
    private let session: LoggerSession?
    private let open: ((LoggerPick) -> Void)?
    @Environment(\.dismiss) private var dismiss
    @Observe private var page: PlacePage?
    @State private var editing = false
    @State private var sheet: LibraryEditorSheet?
    @State private var openedRecipe: UUID?
    @FocusState private var searching: Bool
    @State private var searchVisible = true
    @State private var focusOnReturn = false
    @State private var query = ""
    @State private var visitStats = ViewMemo<[PlaceVisit], (days: Int, average: Double)>()
    @State private var filtered = ViewMemo<MenuFilter, [PlaceMenuItem]>()

    private struct MenuFilter: Equatable {
        let items: [PlaceMenuItem]
        let query: String
    }

    init(placeID: UUID, session: LoggerSession? = nil, open: ((LoggerPick) -> Void)? = nil) {
        self.session = session
        self.open = open
        _page = Observe(Place.page(placeID))
    }

    var body: some View {
        if let page {
            ScrollViewReader { proxy in
                content(page, proxy: proxy)
            }
            .feedback(self)
        } else {
            ContentUnavailableView("Place deleted", systemImage: "trash")
                .onAppear { dismiss() }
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
        .sheet(isPresented: $editing) { PlaceEditor(place: place) }
        .sheet(item: $sheet) { $0.editor }
        .navigationDestination(item: $openedRecipe) { RecipeDetailView(recipeID: $0) }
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
        return ThemedSection("Menu") {
            if page.menu.isEmpty {
                Text("Save what you order here as items, so the next visit is a tap.")
                    .font(AppFont.rowDetail)
                    .foregroundStyle(Theme.textSecondary)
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
            ForEach(items) { item in
                menuRow(item, place: page.place)
                    .listRowSeparator(item.id == items.first?.id ? .hidden : .automatic, edges: .top)
            }
        } actions: {
            Menu("Add Item") {
                Button("Create Food", systemImage: "carrot") { create(.newFood(foodDraft(page.place))) }
                Button("Create Recipe", systemImage: "frying.pan") { create(.newRecipe(recipeDraft(page.place))) }
            }
            .accessibilityLabel("Add Menu Item")
        }
    }

    private func menuRow(_ item: PlaceMenuItem, place: Place) -> some View {
        let pick = LoggerPick(FoodPortion(item.snapshot))
        return HStack(spacing: 8) {
            Button { tap(item, pick: pick) } label: {
                VStack(alignment: .leading, spacing: 2) {
                    FoodRow(food: item.snapshot, serving: pick.portion.serving)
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
                AddFoodButton(food: item.snapshot) { session.add(pick) }
            }
        }
        .swipeActions(edge: .leading) {
            if let session {
                Button("Add", systemImage: "plus") { session.add(pick) }.tint(Theme.accent)
            }
        }
        .swipeActions {
            Button("Edit", systemImage: "pencil") { edit(item) }.tint(Theme.surfaceRaised)
        }
    }

    private func tap(_ item: PlaceMenuItem, pick: LoggerPick) {
        if let open { return open(pick) }
        switch item.item {
        case let .food(food): sheet = LibraryEditorSheet(.editFood(food))
        case let .recipe(recipe): openedRecipe = recipe.id
        }
    }

    private func edit(_ item: PlaceMenuItem) {
        switch item.item {
        case let .food(food): sheet = LibraryEditorSheet(.editFood(food))
        case let .recipe(recipe): sheet = LibraryEditorSheet(.editRecipe(recipe))
        }
    }

    private func create(_ kind: LibraryEditorSheet.Kind) {
        sheet = LibraryEditorSheet(kind, add: session.map { session in { session.add(LoggerPick($0)) } })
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

    /// "Taco Costra, 0.5 × Camarones, 2 × Agua de Jamaica": each food once, with how many of its default measure were
    /// eaten when not one.
    private var items: String {
        var order: [String] = []
        var servings: [String: Double] = [:]
        for entry in visit.entries {
            let name = entry.food.name
            if servings[name] == nil { order.append(name) }
            let measure = entry.food.nutrition.measures[0]
            servings[name, default: 0] += entry.serving.servings * measure.quantity / measure.servings
        }
        return order.map { name in
            let count = servings[name] ?? 1
            return abs(count - 1) < 0.001 ? name : "\(NumberText.plain(count)) × \(name)"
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
