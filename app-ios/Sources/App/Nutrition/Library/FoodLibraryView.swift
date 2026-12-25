import Feedback
import SwiftUI

/// A create or edit sheet for a food or recipe. `saved` hears about it as stored, and `add`, the logger's
/// add, gives a new food or recipe the editor's Create & Add.
struct LibraryEditorSheet: Identifiable {
    enum Kind {
        case newFood(FoodDraft), newRecipe(RecipeDraft)
        /// Edits a food as it is shown: as a package, about that package; at an older version, only that one. `found` is a
        /// food nobody has stored yet.
        case edit(Helping, found: FoundFood? = nil)
        /// Edits what a logged entry ate, which is never only about its package.
        case logged(Helping)
    }

    let id = UUID()
    let kind: Kind
    var saved: ((FoundFood) -> Void)?
    var add: ((LoggerPick) -> Void)?

    init(_ kind: Kind, saved: ((FoundFood) -> Void)? = nil, add: ((LoggerPick) -> Void)? = nil) {
        self.kind = kind
        self.saved = saved
        self.add = add
    }

    /// A recipe's Duplicate.
    static func duplicate(_ recipe: Helping) -> Kind { .newRecipe(RecipeDraft(recipe).duplicate()) }

    @MainActor @ViewBuilder var editor: some View {
        switch kind {
        case let .newFood(draft): FoodEditor(draft: draft, onSave: saved, onCreateAndAdd: add)
        case let .newRecipe(draft): RecipeEditor(draft: draft, onSave: saved, onCreateAndAdd: add)
        case let .edit(food, found): edit(food, found: found, package: food.portion.product)
        case let .logged(food): edit(food)
        }
    }

    @MainActor @ViewBuilder private func edit(_ food: Helping, found: FoundFood? = nil, package: String? = nil) -> some View {
        if food.food.kind == .recipe { RecipeEditor(recipe: food, onSave: saved) } else { FoodEditor(food: food, found: found, package: package, onSave: saved) }
    }
}

/// MacroFactor's Library: Recipes | Foods | Places | Favorites, each filtered by the search field. A place's menu items
/// list on its page, never in Recipes or Foods. + creates what the segment
/// lists, and offers both on Favorites. Settings pushes it as is. The logger embeds it with its `session`, for each
/// row's +, the editors' Create & Add, and the filter at the bottom, `onOpen` for its own food detail, and `onPrepare`
/// to push Prepare onto its stack, where the banner's Back pops it. Without `onOpen`, a food opens its page (`FoodPage`). Creating a food or recipe shows its segment.
struct FoodLibraryView: View {
    typealias Tab = FoodLibraryTab

    private let session: LoggerSession?
    private let onOpen: ((LoggerPick) -> Void)?
    private let onPrepare: ((Helping) -> Void)?
    private let onOpenPlace: ((UUID) -> Void)?
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Observe(Food.library, async: true) private var foods
    @Observe(FavoriteFood.all, async: true) private var favorites
    @Observe(Place.listings) private var places
    @AppStorage(Tab.storageKey) private var tab = Tab.recipes
    @AppStorage(LibrarySort.storageKey) private var sort = LibrarySort.lastEaten
    @State private var query = ""
    @State private var sheet: LibraryEditorSheet?
    @State private var openedFood: String?
    @State private var openedPlace: UUID?
    @State private var creatingPlace = false
    @State private var preparedRecipe: String?
    @State private var shown = ViewMemo<ShownKey, [Helping]>()
    @State private var favorited = false

    private struct ShownKey: Equatable {
        let foods: [Helping]
        let recipes: Bool
        let query: String
        let sort: LibrarySort
    }

    init(
        session: LoggerSession? = nil, onOpen: ((LoggerPick) -> Void)? = nil, onPrepare: ((Helping) -> Void)? = nil, onOpenPlace: ((UUID) -> Void)? = nil
    ) {
        self.session = session
        self.onOpen = onOpen
        self.onPrepare = onPrepare
        self.onOpenPlace = onOpenPlace
    }

    private var onAdd: ((LoggerPick) -> Void)? { session.map { session in { session.add($0) } } }

    var body: some View {
        // Flat rows straight under the bar, as Search lists them: an inset card left a band of empty space above it.
        List {
            switch tab {
            case .recipes, .foods: foodRows
            case .places: placeRows
            case .favorites: favoriteRows
            }
        }
        .environment(\.defaultMinListRowHeight, 0)
        .flatPlainList()
        .overlay { emptyState }
        .scrollDismissesKeyboard(.immediately)
        .modifier(FilterField(inLogger: session != nil, query: $query, prompt: "Filter \(tab.rawValue.lowercased())"))
        .detailTitle("Foods & Recipes")
        .toolbar {
            // The picker takes the title's place, so the bar holds the segments, sort, and create on one row.
            ToolbarItem(placement: .principal) {
                Picker("Library", selection: $tab) {
                    Text("Recipes").tag(Tab.recipes)
                    Text("Foods").tag(Tab.foods)
                    Text("Places").tag(Tab.places)
                    Image(systemName: "heart.fill").accessibilityLabel("Favorites").tag(Tab.favorites)
                }
                .pickerStyle(.segmented)
                .fixedSize()
            }
            if tab != .favorites, tab != .places {
                ToolbarItem(placement: .topBarTrailing) {
                    Menu {
                        Picker("Sort", selection: $sort) {
                            ForEach(LibrarySort.allCases) { Text($0.rawValue).tag($0) }
                        }
                    } label: {
                        Label("Sort", systemImage: "arrow.up.arrow.down")
                    }
                }
            }
            ToolbarItem(placement: .primaryAction) {
                switch tab {
                case .recipes: Button("Create Recipe", systemImage: "plus") { create(.newRecipe(RecipeDraft())) }
                case .foods: Button("Create Food", systemImage: "plus") { create(.newFood(FoodDraft())) }
                case .places: Button("Create Place", systemImage: "plus") { creatingPlace = true }
                case .favorites:
                    Menu {
                        Button("Create Food", systemImage: "carrot") { create(.newFood(FoodDraft())) }
                        Button("Create Recipe", systemImage: "frying.pan") { create(.newRecipe(RecipeDraft())) }
                    } label: {
                        Label("Create", systemImage: "plus")
                    }
                }
            }
        }
        .sheet(item: $sheet) { $0.editor }
        .navigationDestination(item: $openedFood) { FoodPage(food: $0) }
        .navigationDestination(item: $openedPlace) { PlaceDetailView(placeID: $0) }
        .sheet(isPresented: $creatingPlace) { PlaceEditor { openPlace($0.id) } }
        .navigationDestination(item: $preparedRecipe) { id in
            if let recipe = foods.first(where: { $0.food.id == id }) { RecipePrepareView(recipe: recipe) }
        }
        .sensoryFeedback(.success, trigger: favorited)
        .feedback(self)
    }

    /// The segment's foods. A place's menu items list on its page.
    private var shownFoods: [Helping] {
        let recipes = tab == .recipes
        return shown(ShownKey(foods: foods, recipes: recipes, query: query, sort: sort)) {
            LibraryFilter.foods(foods.filter { ($0.food.kind == .recipe) == recipes && $0.food.placeID == nil }, matching: query, sort: sort)
        }
    }

    private var shownPlaces: [PlaceListing] {
        let query = query.trimmingCharacters(in: .whitespaces)
        return query.isEmpty ? places : places.filter { $0.place.name.localizedCaseInsensitiveContains(query) }
    }

    private var placeRows: some View {
        ForEach(shownPlaces) { listing in
            Button { openPlace(listing.place.id) } label: { PlaceRow(listing: listing) }
                .buttonStyle(.plain)
                .listRowInsets(EdgeInsets(top: 6, leading: Theme.margin, bottom: 6, trailing: Theme.margin))
                .listRowBackground(Color.clear)
                .swipeActions {
                    Button("Delete", systemImage: "trash") {
                        toasts.deleted(listing.place.name, store.deletePlace(listing.place.id), in: store)
                    }
                    .tint(Theme.destructive)
                }
        }
    }

    private func openPlace(_ id: UUID) {
        if let onOpenPlace { onOpenPlace(id) } else { openedPlace = id }
    }

    private var foodRows: some View {
        ForEach(shownFoods, id: \.food.id) { helping in
            let isRecipe = helping.food.kind == .recipe
            row(helping) {
                if let onOpen { onOpen(LoggerPick(helping)) } else { openedFood = helping.food.id }
            }
            .swipeActions {
                Button("Delete", systemImage: "trash") { delete(helping.food) }.tint(Theme.destructive)
                if isRecipe {
                    Button("Prepare", systemImage: "frying.pan") { if let onPrepare { onPrepare(helping) } else { preparedRecipe = helping.food.id } }.tint(Theme.surfaceRaised)
                }
                Button("Edit", systemImage: "pencil") { sheet = LibraryEditorSheet(.edit(helping)) }.tint(Theme.surfaceRaised)
            }
            .contextMenu {
                Button("Edit", systemImage: "pencil") { sheet = LibraryEditorSheet(.edit(helping)) }
                Button("Favorite", systemImage: "heart") {
                    store.addFavorite(helping.portion)
                    favorited.toggle()
                }
                if isRecipe {
                    Button("Duplicate", systemImage: "plus.square.on.square") { create(LibraryEditorSheet.duplicate(helping)) }
                }
                Button("Delete", systemImage: "trash", role: .destructive) { delete(helping.food) }
            }
        }
    }

    private var favoriteRows: some View {
        ForEach(LibraryFilter.favorites(favorites, matching: query)) { favorite in
            row(favorite.helping) { onOpen?(LoggerPick(favorite.helping)) }
                .swipeActions { Button("Remove", systemImage: "trash") { remove(favorite) }.tint(Theme.destructive) }
                .contextMenu {
                    Button("Remove", systemImage: "heart.slash", role: .destructive) { remove(favorite) }
                }
        }
    }

    /// In the logger a row also swipes right to add it, as Search's rows do.
    private func row(_ helping: Helping, open: @escaping () -> Void) -> some View {
        HStack {
            Button(action: open) { FoodRow(helping: helping) }
                .buttonStyle(.plain)
            if let onAdd {
                AddFoodButton(food: helping.food) { onAdd(LoggerPick(helping)) }
            }
        }
        .listRowInsets(EdgeInsets(top: 2, leading: Theme.margin, bottom: 2, trailing: onAdd == nil ? Theme.margin : 8))
        .listRowBackground(Color.clear)
        .swipeActions(edge: .leading) {
            if let onAdd {
                Button("Add", systemImage: "plus") { onAdd(LoggerPick(helping)) }.tint(Theme.accent)
            }
        }
    }

    private func create(_ kind: LibraryEditorSheet.Kind) {
        sheet = LibraryEditorSheet(kind, saved: { tab = $0.food.kind == .recipe ? .recipes : .foods }, add: onAdd)
    }

    /// No question asked: the toast's Undo puts it back. Days it was logged on keep it either way.
    private func delete(_ food: Food) {
        toasts.deleted(food.name, store.archive(food.id), in: store)
    }

    private func remove(_ favorite: FavoriteFood) {
        let point = store.deleteFavorite(favorite.id)
        toasts.show("Removed \(favorite.helping.name) from Favorites") { store.restore(point) }
    }

    @ViewBuilder
    private var emptyState: some View {
        let isEmpty = switch tab {
        case .recipes, .foods: $foods && shownFoods.isEmpty
        case .places: shownPlaces.isEmpty
        case .favorites: $favorites && LibraryFilter.favorites(favorites, matching: query).isEmpty
        }
        if isEmpty {
            if !query.isEmpty {
                ContentUnavailableView("No \(tab.rawValue.lowercased()) match this filter", systemImage: "magnifyingglass")
            } else {
                switch tab {
                case .recipes:
                    ContentUnavailableView("No recipes yet", systemImage: "frying.pan", description: Text("Use the + above to add recipes."))
                case .foods:
                    ContentUnavailableView("No foods yet", systemImage: "carrot", description: Text("Use the + above to create a food."))
                case .places:
                    ContentUnavailableView(
                        "No places yet", systemImage: "fork.knife",
                        description: Text("A place keeps what you order at a restaurant, café, or food truck, and every visit.")
                    )
                case .favorites:
                    ContentUnavailableView(
                        "No favorites yet", systemImage: "heart",
                        description: Text("A favorite saves a food at an amount. Long-press a food or recipe and choose Favorite.")
                    )
                }
            }
        }
    }
}

/// The logger's Library filters from its bottom bar, as Search does; Settings keeps the system field
/// under the navigation bar.
private struct FilterField: ViewModifier {
    let inLogger: Bool
    @Binding var query: String
    let prompt: String

    func body(content: Content) -> some View {
        if inLogger {
            content.safeAreaInset(edge: .bottom) {
                LoggerBottomBar(text: $query) {
                    TextField(prompt, text: $query).autocorrectionDisabled()
                }
            }
        } else {
            content.searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: prompt)
        }
    }
}
