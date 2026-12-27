import Feedback
import SwiftUI

extension PlaceKind {
    var symbol: String {
        switch self {
        case .restaurant: "fork.knife"
        case .cafe: "cup.and.saucer.fill"
        case .fastFood: "takeoutbag.and.cup.and.straw.fill"
        case .foodTruck: "truck.box.fill"
        case .market: "storefront.fill"
        case .bakery: "birthday.cake.fill"
        case .bar: "wineglass.fill"
        case .cafeteria: "tray.full.fill"
        case .home: "house.fill"
        case .other: "mappin.and.ellipse"
        }
    }
}

/// A place's logo everywhere it shows: its picture in a circle, else its emoji, else its kind's symbol on a round tile.
struct PlaceIcon: View {
    let image: UUID?
    let emoji: String?
    let kind: PlaceKind?
    var size: CGFloat = 28

    init(_ place: Place?, size: CGFloat = 28) {
        self.init(image: place?.image, icon: place?.icon, kind: place?.kind, size: size)
    }

    init(image: String?, icon: String?, kind: PlaceKind?, size: CGFloat = 28) {
        self.image = image.flatMap(UUID.init(uuidString:))
        emoji = FoodIconChoice.emoji(icon: icon, name: nil)
        self.kind = kind
        self.size = size
    }

    var body: some View {
        Group {
            if let image {
                SupplementPicture(image: image, name: "", cornerRadius: size / 2)
            } else if let emoji {
                Text(emoji).font(.system(size: size * 0.72))
                    .frame(width: size, height: size)
                    .background(Theme.surfaceRaised, in: .circle)
            } else {
                Image(systemName: (kind ?? .restaurant).symbol)
                    .font(.system(size: size * 0.42, weight: .semibold))
                    .foregroundStyle(Theme.textSecondary)
                    .frame(width: size, height: size)
                    .background(Theme.surfaceRaised, in: .circle)
            }
        }
        .frame(width: size, height: size)
        .accessibilityHidden(true)
    }
}

/// A place in the library: its logo, its name, and under it its kind and visits on the left and the last visit on the
/// right, the way a food row puts its amount left and its numbers right.
struct PlaceRow: View {
    let listing: PlaceListing

    var body: some View {
        HStack(spacing: 12) {
            PlaceIcon(listing.place)
            VStack(alignment: .leading, spacing: 2) {
                Text(listing.place.name).font(AppFont.rowTitle).foregroundStyle(Theme.textPrimary)
                HStack(spacing: 8) {
                    Text(detail)
                    Spacer(minLength: 0)
                    if let last = listing.lastVisit { Text(NutritionFormat.shortDay(last)).monospacedDigit() }
                }
                .font(AppFont.rowDetail)
                .foregroundStyle(Theme.textSecondary)
            }
            .lineLimit(1)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .contentShape(.rect)
        .accessibilityElement(children: .combine)
        .feedback(self)
    }

    private var detail: String {
        let visits = listing.visits == 0 ? "No visits" : listing.visits == 1 ? "1 visit" : "\(listing.visits) visits"
        let items = listing.items == 1 ? "1 item" : "\(listing.items) items"
        return [listing.place.kind?.label, visits, listing.items > 0 ? items : nil].compactMap(\.self).joined(separator: " · ")
    }
}

/// "Fri, Dec 5 · Dinner": a visit's day and meal section, as shown in the place’s history.
func visitTitle(_ visit: PlaceVisit) -> String {
    "\(NutritionFormat.dayTitle(visit.day)) · \(visit.section.name)"
}

/// The chains as the server lists them.
struct ChainList {
    var places: [GlobalPlace] = []
    /// Nothing came yet.
    var isLoading = true
    /// Nothing came, now or before.
    var hasFailed = false
    /// Raise it to ask again.
    var attempt = 0
}

extension Binding<ChainList> {
    @MainActor func follow() async {
        wrappedValue.hasFailed = false
        wrappedValue.isLoading = wrappedValue.places.isEmpty
        do {
            for try await places in FoodDatabaseClient.live.places {
                wrappedValue.places = places
                wrappedValue.isLoading = false
            }
        } catch {
            guard !Task.isCancelled else { return }
            wrappedValue.hasFailed = true
            wrappedValue.isLoading = false
        }
    }
}

/// In place of rows the server didn't answer with.
struct LoadFailedRow: View {
    let title: String
    let retry: () -> Void

    init(_ title: String, retry: @escaping () -> Void) {
        (self.title, self.retry) = (title, retry)
    }

    var body: some View {
        LabeledContent(title) { Button("Try Again", action: retry) }
            .font(AppFont.rowDetail)
            .foregroundStyle(Theme.textSecondary)
    }
}

/// Picks where a food was eaten, or which place's menu an item is on.
struct PlacePicker: View {
    @Binding var selection: UUID?
    @Environment(LocalStore.self) private var store
    @Observe(Place.byName) private var places
    @State private var chains = ChainList()

    var body: some View {
        let stored = Set(places.map(\.id))
        let options = places.filter { !$0.isArchived || $0.id == selection } + chains.places.map(\.place).filter { !stored.contains($0.id) }
        Picker(selection: $selection) {
            Text("None").tag(UUID?.none)
            ForEach(options) { Text($0.name).tag(UUID?.some($0.id)) }
        } label: {
            Label("Place", systemImage: "mappin.and.ellipse")
        }
        .task(id: chains.attempt) { await $chains.follow() }
        // A chain is stored by choosing it, so what is saved names a place that is here.
        .onChange(of: selection) { _, id in
            if let chain = chains.places.first(where: { $0.place.id == id }) { store.keep(chain.place) }
        }
        if chains.hasFailed {
            LoadFailedRow("Couldn’t load the chains") { chains.attempt += 1 }
        }
    }
}
