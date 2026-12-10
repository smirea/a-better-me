import Feedback
import SwiftUI

/// A create or edit sheet for a food or recipe. `created` hears which kind a new item was, and `add`, the logger's
/// add, gives a new food or recipe the editor's Create & Add.
struct LibraryEditorSheet: Identifiable {
    enum Kind {
        case newFood(FoodDraft), editFood(Food), newRecipe(RecipeDraft), editRecipe(Recipe)
    }

    let id = UUID()
    let kind: Kind
    var created: ((FoodLibraryView.Tab) -> Void)?
    var add: ((FoodPortion) -> Void)?

    init(_ kind: Kind, created: ((FoodLibraryView.Tab) -> Void)? = nil, add: ((FoodPortion) -> Void)? = nil) {
        self.kind = kind
        self.created = created
        self.add = add
    }

    @MainActor @ViewBuilder var editor: some View {
        switch kind {
        case let .newFood(draft):
            FoodEditor(draft: draft, onSave: { _ in created?(.foods) }, onCreateAndAdd: add.map { add in { add(FoodPortion($0.snapshot)) } })
        case let .editFood(food): FoodEditor(food: food)
        case let .newRecipe(draft):
            RecipeEditor(draft: draft, onCreate: { _ in created?(.recipes) }, onCreateAndAdd: add.map { add in { add(FoodPortion($0.snapshot)) } })
        case let .editRecipe(recipe): RecipeEditor(recipe: recipe)
        }
    }
}

/// MacroFactor's Library: Recipes | Foods | Places | Favorites, each filtered by the search field. A place's menu items
/// list on its page, never in Recipes or Foods. + creates what the segment
/// lists, and offers both on Favorites. Settings pushes it as is. The logger embeds it with its `session`, for each
/// row's +, the editors' Create & Add, and the filter at the bottom, `onOpen` for its own food detail, and `onPrepare`
/// to push Prepare onto its stack, where the banner's Back pops it. Without `onOpen`, a food opens its editor and a
/// recipe its detail page. Creating a food or recipe shows its segment.
struct FoodLibraryView: View {
    typealias Tab = FoodLibraryTab

    enum Item {
        case food(Food), recipe(Recipe), favorite(FoodFavorite)
    }

    private let session: LoggerSession?
    private let onOpen: ((Item) -> Void)?
    private let onPrepare: ((Recipe) -> Void)?
    private let onOpenPlace: ((UUID) -> Void)?
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Observe(Food.library) private var foods
    @Observe(Recipe.library) private var recipes
    @Observe(FoodFavorite.all) private var favorites
    @Observe(Place.listings) private var places
    @AppStorage(Tab.storageKey) private var tab = Tab.recipes
    @State private var sort = LibrarySort.created
    @State private var query = ""
    @State private var sheet: LibraryEditorSheet?
    @State private var openedRecipe: UUID?
    @State private var openedPlace: UUID?
    @State private var creatingPlace = false
    @State private var preparedRecipe: UUID?
    @State private var favorited = false

    init(
        session: LoggerSession? = nil, onOpen: ((Item) -> Void)? = nil, onPrepare: ((Recipe) -> Void)? = nil, onOpenPlace: ((UUID) -> Void)? = nil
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
            case .recipes: recipeRows
            case .foods: foodRows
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
        .navigationDestination(item: $openedRecipe) { RecipeDetailView(recipeID: $0) }
        .navigationDestination(item: $openedPlace) { PlaceDetailView(placeID: $0) }
        .sheet(isPresented: $creatingPlace) { PlaceEditor { openPlace($0.id) } }
        .navigationDestination(item: $preparedRecipe) { id in
            if let recipe = recipes.first(where: { $0.id == id }) { RecipePrepareView(recipe: recipe) }
        }
        .sensoryFeedback(.success, trigger: favorited)
        .feedback(self)
    }

    /// Cached USDA and Open Food Facts rows are database copies that a refresh overwrites, so only the owner's own
    /// foods are listed and editable here.
    private var customFoods: [Food] { foods.filter { $0.source == .custom && $0.placeID == nil } }
    private var libraryRecipes: [Recipe] { recipes.filter { $0.placeID == nil } }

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
        ForEach(LibraryFilter.foods(customFoods, matching: query, sort: sort)) { food in
            row(food.snapshot, serving: nil) {
                if let onOpen { onOpen(.food(food)) } else { sheet = LibraryEditorSheet(.editFood(food)) }
            }
            .swipeActions { deleteButton(.food(food)) }
            .contextMenu {
                Button("Edit", systemImage: "pencil") { sheet = LibraryEditorSheet(.editFood(food)) }
                Button("Favorite", systemImage: "heart") { favorite(FoodPortion(food.snapshot)) }
                Button("Duplicate", systemImage: "plus.square.on.square") { create(.newFood(FoodDraft(food).duplicate())) }
                Button("Delete", systemImage: "trash", role: .destructive) { delete(.food(food)) }
            }
        }
    }

    private var recipeRows: some View {
        ForEach(LibraryFilter.recipes(libraryRecipes, matching: query, sort: sort)) { recipe in
            row(recipe.snapshot, serving: nil) {
                if let onOpen { onOpen(.recipe(recipe)) } else { openedRecipe = recipe.id }
            }
            .swipeActions {
                deleteButton(.recipe(recipe))
                Button("Prepare", systemImage: "frying.pan") { if let onPrepare { onPrepare(recipe) } else { preparedRecipe = recipe.id } }.tint(Theme.surfaceRaised)
                editButton(.editRecipe(recipe))
            }
            .contextMenu {
                Button("Edit", systemImage: "pencil") { sheet = LibraryEditorSheet(.editRecipe(recipe)) }
                Button("Favorite", systemImage: "heart") { favorite(FoodPortion(recipe.snapshot)) }
                Button("Duplicate", systemImage: "plus.square.on.square") { create(.newRecipe(RecipeDraft(recipe).duplicate())) }
                Button("Delete", systemImage: "trash", role: .destructive) { delete(.recipe(recipe)) }
            }
        }
    }

    private var favoriteRows: some View {
        ForEach(LibraryFilter.favorites(favorites, matching: query)) { favorite in
            row(favorite.food, serving: favorite.serving, alterations: favorite.alterations) { onOpen?(.favorite(favorite)) }
                .swipeActions { deleteButton(.favorite(favorite), title: "Remove") }
                .contextMenu {
                    Button("Remove", systemImage: "heart.slash", role: .destructive) { delete(.favorite(favorite)) }
                }
        }
    }

    /// In the logger a row also swipes right to add it, as Search's rows do.
    private func row(_ food: FoodSnapshot, serving: Serving?, alterations: [IngredientAlteration]? = nil, open: @escaping () -> Void) -> some View {
        let pick = LoggerPick(FoodPortion(food, serving: serving ?? FoodPortion(food).serving), alterations: alterations)
        return HStack {
            Button(action: open) { FoodRow(food: food, serving: pick.portion.serving) }
                .buttonStyle(.plain)
            if let onAdd {
                AddFoodButton(food: food) { onAdd(pick) }
            }
        }
        .listRowInsets(EdgeInsets(top: 2, leading: Theme.margin, bottom: 2, trailing: onAdd == nil ? Theme.margin : 8))
        .listRowBackground(Color.clear)
        .swipeActions(edge: .leading) {
            if let onAdd {
                Button("Add", systemImage: "plus") { onAdd(pick) }.tint(Theme.accent)
            }
        }
    }

    private func create(_ kind: LibraryEditorSheet.Kind) {
        sheet = LibraryEditorSheet(kind, created: { tab = $0 }, add: onAdd.map { add in { add(LoggerPick($0)) } })
    }

    private func editButton(_ kind: LibraryEditorSheet.Kind) -> some View {
        Button("Edit", systemImage: "pencil") { sheet = LibraryEditorSheet(kind) }.tint(Theme.surfaceRaised)
    }

    private func deleteButton(_ item: Item, title: String = "Delete") -> some View {
        Button(title, systemImage: "trash") { delete(item) }.tint(Theme.destructive)
    }

    /// No question asked: the toast's Undo puts it back. Logged entries keep their copy either way.
    private func delete(_ item: Item) {
        switch item {
        case let .food(food): toasts.deleted(food.name, store.deleteFood(food.id), in: store)
        case let .recipe(recipe): toasts.deleted(recipe.name, store.deleteRecipe(recipe.id), in: store)
        case let .favorite(favorite):
            let point = store.deleteFavorite(favorite.id)
            toasts.show("Removed \(favorite.food.name) from Favorites") { store.restore(point) }
        }
    }

    private func favorite(_ portion: FoodPortion) {
        store.addFavorite(portion)
        favorited.toggle()
    }

    @ViewBuilder
    private var emptyState: some View {
        let isEmpty = switch tab {
        case .recipes: LibraryFilter.recipes(libraryRecipes, matching: query).isEmpty
        case .foods: LibraryFilter.foods(customFoods, matching: query).isEmpty
        case .places: shownPlaces.isEmpty
        case .favorites: LibraryFilter.favorites(favorites, matching: query).isEmpty
        }
        if isEmpty {
            if !query.isEmpty {
                ContentUnavailableView("No \(tab.rawValue.lowercased()) match this filter", systemImage: "magnifyingglass")
            } else {
                switch tab {
                case .recipes:
                    ContentUnavailableView("No recipes yet", systemImage: "frying.pan", description: Text("Use the + above to add recipes."))
                case .foods:
                    ContentUnavailableView("No custom foods yet", systemImage: "carrot", description: Text("Use the + above to create a food."))
                case .places:
                    ContentUnavailableView(
                        "No places yet", systemImage: "fork.knife",
                        description: Text("A place keeps what you order at a restaurant, café, or food truck, and every visit.")
                    )
                case .favorites:
                    ContentUnavailableView(
                        "No favorites yet", systemImage: "heart",
                        description: Text("A favorite saves a food at a serving. Long-press a food or recipe and choose Favorite.")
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
