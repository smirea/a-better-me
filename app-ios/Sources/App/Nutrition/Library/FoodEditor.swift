import Feedback
import SwiftUI

/// Create Food and Edit Food: MacroFactor's wizard (§6.1) folded into one Form. Nutrients use its Food Detail layout,
/// every registry nutrient grouped as the app groups them. A food's sizes are rows, "1 scoop = 31 g", the first of them its
/// label's serving. An older version (`Helping.isPast`) shows the days it counts for and only its own numbers. `onSave`
/// hears about the food as stored, and `onCreateAndAdd` adds the logger's "Create & Add".
struct FoodEditor: View {
    private let editing: Helping?
    /// The food edited, when it was found in a database and is not stored yet.
    private let found: FoundFood?
    /// The package this is about, when the food was scanned as one.
    private let package: String?
    private let onSave: ((FoundFood) -> Void)?
    private let onCreateAndAdd: ((LoggerPick) -> Void)?
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Environment(\.dismiss) private var dismiss
    @State private var draft: FoodDraft
    @State private var saving: FoodSave?
    /// The draft as the editor opened or the last photo read left it, so a new read skips the fields changed since.
    @State private var baseline: FoodDraft
    private let opened: FoodDraft
    private let draftKey: String?
    /// It came with a barcode, whose field stays while it is cleared and typed again.
    @State private var hasPackage: Bool
    @State private var photos: FoodPhotoReader
    @State private var showErrors = false
    @State private var choosingIcon = false
    @State private var partSheet: IngredientSheet?
    @State private var expanded: Set<NutrientSection>
    @FocusState private var focus: FoodDraft.Field?

    /// Edits `food`, or creates a food from `draft` (blank, or a scanned barcode's). `photos` arrives already reading when
    /// a scan photographed the package.
    init(
        food: Helping? = nil, found: FoundFood? = nil, package: String? = nil, draft: FoodDraft? = nil, photos: FoodPhotoReader? = nil,
        onSave: ((FoundFood) -> Void)? = nil, onCreateAndAdd: ((LoggerPick) -> Void)? = nil
    ) {
        editing = food
        self.found = found
        self.package = package
        self.onSave = onSave
        self.onCreateAndAdd = onCreateAndAdd
        let initial = draft ?? food.map { FoodDraft($0, package: package) } ?? FoodDraft()
        _draft = State(initialValue: initial)
        _baseline = State(initialValue: initial)
        _hasPackage = State(initialValue: !initial.barcode.isEmpty)
        opened = initial
        draftKey = food.map { "food.\($0.version.id)" } ?? (initial == FoodDraft() && photos == nil ? "food.new" : nil)
        _photos = State(initialValue: photos ?? FoodPhotoReader(barcode: package))
        _expanded = State(initialValue: Set(NutrientSection.allCases.filter { section in
            section.nutrients.contains { !(initial.nutrients[$0.id] ?? "").isEmpty }
        }))
    }

    var body: some View {
        let issues = showErrors ? draft.issues : [:]
        let blanks = draft.blanks(of: editing)
        NavigationStack {
            Form {
                PhotosSection(
                    reader: photos,
                    chosen: Binding { draft.image.flatMap(UUID.init(uuidString:)) } set: { draft.image = $0?.uuidString.lowercased() }
                )
                if let editing, editing.isPast { PastVersionSection(editing) }
                identity(issues)
                if !draft.isPast { sizes(issues) }
                basis
                ThemedSection("Ingredients") {
                    TextField("As listed on the package", text: $draft.ingredients, axis: .vertical)
                        .lineLimit(2...)
                        .focused($focus, equals: .ingredients)
                        .accessibilityLabel("Ingredients")
                }
                nutrients(.macros, blanks, issues: issues)
                parts(issues)
                ForEach(NutrientSection.allCases.filter { $0 != .macros }) { nutrients($0, blanks, issues: issues) }
                // A food nobody has stored yet is not there to delete.
                if let editing, !editing.isPast, found == nil {
                    ThemedSection {
                        Button("Delete Food", systemImage: "trash", role: .destructive) { delete() }
                            .foregroundStyle(Theme.destructive)
                    }
                }
            }
            .flatList()
            .scrollDismissesKeyboard(.interactively)
            .focusToolbar(draft.focusOrder(expanded: expanded, brand: hasBrand, package: showsPackage), focus: $focus)
            .detailTitle(editing != nil ? "Edit Food" : "Create Food")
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
                guard case var .read(label) = photos.state else { return }
                // Only a scan is after the food itself. Elsewhere it is one to create, at a place or to add.
                if editing == nil, !opened.barcode.isEmpty, draft == baseline, let known = label.known { return join(known) }
                let known = label.known.flatMap { editing == nil || $0.food.id == editing?.food.id ? $0 : nil }
                // A food that is edited keeps its own name and numbers then, and saving gives the package its label.
                if editing != nil, known != nil { label.product = nil }
                if package != nil || known != nil { label.food.sizes = opened.packed(label.food.sizes, in: label.product) }
                var read = baseline.reading(label)
                read.known = known
                read.keepSizes(of: opened)
                // A label corrects what a food holds, not what the owner knows it by; its icon follows the name.
                if editing != nil {
                    read.name = baseline.name
                    if !baseline.brand.isEmpty { read.brand = baseline.brand }
                }
                draft.merge(read, over: baseline)
                baseline = read
                showFilled()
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
            .sheet(item: $partSheet) { IngredientSheetView(sheet: $0, ingredients: $draft.parts, inside: editing?.food.id) { list, _ in draft.setParts(list) } }
        }
        // A read takes seconds and fills dozens of fields; a stray swipe should not throw that away. Close still does.
        .interactiveDismissDisabled(draft != opened || photos.hasNew)
        .savesFood($saving, saved: finish)
        .persistDraft($draft, key: draftKey, restored: showFilled)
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
                    FoodIcon(icon: draft.icon, name: draft.name, kind: editing?.food.kind ?? .plain, image: draft.image == opened.image ? draft.image : nil, size: 36)
                        .editsIcon { choosingIcon = true }
                }
                TextField("Food Name", text: $draft.name)
                    .focused($focus, equals: .name)
                    .accessibilityLabel("Food Name")
            }
            FieldIssue(issues[.name])
            if hasBrand {
                TextField("Brand Name", text: $draft.brand)
                    .focused($focus, equals: .brand)
                    .accessibilityLabel("Brand Name")
            }
            PlacePicker(selection: $draft.placeID)
            // A package's own two fields, while the food is being made from its scan.
            if showsPackage {
                TextField("Store", text: $draft.store)
                    .focused($focus, equals: .store)
                    .accessibilityLabel("Store")
                TextField("Barcode", text: $draft.barcode)
                    .keyboardType(.numberPad)
                    .focused($focus, equals: .barcode)
                    .accessibilityLabel("Barcode")
                FieldIssue(issues[.barcode])
            }
        }
    }

    /// Not a plain food, which many brands' packages can be.
    private var hasBrand: Bool { editing?.food.kind != .plain }
    private var showsPackage: Bool { editing == nil && hasPackage }

    private var basis: some View {
        ThemedSection("Nutrition For") {
            Picker("Nutrition For", selection: following(\.basis)) {
                ForEach(draft.bases) { Text($0 == .serving ? draft.sizes.first?.title ?? "1 serving" : $0.rawValue).tag($0) }
            }
            .pickerStyle(.segmented)
        }
        .onChange(of: draft.basis) { if draft.sizes.isEmpty { draft.sizes.append(FoodDraft.SizeDraft()) } }
    }

    private func sizes(_ issues: [FoodDraft.Field: String]) -> some View {
        ThemedSection("Sizes") {
            ForEach(draft.sizes) { size in
                SizeRow(size: following(\.sizes).element(size), focus: $focus, issues: issues)
            }
            .onDelete { offsets in for id in offsets.map({ draft.sizes[$0].id }) { draft.removeSize(id) } }
        } actions: {
            Button("Add") {
                let size = FoodDraft.SizeDraft()
                draft.sizes.append(size)
                focus = .sizeName(size.id)
            }
            .accessibilityLabel("Add Size")
        }
    }

    /// What can be left out of it, such as a salad's dressing. Its own numbers count them already.
    private func parts(_ issues: [FoodDraft.Field: String]) -> some View {
        ThemedSection("Parts", info: "What you sometimes leave out, such as the dressing of a salad. The numbers above already count them, except an extra.") {
            ForEach(draft.parts) { part in
                VStack(alignment: .leading, spacing: 4) {
                    IngredientRow(ingredient: $draft.parts.element(part), focus: $focus, field: .part(part.id))
                    FieldIssue(issues[.part(part.id)])
                }
                .ingredientListRow()
                .ingredientActions(
                    swap: { partSheet = .swap(part.id, part.helping.food) },
                    delete: { draft.parts.removeAll { $0.id == part.id } }
                )
            }
        } actions: {
            Button("Add") { partSheet = .add(UUID()) }
                .accessibilityLabel("Add Part")
        }
    }

    private var pickedPhoto: PhotoUpload? {
        photos.photos.first { $0.id.uuidString.lowercased() == draft.image }
    }

    @ViewBuilder
    private func nutrients(_ section: NutrientSection, _ blanks: NutrientAmounts, issues: [FoodDraft.Field: String]) -> some View {
        let rows = ForEach(section.nutrients) { nutrient in
            NutrientInputRow(
                nutrient: nutrient, text: nutrientText(nutrient.id), energyUnit: following(\.energyUnit),
                blank: blanks[nutrient.id].map { NutritionFormat.amount(nutrient.id == .energy ? $0 / draft.energyUnit.toKcal(1) : $0, of: nutrient.id) }
                    ?? (NutrientID.macros.contains(nutrient.id) ? "recommended" : "optional"),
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

    /// A field the numbers follow (`FoodDraft.follow`).
    private func following<Value>(_ field: WritableKeyPath<FoodDraft, Value>) -> Binding<Value> {
        Binding { draft[keyPath: field] } set: { value in draft.follow { $0[keyPath: field] = value } }
    }

    private func nutrientText(_ id: NutrientID) -> Binding<String> {
        Binding { draft.nutrients[id] ?? "" } set: { draft.nutrients[id] = $0 }
    }

    /// A photo read or a restored draft fills nutrients in collapsed sections, which open to show them, and a barcode.
    private func showFilled() {
        hasPackage = hasPackage || !draft.barcode.isEmpty
        expanded.formUnion(NutrientSection.allCases.filter { section in
            section.nutrients.contains { !(draft.nutrients[$0.id] ?? "").isEmpty }
        })
    }

    private func save(adding: Bool) {
        showErrors = true
        guard var valid = draft.valid else { return }
        // The picture the editor opened with is stored already: the food's own. A draft restored after its photos were lost
        // has none to store, so it keeps the icon.
        let picture = valid.image == opened.image ? nil : pickedPhoto
        if picture == nil, valid.image != nil { valid.image = opened.image }
        saving = FoodSave(
            editing.map { .edit(valid.edit(of: $0.food.id, version: $0.isPast ? $0.version.id : nil, package: package), found: [found, draft.known].compactMap(\.self)) }
                ?? .new(valid.newFood(), found: draft.known, add: adding ? onCreateAndAdd : nil),
            picture: picture.map { NewPicture(id: $0.id, jpeg: $0.jpeg) }
        )
    }

    /// The photos are of a food there is already, so the package joins it and there is nothing to create.
    private func join(_ known: FoundFood) {
        Task {
            do {
                finish(try await store.join(known).value)
            } catch {
                LocalStore.log.error("Keeping a package failed: \(String(describing: error))")
                toasts.show("Couldn't save it")
            }
        }
    }

    private func finish(_ food: FoundFood) {
        onSave?(food)
        DraftStore.clear(draftKey)
        dismiss()
    }

    /// No question asked: the toast on the screen underneath puts it back. Days it was logged on keep it either way.
    private func delete() {
        if let editing { toasts.deleted(editing.food.name, store.archive(editing.food.id), in: store) }
        DraftStore.clear(draftKey)
        dismiss()
    }
}

/// "1 scoop = 31 g": how the food comes and what that weighs. At the largest text sizes the weight takes a line of its own.
private struct SizeRow: View {
    @Binding var size: FoodDraft.SizeDraft
    let focus: FocusState<FoodDraft.Field?>.Binding
    let issues: [FoodDraft.Field: String]
    @Environment(\.dynamicTypeSize) private var textSize

    var body: some View {
        let layout = textSize.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading, spacing: 8)) : AnyLayout(HStackLayout(spacing: 8))
        VStack(alignment: .leading, spacing: 4) {
            layout {
                HStack(spacing: 8) {
                    number("1", $size.quantity, .sizeQuantity(size.id), "Size Quantity")
                    TextField("Name", text: $size.name, prompt: Text(size.isOnlyAWeight ? "Name" : "serving"))
                        .focused(focus, equals: .sizeName(size.id))
                        .accessibilityLabel("Size Name")
                }
                HStack(spacing: 8) {
                    Text("=").foregroundStyle(Theme.textSecondary).accessibilityHidden(true)
                    number("0", $size.weight, .sizeWeight(size.id), "Size Weight")
                    Picker("Unit", selection: $size.unit) {
                        ForEach(SizeUnit.allCases) { Text($0.rawValue).tag($0) }
                    }
                    .labelsHidden()
                    .fixedSize()
                }
            }
            FieldIssue(issues[.sizeQuantity(size.id)] ?? issues[.sizeName(size.id)] ?? issues[.sizeWeight(size.id)])
        }
        .alignmentGuide(.listRowSeparatorLeading) { _ in 0 }
    }

    /// Filled as an ingredient's quantity is, so what can be typed reads as a field.
    private func number(_ blank: String, _ text: Binding<String>, _ field: FoodDraft.Field, _ label: String) -> some View {
        TextField(blank, text: text)
            .keyboardType(.decimalPad)
            .focused(focus, equals: field)
            .quantityPill(width: field == .sizeWeight(size.id) ? 60 : 40)
            .accessibilityLabel(label)
    }
}

/// One nutrient's amount per serving. Energy carries the kcal | kJ menu.
private struct NutrientInputRow: View {
    let nutrient: Nutrient
    @Binding var text: String
    @Binding var energyUnit: NutritionSettings.EnergyUnit
    /// What the empty field says.
    let blank: String
    let depth: Int
    let focus: FocusState<FoodDraft.Field?>.Binding

    var body: some View {
        HStack {
            Text(nutrient.name).font(AppFont.body(15)).padding(.leading, CGFloat(depth) * 16)
            Spacer()
            TextField(blank, text: $text)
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
    func focusOrder(expanded: Set<NutrientSection>, brand: Bool, package: Bool) -> FocusOrder<Field> {
        let sizes = isPast ? [] : sizes.flatMap { [Field.sizeQuantity($0.id), .sizeName($0.id), .sizeWeight($0.id)] }
        let nutrients = NutrientSection.allCases.filter { !$0.collapses || expanded.contains($0) }.map { ($0, $0.nutrients.map { Field.nutrient($0.id) }) }
        return FocusOrder(
            [.name] + (brand ? [.brand] : []) + (package ? [.store, .barcode] : []) + sizes + nutrients.filter { $0.0 == .macros }.flatMap(\.1)
                + parts.map { .part($0.id) } + nutrients.filter { $0.0 != .macros }.flatMap(\.1) + [.ingredients]
        )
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
