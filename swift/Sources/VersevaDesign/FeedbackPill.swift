import Foundation

/// Lifecycle phase of the floating `VersevaFeedbackPill`.
public enum VersevaFeedbackPillState: String, CaseIterable, Sendable, Equatable, Hashable {
  case idle
  case pending
  case success
  case error
}

#if canImport(Observation)
import Observation
#if canImport(SwiftUI)
import SwiftUI
#endif

/// Observable state controller for `VersevaFeedbackPill`:
/// drives `pending(_:)`, `success(_:autoHideSeconds:)`, `error(_:)`, and `clear()` with
/// cancellable auto-hide timers and assistive announcements on Apple platforms.
@MainActor
@Observable
public final class VersevaFeedbackPillController {
  public private(set) var state: VersevaFeedbackPillState = .idle
  public private(set) var label: String = ""
  public var defaultAutoHideSeconds: Double

  private var autoHideTask: Task<Void, Never>?

  public var isVisible: Bool {
    state != .idle
  }

  public init(defaultAutoHideSeconds: Double = 1.8) {
    self.defaultAutoHideSeconds = defaultAutoHideSeconds
  }

  public func pending(_ label: String) {
    cancelAutoHide()
    self.state = .pending
    self.label = label
    announce(label, highPriority: false)
  }

  public func success(_ label: String, autoHideSeconds: Double? = nil) {
    cancelAutoHide()
    self.state = .success
    self.label = label
    announce(label, highPriority: false)
    let delay = autoHideSeconds ?? defaultAutoHideSeconds
    scheduleAutoHide(after: delay)
  }

  public func error(_ label: String, autoHideSeconds: Double? = nil) {
    cancelAutoHide()
    self.state = .error
    self.label = label
    announce(label, highPriority: true)
    if let delay = autoHideSeconds {
      scheduleAutoHide(after: delay)
    }
  }

  public func clear() {
    cancelAutoHide()
    self.state = .idle
    self.label = ""
  }

  private func cancelAutoHide() {
    autoHideTask?.cancel()
    autoHideTask = nil
  }

  private func scheduleAutoHide(after seconds: Double) {
    guard seconds > 0.0, seconds.isFinite else { return }
    autoHideTask = Task { @MainActor [weak self] in
      let nanos = UInt64(seconds * 1_000_000_000)
      try? await Task.sleep(nanoseconds: nanos)
      guard !Task.isCancelled, let self else { return }
      self.autoHideTask = nil
      self.state = .idle
      self.label = ""
    }
  }

  private func announce(_ message: String, highPriority: Bool) {
    guard !message.isEmpty else { return }
    #if canImport(SwiftUI)
    var text = AttributedString(message)
    text.accessibilitySpeechAnnouncementPriority = highPriority ? .high : .default
    AccessibilityNotification.Announcement(text).post()
    #else
    _ = highPriority
    #endif
  }
}
#endif

#if canImport(SwiftUI)
import SwiftUI

/// Top-center floating Z2 Spatial Glass acknowledgement capsule with status icon,
/// optional dismiss button, reduced-motion fade fallback, and VoiceOver announcements.
public struct VersevaFeedbackPill: View {
  public let state: VersevaFeedbackPillState
  public let label: String
  public let isVisible: Bool
  public let dismissLabel: String
  private let onDismiss: (@MainActor () -> Void)?
  private let announcementsHandledByController: Bool

  @Environment(\.colorScheme) private var colorScheme
  @Environment(\.versevaBrand) private var brand
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  public init(
    state: VersevaFeedbackPillState,
    label: String,
    isVisible: Bool? = nil,
    dismissLabel: String = "Dismiss",
    onDismiss: (@MainActor () -> Void)? = nil
  ) {
    self.state = state
    self.label = label
    self.isVisible = isVisible ?? (state != .idle)
    self.dismissLabel = dismissLabel
    self.onDismiss = onDismiss
    self.announcementsHandledByController = false
  }

  public init(
    controller: VersevaFeedbackPillController,
    dismissLabel: String = "Dismiss"
  ) {
    self.state = controller.state
    self.label = controller.label
    self.isVisible = controller.isVisible
    self.dismissLabel = dismissLabel
    self.onDismiss = { controller.clear() }
    self.announcementsHandledByController = true
  }

  private var palette: VersevaPalette {
    brand.palette(for: colorScheme)
  }

  private var borderOverride: Color? {
    switch state {
    case .success: return palette.successBorder.color
    case .error: return palette.dangerBorder.color
    case .idle, .pending: return nil
    }
  }

  private var labelColor: Color {
    state == .error ? palette.danger.color : palette.text1.color
  }

  private func postAnnouncementIfNeeded() {
    guard !announcementsHandledByController, isVisible, !label.isEmpty else { return }
    var text = AttributedString(label)
    text.accessibilitySpeechAnnouncementPriority = state == .error ? .high : .default
    AccessibilityNotification.Announcement(text).post()
  }

  public var body: some View {
    let shape = Capsule(style: .continuous)
    Group {
      if isVisible {
        HStack(spacing: VersevaSpacing.s2) {
          switch state {
          case .idle:
            EmptyView()
          case .pending:
            ProgressView()
              .controlSize(.small)
              .tint(palette.text1.color)
          case .success:
            Image(systemName: "checkmark")
              .font(.system(size: 13, weight: .semibold))
              .foregroundStyle(palette.success.color)
          case .error:
            Image(systemName: "exclamationmark.triangle")
              .font(.system(size: 13, weight: .semibold))
              .foregroundStyle(palette.danger.color)
          }

          if !label.isEmpty {
            Text(label)
              .font(.system(size: 14, weight: .medium))
              .foregroundStyle(labelColor)
              .lineLimit(1)
              .truncationMode(.tail)
          }

          if let onDismiss {
            #if os(iOS)
            let dismissHitSize: CGFloat = 44
            #else
            let dismissHitSize: CGFloat = 28
            #endif
            Button {
              onDismiss()
            } label: {
              Image(systemName: "xmark")
                .font(.system(size: 11, weight: .semibold))
                .foregroundStyle(palette.text2.color)
                .frame(minWidth: dismissHitSize, minHeight: dismissHitSize)
                .contentShape(Circle())
            }
            .buttonStyle(.plain)
            .accessibilityLabel(dismissLabel)
          }
        }
        .padding(.horizontal, VersevaSpacing.s3)
        .padding(.vertical, VersevaSpacing.s1)
        .frame(minHeight: 36)
        .versevaGlass(.z2, in: shape, borderColor: borderOverride)
        .transition(
          reduceMotion
            ? .opacity
            : .move(edge: .top).combined(with: .opacity)
        )
        .accessibilityElement(children: .contain)
      }
    }
    .animation(
      reduceMotion
        ? .linear(duration: VersevaMotion.durFade)
        : .spring(response: VersevaMotion.dur2, dampingFraction: 0.85),
      value: isVisible
    )
    .onChange(of: state) { _, _ in
      postAnnouncementIfNeeded()
    }
    .onChange(of: label) { _, _ in
      postAnnouncementIfNeeded()
    }
  }
}
#endif
