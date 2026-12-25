import Feedback
import SwiftUI

/// New Supplement and Edit Supplement in one Form: photos the label is read from (the first is its picture), the name
/// and serving, how often and how much (New only: the page changes the plan of one that exists), the Supplement Facts
/// per serving, and notes.
struct SupplementEditor: View {
    private let editing: Supplement?
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Environment(\.dismiss) private var dismiss
    @State private var draft: SupplementDraft
    /// The draft as the editor opened or the last photo read left it, so a new read skips the fields changed since.
    @State private var baseline: SupplementDraft
    private let opened: SupplementDraft
    private let draftKey: String
    @State private var photos = SupplementPhotoReader()
    /// False until every picture it has is in `photos`. Until then `photos` holds only new ones, and a save keeps the
    /// stored ones ahead of them, so a picture still syncing in is never taken for a removed one.
    @State private var picturesLoaded: Bool
    @State private var showErrors = false
    @FocusState private var focus: SupplementDraft.Field?

    init(supplement: Supplement? = nil) {
        editing = supplement
        let initial = supplement.map { SupplementDraft($0) } ?? SupplementDraft()
        _draft = State(initialValue: initial)
        _baseline = State(initialValue: initial)
        _picturesLoaded = State(initialValue: supplement?.images.isEmpty != false)
        opened = initial
        draftKey = supplement.map { "supplement.\($0.id)" } ?? "supplement.new"
    }

    var body: some View {
        let issues = showErrors ? draft.issues : [:]
        NavigationStack {
            Form {
                PhotosSection(reader: photos)
                identity(issues)
                if editing == nil { schedule(issues) }
                facts(issues)
                ThemedSection("Notes") {
                    TextField("Why you take it, where you buy it", text: $draft.note, axis: .vertical)
                        .lineLimit(2...6)
                        .focused($focus, equals: .note)
                        .accessibilityLabel("Notes")
                }
                if editing != nil {
                    ThemedSection {
                        Button("Delete Supplement", systemImage: "trash", role: .destructive) { delete() }
                            .foregroundStyle(Theme.destructive)
                    }
                }
            }
            .flatList()
            .scrollDismissesKeyboard(.interactively)
            .focusToolbar(draft.focusOrder(new: editing == nil), focus: $focus)
            .detailTitle(editing != nil ? "Edit Supplement" : "New Supplement")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) {
                        DraftStore.clear(draftKey)
                        dismiss()
                    }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(role: .confirm) { save() }
                }
            }
            .onChange(of: photos.state) {
                guard case let .read(label) = photos.state else { return }
                var read = baseline.reading(label)
                // As in the food editor: the owner knows it by its name already.
                if editing != nil {
                    read.name = baseline.name
                    if !baseline.brand.isEmpty { read.brand = baseline.brand }
                }
                draft.merge(read, over: baseline)
                baseline = read
            }
            .task {
                guard let editing, !picturesLoaded, let stored = await SupplementPictures.complete(editing.images) else { return }
                let uploads = stored.compactMap { PhotoUpload(id: $0.id, jpeg: $0.jpeg) }
                guard uploads.count == stored.count else { return }
                photos.restore(uploads)
                picturesLoaded = true
            }
            .onDisappear { photos.cancel() }
        }
        // A read takes seconds and fills the whole label; a stray swipe should not throw that away. Close still does.
        .interactiveDismissDisabled(draft != opened || pictures != editing?.images ?? [])
        .persistDraft($draft, key: draftKey)
        .feedback(self)
    }

    private func identity(_ issues: [SupplementDraft.Field: String]) -> some View {
        ThemedSection("Supplement", info: "A serving is what the Supplement Facts are for, such as 2 capsules.") {
            HStack(spacing: 12) {
                picture.frame(width: 44, height: 44)
                TextField("Name", text: $draft.name)
                    .focused($focus, equals: .name)
                    .accessibilityLabel("Supplement Name")
            }
            FieldIssue(issues[.name])
            TextField("Brand", text: $draft.brand)
                .focused($focus, equals: .brand)
                .accessibilityLabel("Brand")
            TextField("Product Page", text: $draft.url)
                .keyboardType(.URL)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .focused($focus, equals: .url)
                .accessibilityLabel("Product Page")
            FieldIssue(issues[.url])
            HStack {
                TextField("1", text: $draft.servingQuantity)
                    .keyboardType(.decimalPad)
                    .focused($focus, equals: .servingQuantity)
                    .frame(width: 64)
                    .accessibilityLabel("Serving Quantity")
                Divider()
                TextField("capsule", text: $draft.servingUnit)
                    .textInputAutocapitalization(.never)
                    .focused($focus, equals: .servingUnit)
                    .accessibilityLabel("Serving Unit")
            }
            FieldIssue(issues[.servingQuantity] ?? issues[.servingUnit])
        }
    }

    /// The picture lists will show: the first photo, or the one it has until its photos are loaded.
    @ViewBuilder private var picture: some View {
        if let preview = photos.photos.first?.preview {
            Color.clear
                .overlay { Image(uiImage: preview).resizable().scaledToFill() }
                .clipShape(.rect(cornerRadius: Theme.smallCornerRadius))
                .accessibilityHidden(true)
        } else {
            SupplementPicture(image: picturesLoaded ? nil : editing?.images.first, name: draft.name)
        }
    }

    private func facts(_ issues: [SupplementDraft.Field: String]) -> some View {
        ThemedSection("Supplement Facts", subtitle: "Per serving") {
            ForEach(draft.components) { component in
                let id = component.id
                let field = $draft.components.element(component)
                VStack(alignment: .leading, spacing: 4) {
                    HStack {
                        TextField("Ingredient", text: field.name)
                            .focused($focus, equals: .componentName(id))
                            .accessibilityLabel("Ingredient")
                        TextField("Amount", text: field.amount)
                            .keyboardType(.decimalPad)
                            .multilineTextAlignment(.trailing)
                            .focused($focus, equals: .componentAmount(id))
                            .frame(width: 72)
                            .accessibilityLabel("\(component.name) Amount")
                        TextField("unit", text: field.unit)
                            .textInputAutocapitalization(.never)
                            .focused($focus, equals: .componentUnit(id))
                            .frame(width: 48)
                            .accessibilityLabel("\(component.name) Unit")
                    }
                    FieldIssue(issues[.componentName(id)] ?? issues[.componentAmount(id)])
                }
                .swipeActions {
                    Button("Delete", systemImage: "trash", role: .destructive) { draft.components.removeAll { $0.id == id } }
                }
            }
        } actions: {
            Button("Add") {
                let added = SupplementDraft.ComponentDraft()
                draft.components.append(added)
                focus = .componentName(added.id)
            }
            .accessibilityLabel("Add Ingredient")
        }
    }

    private func schedule(_ issues: [SupplementDraft.Field: String]) -> some View {
        ThemedSection("Schedule") {
            SupplementScheduleFields(plan: $draft.plan)
            HStack {
                Text("Dose")
                Spacer()
                TextField(draft.servingQuantity.isEmpty ? "1" : draft.servingQuantity, text: $draft.dose)
                    .keyboardType(.decimalPad)
                    .multilineTextAlignment(.trailing)
                    .focused($focus, equals: .dose)
                    .frame(width: 72)
                    .accessibilityLabel("Dose")
                Text(draft.servingUnit).foregroundStyle(Theme.textSecondary)
            }
            FieldIssue(issues[.dose])
            if draft.plan.schedule != .asNeeded {
                Toggle("Priority Reminder", isOn: $draft.notify).tint(Theme.accent)
            }
            DatePicker("Starts", selection: Binding { draft.start.date } set: { draft.start = CalendarDay($0) }, displayedComponents: .date)
        }
    }

    /// The pictures a save leaves it with, in order.
    private var pictures: [UUID] {
        (picturesLoaded ? [] : editing?.images ?? []) + photos.photos.map(\.id)
    }

    private func save() {
        showErrors = true
        guard var supplement = draft.supplement(editing: editing) else { return }
        supplement.images = pictures
        store.saveSupplement(supplement, adding: photos.photos.map { NewPicture(id: $0.id, jpeg: $0.jpeg) })
        DraftStore.clear(draftKey)
        dismiss()
    }

    /// No question asked: the toast on the screen underneath puts it back as it was last saved.
    private func delete() {
        if let editing { toasts.deleted(editing.name, store.deleteSupplement(editing.id), in: store) }
        DraftStore.clear(draftKey)
        dismiss()
    }
}
