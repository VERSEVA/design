import Foundation

/// D12 native material stratum corresponding to VERSEVA Spatial Glass Z-planes:
/// - `z1`: Medium Optical Frost Bento and metric platters (`rBento` = 20pt).
/// - `z2`: Heavy Spatial Frost floating docks, overlays, and acknowledgment pills (`rLg` = 22pt).
/// - `pill`: Clear Crystal floating command capsules (`Capsule`).
public enum VersevaGlassTier: String, CaseIterable, Sendable, Equatable, Hashable {
  case z1
  case z2
  case pill

  /// Default corner radius for rounded-rectangle surfaces in this stratum.
  public var defaultCornerRadius: Double {
    switch self {
    case .z1: return VersevaRadius.rBento
    case .z2: return VersevaRadius.rLg
    case .pill: return 999.0
    }
  }
}

#if canImport(SwiftUI)
import SwiftUI

private struct VersevaGlassShapeModifier<S: InsettableShape>: ViewModifier {
  let tier: VersevaGlassTier
  let shape: S
  let borderOverride: Color?

  @Environment(\.colorScheme) private var colorScheme
  @Environment(\.versevaBrand) private var brand
  @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

  private var palette: VersevaPalette {
    brand.palette(for: colorScheme)
  }

  private var solidFill: Color {
    switch tier {
    case .z1: return palette.surface.color
    case .z2, .pill: return palette.surface2.color
    }
  }

  private var strokeColor: Color {
    if let borderOverride {
      return borderOverride
    }
    if reduceTransparency {
      return palette.hairlineStrong.color
    }
    switch tier {
    case .z1, .pill: return palette.hairline.color
    case .z2: return palette.hairlineStrong.color
    }
  }

  private var elevationShadow: VersevaShadow {
    let pair = tier == .z2 ? VersevaElevation.e2 : VersevaElevation.e1
    return pair.shadow(for: colorScheme)
  }

  @ViewBuilder
  private func materialFallback(for content: Content) -> some View {
    let material: Material = tier == .z2 ? .regularMaterial : .ultraThinMaterial
    let shadow = elevationShadow
    content
      .background(material, in: shape)
      .overlay(shape.strokeBorder(strokeColor, lineWidth: 1))
      .shadow(color: shadow.color.color, radius: shadow.radius, x: 0, y: shadow.y)
  }

  @ViewBuilder
  func body(content: Content) -> some View {
    if reduceTransparency {
      let shadow = elevationShadow
      content
        .background(solidFill, in: shape)
        .overlay(shape.strokeBorder(strokeColor, lineWidth: 1))
        .shadow(color: shadow.color.color, radius: shadow.radius, x: 0, y: shadow.y)
    } else {
      #if compiler(>=6.2)
      if #available(iOS 26.0, macOS 26.0, *) {
        content
          .glassEffect(.regular, in: shape)
          .overlay(shape.strokeBorder(strokeColor, lineWidth: 1))
      } else {
        materialFallback(for: content)
      }
      #else
      materialFallback(for: content)
      #endif
    }
  }
}

public extension View {
  /// Applies D12 native Spatial Glass material clipped to an explicit `InsettableShape`,
  /// inheriting native Liquid Glass on iOS 26 / macOS 26+, falling back to system materials
  /// on iOS 17-25 / macOS 14-25, and replacing translucency with opaque `VersevaPalette`
  /// surfaces when `accessibilityReduceTransparency` is enabled.
  func versevaGlass<S: InsettableShape>(
    _ tier: VersevaGlassTier = .z1,
    in shape: S,
    borderColor: Color? = nil
  ) -> some View {
    modifier(VersevaGlassShapeModifier(tier: tier, shape: shape, borderOverride: borderColor))
  }

  /// Applies D12 native Spatial Glass material with a continuous rounded rectangle
  /// (or `Capsule` when `tier == .pill` and `cornerRadius` is `nil`).
  @ViewBuilder
  func versevaGlass(
    _ tier: VersevaGlassTier = .z1,
    cornerRadius: Double? = nil,
    borderColor: Color? = nil
  ) -> some View {
    if tier == .pill && cornerRadius == nil {
      modifier(
        VersevaGlassShapeModifier(
          tier: tier,
          shape: Capsule(style: .continuous),
          borderOverride: borderColor
        )
      )
    } else {
      let radius = cornerRadius ?? tier.defaultCornerRadius
      modifier(
        VersevaGlassShapeModifier(
          tier: tier,
          shape: RoundedRectangle(cornerRadius: radius, style: .continuous),
          borderOverride: borderColor
        )
      )
    }
  }
}

/// Z1 volumetric Bento platter with `VersevaRadius.rBento` (20pt) corners and native D12 glass.
public struct VersevaBentoTile<Content: View>: View {
  public static var defaultCornerRadius: Double { VersevaRadius.rBento }
  public static var innerCornerRadius: Double { VersevaRadius.rInner }

  public let padding: Double
  public let cornerRadius: Double
  private let content: Content

  @Environment(\.colorScheme) private var colorScheme
  @Environment(\.versevaBrand) private var brand

  public init(
    padding: Double = VersevaSpacing.s5,
    cornerRadius: Double = VersevaRadius.rBento,
    @ViewBuilder content: () -> Content
  ) {
    self.padding = padding
    self.cornerRadius = cornerRadius
    self.content = content()
  }

  public var body: some View {
    let palette = brand.palette(for: colorScheme)
    content
      .frame(maxWidth: .infinity, alignment: .leading)
      .padding(padding)
      .foregroundStyle(palette.text1.color)
      .versevaGlass(.z1, cornerRadius: cornerRadius)
  }
}

/// Calm reading, form, and dense-data well obeying the two-class surface contract:
/// - `nested == false` (placed directly on Z0): luminous matte surface in Light Snow mode
///   (`palette.surface`) and calm deep obsidian (`palette.surfaceSunken`) in Dark mode.
/// - `nested == true` (recessed inside a bright Z1/Z2 platter): recessed step (`palette.surface2`
///   in Light, `palette.surfaceSunken` in Dark; falls back to `palette.surface2` under reduced
///   transparency).
public struct VersevaGlassWell<Content: View>: View {
  public let nested: Bool
  public let padding: Double
  public let cornerRadius: Double
  private let content: Content

  @Environment(\.colorScheme) private var colorScheme
  @Environment(\.versevaBrand) private var brand
  @Environment(\.accessibilityReduceTransparency) private var reduceTransparency

  public init(
    nested: Bool = false,
    padding: Double = VersevaSpacing.s4,
    cornerRadius: Double = VersevaRadius.rInner,
    @ViewBuilder content: () -> Content
  ) {
    self.nested = nested
    self.padding = padding
    self.cornerRadius = cornerRadius
    self.content = content()
  }

  private func fillColor(for palette: VersevaPalette) -> Color {
    if reduceTransparency {
      return nested ? palette.surface2.color : palette.surface.color
    }
    switch colorScheme {
    case .light:
      return nested ? palette.surface2.color : palette.surface.color
    case .dark:
      return palette.surfaceSunken.color
    @unknown default:
      return nested ? palette.surface2.color : palette.surface.color
    }
  }

  public var body: some View {
    let palette = brand.palette(for: colorScheme)
    let shape = RoundedRectangle(cornerRadius: cornerRadius, style: .continuous)
    let border = reduceTransparency ? palette.hairlineStrong.color : palette.hairline.color

    content
      .frame(maxWidth: .infinity, alignment: .leading)
      .padding(padding)
      .foregroundStyle(palette.text1.color)
      .background(fillColor(for: palette), in: shape)
      .overlay(shape.strokeBorder(border, lineWidth: 1))
  }
}

private struct VersevaCommandPillButtonStyle: ButtonStyle {
  let isActive: Bool
  let palette: VersevaPalette
  let tactile: VersevaTactileIntensity
  let reduceMotion: Bool

  func makeBody(configuration: Configuration) -> some View {
    let shape = Capsule(style: .continuous)
    configuration.label
      .font(.system(size: 14, weight: .medium))
      .foregroundStyle(isActive ? palette.accentOn.color : palette.text1.color)
      .padding(.horizontal, VersevaSpacing.s4)
      .padding(.vertical, VersevaSpacing.s2)
      .frame(minHeight: 44)
      .background(
        isActive
          ? palette.selectedBg.color
          : (configuration.isPressed ? palette.washActive.color : Color.clear),
        in: shape
      )
      .versevaGlass(
        .pill,
        in: shape,
        borderColor: isActive ? palette.accent.color : nil
      )
      .contentShape(shape)
      .scaleEffect(configuration.isPressed && !reduceMotion ? tactile.pressScale : 1.0)
      .animation(
        reduceMotion ? nil : .spring(response: VersevaMotion.dur2, dampingFraction: 0.85),
        value: configuration.isPressed
      )
  }
}

/// Tier 3 Clear Crystal floating command capsule (`Capsule`) with 44pt minimum touch target,
/// tactile press compression, and native D12 glass material.
public struct VersevaCommandPill<Label: View>: View {
  public let isActive: Bool
  public let haptic: Bool
  private let action: @MainActor () -> Void
  private let label: Label

  @Environment(\.colorScheme) private var colorScheme
  @Environment(\.versevaBrand) private var brand
  @Environment(\.versevaTactile) private var tactile
  @Environment(\.accessibilityReduceMotion) private var reduceMotion

  public init(
    isActive: Bool = false,
    haptic: Bool = true,
    action: @escaping @MainActor () -> Void,
    @ViewBuilder label: () -> Label
  ) {
    self.isActive = isActive
    self.haptic = haptic
    self.action = action
    self.label = label()
  }

  public var body: some View {
    let palette = brand.palette(for: colorScheme)
    Button {
      VersevaHaptics.trigger(
        .detent,
        enabled: haptic,
        reducedMotion: reduceMotion,
        intensity: tactile
      )
      action()
    } label: {
      label
    }
    .buttonStyle(
      VersevaCommandPillButtonStyle(
        isActive: isActive,
        palette: palette,
        tactile: tactile,
        reduceMotion: reduceMotion
      )
    )
    .accessibilityAddTraits(isActive ? .isSelected : [])
  }
}

/// Standard text or icon-plus-text label used by `VersevaCommandPill` convenience initializers.
public struct VersevaCommandPillLabel: View {
  public let title: String
  public let systemImage: String?

  public init(title: String, systemImage: String? = nil) {
    self.title = title
    self.systemImage = systemImage
  }

  public var body: some View {
    HStack(spacing: VersevaSpacing.s2) {
      if let systemImage {
        Image(systemName: systemImage)
          .font(.system(size: 13, weight: .semibold))
      }
      Text(title)
        .lineLimit(1)
    }
  }
}

public extension VersevaCommandPill where Label == VersevaCommandPillLabel {
  /// Convenience initializer for a text or icon-plus-text floating command capsule.
  init(
    _ title: String,
    systemImage: String? = nil,
    isActive: Bool = false,
    haptic: Bool = true,
    action: @escaping @MainActor () -> Void
  ) {
    self.init(isActive: isActive, haptic: haptic, action: action) {
      VersevaCommandPillLabel(title: title, systemImage: systemImage)
    }
  }
}
#endif
