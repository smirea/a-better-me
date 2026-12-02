import CoreText
import SwiftUI
#if os(iOS)
import UIKit
#endif

enum Theme {
    static let background = Color(hex: 0x151414)
    static let surface = Color(hex: 0x201E1E)
    static let surfaceRaised = Color(hex: 0x2B2929)
    static let header = Color(hex: 0x222222)
    static let separator = Color.white.opacity(0.08)

    static let textPrimary = Color.white
    static let textSecondary = Color(hex: 0xABABAB)
    static let textTertiary = Color(hex: 0x6E6E6E)
    /// Text and icons on a white fill: primary pills and selected chips.
    static let onPrimary = background

    static let accent = Color(hex: 0x0649DC)
    /// The accent before it went blue. Expenditure, steps short of the goal, and caution banners keep it, so they still
    /// read as warm against the blue calorie bars and the green goal.
    static let coral = Color(hex: 0xF28969)
    static let lavender = Color(hex: 0xACA0D2)
    static let green = Color(hex: 0x7FC48B)
    /// Logged days in the workout calendar, and the 2-3 RIR badge.
    static let amber = Color(hex: 0xF0A830)
    static let destructive = Color(hex: 0xE5534B)
    /// A saved favorite's filled heart. Brighter than `destructive` so it reads on glass and on cards.
    static let favorite = Color(hex: 0xFF453A)
    /// Trained muscles on body maps and progress bars.
    static let muscle = Color(hex: 0x276EF1)

    /// MacroFactor's nutrient colors: calories and the macros on every bar, badge, and ring, then the vitamin and mineral groups.
    static let calories = Color(hex: 0x68A0FA)
    static let protein = Color(hex: 0xFF8660)
    static let fat = Color(hex: 0xFFD05E)
    static let carbs = Color(hex: 0x5EB987)
    /// Fiber and net carbs are carbs too, so they are shades of its green: fiber, the part that is not counted, darker;
    /// net carbs, the part left, lighter.
    static let fiber = Color(hex: 0x2F8556)
    static let netCarbs = Color(hex: 0xA3DDB9)
    static let vitamins = Color(hex: 0xB28DF7)
    static let minerals = Color(hex: 0xFF7EA2)
    /// Goals and their progress on Strategy and the Dashboard.
    static let goal = Color(hex: 0x5EBB89)
    /// Meal Rating tiers: blue for excellent, green for great and good, yellow for fair, red for poor.
    static let ratingBlue = Color(hex: 0x4F9DFF)
    static let ratingGreen = Color(hex: 0x5EBB89)
    static let ratingYellow = Color(hex: 0xF5C84C)
    static let ratingRed = Color(hex: 0xF0524A)

    /// MF's RIR badge colors: 0-1 red, 2-3 amber, 4-5 green, 6+ blue, unknown gray.
    static func rir(_ rir: Int?) -> Color {
        guard let rir else { return textTertiary }
        return switch rir {
        case ...1: Color(hex: 0xD63A3A)
        case 2...3: amber
        case 4...5: Color(hex: 0x4E9A5E)
        default: Color(hex: 0x3A6FE0)
        }
    }

    static let cornerRadius: CGFloat = 16
    static let smallCornerRadius: CGFloat = 10
    static let tinyCornerRadius: CGFloat = 6
    static let margin: CGFloat = 20
}

/// Static instances cut from the reference app's variable fonts by `scripts/make-fonts.py`. iOS ignores variation
/// axes on these fonts, so each weight is its own file.
enum AppFont {
    /// Wide all-caps labels on the watch and the Live Activity, such as "PAUSED".
    static func display(_ size: CGFloat = 26) -> Font { .custom(displayName, fixedSize: size) }

    static func title(_ size: CGFloat = 20) -> Font { .custom("DMSans-Bold", size: size) }
    static func headline(_ size: CGFloat = 17) -> Font { .custom("DMSans-SemiBold", size: size) }
    static func body(_ size: CGFloat = 16) -> Font { .custom("DMSans-Regular", size: size) }
    static func medium(_ size: CGFloat = 16) -> Font { .custom("DMSans-Medium", size: size) }
    /// Synthesizes an oblique DM Sans face through CoreText because only upright static instances are bundled.
    static func mediumItalic(_ size: CGFloat = 16) -> Font { oblique("DMSans-Medium", size: size) }
    static func caption(_ size: CGFloat = 13) -> Font { .custom("DMSans-Regular", size: size) }
    /// Big numbers in set rows, timers, and stat rings.
    static func number(_ size: CGFloat = 22) -> Font { .custom("DMSans-Bold", size: size).monospacedDigit() }

    /// Type roles. Prefer these over a size so the same role reads the same on every screen.
    static let sectionTitle = title()
    static let listTitle = title(18)
    static let rowTitle = medium(15)
    static let rowDetail = caption(12)
    static var rowDetailItalic: Font { oblique("DMSans-Regular", size: 12) }
    static let chip = medium(14)
    static let badge = headline(11)
    /// A time in a column, such as the Pings timeline's gutter: monospaced, so "1:00 PM" and "8:16 AM" line up.
    static let time = Font.system(.caption, design: .monospaced)

    private static func oblique(_ name: String, size: CGFloat) -> Font {
        #if os(iOS)
        let scaled = UIFontMetrics(forTextStyle: .body).scaledValue(for: size)
        #else
        let scaled = size
        #endif
        var matrix = CGAffineTransform(a: 1, b: 0, c: 0.21, d: 1, tx: 0, ty: 0)
        return Font(CTFontCreateWithName(name as CFString, scaled, &matrix))
    }

    static let displayName = "MacroSansDisplay-Black"

    static func register() {
        let names = ["DMSans-Regular", "DMSans-Medium", "DMSans-SemiBold", "DMSans-Bold", displayName]
        for name in names {
            guard let url = Bundle.main.url(forResource: name, withExtension: "ttf") else {
                fatalError("Missing bundled font \(name).ttf")
            }
            CTFontManagerRegisterFontsForURL(url as CFURL, .process, nil)
        }
    }
}

extension Color {
    init(hex: UInt32, opacity: Double = 1) {
        self.init(
            .sRGB,
            red: Double((hex >> 16) & 0xFF) / 255,
            green: Double((hex >> 8) & 0xFF) / 255,
            blue: Double(hex & 0xFF) / 255,
            opacity: opacity
        )
    }
}
