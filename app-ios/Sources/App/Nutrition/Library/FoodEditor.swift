import Feedback
import SwiftUI

/// Create Food, Edit Food, and Update Food: MacroFactor's wizard (§6.1) folded into one Form. Nutrients use its Food
/// Detail layout, every registry nutrient grouped as the app groups them. Update Food saves the owner's copy of a USDA
/// or Open Food Facts food, which replaces it (`Food.replaces`). `onSave` hears about the saved food, and
/// `onCreateAndAdd` adds the logger's "Create & Add".
struct FoodEditor: View {
    /// The owner's food being edited in place.
    private let editing: Food?
    /// The key of the database food a new food replaces.
    private let replaces: String?
    private let onSave: ((Food) -> Void)?
    private let onCreateAndAdd: ((Food) -> Void)?
    @Environment(LocalStore.self) private var store
    @Environment(\.dismiss) private var dismiss
    @State private var draft: FoodDraft
    /// The draft as the editor opened or the last photo read left it, so a new read skips the fields changed since.
    @State private var baseline: FoodDraft
    private let opened: FoodDraft
    private let draftKey: String?
    @State private var photos: FoodPhotoReader
    @State private var showErrors = false
    @State private var choosingIcon = false
    @State private var confirmingDelete = false
    @State private var expanded: Set<NutrientSection>
    @FocusState private var focus: FoodDraft.Field?

    /// Edits `food`, or creates a food from `draft` (blank, a duplicate's copy, or a scanned barcode's). `photos` arrives
    /// already reading when a scan photographed the package.
    init(
        food: Food? = nil, draft: FoodDraft? = nil, replacing: String? = nil, photos: FoodPhotoReader? = nil,
        onSave: ((Food) -> Void)? = nil, onCreateAndAdd: ((Food) -> Void)? = nil
    ) {
        editing = food
        replaces = replacing
        self.onSave = onSave
        self.onCreateAndAdd = onCreateAndAdd
        let initial = draft ?? food.map(FoodDraft.init) ?? FoodDraft()
        _draft = State(initialValue: initial)
        _baseline = State(initialValue: initial)
        opened = initial
        draftKey = food.map { "food.\($0.id)" } ?? (initial == FoodDraft() && photos == nil ? "food.new" : nil)
        _photos = State(initialValue: photos ?? FoodPhotoReader())
        _expanded = State(initialValue: Set(NutrientSection.allCases.filter { section in
            section.nutrients.contains { !(initial.nutrients[$0.id] ?? "").isEmpty }
        }))
    }

    /// Update from a logged food: its own food in place, or a new copy that replaces a database food.
    init(updating update: FoodUpdate, onSave: @escaping (Food) -> Void) {
        switch update {
        case let .edit(food): self.init(food: food, onSave: onSave)
        case let .replace(copy): self.init(draft: FoodDraft(copy), replacing: copy.replaces, onSave: onSave)
        }
    }

    var body: some View {
        let issues = showErrors ? draft.issues : [:]
        NavigationStack {
            Form {
                PhotosSection(
                    reader: photos,
                    nothingRead: FoodLabel(),
                    chosen: Binding { draft.image.flatMap(UUID.init(uuidString:)) } set: { draft.image = $0?.uuidString.lowercased() }
                )
                identity(issues)
                serving(issues)
                otherServings(issues)
                ThemedSection("Ingredients") {
                    TextField("As listed on the package", text: $draft.ingredients, axis: .vertical)
                        .lineLimit(2...)
                        .focused($focus, equals: .ingredients)
                        .accessibilityLabel("Ingredients")
                }
                ForEach(NutrientSection.allCases) { nutrients($0, issues: issues) }
                if editing != nil {
                    ThemedSection {
                        Button("Delete Food", systemImage: "trash", role: .destructive) { confirmingDelete = true }
                            .foregroundStyle(Theme.destructive)
                    }
                }
            }
            .flatList()
            .scrollDismissesKeyboard(.interactively)
            .focusToolbar(draft.focusOrder(expanded: expanded), focus: $focus)
            .detailTitle(editing != nil ? "Edit Food" : replaces != nil ? "Update Food" : "Create Food")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) {
                        DraftStore.clear(draftKey)
                        dismiss()
                    }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(role: .confirm) { save(adding: false) }
                }
                if onCreateAndAdd != nil {
                    ToolbarItem(placement: .bottomBar) {
                        Button("Create & Add") { save(adding: true) }
                    }
                }
            }
            .onChange(of: photos.state, initial: true) {
                guard case let .read(label) = photos.state else { return }
                let read = baseline.reading(label)
                draft.merge(read, over: baseline)
                baseline = read
                expandFilledSections()
            }
            .task {
                guard let id = opened.image.flatMap(UUID.init(uuidString:)), !photos.photos.contains(where: { $0.id == id }),
                      let jpeg = await PictureFiles.shared.data(id), let photo = PhotoUpload(id: id, jpeg: jpeg) else { return }
                photos.restore([photo])
            }
            .onChange(of: photos.photos.map(\.id)) { old, new in
                // Removing the picked photo unpicks it.
                if let picked = draft.image.flatMap(UUID.init(uuidString:)), old.contains(picked), !new.contains(picked) { draft.image = nil }
            }
            .onDisappear { photos.cancel() }
            .sheet(isPresented: $choosingIcon) { FoodIconPicker(selection: $draft.icon) }
            .alert("Delete Custom Food", isPresented: $confirmingDelete) {
                Button("Delete", role: .destructive) {
                    if let editing { store.deleteFood(editing.id) }
                    DraftStore.clear(draftKey)
                    dismiss()
                }
                Button("Cancel", role: .cancel) {}
            } message: {
                Text("Logged entries keep their copy.")
            }
        }
        // A read takes seconds and fills dozens of fields; a stray swipe should not throw that away. Close still does.
        .interactiveDismissDisabled(draft != opened || !photos.photos.isEmpty)
        .persistDraft($draft, key: draftKey, restored: expandFilledSections)
        .feedback(self)
    }

    private func identity(_ issues: [FoodDraft.Field: String]) -> some View {
        ThemedSection("Food") {
            HStack(spacing: 12) {
                if let preview = pickedPhoto?.preview {
                    Image(uiImage: preview).resizable().scaledToFill().frame(width: 36, height: 36).clipShape(.circle)
                        .accessibilityLabel("Picture")
                } else {
                    // A picture this device has not loaded yet is the stored one; a restored draft's lost photo is none.
                    FoodIcon(icon: draft.icon, name: draft.name, source: .custom, image: draft.image == opened.image ? draft.image : nil, size: 36)
                        .editsIcon { choosingIcon = true }
                }
                TextField("Food Name", text: $draft.name)
                    .focused($focus, equals: .name)
                    .accessibilityLabel("Food Name")
            }
            FieldIssue(issues[.name])
            TextField("Brand Name", text: $draft.brand)
                .focused($focus, equals: .brand)
                .accessibilityLabel("Brand Name")
            TextField("Store", text: $draft.store)
                .focused($focus, equals: .store)
                .accessibilityLabel("Store")
            TextField("Barcode", text: $draft.barcode)
                .keyboardType(.numberPad)
                .focused($focus, equals: .barcode)
                .accessibilityLabel("Barcode")
        }
    }

    private func serving(_ issues: [FoodDraft.Field: String]) -> some View {
        ThemedSection("Nutrition For") {
            Picker("Nutrition For", selection: $draft.basis) {
                ForEach(NutritionBasis.allCases) { Text($0.rawValue).tag($0) }
            }
            .pickerStyle(.segmented)
            if draft.basis == .serving {
                HStack {
                    TextField("Serving Weight", text: $draft.servingWeight)
                        .keyboardType(.decimalPad)
                        .focused($focus, equals: .servingWeight)
                        .accessibilityLabel("Serving Weight")
                    Picker("Unit", selection: $draft.servingWeightUnit) {
                        ForEach(SizeUnit.allCases) { Text($0.rawValue).tag($0) }
                    }
                    .labelsHidden()
                    .fixedSize()
                }
                FieldIssue(issues[.servingWeight])
                HStack {
                    TextField("1", text: $draft.servingQuantity)
                        .keyboardType(.decimalPad)
                        .focused($focus, equals: .servingQuantity)
                        .frame(width: 64)
                        .accessibilityLabel("Serving Quantity")
                    Divider()
                    TextField("portion", text: $draft.servingName)
                        .focused($focus, equals: .servingName)
                        .accessibilityLabel("Serving Name")
                }
                FieldIssue(issues[.servingQuantity] ?? issues[.servingName])
            }
        }
    }

    private func otherServings(_ issues: [FoodDraft.Field: String]) -> some View {
        ThemedSection("Other Servings", info: "More servings to log this food in, such as 1 slice = 30 g.") {
            ForEach(draft.measures) { measure in
                let field = $draft.measures.element(measure)
                VStack(alignment: .leading, spacing: 4) {
                    HStack {
                        TextField("1", text: field.quantity)
                            .keyboardType(.decimalPad)
                            .focused($focus, equals: .measureQuantity(measure.id))
                            .frame(width: 44)
                            .accessibilityLabel("Quantity")
                        TextField("slice", text: field.name)
                            .focused($focus, equals: .measureName(measure.id))
                            .accessibilityLabel("Serving Name")
                        TextField("0", text: field.size)
                            .keyboardType(.decimalPad)
                            .focused($focus, equals: .measureSize(measure.id))
                            .multilineTextAlignment(.trailing)
                            .frame(width: 64)
                            .accessibilityLabel("Size in \(draft.measureSizeUnit)")
                        Text(draft.measureSizeUnit).foregroundStyle(Theme.textSecondary)
                    }
                    FieldIssue(issues[.measureQuantity(measure.id)] ?? issues[.measureName(measure.id)] ?? issues[.measureSize(measure.id)])
                }
            }
            .onDelete { draft.measures.remove(atOffsets: $0) }
        } actions: {
            Button("Add") { draft.measures.append(FoodDraft.MeasureDraft()) }
                .accessibilityLabel("Add Serving")
        }
    }

    private var pickedPhoto: PhotoUpload? {
        photos.photos.first { $0.id.uuidString.lowercased() == draft.image }
    }

    @ViewBuilder
    private func nutrients(_ section: NutrientSection, issues: [FoodDraft.Field: String]) -> some View {
        let rows = ForEach(section.nutrients) { nutrient in
            NutrientInputRow(
                nutrient: nutrient, text: nutrientText(nutrient.id), energyUnit: $draft.energyUnit, isMacro: NutrientID.macros.contains(nutrient.id),
                // A breakdown's rows sit one level under their macro, so only what nests deeper (sugars added) indents.
                depth: section == .macros ? 0 : max(0, NutrientTableSection.depth(of: nutrient.id) - 1), focus: $focus
            )
            FieldIssue(issues[.nutrient(nutrient.id)])
        }
        if !section.collapses {
            ThemedSection(section.rawValue) {
                rows
            }
        } else {
            ThemedSection {
                DisclosureGroup(isExpanded: Binding {
                    expanded.contains(section)
                } set: {
                    if $0 { expanded.insert(section) } else { expanded.remove(section) }
                }) {
                    rows
                } label: {
                    Text(section.rawValue).font(AppFont.headline(16))
                }
            }
        }
    }

    private func nutrientText(_ id: NutrientID) -> Binding<String> {
        Binding { draft.nutrients[id] ?? "" } set: { draft.nutrients[id] = $0 }
    }

    /// A photo read or a restored draft fills nutrients in collapsed sections, which open to show them.
    private func expandFilledSections() {
        expanded.formUnion(NutrientSection.allCases.filter { section in
            section.nutrients.contains { !(draft.nutrients[$0.id] ?? "").isEmpty }
        })
    }

    private func save(adding: Bool) {
        showErrors = true
        guard var valid = draft.valid else { return }
        // The picture the editor opened with is stored already: the food's own, or a duplicate's.
        if valid.image != opened.image {
            // A new picture's bytes are queued before the row names it (docs/decisions/images.md). A draft restored after
            // its photos were lost has nothing to queue, so it keeps the icon.
            if let photo = pickedPhoto {
                do {
                    try PictureFiles.shared.add(NewPicture(id: photo.id, jpeg: photo.jpeg))
                } catch {
                    LocalStore.log.error("Queueing a food's picture failed: \(String(describing: error))")
                    valid.image = opened.image
                }
            } else if valid.image != nil {
                valid.image = opened.image
            }
        }
        if var food = editing {
            valid.write(into: &food)
            store.correctFood(food)
            if valid.icon != opened.icon { store.setIcon(valid.icon, of: food.snapshot) }
            if valid.image != editing?.image { store.setSnapshotPictures(valid.image, of: food.snapshot) }
            onSave?(food)
        } else {
            var food = valid.newFood()
            food.replaces = replaces
            if replaces == nil { store.saveFood(food) } else { store.correctFood(food) }
            onSave?(food)
            if adding { onCreateAndAdd?(food) }
        }
        DraftStore.clear(draftKey)
        dismiss()
    }
}

/// One nutrient's amount per serving. Energy carries the kcal | kJ menu.
private struct NutrientInputRow: View {
    let nutrient: Nutrient
    @Binding var text: String
    @Binding var energyUnit: NutritionSettings.EnergyUnit
    let isMacro: Bool
    let depth: Int
    let focus: FocusState<FoodDraft.Field?>.Binding

    var body: some View {
        HStack {
            Text(nutrient.name).font(AppFont.body(15)).padding(.leading, CGFloat(depth) * 16)
            Spacer()
            TextField(isMacro ? "recommended" : "optional", text: $text)
                .keyboardType(.decimalPad)
                .multilineTextAlignment(.trailing)
                .frame(maxWidth: 120)
                .focused(focus, equals: .nutrient(nutrient.id))
                .accessibilityLabel(nutrient.name)
            if nutrient.id == .energy {
                Picker("Energy Unit", selection: $energyUnit) {
                    Text("cal").tag(NutritionSettings.EnergyUnit.kcal)
                    Text("kJ").tag(NutritionSettings.EnergyUnit.kj)
                }
                .labelsHidden()
                .fixedSize()
            } else {
                Text(nutrient.unit.label).font(AppFont.caption(13)).foregroundStyle(Theme.textSecondary).frame(width: 36, alignment: .leading)
            }
        }
    }
}

extension FoodDraft {
    /// Every field top to bottom; a collapsed breakdown's nutrients are skipped.
    func focusOrder(expanded: Set<NutrientSection>) -> FocusOrder<Field> {
        let serving: [Field] = basis == .serving ? [.servingWeight, .servingQuantity, .servingName] : []
        let measures = measures.flatMap { [Field.measureQuantity($0.id), .measureName($0.id), .measureSize($0.id)] }
        let nutrients = NutrientSection.allCases.filter { !$0.collapses || expanded.contains($0) }.flatMap { $0.nutrients.map { Field.nutrient($0.id) } }
        return FocusOrder([.name, .brand, .store, .barcode] + serving + measures + [.ingredients] + nutrients)
    }
}

/// A validation message under its field, shown once the owner tried to save.
struct FieldIssue: View {
    let message: String?

    init(_ message: String?) { self.message = message }

    var body: some View {
        if let message {
            Text(message).font(AppFont.rowDetail).foregroundStyle(Theme.destructive)
        }
    }
}
