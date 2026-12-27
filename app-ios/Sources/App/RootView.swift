import HealthKitUI
import SwiftUI
import UIKit

enum AppTab: Hashable {
    case dashboard, nutrition, workout, pings, add
}

/// What "+" opens from the root: the New Workout sheet, or on Dashboard a choice between the halves over today's pings.
/// On Nutrition "+" opens the Food Log's scanner instead, and on Pings it turns the tab bar into the pings' drawer.
enum AddSheet: Identifiable {
    case food, workout, choose

    var id: Self { self }
}

/// The sheets the root presents: "+", and the screens a quick action opens.
private enum RootSheet: Hashable, Identifiable {
    case add(AddSheet)
    case logger(LoggerStart)
    case weight

    var id: Self { self }
}

extension EnvironmentValues {
    /// Changes even on same-day returns, including for retained tabs that missed the scene transition.
    @Entry var dayReset = 0

    /// A retained view may already show the new today, so its selected day alone cannot refresh relative labels.
    @Entry var localToday = CalendarDay.today
}

struct RootView: View {
    @Environment(\.scenePhase) private var scenePhase
    @Environment(ExerciseCatalog.self) private var catalog
    @Environment(LiveWorkoutPresenter.self) private var presenter
    @Environment(LocalStore.self) private var store
    @Observe(WorkoutSession.inProgressID) private var activeSessionID
    @Observe(AppSettings.summaryNutrients) private var summaryNutrients
    @Environment(HealthData.self) private var health
    @State private var tab = AppTab.dashboard
    @State private var dashboardPath = NavigationPath()
    @State private var sheet: RootSheet?
    /// Here rather than in the tab, so "+" can open the scanner on the day the Food Log shows, or end its selection. Its
    /// `day` is the app's one shown day: Nutrition, Workout, and Pings all read and write it.
    @State private var foodLog = FoodLogState(toasts: .shared)
    @State private var dayReset = 0
    @State private var wasBackgrounded = false
    @State private var today = CalendarDay.today
    @State private var addingPings = false
    @State private var reselections: [AppTab: Int] = [:]
    @State private var inbox = QuickActionInbox.shared

    var body: some View {
        // While the Food Log has a selection, "+" is its red ✕: back from Copy or Move's destinations, then out of select mode.
        let stepsBack = tab == .nutrition && foodLog.selecting
        // TabView calls the setter for a tap on the tab already shown too, which is the only sign of that tap it gives.
        let selection = Binding(get: { tab }, set: { selected in
            if selected == tab { reselections[selected, default: 0] += 1 } else { tab = selected }
        })
        TabView(selection: selection) {
            // The tab bar's selection keeps the accent, so each tab's content restores the app's white tint.
            Tab("Dashboard", systemImage: "square.grid.2x2", value: .dashboard) {
                DashboardTab(path: $dashboardPath).tint(Theme.textPrimary).environment(\.tabReselections, reselections[.dashboard, default: 0])
            }
            Tab("Nutrition", systemImage: "fork.knife", value: .nutrition) {
                FoodLogTab(state: foodLog).tint(Theme.textPrimary).environment(\.tabReselections, reselections[.nutrition, default: 0])
            }
            Tab("Workout", systemImage: "dumbbell", value: .workout) {
                WorkoutTab(day: $foodLog.day).tint(Theme.textPrimary).environment(\.tabReselections, reselections[.workout, default: 0])
            }
            Tab("Pings", systemImage: "hand.tap", value: .pings) {
                PingsTab(day: $foodLog.day, adding: $addingPings).tint(Theme.textPrimary)
                    .environment(\.tabReselections, reselections[.pings, default: 0])
            }
            if stepsBack {
                Tab(value: .add, role: .prominent) { Color.clear } label: {
                    Label { Text(foodLog.action == nil ? "End Selection" : "Back to Selection") } icon: { Image(uiImage: Self.stepBackIcon) }
                }
            } else {
                Tab("New", systemImage: "plus", value: .add, role: .prominent) { Color.clear }
            }
        }
        .tint(Theme.accent)
        .tabViewBottomAccessory(isEnabled: activeSessionID != nil) { ActiveSessionBar().toastStaysAbove("workout bar") }
        .resolvingWorkoutStart()
        .onChange(of: tab) { previous, current in
            // "+" acts like a button: it acts for the previous tab and keeps that tab selected.
            guard current == .add else { return }
            tab = previous
            switch previous {
            case .nutrition where foodLog.selecting: foodLog.stepBack()
            case .nutrition: foodLog.requestLog(start: .scan)
            case .workout: sheet = .add(.workout)
            case .dashboard, .add: sheet = .add(.choose)
            case .pings: addingPings = true
            }
        }
        .sheet(item: $sheet) { sheet in
            switch sheet {
            case .add(let add): AddSheetView(sheet: add)
            case .logger(let start): LoggerSheet(start: start)
            case .weight: BodyWeightLogSheet()
            }
        }
        // The Food Log's sheets present from here rather than from inside its tab: presented from the tab, the logger's
        // own sheets (Create Recipe from its Library) lost everything typed whenever the app went to the background.
        .sheet(item: $foodLog.logRequest) { LoggerSheet(start: LoggerStart($0)) }
        .sheet(item: $foodLog.editing) { EntryEditor(entry: $0).environment(foodLog) }
        .sheet(item: $foodLog.altering) { entry in
            AlterFood(entry.helping, day: entry.day, replacing: entry.id) { store.alter(entry.id, to: $0.portion.changes) }
        }
        .sheet(item: $foodLog.supplementSheet) { sheet in
            switch sheet {
            case let .add(day, listed): AddDaySupplementSheet(day: day, listed: listed)
            case let .dose(item): SupplementDoseSheet(supplement: item.supplement, day: item)
            case let .memberDose(item, member): SupplementMemberDoseSheet(dayItem: item, member: member)
            case .checkIn: SupplementCheckInSheet()
            }
        }
        .background {
            SupplementCheckInWatcher(
                today: today,
                isFoodLogActive: tab == .nutrition && scenePhase == .active,
                canAutoPresent: sheet == nil && foodLog.logRequest == nil && foodLog.editing == nil
                    && foodLog.altering == nil && foodLog.supplementSheet == nil
                    && foodLog.recipeRequest == nil && !foodLog.selecting && !presenter.isExpanded,
                foodLog: foodLog
            )
            .id(today)
        }
        .sheet(item: $foodLog.recipeRequest) { request in
            RecipeEditor(draft: request.draft, onSave: { foodLog.replace(request.entries, with: $0, in: store) })
        }
        // A session's insert and the observation that shows it land a moment apart, so the cover waits for both.
        .fullScreenCover(isPresented: Binding(get: { presenter.isExpanded && activeSessionID != nil }, set: { presenter.isExpanded = $0 })) {
            LiveWorkoutView()
        }
        .healthDataAccessRequest(store: health.store, shareTypes: AppPermissions.healthShare, readTypes: AppPermissions.healthRead, trigger: health.requestTrigger) { _ in
            Task {
                await health.load()
                await AppPermissions.requestRest()
            }
        }
        .onChange(of: scenePhase) { _, phase in
            if phase == .background { wasBackgrounded = true }
            guard phase == .active else { return }
            Task { await health.refresh() }
            StrapBattery.shared.refresh()
            Task { await WhoopSync.shared.refreshIfStale() }
            // A system prompt can briefly make the scene inactive while the owner is browsing.
            let current = CalendarDay.today
            guard wasBackgrounded || today != current else { return }
            wasBackgrounded = false
            if today != current { today = current }
            if foodLog.day != current { foodLog.day = current }
            dayReset += 1
        }
        .task {
            AppPermissions.launchStarted()
            Task { await WhoopSync.shared.refreshIfStale() }
            if await !health.refresh() { await AppPermissions.requestRest() }
        }
        .task { await GymSeed.run(store, equipment: catalog.equipment) }
        .onOpenURL { url in
            if url == LiveActivityLink.liveWorkout { presenter.isExpanded = true }
            if let action = QuickAction(url: url) { inbox.pending = action }
        }
        .onChange(of: inbox.pending, initial: true) { _, action in
            guard let action else { return }
            inbox.pending = nil
            Task { await open(action) }
        }
        .onReceive(NotificationCenter.default.publisher(for: .NSCalendarDayChanged).receive(on: DispatchQueue.main)) { _ in
            if scenePhase == .active { today = .today }
        }
        .environment(\.localToday, today)
        .environment(\.dayReset, dayReset)
        .environment(\.summaryNutrients, summaryNutrients)
    }

    /// Tab bar items draw their icons as templates in the bar's own colors, so the red is baked into the image.
    private static let stepBackIcon = UIImage(systemName: "xmark", withConfiguration: UIImage.SymbolConfiguration(weight: .semibold))!
        .withTintColor(UIColor(Theme.destructive), renderingMode: .alwaysOriginal)

    private func open(_ action: QuickAction) async {
        // Tabs present their own sheets (the logger, the calendar, editors) from state the root can't reach, so the
        // root dismisses everything UIKit stacked above it.
        let root = UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow?.rootViewController }.first
        if presenter.isExpanded || sheet != nil || root?.presentedViewController != nil {
            presenter.isExpanded = false
            sheet = nil
            root?.dismiss(animated: true)
            // SwiftUI drops a presentation requested while another is still animating away.
            try? await Task.sleep(for: .milliseconds(500))
        }
        switch action {
        case .dashboard:
            tab = .dashboard
            dashboardPath = NavigationPath()
        case .steps:
            tab = .dashboard
            dashboardPath = NavigationPath([DashboardRoute.steps])
        case .foodLog:
            tab = .nutrition
            foodLog.day = .today
        case .weight: sheet = .weight
        case .newWorkout:
            tab = .workout
            sheet = .add(.workout)
        case .emptyWorkout: presenter.startOrResume({ .empty }, in: store)
        case .search, .barcode, .quickAdd, .ramble, .foods, .recipes, .favorites:
            // A widget logs now, so the Food Log under the logger shows today too.
            tab = .nutrition
            foodLog.day = .today
            sheet = action.logger.map(RootSheet.logger)
        }
    }
}

/// "+" from Dashboard asks which half to add to, then becomes that half's sheet in place: Log Food opens the scanner, as
/// "+" does on Nutrition. Today's pings list under the two, logged from here without leaving the Dashboard.
private struct AddSheetView: View {
    @State var sheet: AddSheet
    @Environment(\.dismiss) private var dismiss
    @Observe(Ping.count) private var pingCount

    var body: some View {
        switch sheet {
        case .food: LoggerSheet(start: LoggerStart(tab: .scan))
        case .workout: NewWorkoutSheet()
        case .choose:
            NavigationStack {
                PingLogger(onLogged: { dismiss() }) {
                    HStack(spacing: 12) {
                        choice("Log Food", systemImage: "fork.knife") { sheet = .food }
                        choice("Workout", systemImage: "dumbbell") { sheet = .workout }
                    }
                } empty: {
                    EmptyView()
                }
                .detailTitle("Add")
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button(role: .close) { dismiss() }
                    }
                }
            }
            .presentationDetents(pingCount == 0 ? [.height(210)] : [.medium, .large])
            .feedback("Add")
        }
    }

    private func choice(_ title: String, systemImage: String, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: 8) {
                Image(systemName: systemImage).font(.title2).frame(height: 28)
                Text(title).font(AppFont.headline(15))
            }
            .frame(maxWidth: .infinity, minHeight: 96)
        }
        .buttonStyle(.glass)
        .buttonBorderShape(.roundedRectangle(radius: Theme.cornerRadius))
    }
}

/// Observes recent scheduled supplements once at the root so `DaySupplementsRow` stays free of extra queries and the
/// Food Log automatically pops the Check-In drawer whenever un-dismissed due doses are waiting.
private struct SupplementCheckInWatcher: View {
    let today: CalendarDay
    let isFoodLogActive: Bool
    let canAutoPresent: Bool
    let foodLog: FoodLogState

    @Observe private var snapshot: SupplementTrackerSnapshot

    init(today: CalendarDay, isFoodLogActive: Bool, canAutoPresent: Bool, foodLog: FoodLogState) {
        self.today = today
        self.isFoodLogActive = isFoodLogActive
        self.canAutoPresent = canAutoPresent
        self.foodLog = foodLog
        _snapshot = Observe(SupplementTrackerSnapshot.window(from: today.adding(days: -SupplementCheckIn.lookbackDays)))
    }

    var body: some View {
        Color.clear
            .onChange(of: snapshot, initial: true) { evaluate() }
            .onChange(of: isFoodLogActive) { _, active in
                if active { evaluate() }
            }
    }

    private func evaluate() {
        let pending = SupplementCheckIn.pending(
            supplements: snapshot.supplements,
            doses: snapshot.doses,
            lastDosesBeforeWindow: snapshot.lastDosesBefore,
            today: today,
            nowMinute: Date.now.minuteOfDay(),
            settings: snapshot.settings
        )
        if foodLog.pendingCheckInCount != pending.count {
            foodLog.pendingCheckInCount = pending.count
        }
        guard isFoodLogActive, canAutoPresent, snapshot.settings.checkInPrompt else { return }
        let dismissed = SupplementCheckInDismissals.load(today: today)
        guard SupplementCheckIn.shouldAutoPresent(pending: pending, dismissed: dismissed) else { return }
        foodLog.supplementSheet = .checkIn
    }
}
