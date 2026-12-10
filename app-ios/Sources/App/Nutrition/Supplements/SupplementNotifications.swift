import Foundation
import GRDB
import os
import UIKit
import UserNotifications

/// Schedules Time Sensitive local notifications for supplements with notifications enabled, automatically removing
/// reminders once a dose is logged or skipped ("notify if necessary"). Also handles Lock Screen Mark Taken / Skip
/// actions and foreground notification presentation.
@MainActor
final class SupplementNotifications: NSObject {
    static let shared = SupplementNotifications()
    static let categoryID = "supplement-reminder"
    static let takeActionID = "SUPPLEMENT_MARK_TAKEN"
    static let skipActionID = "SUPPLEMENT_SKIP"

    nonisolated private static let log = Logger(subsystem: "com.stefan.a-better-me", category: "SupplementNotifications")

    private var store: LocalStore?
    private var observation: AnyDatabaseCancellable?
    private var activation: (any NSObjectProtocol)?
    private var syncTask: Task<Void, Never>?
    private var lastScheduled: [ScheduledSupplementReminder]?

    func start(store: LocalStore) {
        guard self.store == nil else { return }
        self.store = store
        installDelegateAndCategories()
        observe()
        activation = NotificationCenter.default.addObserver(
            forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main
        ) { [weak self] _ in
            MainActor.assumeIsolated { self?.refresh() }
        }
    }

    func refresh() {
        lastScheduled = nil
        observe()
    }

    private func installDelegateAndCategories() {
        let center = UNUserNotificationCenter.current()
        center.delegate = self
        let take = UNNotificationAction(identifier: Self.takeActionID, title: "Mark Taken")
        let skip = UNNotificationAction(identifier: Self.skipActionID, title: "Skip")
        let category = UNNotificationCategory(
            identifier: Self.categoryID,
            actions: [take, skip],
            intentIdentifiers: [],
            options: []
        )
        center.setNotificationCategories([category])
    }

    private func observe() {
        guard let store else { return }
        let today = CalendarDay.today
        observation = ValueObservation.tracking { try SupplementTrackerSnapshot.fetch($0, from: today) }.removeDuplicates().start(
            in: store.database.pool,
            scheduling: .async(onQueue: .global(qos: .utility)),
            onError: { Self.log.error("Supplement notifications observation failed: \(String(describing: $0))") },
            onChange: { [weak self] snapshot in
                Task { @MainActor in self?.apply(snapshot) }
            }
        )
    }

    private func apply(_ snapshot: SupplementTrackerSnapshot) {
        let now = Date.now
        let today = CalendarDay(now)
        let plan = SupplementNotificationPlan.upcoming(
            supplements: snapshot.supplements,
            doses: snapshot.doses,
            lastDosesBeforeToday: snapshot.lastDosesBefore,
            today: today,
            nowMinute: now.minuteOfDay(),
            settings: snapshot.settings
        )
        guard plan != lastScheduled else { return }
        lastScheduled = plan
        syncTask?.cancel()
        syncTask = Task { await Self.syncRequests(plan) }
    }

    private static func syncRequests(_ plan: [ScheduledSupplementReminder]) async {
        let center = UNUserNotificationCenter.current()
        let pending = await center.pendingNotificationRequests()
        let staleIDs = pending.map(\.identifier).filter { $0.hasPrefix(SupplementNotificationPlan.identifierPrefix) }
        if !staleIDs.isEmpty {
            center.removePendingNotificationRequests(withIdentifiers: staleIDs)
        }
        guard !plan.isEmpty else { return }
        let settings = await center.notificationSettings()
        guard settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional else { return }

        for item in plan {
            guard !Task.isCancelled else { return }
            let content = UNMutableNotificationContent()
            content.title = item.title
            content.body = item.body
            content.sound = .default
            content.interruptionLevel = .timeSensitive
            content.relevanceScore = 1.0
            content.threadIdentifier = "supplements"
            content.categoryIdentifier = Self.categoryID
            content.userInfo = [
                "supplementId": Supplement.key(item.supplementID),
                "day": item.day.description,
                "amount": item.amount,
            ]
            if let imageID = item.imageID, let attachment = await attachment(for: imageID) {
                content.attachments = [attachment]
            }
            var components = DateComponents()
            components.year = item.day.year
            components.month = item.day.month
            components.day = item.day.day
            components.hour = item.hour
            components.minute = item.minute
            let trigger = UNCalendarNotificationTrigger(dateMatching: components, repeats: false)
            let request = UNNotificationRequest(identifier: item.identifier, content: content, trigger: trigger)
            do {
                try await center.add(request)
            } catch {
                log.error("Failed scheduling supplement notification \(item.identifier): \(String(describing: error))")
            }
        }
    }

    private static func attachment(for imageID: UUID) async -> UNNotificationAttachment? {
        guard let data = await PictureFiles.shared.data(imageID) else { return nil }
        let url = URL.temporaryDirectory.appending(path: "notif-\(UUID().uuidString).jpg")
        guard (try? data.write(to: url)) != nil else { return nil }
        return try? UNNotificationAttachment(identifier: imageID.uuidString.lowercased(), url: url)
    }
}

extension SupplementNotifications: UNUserNotificationCenterDelegate {
    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification
    ) async -> UNNotificationPresentationOptions {
        [.banner, .sound, .list]
    }

    nonisolated func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        didReceive response: UNNotificationResponse
    ) async {
        let requestID = response.notification.request.identifier
        let info = response.notification.request.content.userInfo
        let supplementID = (info["supplementId"] as? String).flatMap(UUID.init(uuidString:))
        let day = (info["day"] as? String).flatMap(CalendarDay.init)
        let amount = info["amount"] as? Double ?? 1
        let actionID = response.actionIdentifier
        await MainActor.run {
            switch actionID {
            case Self.takeActionID:
                if let supplementID, let day {
                    store?.writeDose(.put(.taken, amount: amount), of: supplementID, on: day)
                }
            case Self.skipActionID:
                if let supplementID, let day {
                    store?.writeDose(.put(.skipped, amount: amount), of: supplementID, on: day)
                }
            case UNNotificationDefaultActionIdentifier:
                if requestID.hasPrefix(SupplementNotificationPlan.identifierPrefix) {
                    QuickActionInbox.shared.pending = .foodLog
                }
            default:
                break
            }
        }
    }
}
