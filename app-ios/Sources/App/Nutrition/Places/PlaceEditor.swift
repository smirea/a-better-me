import Feedback
import PhotosUI
import SwiftUI

/// Create Place and Edit Place in one Form: the logo (a photo or an emoji), the name and kind, its Google Maps link and
/// website, and notes. `onCreate` hears a new place, so the library can show it.
struct PlaceEditor: View {
    private let editing: Place?
    /// Off for a chain, which is everyone's.
    private let deletable: Bool
    private let onCreate: ((Place) -> Void)?
    private let opened: PlaceDraft
    private let draftKey: String
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts
    @Environment(\.dismiss) private var dismiss
    @State private var draft: PlaceDraft
    /// A logo photo taken or picked in this sheet, whose bytes are queued on Save before the row names it.
    @State private var logo: PhotoUpload?
    @State private var choosingPhoto = false
    @State private var pickedPhoto: PhotosPickerItem?
    @State private var choosingEmoji = false
    @State private var showErrors = false
    @FocusState private var focus: PlaceDraft.Field?

    init(place: Place? = nil, draft: PlaceDraft? = nil, deletable: Bool = true, onCreate: ((Place) -> Void)? = nil) {
        editing = place
        self.deletable = deletable
        self.onCreate = onCreate
        let initial = place.map(PlaceDraft.init) ?? draft ?? PlaceDraft()
        opened = initial
        _draft = State(initialValue: initial)
        draftKey = place.map { "place.\($0.key)" } ?? "place.new"
    }

    var body: some View {
        let issues = showErrors ? draft.issues : [:]
        NavigationStack {
            Form {
                ThemedSection {
                    HStack(spacing: 12) {
                        logoMenu
                        TextField("Name", text: $draft.name)
                            .font(AppFont.title(17))
                            .focused($focus, equals: .name)
                            .accessibilityLabel("Place Name")
                    }
                    FieldIssue(issues[.name])
                    Picker("Kind", selection: $draft.kind) {
                        Text("None").tag(PlaceKind?.none)
                        ForEach(PlaceKind.allCases) { Label($0.label, systemImage: $0.symbol).tag(PlaceKind?.some($0)) }
                    }
                }
                ThemedSection("Links") {
                    TextField("Google Maps link", text: $draft.mapsURL)
                        .keyboardType(.URL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .focused($focus, equals: .mapsURL)
                        .accessibilityLabel("Google Maps Link")
                    FieldIssue(issues[.mapsURL])
                    TextField("Website or nutrition page", text: $draft.url)
                        .keyboardType(.URL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                        .focused($focus, equals: .url)
                        .accessibilityLabel("Website")
                    FieldIssue(issues[.url])
                }
                ThemedSection("Notes") {
                    TextField("What to order, what to skip", text: $draft.notes, axis: .vertical)
                        .lineLimit(2...6)
                        .focused($focus, equals: .notes)
                        .accessibilityLabel("Notes")
                }
                if editing != nil, deletable {
                    ThemedSection {
                        Button("Delete Place", systemImage: "trash", role: .destructive) { delete() }
                            .foregroundStyle(Theme.destructive)
                    }
                }
            }
            .flatList()
            .scrollDismissesKeyboard(.interactively)
            .detailTitle(editing != nil ? "Edit Place" : "New Place")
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
        }
        .interactiveDismissDisabled(draft != opened)
        .persistDraft($draft, key: draftKey)
        .sheet(isPresented: $choosingEmoji) {
            FoodIconPicker(selection: Binding { draft.icon } set: { icon in
                draft.icon = icon
                if icon != nil { clearLogo() }
            })
        }
        .photosPicker(isPresented: $choosingPhoto, selection: $pickedPhoto, matching: .images)
        .onChange(of: pickedPhoto) {
            guard let item = pickedPhoto else { return }
            pickedPhoto = nil
            Task {
                guard let data = try? await item.loadTransferable(type: Data.self) else { return }
                let upload = await Task.detached { PhotoUpload(data) }.value
                if let upload { setLogo(upload) }
            }
        }
        .feedback(self)
    }

    /// The logo is the menu that changes it: a photo of the sign or menu, or an emoji.
    private var logoMenu: some View {
        Menu {
            if Camera.isAvailable {
                Button("Take Photo", systemImage: "camera") {
                    Camera.capture { image in
                        Task {
                            let upload = await Task.detached { PhotoUpload(image) }.value
                            if let upload { setLogo(upload) }
                        }
                    }
                }
            }
            Button("Choose Photo", systemImage: "photo.on.rectangle") { choosingPhoto = true }
            Button("Choose Emoji", systemImage: "face.smiling") { choosingEmoji = true }
            if draft.image != nil || draft.icon != nil {
                Button("Remove Logo", systemImage: "xmark.circle", role: .destructive) {
                    clearLogo()
                    draft.icon = nil
                }
            }
        } label: {
            Group {
                if let logo {
                    Image(uiImage: logo.preview).resizable().scaledToFill().frame(width: 48, height: 48).clipShape(.circle)
                } else {
                    PlaceIcon(image: draft.image, icon: draft.icon, kind: draft.kind, size: 48)
                }
            }
            .overlay(alignment: .bottomTrailing) {
                Image(systemName: "pencil")
                    .font(.system(size: 11, weight: .bold))
                    .foregroundStyle(Theme.textPrimary)
                    .frame(width: 20, height: 20)
                    .background(Theme.surfaceRaised, in: .circle)
                    .offset(x: 6, y: 4)
            }
        }
        .buttonStyle(.borderless)
        .accessibilityLabel("Edit Logo")
    }

    private func setLogo(_ upload: PhotoUpload) {
        logo = upload
        draft.image = upload.id.uuidString.lowercased()
        draft.icon = nil
    }

    private func clearLogo() {
        logo = nil
        draft.image = nil
    }

    private func save() {
        showErrors = true
        guard var valid = draft.valid else { return }
        if valid.image != opened.image, valid.image != nil {
            // A new logo's bytes are queued before the row names it (docs/decisions/images.md). A draft restored after
            // its photo was lost has nothing to queue, so it keeps the logo it opened with.
            if let logo {
                do {
                    try PictureFiles.shared.add(NewPicture(id: logo.id, jpeg: logo.jpeg))
                } catch {
                    LocalStore.log.error("Queueing a place's logo failed: \(String(describing: error))")
                    valid.image = opened.image
                }
            } else {
                valid.image = opened.image
            }
        }
        if var place = editing {
            valid.write(into: &place)
            store.savePlace(place)
        } else {
            let place = valid.newPlace()
            store.savePlace(place)
            onCreate?(place)
        }
        DraftStore.clear(draftKey)
        dismiss()
    }

    /// No question asked: the toast puts it back, with its menu and visits.
    private func delete() {
        guard let editing else { return }
        DraftStore.clear(draftKey)
        toasts.deleted(editing.name, store.deletePlace(editing.id), in: store)
        dismiss()
    }
}
