import Feedback
import HealthKit
import SwiftUI

extension Symptom {
    var icon: String {
        switch self {
        case .headache, .dizziness, .memoryLapse, .fainting: "brain.head.profile"
        case .fatigue, .sleepChanges, .nightSweats: "moon.zzz"
        case .appetiteChanges, .nausea, .vomiting, .bloating, .heartburn: "fork.knife"
        case .coughing, .shortnessOfBreath, .wheezing, .chestTightnessOrPain: "lungs"
        case .rapidPoundingOrFlutteringHeartbeat, .skippedHeartbeat: "heart"
        case .diarrhea, .constipation, .bladderIncontinence: "toilet"
        case .fever, .chills, .hotFlashes: "thermometer.medium"
        case .moodChanges: "face.smiling"
        case .lowerBackPain, .pelvicPain, .generalizedBodyAche: "figure.walk"
        default: "cross.case"
        }
    }

    var canWrite: Bool {
        HealthStore.isAvailable && HealthStore.shared.authorizationStatus(for: type) == .sharingAuthorized
    }
}

extension SymptomOption {
    @MainActor func adopt(defaults: Ping, in store: LocalStore, toasts: Toasts) {
        var ping = match ?? defaults
        ping.symptom = id
        store.savePing(ping)
        let result = match == nil ? "Added" : "Linked"
        toasts.show("\(result) \(ping.name)" + (id.canWrite ? "" : " · Health writing off"))
    }
}

struct PingSymptoms: View {
    let pings: [Ping]
    let options: [SymptomOption]
    var done: (() -> Void)?

    @State private var browsing = false
    @Environment(LocalStore.self) private var store
    @Environment(Toasts.self) private var toasts

    var body: some View {
        if !options.isEmpty {
            ThemedSection("Apple Health", info: "Link keeps your ping and its history. Add creates a new ping. Both show Health entries and share new answers with Health when allowed. Notes stay in Pings.") {
                ForEach(options.prefix(4).filter { $0.match != nil || $0.count > 0 }) { option in
                    SymptomButton(option: option, select: adopt)
                }
                // A List in reorder mode suppresses navigation links.
                Button("All Symptoms") { browsing = true }
                    .sheet(isPresented: $browsing) {
                        NavigationStack {
                            SymptomList(options: options, multiple: done == nil, select: adopt)
                                .toolbar {
                                    ToolbarItem(placement: .cancellationAction) {
                                        Button(role: .close) { browsing = false }
                                    }
                                }
                        }
                    }
            }
        }
    }

    private func adopt(_ option: SymptomOption) {
        let symptom = option.id
        let defaults = Ping(name: symptom.name, icon: symptom.icon, color: .unused(by: pings), kind: .boolean)
        option.adopt(defaults: defaults, in: store, toasts: toasts)
        done?()
    }
}

private struct SymptomButton: View {
    let option: SymptomOption
    var choosing = false
    let select: (SymptomOption) -> Void

    var body: some View {
        let symptom = option.id
        let action = choosing || option.match != nil ? "Link" : "Add"
        Button { select(option) } label: {
            HStack {
                RowLabel(title: symptom.name, detail: option.count == 0 ? nil : "\(option.count) in Health",
                         systemImage: option.match?.icon ?? symptom.icon, iconTint: option.match?.tint ?? Theme.textSecondary)
                Spacer()
                Text(action).font(AppFont.rowTitle).foregroundStyle(Theme.accent)
            }
            .frame(minHeight: 44).contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(action) \(symptom.name)")
    }
}

struct SymptomList: View {
    let options: [SymptomOption]
    var choosing = false
    var multiple = false
    let select: (SymptomOption) -> Void
    @State private var query = ""
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        let filtered = options.filter { query.isEmpty || $0.id.name.localizedCaseInsensitiveContains(query) }
        List {
            ThemedSection {
                ForEach(filtered) { option in
                    SymptomButton(option: option, choosing: choosing) { picked in
                        if multiple { query = "" } else { dismiss() }
                        select(picked)
                    }
                }
            }
        }
        .flatList()
        .detailTitle("Apple Health")
        .searchable(text: $query, prompt: "Search symptoms")
        .overlay { if filtered.isEmpty { ContentUnavailableView.search(text: query) } }
        .feedback(self)
    }
}
