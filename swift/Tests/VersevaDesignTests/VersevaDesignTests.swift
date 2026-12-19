import XCTest
@testable import VersevaDesign

#if canImport(SwiftUI)
import SwiftUI
#endif

final class VersevaDesignTests: XCTestCase {
  func testExactCanvasTokensDarkAndLightSnow() {
    for brand in VersevaBrand.allCases {
      let dark = brand.palette(appearance: .dark)
      let light = brand.palette(appearance: .light)

      XCTAssertEqual(dark, brand.darkPalette)
      XCTAssertEqual(light, brand.lightPalette)
      XCTAssertEqual(dark.bg.hexString, "#070809", "\(brand.rawValue) dark bg must be #070809")
      XCTAssertEqual(light.bg.hexString, "#F6F7F8", "\(brand.rawValue) light bg must be Studio Snow #F6F7F8")
      XCTAssertEqual(light.surface.hexString, "#FFFFFF", "\(brand.rawValue) light surface must be #FFFFFF")
      XCTAssertEqual(light.surfaceSunken.hexString, "#ECEEF0", "\(brand.rawValue) light sunken surface must be #ECEEF0")
    }
  }

  func testWCAGAAContrastAcrossAllThemesAndModes() {
    for brand in VersevaBrand.allCases {
      for mode in VersevaAppearance.allCases {
        let p = brand.palette(appearance: mode)
        let tag = "\(brand.rawValue)/\(mode.rawValue)"

        XCTAssertGreaterThanOrEqual(p.text1.contrastRatio(against: p.bg), 4.5, "\(tag) text1 on bg")
        XCTAssertGreaterThanOrEqual(p.text2.contrastRatio(against: p.bg), 4.5, "\(tag) text2 on bg")
        XCTAssertGreaterThanOrEqual(p.text3.contrastRatio(against: p.bg), 4.5, "\(tag) text3 on bg")

        XCTAssertGreaterThanOrEqual(p.text1.contrastRatio(against: p.surface), 4.5, "\(tag) text1 on surface")
        XCTAssertGreaterThanOrEqual(p.text2.contrastRatio(against: p.surface), 4.5, "\(tag) text2 on surface")
        XCTAssertGreaterThanOrEqual(p.text3.contrastRatio(against: p.surface), 4.5, "\(tag) text3 on surface")

        XCTAssertGreaterThanOrEqual(p.accentInk.contrastRatio(against: p.accent), 4.5, "\(tag) accentInk on accent")
        XCTAssertGreaterThanOrEqual(p.accentOn.contrastRatio(against: p.bg), 4.5, "\(tag) accentOn on bg")
        XCTAssertGreaterThanOrEqual(p.accentOn.contrastRatio(against: p.surface), 4.5, "\(tag) accentOn on surface")

        XCTAssertGreaterThanOrEqual(p.dangerInk.contrastRatio(against: p.dangerSolid), 4.5, "\(tag) dangerInk on dangerSolid")
        XCTAssertGreaterThanOrEqual(p.danger.contrastRatio(against: p.bg), 4.5, "\(tag) danger on bg")
        let dangerChipSurface = p.dangerBg.composited(over: p.surface)
        XCTAssertGreaterThanOrEqual(p.danger.contrastRatio(against: dangerChipSurface), 4.5, "\(tag) danger on dangerBg")

        XCTAssertGreaterThanOrEqual(p.success.contrastRatio(against: p.surface), 4.5, "\(tag) success on surface")
        XCTAssertGreaterThanOrEqual(p.warn.contrastRatio(against: p.surface), 4.5, "\(tag) warn on surface")
        XCTAssertGreaterThanOrEqual(p.info.contrastRatio(against: p.surface), 4.5, "\(tag) info on surface")
      }
    }
  }

  func testAchromaticNeutralityCeiling() {
    for mode in VersevaAppearance.allCases {
      let p = VersevaBrand.signature.palette(appearance: mode)
      let neutrals = [p.bg, p.surface, p.surface2, p.surface3, p.surfaceSunken, p.text1, p.text2, p.text3]
      for color in neutrals {
        let r = Int((color.r * 255.0).rounded())
        let g = Int((color.g * 255.0).rounded())
        let b = Int((color.b * 255.0).rounded())
        let spread = max(r, g, b) - min(r, g, b)
        XCTAssertLessThanOrEqual(spread, 6, "Neutral token \(color.hexString) exceeded RGB spread 6 (got \(spread))")
      }
    }
  }

  func testRadiusAndConcentricCornerMath() {
    XCTAssertEqual(VersevaRadius.rSm, 10.0)
    XCTAssertEqual(VersevaRadius.rMd, 14.0)
    XCTAssertEqual(VersevaRadius.rBento, 20.0)
    XCTAssertEqual(VersevaRadius.rInner, 12.0)
    XCTAssertEqual(VersevaRadius.rLg, 22.0)
    XCTAssertEqual(VersevaRadius.rBtn, 14.0)

    // Standard tight subtraction: 16 - 1 - 4 = 11 (exact cdock active squircle geometry)
    XCTAssertEqual(
      versevaConcentricRadius(outer: 16, border: 1, padding: 4, natural: 10),
      11.0,
      accuracy: 0.0001
    )

    // 12 - 1 - 4 = 7 (>= half = 6)
    XCTAssertEqual(
      versevaConcentricRadius(outer: 12, border: 1, padding: 4, natural: 10),
      7.0,
      accuracy: 0.0001
    )

    // Exact floor at outer / 2: 12 - 1 - 5 = 6
    XCTAssertEqual(
      versevaConcentricRadius(outer: 12, border: 1, padding: 5, natural: 10),
      6.0,
      accuracy: 0.0001
    )

    // Large-padding midpoint easing: start = 5, 2*outer = 24, midpoint padding = 14.5 -> t = 0.5 -> 8.0
    XCTAssertEqual(
      versevaConcentricRadius(outer: 12, border: 1, padding: 14.5, natural: 10),
      8.0,
      accuracy: 0.0001
    )

    // At padding = 2 * outer (24), eases fully back to natural radius (10)
    XCTAssertEqual(
      versevaConcentricRadius(outer: 12, border: 1, padding: 24, natural: 10),
      10.0,
      accuracy: 0.0001
    )

    // Clamps cleanly past 2 * outer
    XCTAssertEqual(
      versevaConcentricRadius(outer: 12, border: 1, padding: 48, natural: 10),
      10.0,
      accuracy: 0.0001
    )
  }

  func testTactileProfilesMatchTokensCSS() {
    XCTAssertEqual(VersevaTactile.pressScale, 0.972, accuracy: 0.0001)
    XCTAssertEqual(VersevaTactile.iconScale, 0.92, accuracy: 0.0001)
    XCTAssertEqual(VersevaTactile.shake, 4.0, accuracy: 0.0001)

    XCTAssertEqual(VersevaTactile.standard, VersevaTactileProfile(pressScale: 0.972, iconScale: 0.92, shake: 4.0))
    XCTAssertEqual(VersevaTactile.subtle, VersevaTactileProfile(pressScale: 0.986, iconScale: 0.96, shake: 2.5))
    XCTAssertEqual(VersevaTactile.expressive, VersevaTactileProfile(pressScale: 0.955, iconScale: 0.89, shake: 5.5))

    XCTAssertEqual(VersevaTactileIntensity.subtle.pressScale, 0.986, accuracy: 0.0001)
    XCTAssertEqual(VersevaTactileIntensity.standard.pressScale, 0.972, accuracy: 0.0001)
    XCTAssertEqual(VersevaTactileIntensity.expressive.pressScale, 0.955, accuracy: 0.0001)
  }

  @MainActor
  func testHapticsPatternsAndSuppressionSafety() async {
    XCTAssertEqual(VersevaHapticPattern.allCases.count, 6)
    XCTAssertTrue(VersevaHaptics.shouldFire(enabled: true, reducedMotion: false))
    XCTAssertFalse(VersevaHaptics.shouldFire(enabled: false, reducedMotion: false))
    XCTAssertFalse(VersevaHaptics.shouldFire(enabled: true, reducedMotion: true))

    for pattern in VersevaHapticPattern.allCases {
      VersevaHaptics.trigger(pattern, enabled: true, reducedMotion: true)
      VersevaHaptics.trigger(pattern, enabled: false, reducedMotion: false)
      VersevaHaptics.trigger(pattern, enabled: true, reducedMotion: false)
    }
  }

  @MainActor
  func testActionRunGatePreventsDoubleTap() async {
    let gate = VersevaActionRunGate()
    XCTAssertFalse(gate.isInFlight)

    let first = gate.beginRun()
    XCTAssertEqual(first, 1)
    XCTAssertTrue(gate.isInFlight)

    // Synchronous second tap while in-flight is rejected immediately
    XCTAssertNil(gate.beginRun())
    XCTAssertTrue(gate.isInFlight)

    // Stale finish ID is ignored
    XCTAssertFalse(gate.finishRun(999))
    XCTAssertTrue(gate.isInFlight)

    // Matching finish ID releases gate
    XCTAssertTrue(gate.finishRun(1))
    XCTAssertFalse(gate.isInFlight)

    // Next tap is permitted
    XCTAssertEqual(gate.beginRun(), 2)
    gate.cancelAll()
    XCTAssertFalse(gate.isInFlight)
  }

  func testHoldMilestonesEscalateAt25_50_75() {
    var fired: Set<Int> = []

    XCTAssertTrue(VersevaHoldMilestones.newlyReached(progress: 0.1, alreadyFired: fired).isEmpty)

    let first = VersevaHoldMilestones.newlyReached(progress: 0.25, alreadyFired: fired)
    XCTAssertEqual(first.map(\.milestone), [25])
    XCTAssertEqual(first.map(\.intensity), [.subtle])
    first.forEach { fired.insert($0.milestone) }

    let second = VersevaHoldMilestones.newlyReached(progress: 0.50, alreadyFired: fired)
    XCTAssertEqual(second.map(\.milestone), [50])
    XCTAssertEqual(second.map(\.intensity), [.standard])
    second.forEach { fired.insert($0.milestone) }

    let third = VersevaHoldMilestones.newlyReached(progress: 0.75, alreadyFired: fired)
    XCTAssertEqual(third.map(\.milestone), [75])
    XCTAssertEqual(third.map(\.intensity), [.expressive])
    third.forEach { fired.insert($0.milestone) }

    // Already fired milestones never refire
    XCTAssertTrue(VersevaHoldMilestones.newlyReached(progress: 0.95, alreadyFired: fired).isEmpty)
  }

  func testHoldGestureGuardPreventsOutOfBoundsRestart() {
    var guardState = VersevaHoldGestureGuard()

    // Initial touch outside bounds must never start a hold
    XCTAssertEqual(
      guardState.handleChanged(isInsideBounds: false, isDisabled: false, isConfirmed: false),
      .none
    )
    XCTAssertFalse(guardState.isGestureActive)

    // Touch inside bounds starts hold
    XCTAssertEqual(
      guardState.handleChanged(isInsideBounds: true, isDisabled: false, isConfirmed: false),
      .start
    )
    XCTAssertTrue(guardState.isGestureActive)

    // Staying inside bounds continues hold without restarting
    XCTAssertEqual(
      guardState.handleChanged(isInsideBounds: true, isDisabled: false, isConfirmed: false),
      .none
    )

    // Dragging outside bounds cancels early once and latches cancelledThisGesture
    XCTAssertEqual(
      guardState.handleChanged(isInsideBounds: false, isDisabled: false, isConfirmed: false),
      .cancelEarly
    )
    XCTAssertFalse(guardState.isGestureActive)
    XCTAssertTrue(guardState.cancelledThisGesture)

    // Further drag events outside bounds never restart the destructive hold
    XCTAssertEqual(
      guardState.handleChanged(isInsideBounds: false, isDisabled: false, isConfirmed: false),
      .none
    )

    // Re-entering bounds mid-gesture without lifting never restarts the hold
    XCTAssertEqual(
      guardState.handleChanged(isInsideBounds: true, isDisabled: false, isConfirmed: false),
      .none
    )

    // Lifting finger clears the per-gesture latch without double-cancelling
    XCTAssertEqual(guardState.handleEnded(isHolding: false), .none)
    XCTAssertFalse(guardState.cancelledThisGesture)

    // A fresh touch inside bounds starts cleanly and early release cancels
    XCTAssertEqual(
      guardState.handleChanged(isInsideBounds: true, isDisabled: false, isConfirmed: false),
      .start
    )
    XCTAssertEqual(guardState.handleEnded(isHolding: true), .cancelEarly)
    XCTAssertFalse(guardState.isGestureActive)
    XCTAssertFalse(guardState.cancelledThisGesture)
  }

  #if canImport(Observation)
  @MainActor
  func testFeedbackPillControllerLifecycleAndAutoHide() async throws {
    let controller = VersevaFeedbackPillController(defaultAutoHideSeconds: 0.05)
    XCTAssertEqual(controller.state, .idle)
    XCTAssertFalse(controller.isVisible)
    XCTAssertEqual(controller.label, "")

    controller.pending("Saving changes...")
    XCTAssertEqual(controller.state, .pending)
    XCTAssertTrue(controller.isVisible)
    XCTAssertEqual(controller.label, "Saving changes...")

    controller.error("Could not save")
    XCTAssertEqual(controller.state, .error)
    XCTAssertTrue(controller.isVisible)
    XCTAssertEqual(controller.label, "Could not save")

    controller.clear()
    XCTAssertEqual(controller.state, .idle)
    XCTAssertFalse(controller.isVisible)
    XCTAssertEqual(controller.label, "")

    controller.success("Saved", autoHideSeconds: 0.05)
    XCTAssertEqual(controller.state, .success)
    XCTAssertTrue(controller.isVisible)
    XCTAssertEqual(controller.label, "Saved")

    try await Task.sleep(nanoseconds: 140_000_000)
    XCTAssertEqual(controller.state, .idle)
    XCTAssertFalse(controller.isVisible)
  }
  #endif

  #if canImport(SwiftUI)
  @MainActor
  func testSwiftUIPrimitivesAndThemeInstantiation() async {
    // Verify ColorScheme palette resolution (both explicit ColorScheme and shorthand .light/.dark)
    XCTAssertEqual(VersevaBrand.signature.palette(for: .light).bg.hexString, "#F6F7F8")
    XCTAssertEqual(VersevaBrand.signature.palette(for: .dark).bg.hexString, "#070809")
    XCTAssertEqual(VersevaPalette(brand: .cobalt, colorScheme: .light).bg.hexString, "#F6F7F8")

    // Verify CGFloat implicit interop with generated radius constants
    let innerCG: CGFloat = VersevaRadius.rInner
    XCTAssertEqual(innerCG, 12.0)

    // Instantiate all SwiftUI views and modifiers to verify Swift 6 type-checking and API ergonomics
    let tile = VersevaBentoTile {
      Text("Metric")
    }
    XCTAssertEqual(tile.cornerRadius, VersevaRadius.rBento)

    let topWell = VersevaGlassWell(nested: false) {
      Text("Prose")
    }
    XCTAssertFalse(topWell.nested)
    XCTAssertEqual(topWell.cornerRadius, VersevaRadius.rInner)

    let nestedWell = VersevaGlassWell(nested: true) {
      Text("Table")
    }
    XCTAssertTrue(nestedWell.nested)

    let commandPill = VersevaCommandPill("Filter", systemImage: "line.3.horizontal.decrease", isActive: true) {}
    XCTAssertTrue(commandPill.isActive)

    let actionBtn = VersevaActionButton("Save", variant: .primary) {}
    XCTAssertEqual(actionBtn.variant, .primary)

    let holdBtn = VersevaHoldButton("Delete workspace", duration: 0.9, variant: .destructive) {}
    XCTAssertEqual(holdBtn.duration, 0.9, accuracy: 0.0001)
    XCTAssertEqual(holdBtn.variant, .destructive)

    let controller = VersevaFeedbackPillController()
    controller.pending("Syncing...")
    let pillFromController = VersevaFeedbackPill(controller: controller)
    XCTAssertEqual(pillFromController.state, .pending)
    XCTAssertTrue(pillFromController.isVisible)

    let statelessPill = VersevaFeedbackPill(state: .success, label: "Done") {}
    XCTAssertEqual(statelessPill.state, .success)

    let themed = VStack {
      tile
      topWell
      nestedWell
      commandPill
      actionBtn
      holdBtn
      pillFromController
      statelessPill
    }
    .versevaGlass(.z2)
    .versevaTheme(brand: .cobalt, tactile: .expressive)

    XCTAssertNotNil(themed)
  }
  #endif
}
