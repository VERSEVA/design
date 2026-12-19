import Foundation

/// Lifecycle phase of a `VersevaHoldButton`.
public enum VersevaHoldStatus: String, CaseIterable, Sendable, Equatable, Hashable {
  case idle
  case holding
  case shortHold
  case confirmed
}

/// Pure milestone evaluation helper for hold-to-confirm escalation at 25%, 50%, and 75%.
public enum VersevaHoldMilestones {
  public static let thresholds: [Int] = [25, 50, 75]

  /// Returns newly reached milestones for `progress` in `0...1` and their escalated intensities.
  public static func newlyReached(
    progress: Double,
    alreadyFired: Set<Int>
  ) -> [(milestone: Int, intensity: VersevaTactileIntensity)] {
    let pct = Int((min(1.0, max(0.0, progress)) * 100.0).rounded())
    var reached: [(Int, VersevaTactileIntensity)] = []
    for (idx, threshold) in thresholds.enumerated() where pct >= threshold && !alreadyFired.contains(threshold) {
      let escalated: VersevaTactileIntensity
      switch idx {
      case 0: escalated = .subtle
      case 1: escalated = .standard
      default: escalated = .expressive
      }
      reached.append((threshold, escalated))
    }
    return reached
  }
}

/// Action emitted by `VersevaHoldGestureGuard` for a pointer/drag gesture event.
public enum VersevaHoldGestureAction: Sendable, Equatable {
  case none
  case start
  case cancelEarly
}

/// Pure per-gesture drag guard ensuring dragging outside bounds cancels a hold once
/// and never restarts until the active gesture ends and a fresh gesture begins inside bounds.
public struct VersevaHoldGestureGuard: Sendable, Equatable {
  public private(set) var isGestureActive: Bool = false
  public private(set) var cancelledThisGesture: Bool = false

  public init() {}

  public mutating func handleChanged(
    isInsideBounds: Bool,
    isDisabled: Bool,
    isConfirmed: Bool
  ) -> VersevaHoldGestureAction {
    guard !isDisabled, !isConfirmed else { return .none }
    if !isGestureActive {
      guard !cancelledThisGesture, isInsideBounds else { return .none }
      isGestureActive = true
      return .start
    }
    if !isInsideBounds {
      isGestureActive = false
      cancelledThisGesture = true
      return .cancelEarly
    }
    return .none
  }

  public mutating func handleEnded(isHolding: Bool) -> VersevaHoldGestureAction {
    let shouldCancel = isGestureActive && isHolding
    isGestureActive = false
    cancelledThisGesture = false
    return shouldCancel ? .cancelEarly : .none
  }

  public mutating func cancelMidGesture() {
    isGestureActive = false
    cancelledThisGesture = true
  }

  public mutating func reset() {
    isGestureActive = false
    cancelledThisGesture = false
  }
}

#if canImport(SwiftUI)
import SwiftUI

/// High-stakes Hold-to-Confirm control matching `@verseva/design` 3.3.0 `.hold-btn`:
/// continuous `DragGesture(minimumDistance: 0)` progress `0...1`, escalating `tick` haptics at
/// 25% / 50% / 75%, `success` haptic + `onConfirm()` at 100%, WCAG-safe tinted progress fill
/// paired with a 2pt solid bottom rail, polite `"Hold longer"` early-release feedback, and
/// full hold-duration preservation under `accessibilityReduceMotion`.
public struct VersevaHoldButton<Label: View>: View {
  public let duration: Double
  public let variant: VersevaButtonVariant
  public let holdingLabel: String?
  public let shortHoldLabel: String
  public let confirmedLabel: String
  public let haptic: Bool
  public let isDisabled: Bool
  private let accessibleTitle: String?
  private let onConfirm: @MainActor () -> Void
  private let label: Label

  @State private var status: VersevaHoldStatus = .idle
  @State private var progress: Double = 0.0
  @State private var gestureGuard = VersevaHoldGestureGuard()
  @State private var firedMilestones: Set<Int> = []
  @State private var holdTask: Task<Void, Never>?
  @State private var shortResetTask: Task<Void, Never>?
  @State private var controlSize: CGSize = .zero

  @Environment(\.colorScheme) private var colorScheme
  @Environment(\.versevaBrand) private var brand
  @Environment(\.versevaTactile) private var tactile
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  public init(
    duration: Double = 0.9,
    variant: VersevaButtonVariant = .destructive,
    holdingLabel: String? = nil,
    shortHoldLabel: String = "Hold longer",
    confirmedLabel: String = "Confirmed",
    haptic: Bool = true,
    isDisabled: Bool = false,
    accessibilityLabel: String? = nil,
    onConfirm: @escaping @MainActor () -> Void,
    @ViewBuilder label: () -> Label
  ) {
    self.duration = max(0.05, duration)
    self.variant = variant
    self.holdingLabel = holdingLabel
    self.shortHoldLabel = shortHoldLabel
    self.confirmedLabel = confirmedLabel
    self.haptic = haptic
    self.isDisabled = isDisabled
    self.accessibleTitle = accessibilityLabel
    self.onConfirm = onConfirm
    self.label = label()
  }

  private var palette: VersevaPalette {
    brand.palette(for: colorScheme)
  }

  private var baseFillColor: Color {
    if isDisabled { return palette.disabledBg.color }
    if status == .confirmed {
      switch variant {
      case .destructive: return palette.dangerSolid.color
      case .primary: return palette.accent.color
      case .secondary, .ghost: return palette.surface2.color
      }
    }
    switch variant {
    case .destructive: return palette.dangerBg.color
    case .primary: return palette.accent.color
    case .secondary: return palette.surface.color
    case .ghost: return Color.clear
    }
  }

  private var foregroundColor: Color {
    if isDisabled { return palette.disabledInk.color }
    if status == .confirmed {
      switch variant {
      case .destructive: return palette.dangerInk.color
      case .primary: return palette.accentInk.color
      case .secondary, .ghost: return palette.text1.color
      }
    }
    switch variant {
    case .destructive: return palette.danger.color
    case .primary: return palette.accentInk.color
    case .secondary, .ghost: return palette.text1.color
    }
  }

  private var borderColor: Color {
    if isDisabled { return palette.disabledBorder.color }
    if status == .confirmed {
      switch variant {
      case .destructive: return palette.dangerSolid.color
      case .primary: return palette.accent.color
      case .secondary, .ghost: return palette.secBorder.color
      }
    }
    switch variant {
    case .destructive:
      return status == .holding ? palette.danger.color : palette.dangerBorder.color
    case .primary:
      return palette.accent.color
    case .secondary:
      return palette.secBorder.color
    case .ghost:
      return palette.hairline.color
    }
  }

  private var progressTintColor: Color {
    switch variant {
    case .destructive: return palette.dangerSolid.color.opacity(0.14)
    case .primary: return palette.accentInk.color.opacity(0.18)
    case .secondary, .ghost: return palette.washActive.color
    }
  }

  private var railColor: Color {
    switch variant {
    case .destructive: return palette.dangerSolid.color
    case .primary: return palette.accentInk.color
    case .secondary, .ghost: return palette.accent.color
    }
  }

  private var accessibilityValueText: String {
    switch status {
    case .idle:
      return ""
    case .holding:
      return "\(Int((progress * 100).rounded()))%"
    case .shortHold:
      return shortHoldLabel
    case .confirmed:
      return confirmedLabel
    }
  }

  private func postAnnouncement(_ message: String) {
    guard !message.isEmpty else { return }
    var text = AttributedString(message)
    text.accessibilitySpeechAnnouncementPriority = .default
    AccessibilityNotification.Announcement(text).post()
  }

  private func startHold() {
    guard !isDisabled, status != .holding, status != .confirmed else { return }
    shortResetTask?.cancel()
    shortResetTask = nil
    holdTask?.cancel()

    firedMilestones = []
    progress = 0.0
    status = .holding

    VersevaHaptics.trigger(
      .tap,
      enabled: haptic,
      reducedMotion: reduceMotion,
      intensity: tactile
    )

    let targetDuration = duration
    let startTime = Date()

    holdTask = Task { @MainActor in
      while !Task.isCancelled {
        let elapsed = max(0.0, Date().timeIntervalSince(startTime))
        let nextProgress = min(1.0, elapsed / targetDuration)
        progress = nextProgress

        let newlyReached = VersevaHoldMilestones.newlyReached(
          progress: nextProgress,
          alreadyFired: firedMilestones
        )
        for hit in newlyReached {
          firedMilestones.insert(hit.milestone)
          VersevaHaptics.trigger(
            .tick,
            enabled: haptic,
            reducedMotion: reduceMotion,
            intensity: hit.intensity
          )
        }

        if nextProgress >= 1.0 {
          commitHold()
          return
        }

        try? await Task.sleep(nanoseconds: 16_000_000)
      }
    }
  }

  private func commitHold() {
    holdTask?.cancel()
    holdTask = nil
    gestureGuard.reset()
    progress = 1.0
    if reduceMotion {
      status = .confirmed
    } else {
      withAnimation(.spring(response: VersevaMotion.dur2, dampingFraction: 0.85)) {
        status = .confirmed
      }
    }
    VersevaHaptics.trigger(
      .success,
      enabled: haptic,
      reducedMotion: reduceMotion,
      intensity: tactile
    )
    postAnnouncement(confirmedLabel)
    onConfirm()
  }

  private func cancelEarlyHold() {
    guard status == .holding else { return }
    holdTask?.cancel()
    holdTask = nil

    if reduceMotion {
      progress = 0.0
    } else {
      withAnimation(.spring(response: VersevaMotion.dur3, dampingFraction: 0.85)) {
        progress = 0.0
      }
    }
    status = .shortHold
    postAnnouncement(shortHoldLabel)

    shortResetTask?.cancel()
    shortResetTask = Task { @MainActor in
      try? await Task.sleep(nanoseconds: 1_500_000_000)
      guard !Task.isCancelled, status == .shortHold else { return }
      status = .idle
    }
  }

  private func isInsideBounds(_ location: CGPoint) -> Bool {
    guard controlSize.width > 0, controlSize.height > 0 else { return true }
    let margin: CGFloat = 16
    return location.x >= -margin
      && location.x <= controlSize.width + margin
      && location.y >= -margin
      && location.y <= controlSize.height + margin
  }

  public var body: some View {
    let shape = RoundedRectangle(cornerRadius: VersevaRadius.rBtn, style: .continuous)

    let control = ZStack {
      GeometryReader { geo in
        let clamped = min(1.0, max(0.0, progress))
        ZStack(alignment: .bottomLeading) {
          Rectangle()
            .fill(progressTintColor)
            .frame(width: geo.size.width * clamped, height: geo.size.height)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
          Rectangle()
            .fill(railColor)
            .frame(width: geo.size.width * clamped, height: 2)
        }
        .opacity(status == .confirmed ? 0 : 1)
        .onAppear { controlSize = geo.size }
        .onChange(of: geo.size) { _, newSize in controlSize = newSize }
      }
      .allowsHitTesting(false)

      ZStack {
        label
          .lineLimit(1)
          .opacity(status == .idle || (status == .holding && holdingLabel == nil) ? 1 : 0)
          .accessibilityHidden(!(status == .idle || (status == .holding && holdingLabel == nil)))

        if status == .confirmed {
          HStack(spacing: VersevaSpacing.s2) {
            Image(systemName: "checkmark")
              .font(.system(size: 13, weight: .semibold))
            Text(confirmedLabel)
              .lineLimit(1)
          }
        } else if status == .holding, let holdingLabel {
          Text(holdingLabel)
            .lineLimit(1)
        } else if status == .shortHold {
          Text(shortHoldLabel)
            .lineLimit(1)
        }
      }
      .font(.system(size: 14, weight: .semibold))
      .foregroundStyle(foregroundColor)
      .padding(.horizontal, VersevaSpacing.s4)
      .padding(.vertical, VersevaSpacing.s2)
    }
    .frame(minHeight: 44)
    .background(baseFillColor, in: shape)
    .clipShape(shape)
    .overlay(shape.strokeBorder(borderColor, lineWidth: 1))
    .contentShape(shape)
    .scaleEffect(status == .holding && !reduceMotion ? tactile.pressScale : 1.0)
    .animation(
      reduceMotion ? nil : .spring(response: VersevaMotion.dur2, dampingFraction: 0.85),
      value: status == .holding
    )
    .gesture(
      DragGesture(minimumDistance: 0)
        .onChanged { value in
          let action = gestureGuard.handleChanged(
            isInsideBounds: isInsideBounds(value.location),
            isDisabled: isDisabled,
            isConfirmed: status == .confirmed
          )
          switch action {
          case .start:
            startHold()
          case .cancelEarly:
            cancelEarlyHold()
          case .none:
            break
          }
        }
        .onEnded { _ in
          if gestureGuard.handleEnded(isHolding: status == .holding) == .cancelEarly {
            cancelEarlyHold()
          }
        }
    )
    .accessibilityElement(children: .combine)
    .accessibilityAddTraits(.isButton)
    .accessibilityHint("Press and hold to confirm")
    .accessibilityValue(accessibilityValueText)
    .accessibilityAction {
      guard !isDisabled, status != .confirmed else { return }
      commitHold()
    }
    .onChange(of: isDisabled) { _, nowDisabled in
      if nowDisabled && status == .holding {
        holdTask?.cancel()
        holdTask = nil
        gestureGuard.cancelMidGesture()
        progress = 0.0
        status = .idle
      }
    }
    .onDisappear {
      holdTask?.cancel()
      holdTask = nil
      shortResetTask?.cancel()
      shortResetTask = nil
      gestureGuard.reset()
    }

    if let accessibleTitle {
      control.accessibilityLabel(accessibleTitle)
    } else {
      control
    }
  }
}

public extension VersevaHoldButton where Label == Text {
  /// Convenience initializer for a string-labeled hold-to-confirm destructive control.
  init(
    _ title: String,
    duration: Double = 0.9,
    variant: VersevaButtonVariant = .destructive,
    holdingLabel: String? = nil,
    shortHoldLabel: String = "Hold longer",
    confirmedLabel: String = "Confirmed",
    haptic: Bool = true,
    isDisabled: Bool = false,
    onConfirm: @escaping @MainActor () -> Void
  ) {
    self.init(
      duration: duration,
      variant: variant,
      holdingLabel: holdingLabel,
      shortHoldLabel: shortHoldLabel,
      confirmedLabel: confirmedLabel,
      haptic: haptic,
      isDisabled: isDisabled,
      accessibilityLabel: title,
      onConfirm: onConfirm
    ) {
      Text(title)
    }
  }
}
#endif
