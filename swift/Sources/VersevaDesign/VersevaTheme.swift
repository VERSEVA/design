import Foundation
#if canImport(Glibc)
import Glibc
#endif
#if canImport(SwiftUI)
import SwiftUI
#endif

/// Brand theme axis matching `[data-brand]` tokens in `@verseva/design`.
/// Aliases the generated `VersevaTheme` enum so brand tokens always stay in sync.
public typealias VersevaBrand = VersevaTheme

/// Appearance mode matching dark default (`:root`) and Light Studio Snow (`[data-theme="light"]`).
public enum VersevaAppearance: String, CaseIterable, Sendable, Equatable, Hashable {
  case dark
  case light
}

/// Tactile haptics intensity axis matching `[data-tactile="subtle"|"expressive"]`.
public enum VersevaTactileIntensity: String, CaseIterable, Sendable, Equatable, Hashable {
  case subtle
  case standard
  case expressive

  /// Resolved tactile press scale, icon compression scale, and error shake amplitude.
  public var profile: VersevaTactileProfile {
    switch self {
    case .subtle: return VersevaTactile.subtle
    case .standard: return VersevaTactile.standard
    case .expressive: return VersevaTactile.expressive
    }
  }

  public var pressScale: Double { profile.pressScale }
  public var iconScale: Double { profile.iconScale }
  public var shake: Double { profile.shake }
}

/// Computes concentric nested corner radius per the VERSEVA Concentric Nested Corners law:
/// `inner = outer - border - padding`, floored at `outer / 2`, easing smoothly back to
/// `natural` as `padding` grows toward `2 * outer`.
public func versevaConcentricRadius(
  outer: Double,
  border: Double = 1.0,
  padding: Double,
  natural: Double = VersevaRadius.rSm
) -> Double {
  let safeOuter = max(0.0, outer)
  let safeBorder = max(0.0, border)
  let safePadding = max(0.0, padding)
  let safeNatural = max(0.0, natural)
  guard safeOuter > 0.0 else { return safeNatural }

  let gap = safeBorder + safePadding
  let raw = safeOuter - gap
  let half = safeOuter / 2.0

  if raw >= half {
    return raw
  }

  let start = safeOuter - half - safeBorder
  let span = (2.0 * safeOuter) - start
  guard span > 0.0 else { return safeNatural }
  let t = min(1.0, max(0.0, (safePadding - start) / span))
  return half + t * (safeNatural - half)
}

public extension VersevaRGBA {
  /// WCAG 2.1 relative luminance for sRGB channels in `[0, 1]`.
  var relativeLuminance: Double {
    func linearize(_ c: Double) -> Double {
      let clamped = min(1.0, max(0.0, c))
      return clamped <= 0.04045
        ? clamped / 12.92
        : pow((clamped + 0.055) / 1.055, 2.4)
    }
    return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
  }

  /// Porter-Duff source-over compositing over an opaque or translucent background.
  func composited(over background: VersevaRGBA) -> VersevaRGBA {
    let fgA = min(1.0, max(0.0, a))
    let bgA = min(1.0, max(0.0, background.a))
    let outA = fgA + bgA * (1.0 - fgA)
    guard outA > 0.0 else {
      return VersevaRGBA(r: 0.0, g: 0.0, b: 0.0, a: 0.0)
    }
    let outR = (r * fgA + background.r * bgA * (1.0 - fgA)) / outA
    let outG = (g * fgA + background.g * bgA * (1.0 - fgA)) / outA
    let outB = (b * fgA + background.b * bgA * (1.0 - fgA)) / outA
    return VersevaRGBA(r: outR, g: outG, b: outB, a: outA)
  }

  /// WCAG 2.1 contrast ratio against `background` (compositing translucent foregrounds first).
  func contrastRatio(against background: VersevaRGBA) -> Double {
    let fg = a < 1.0 ? composited(over: background) : self
    let l1 = max(fg.relativeLuminance, background.relativeLuminance)
    let l2 = min(fg.relativeLuminance, background.relativeLuminance)
    return (l1 + 0.05) / (l2 + 0.05)
  }

  /// Uppercase 6-digit `#RRGGBB` representation rounded to 8-bit sRGB channels.
  var hexString: String {
    let digits: [Character] = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "A", "B", "C", "D", "E", "F"]
    func hexByte(_ component: Double) -> String {
      let byte = Int((min(1.0, max(0.0, component)) * 255.0).rounded())
      return String([digits[byte >> 4], digits[byte & 0x0F]])
    }
    return "#\(hexByte(r))\(hexByte(g))\(hexByte(b))"
  }
}

public extension VersevaColorPair {
  /// Resolves the pair to its dark or light `VersevaRGBA` token.
  func resolved(for mode: VersevaAppearance) -> VersevaRGBA {
    switch mode {
    case .dark: return dark
    case .light: return light
    }
  }
}

public extension VersevaShadowPair {
  /// Resolves the shadow pair to its dark or light `VersevaShadow` token.
  func resolved(for mode: VersevaAppearance) -> VersevaShadow {
    switch mode {
    case .dark: return dark
    case .light: return light
    }
  }
}

/// Single-mode resolved palette exposing every color role for a brand and appearance.
/// Dark resolves to Carbon `#070809`; Light resolves to Studio Snow `#F6F7F8`.
public struct VersevaPalette: Sendable, Equatable, Hashable {
  public let brand: VersevaBrand
  public let appearance: VersevaAppearance
  public let pairs: VersevaColorPalette

  public init(brand: VersevaBrand = .signature, appearance: VersevaAppearance = .dark) {
    self.brand = brand
    self.appearance = appearance
    self.pairs = brand.colors
  }

  @inline(__always)
  private func pick(_ pair: VersevaColorPair) -> VersevaRGBA {
    pair.resolved(for: appearance)
  }

  public var accent: VersevaRGBA { pick(pairs.accent) }
  public var accent2: VersevaRGBA { pick(pairs.accent2) }
  public var accentActive: VersevaRGBA { pick(pairs.accentActive) }
  public var accentHover: VersevaRGBA { pick(pairs.accentHover) }
  public var accentInk: VersevaRGBA { pick(pairs.accentInk) }
  public var accentOn: VersevaRGBA { pick(pairs.accentOn) }
  public var bg: VersevaRGBA { pick(pairs.bg) }
  public var cat1: VersevaRGBA { pick(pairs.cat1) }
  public var cat2: VersevaRGBA { pick(pairs.cat2) }
  public var cat3: VersevaRGBA { pick(pairs.cat3) }
  public var cat4: VersevaRGBA { pick(pairs.cat4) }
  public var cat5: VersevaRGBA { pick(pairs.cat5) }
  public var chartGrid: VersevaRGBA { pick(pairs.chartGrid) }
  public var chartLabel: VersevaRGBA { pick(pairs.chartLabel) }
  public var danger: VersevaRGBA { pick(pairs.danger) }
  public var dangerBg: VersevaRGBA { pick(pairs.dangerBg) }
  public var dangerBorder: VersevaRGBA { pick(pairs.dangerBorder) }
  public var dangerInk: VersevaRGBA { pick(pairs.dangerInk) }
  public var dangerSolid: VersevaRGBA { pick(pairs.dangerSolid) }
  public var data0: VersevaRGBA { pick(pairs.data0) }
  public var data1: VersevaRGBA { pick(pairs.data1) }
  public var data2: VersevaRGBA { pick(pairs.data2) }
  public var data3: VersevaRGBA { pick(pairs.data3) }
  public var dataAlt: VersevaRGBA { pick(pairs.dataAlt) }
  public var disabledBg: VersevaRGBA { pick(pairs.disabledBg) }
  public var disabledBorder: VersevaRGBA { pick(pairs.disabledBorder) }
  public var disabledInk: VersevaRGBA { pick(pairs.disabledInk) }
  public var divHigh: VersevaRGBA { pick(pairs.divHigh) }
  public var divLow: VersevaRGBA { pick(pairs.divLow) }
  public var divMid: VersevaRGBA { pick(pairs.divMid) }
  public var focus: VersevaRGBA { pick(pairs.focus) }
  public var hairline: VersevaRGBA { pick(pairs.hairline) }
  public var hairlineSoft: VersevaRGBA { pick(pairs.hairlineSoft) }
  public var hairlineStrong: VersevaRGBA { pick(pairs.hairlineStrong) }
  public var highlight: VersevaRGBA { pick(pairs.highlight) }
  public var info: VersevaRGBA { pick(pairs.info) }
  public var infoBg: VersevaRGBA { pick(pairs.infoBg) }
  public var infoBorder: VersevaRGBA { pick(pairs.infoBorder) }
  public var scrim: VersevaRGBA { pick(pairs.scrim) }
  public var secBorder: VersevaRGBA { pick(pairs.secBorder) }
  public var selectedBg: VersevaRGBA { pick(pairs.selectedBg) }
  public var success: VersevaRGBA { pick(pairs.success) }
  public var successBg: VersevaRGBA { pick(pairs.successBg) }
  public var successBorder: VersevaRGBA { pick(pairs.successBorder) }
  public var surface: VersevaRGBA { pick(pairs.surface) }
  public var surface2: VersevaRGBA { pick(pairs.surface2) }
  public var surface3: VersevaRGBA { pick(pairs.surface3) }
  public var surfaceSunken: VersevaRGBA { pick(pairs.surfaceSunken) }
  public var tactileCaustic: VersevaRGBA { pick(pairs.tactileCaustic) }
  public var text1: VersevaRGBA { pick(pairs.text1) }
  public var text2: VersevaRGBA { pick(pairs.text2) }
  public var text3: VersevaRGBA { pick(pairs.text3) }
  public var warn: VersevaRGBA { pick(pairs.warn) }
  public var warnBg: VersevaRGBA { pick(pairs.warnBg) }
  public var warnBorder: VersevaRGBA { pick(pairs.warnBorder) }
  public var washActive: VersevaRGBA { pick(pairs.washActive) }
  public var washHover: VersevaRGBA { pick(pairs.washHover) }
}

public extension VersevaTheme {
  /// Resolves a single-mode `VersevaPalette` for this brand.
  func palette(appearance: VersevaAppearance) -> VersevaPalette {
    VersevaPalette(brand: self, appearance: appearance)
  }

  /// Resolved Dark Carbon (`#070809`) palette for this brand.
  var darkPalette: VersevaPalette {
    VersevaPalette(brand: self, appearance: .dark)
  }

  /// Resolved Light Studio Snow (`#F6F7F8`) palette for this brand.
  var lightPalette: VersevaPalette {
    VersevaPalette(brand: self, appearance: .light)
  }
}

#if canImport(SwiftUI)
public extension VersevaAppearance {
  /// Maps SwiftUI `ColorScheme` to `VersevaAppearance`.
  init(colorScheme: ColorScheme) {
    switch colorScheme {
    case .dark: self = .dark
    case .light: self = .light
    @unknown default: self = .light
    }
  }
}

public extension VersevaColorPair {
  /// Resolves the pair to a SwiftUI `Color` for the active `ColorScheme`.
  func color(for colorScheme: ColorScheme) -> Color {
    resolved(for: VersevaAppearance(colorScheme: colorScheme)).color
  }
}

public extension VersevaShadowPair {
  /// Resolves the shadow pair for the active `ColorScheme`.
  func shadow(for colorScheme: ColorScheme) -> VersevaShadow {
    resolved(for: VersevaAppearance(colorScheme: colorScheme))
  }
}

public extension VersevaPalette {
  /// Resolves a `VersevaPalette` for a brand and SwiftUI `ColorScheme`.
  init(brand: VersevaBrand = .signature, colorScheme: ColorScheme) {
    self.init(brand: brand, appearance: VersevaAppearance(colorScheme: colorScheme))
  }
}

public extension VersevaTheme {
  /// Resolves a `VersevaPalette` for the active SwiftUI `ColorScheme`.
  func palette(for colorScheme: ColorScheme) -> VersevaPalette {
    VersevaPalette(brand: self, colorScheme: colorScheme)
  }
}

private struct VersevaBrandEnvironmentKey: EnvironmentKey {
  static let defaultValue: VersevaBrand = .signature
}

private struct VersevaTactileEnvironmentKey: EnvironmentKey {
  static let defaultValue: VersevaTactileIntensity = .standard
}

public extension EnvironmentValues {
  /// Active VERSEVA brand theme axis (`.signature`, `.cobalt`, `.forest`, `.slate`, `.violet`).
  var versevaBrand: VersevaBrand {
    get { self[VersevaBrandEnvironmentKey.self] }
    set { self[VersevaBrandEnvironmentKey.self] = newValue }
  }

  /// Active VERSEVA tactile intensity axis (`.subtle`, `.standard`, `.expressive`).
  var versevaTactile: VersevaTactileIntensity {
    get { self[VersevaTactileEnvironmentKey.self] }
    set { self[VersevaTactileEnvironmentKey.self] = newValue }
  }
}

private struct VersevaThemeModifier: ViewModifier {
  let brand: VersevaBrand
  let tactile: VersevaTactileIntensity

  @Environment(\.colorScheme) private var colorScheme

  func body(content: Content) -> some View {
    let palette = brand.palette(for: colorScheme)
    content
      .environment(\.versevaBrand, brand)
      .environment(\.versevaTactile, tactile)
      .tint(palette.accent.color)
  }
}

public extension View {
  /// Configures the VERSEVA brand and tactile intensity axes in the SwiftUI environment
  /// and synchronizes the native tint color with the brand accent token.
  func versevaTheme(
    brand: VersevaBrand = .signature,
    tactile: VersevaTactileIntensity = .standard
  ) -> some View {
    modifier(VersevaThemeModifier(brand: brand, tactile: tactile))
  }
}
#endif
