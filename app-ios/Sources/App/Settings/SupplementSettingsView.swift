import Feedback
import SwiftUI
import UIKit
import UserNotifications

/// Settings > Notifications (and the bell button in Supplements): controls the Food Log check-in prompt, Time
/// Sensitive priority reminder defaults, and per-supplement notification toggles.
struct SupplementSettingsView: View {
    @Environment(LocalStore.self) private var store
    @Environment(\.scenePhase) private var scenePhase
    @Observe(AppSettings.current) private var settings
    @Observe(Supplement.all) private var supplements
    @State private var authStatus: UNAuthorizationStatus = .notDetermined
    @State private var timeSensitiveStatus: UNNotificationSetting = .notSupported

    private let today = CalendarDay.today

    var body: some View {
        let supSettings = settings.nutrition.supplements
        let byID = Dictionary(uniqueKeysWithValues: supplements.map { ($0.id, $0) })
        let scheduled = supplements.filter { $0.hasCadence(on: today) }
        Form {
            ThemedSection("Supplements") {
                SettingToggle(
                    title: "Check-In Prompt",
                    systemImage: "checklist",
                    info: "Opens a drawer in the Food Log when scheduled supplements from recent days haven't been logged yet.",
                    isOn: store.binding(settings, \.nutrition.supplements.checkInPrompt)
                )
                SettingToggle(
                    title: "Priority Notifications",
                    systemImage: "bell.badge.fill",
                    info: "Sends Time Sensitive reminders for enabled supplements when a scheduled dose hasn't been logged yet.",
                    isOn: store.binding(settings, \.nutrition.supplements.notificationsEnabled)
                )
                if supSettings.notificationsEnabled, authStatus == .denied {
                    Button { openSystemSettings() } label: {
                        RowLabel(
                            title: "Notifications Off in iOS Settings",
                            detail: "Tap to enable alerts for A Better Me",
                            systemImage: "exclamationmark.triangle.fill"
                        )
                        .foregroundStyle(Theme.ratingYellow)
                    }
                    .buttonStyle(.plain)
                } else if supSettings.notificationsEnabled, authStatus == .authorized, timeSensitiveStatus == .disabled {
                    Button { openSystemSettings() } label: {
                        RowLabel(
                            title: "Time Sensitive Alerts Off",
                            detail: "Tap to enable Time Sensitive in iOS Settings",
                            systemImage: "bell.slash"
                        )
                        .foregroundStyle(Theme.ratingYellow)
                    }
                    .buttonStyle(.plain)
                }
            }

            if supSettings.notificationsEnabled {
                ThemedSection(
                    "Reminder Times",
                    info: "When a supplement has no custom time of its own, reminders fire at the time set for its Time of Day if the dose is still unlogged."
                ) {
                    timeRow("Morning", minute: store.binding(settings, \.nutrition.supplements.morningMinute))
                    timeRow("Afternoon", minute: store.binding(settings, \.nutrition.supplements.afternoonMinute))
                    timeRow("Evening", minute: store.binding(settings, \.nutrition.supplements.eveningMinute))
                    timeRow("Any Time", minute: store.binding(settings, \.nutrition.supplements.anyTimeMinute))
                }

                ThemedSection(
                    "Notify Per Supplement",
                    subtitle: scheduled.isEmpty ? "No scheduled supplements" : nil,
                    info: "Only sends a Time Sensitive reminder if you haven't already logged or skipped that dose."
                ) {
                    if scheduled.isEmpty {
                        Text("Add a scheduled supplement or group to enable per-supplement reminders.")
                            .font(AppFont.rowDetail)
                            .foregroundStyle(Theme.textSecondary)
                    } else {
                        ForEach(scheduled) { supplement in
                            let plan = supplement.plan(on: today)
                            let minute = supplement.effectiveReminderMinute(timing: plan.timing, settings: supSettings)
                            let detail = [
                                SupplementFormat.schedule(plan.schedule),
                                SupplementFormat.reminderTime(minute),
                            ].joined(separator: " · ")
                            HStack(spacing: 12) {
                                SupplementPicture(supplement, members: byID).frame(width: 32, height: 32)
                                RowLabel(title: supplement.name, detail: detail)
                                Spacer(minLength: 8)
                                Toggle(supplement.name, isOn: Binding(
                                    get: { supplement.notify },
                                    set: { store.setSupplementNotify(supplement.id, enabled: $0) }
                                ))
                                .labelsHidden()
                                .tint(Theme.accent)
                                .accessibilityLabel("Notify for \(supplement.name)")
                            }
                        }
                    }
                }
            }
        }
        .themedList()
        .detailTitle("Notifications")
        .task { await refreshAuthorization() }
        .onChange(of: scenePhase) { _, phase in
            if phase == .active { Task { await refreshAuthorization() } }
        }
        .feedback(self)
    }

    private func timeRow(_ title: String, minute: Binding<Int>) -> some View {
        DatePicker(
            title,
            selection: Binding(
                get: { today.date(atMinute: minute.wrappedValue) },
                set: { minute.wrappedValue = $0.minuteOfDay() }
            ),
            displayedComponents: .hourAndMinute
        )
    }

    private func refreshAuthorization() async {
        let current = await UNUserNotificationCenter.current().notificationSettings()
        authStatus = current.authorizationStatus
        timeSensitiveStatus = current.timeSensitiveSetting
    }

    private func openSystemSettings() {
        guard let url = URL(string: UIApplication.openSettingsURLString) else { return }
        UIApplication.shared.open(url)
    }
}
