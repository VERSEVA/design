import Foundation

#if canImport(UIKit) && !os(watchOS)
import UIKit
#elseif canImport(AppKit) && !targetEnvironment(macCatalyst)
import AppKit
#endif

/// Semantic haptic feedback patterns aligned with `@verseva/design` 5-Layer Tactile Haptics.
public enum VersevaHapticPattern: String, CaseIterable, Sendable, Equatable, Hashable {
  case tap
  case detent
  case tick
  case success
  case error
  case warning
}

/// Cross-platform tactile haptics dispatcher.
/// Uses UIKit feedback generators on iOS/iPadOS/Catalyst, `NSHapticFeedbackManager` on macOS,
/// and compiles cleanly as a safe no-op on Linux or whenever `reducedMotion` is active.
public enum VersevaHaptics {
  /// Returns true when a haptic impulse is permitted by caller flags and reduced-motion settings.
  public static func shouldFire(enabled: Bool = true, reducedMotion: Bool = false) -> Bool {
    enabled && !reducedMotion
  }

  /// Triggers a native haptic pattern on the main actor.
  /// Silently suppressed when `enabled` is false, `reducedMotion` is true, or on Linux.
  @MainActor
  public static func trigger(
    _ pattern: VersevaHapticPattern,
    enabled: Bool = true,
    reducedMotion: Bool = false,
    intensity: VersevaTactileIntensity = .standard
  ) {
    guard shouldFire(enabled: enabled, reducedMotion: reducedMotion) else { return }

    #if canImport(UIKit) && !os(watchOS)
    let impactIntensity: CGFloat
    switch intensity {
    case .subtle: impactIntensity = 0.65
    case .standard: impactIntensity = 0.85
    case .expressive: impactIntensity = 1.0
    }

    switch pattern {
    case .tap:
      let generator = UIImpactFeedbackGenerator(style: .light)
      generator.prepare()
      generator.impactOccurred(intensity: impactIntensity)
    case .detent:
      let generator = UISelectionFeedbackGenerator()
      generator.prepare()
      generator.selectionChanged()
    case .tick:
      let style: UIImpactFeedbackGenerator.FeedbackStyle = intensity == .expressive ? .medium : .rigid
      let generator = UIImpactFeedbackGenerator(style: style)
      generator.prepare()
      generator.impactOccurred(intensity: impactIntensity)
    case .success:
      let generator = UINotificationFeedbackGenerator()
      generator.prepare()
      generator.notificationOccurred(.success)
    case .error:
      let generator = UINotificationFeedbackGenerator()
      generator.prepare()
      generator.notificationOccurred(.error)
    case .warning:
      let generator = UINotificationFeedbackGenerator()
      generator.prepare()
      generator.notificationOccurred(.warning)
    }
    #elseif canImport(AppKit) && !targetEnvironment(macCatalyst)
    let performer = NSHapticFeedbackManager.defaultPerformer
    switch pattern {
    case .tap, .success, .error:
      performer.perform(.generic, performanceTime: .now)
    case .detent:
      performer.perform(.alignment, performanceTime: .now)
    case .tick, .warning:
      performer.perform(.levelChange, performanceTime: .now)
    }
    #else
    _ = pattern
    _ = intensity
    #endif
  }
}
