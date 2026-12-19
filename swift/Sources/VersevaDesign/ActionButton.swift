import Foundation

/// Lifecycle phase of an async `VersevaActionButton`.
public enum VersevaActionState: String, CaseIterable, Sendable, Equatable, Hashable {
  case idle
  case pending
  case success
  case error
}

/// Visual tone variants matching `@verseva/design` button contracts (hierarchy from fill, Law 8).
public enum VersevaButtonVariant: String, CaseIterable, Sendable, Equatable, Hashable {
  case primary
  case secondary
  case ghost
  case destructive
}

/// Synchronous in-flight gate ensuring double-taps cannot launch concurrent duplicate runs.
@MainActor
public final class VersevaActionRunGate {
  public private(set) var isInFlight: Bool = false
  public private(set) var runID: Int = 0
  private var resetTask: Task<Void, Never>?

  public init() {}

  /// Synchronously reserves a run token, returning `nil` if another run is already active.
  public func beginRun() -> Int? {
    guard !isInFlight else { return nil }
    cancelReset()
    isInFlight = true
    runID += 1
    return runID
  }

  /// Releases the in-flight lock if `id` matches the active run.
  public func finishRun(_ id: Int) -> Bool {
    guard runID == id else { return false }
    isInFlight = false
    return true
  }

  /// Schedules a cancellable post-success reset action.
  public func scheduleReset(delay: Double, id: Int, onReset: @escaping @MainActor () -> Void) {
    cancelReset()
    guard delay > 0.0, delay.isFinite else { return }
    resetTask = Task { @MainActor [weak self] in
      let nanos = UInt64(delay * 1_000_000_000)
      try? await Task.sleep(nanoseconds: nanos)
      guard !Task.isCancelled, let self, self.runID == id, !self.isInFlight else { return }
      self.resetTask = nil
      onReset()
    }
  }

  /// Cancels any pending auto-reset task and invalidates stale callbacks.
  public func cancelAll() {
    cancelReset()
    isInFlight = false
    runID += 1
  }

  public func cancelReset() {
    resetTask?.cancel()
    resetTask = nil
  }
}

#if canImport(SwiftUI)
import SwiftUI

private struct VersevaShakeEffect: GeometryEffect {
  var phase: CGFloat
  var amplitude: CGFloat

  var animatableData: CGFloat {
    get { phase }
    set { phase = newValue }
  }

  func effectValue(size: CGSize) -> ProjectionTransform {
    let offset = amplitude * sin(phase * .pi * 4.0)
    return ProjectionTransform(CGAffineTransform(translationX: offset, y: 0))
  }
}

private struct VersevaActionPressStyle: ButtonStyle {
  let fillColor: Color
  let foregroundColor: Color
  let borderColor: Color
  let tactile: VersevaTactileIntensity
  let reduceMotion: Bool
  let isInteractive: Bool

  func makeBody(configuration: Configuration) -> some View {
    let shape = RoundedRectangle(cornerRadius: VersevaRadius.rBtn, style: .continuous)
    let pressed = configuration.isPressed && isInteractive
    configuration.label
      .font(.system(size: 14, weight: .semibold))
      .foregroundStyle(foregroundColor)
      .padding(.horizontal, VersevaSpacing.s4)
      .padding(.vertical, VersevaSpacing.s2)
      .frame(minHeight: 44)
      .background(fillColor, in: shape)
      .overlay(shape.strokeBorder(borderColor, lineWidth: 1))
      .contentShape(shape)
      .scaleEffect(pressed && !reduceMotion ? tactile.pressScale : 1.0)
      .animation(
        reduceMotion ? nil : .spring(response: VersevaMotion.dur2, dampingFraction: 0.85),
        value: pressed
      )
  }
}

/// Width-locked async action button with synchronous double-tap guard, inline pending/success/error
/// transitions, tactile press compression, native haptics, and VoiceOver status announcements.
public struct VersevaActionButton<Label: View>: View {
  public let variant: VersevaButtonVariant
  public let pendingLabel: String
  public let successLabel: String
  public let errorLabel: String
  public let resetDelay: Double
  public let haptic: Bool
  public let isDisabled: Bool
  private let accessibleTitle: String?
  private let action: @MainActor () async throws -> Void
  private let label: Label

  @State private var state: VersevaActionState = .idle
  @State private var shakeTrigger: CGFloat = 0
  @State private var runGate = VersevaActionRunGate()

  @Environment(\.colorScheme) private var colorScheme
  @Environment(\.versevaBrand) private var brand
  @Environment(\.versevaTactile) private var tactile
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  public init(
    variant: VersevaButtonVariant = .primary,
    pendingLabel: String = "Working...",
    successLabel: String = "Saved",
    errorLabel: String = "Failed · Retry",
    resetDelay: Double = 1.4,
    haptic: Bool = true,
    isDisabled: Bool = false,
    accessibilityLabel: String? = nil,
    action: @escaping @MainActor () async throws -> Void,
    @ViewBuilder label: () -> Label
  ) {
    self.variant = variant
    self.pendingLabel = pendingLabel
    self.successLabel = successLabel
    self.errorLabel = errorLabel
    self.resetDelay = resetDelay
    self.haptic = haptic
    self.isDisabled = isDisabled
    self.accessibleTitle = accessibilityLabel
    self.action = action
    self.label = label()
  }

  private var palette: VersevaPalette {
    brand.palette(for: colorScheme)
  }

  private var fillColor: Color {
    if isDisabled { return palette.disabledBg.color }
    if state == .error && variant != .primary {
      return palette.dangerBg.color
    }
    switch variant {
    case .primary: return palette.accent.color
    case .secondary: return palette.surface.color
    case .ghost: return Color.clear
    case .destructive: return palette.dangerBg.color
    }
  }

  private var foregroundColor: Color {
    if isDisabled { return palette.disabledInk.color }
    if state == .success && variant != .primary {
      return palette.success.color
    }
    if state == .error && variant != .primary {
      return palette.danger.color
    }
    switch variant {
    case .primary: return palette.accentInk.color
    case .secondary, .ghost: return palette.text1.color
    case .destructive: return palette.danger.color
    }
  }

  private var borderColor: Color {
    if isDisabled { return palette.disabledBorder.color }
    if state == .success { return palette.successBorder.color }
    if state == .error { return palette.dangerBorder.color }
    switch variant {
    case .primary, .ghost: return Color.clear
    case .secondary: return palette.secBorder.color
    case .destructive: return palette.dangerBorder.color
    }
  }

  private var activeStatusLabel: String {
    switch state {
    case .idle: return ""
    case .pending: return pendingLabel
    case .success: return successLabel
    case .error: return errorLabel
    }
  }

  private func postAnnouncement(_ message: String, highPriority: Bool = false) {
    guard !message.isEmpty else { return }
    var text = AttributedString(message)
    text.accessibilitySpeechAnnouncementPriority = highPriority ? .high : .default
    AccessibilityNotification.Announcement(text).post()
  }

  private func triggerAction() {
    guard !isDisabled, state != .pending else { return }
    guard let myRun = runGate.beginRun() else { return }

    VersevaHaptics.trigger(
      .tap,
      enabled: haptic,
      reducedMotion: reduceMotion,
      intensity: tactile
    )
    state = .pending
    postAnnouncement(pendingLabel)

    Task { @MainActor in
      do {
        try await action()
        guard runGate.finishRun(myRun) else { return }
        if reduceMotion {
          state = .success
        } else {
          withAnimation(.spring(response: VersevaMotion.dur2, dampingFraction: 0.85)) {
            state = .success
          }
        }
        VersevaHaptics.trigger(
          .success,
          enabled: haptic,
          reducedMotion: reduceMotion,
          intensity: tactile
        )
        postAnnouncement(successLabel)
        runGate.scheduleReset(delay: resetDelay, id: myRun) {
          if reduceMotion {
            state = .idle
          } else {
            withAnimation(.easeOut(duration: VersevaMotion.durFade)) {
              state = .idle
            }
          }
        }
      } catch {
        guard runGate.finishRun(myRun) else { return }
        state = .error
        if !reduceMotion {
          withAnimation(.easeInOut(duration: VersevaMotion.dur3)) {
            shakeTrigger += 1
          }
        }
        VersevaHaptics.trigger(
          .error,
          enabled: haptic,
          reducedMotion: reduceMotion,
          intensity: tactile
        )
        postAnnouncement(errorLabel, highPriority: true)
      }
    }
  }

  public var body: some View {
    let button = Button {
      triggerAction()
    } label: {
      ZStack {
        label
          .lineLimit(1)
          .opacity(state == .idle ? 1 : 0)
          .accessibilityHidden(state != .idle)

        if state != .idle {
          HStack(spacing: VersevaSpacing.s2) {
            switch state {
            case .idle:
              EmptyView()
            case .pending:
              ProgressView()
                .controlSize(.small)
                .tint(foregroundColor)
            case .success:
              Image(systemName: "checkmark")
                .font(.system(size: 13, weight: .semibold))
                .transition(reduceMotion ? .opacity : .scale.combined(with: .opacity))
            case .error:
              Image(systemName: "exclamationmark.circle")
                .font(.system(size: 13, weight: .semibold))
            }
            Text(activeStatusLabel)
              .lineLimit(1)
          }
        }
      }
    }
    .buttonStyle(
      VersevaActionPressStyle(
        fillColor: fillColor,
        foregroundColor: foregroundColor,
        borderColor: borderColor,
        tactile: tactile,
        reduceMotion: reduceMotion,
        isInteractive: !isDisabled && state != .pending
      )
    )
    .disabled(isDisabled)
    .modifier(
      VersevaShakeEffect(
        phase: shakeTrigger,
        amplitude: reduceMotion ? 0 : CGFloat(tactile.shake)
      )
    )
    .accessibilityValue(activeStatusLabel)
    .onDisappear {
      runGate.cancelAll()
    }

    if let accessibleTitle {
      button.accessibilityLabel(accessibleTitle)
    } else {
      button
    }
  }
}

public extension VersevaActionButton where Label == Text {
  /// Convenience initializer for a string-labeled async action button.
  init(
    _ title: String,
    variant: VersevaButtonVariant = .primary,
    pendingLabel: String = "Working...",
    successLabel: String = "Saved",
    errorLabel: String = "Failed · Retry",
    resetDelay: Double = 1.4,
    haptic: Bool = true,
    isDisabled: Bool = false,
    action: @escaping @MainActor () async throws -> Void
  ) {
    self.init(
      variant: variant,
      pendingLabel: pendingLabel,
      successLabel: successLabel,
      errorLabel: errorLabel,
      resetDelay: resetDelay,
      haptic: haptic,
      isDisabled: isDisabled,
      accessibilityLabel: title,
      action: action
    ) {
      Text(title)
    }
  }
}
#endif
