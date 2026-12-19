import { NativePlatformPage } from './NativeStage';
import { NATIVE_SECTIONS, type PlatformShowcaseConfig } from './types';

export const SWIFT_SECTIONS = NATIVE_SECTIONS;

export const SWIFT_CONFIG: PlatformShowcaseConfig = {
  id: 'swift',
  path: '/swift',
  title: 'SwiftUI',
  packageName: 'VersevaDesign',
  runtimeFloor: 'Swift 6.0 · iOS 17+ · macOS 14+',
  emitterCmd: 'node bin/emit-swift-tokens.mjs',
  testCmd: 'swift test',
  langLabel: 'Swift 6',
  badges: ['SwiftPM', 'iOS 26 Liquid Glass', 'UIKit / AppKit Haptics', '0 warnings'],
  viewports: [
    {
      id: 'iphone',
      label: 'iPhone 16 Pro',
      osTag: 'iOS 26',
      specLabel: '393 x 852 · 19.5:9',
      frame: 'phone',
      statusTime: '9:41',
    },
    {
      id: 'macos',
      label: 'macOS Tahoe',
      osTag: 'macOS 26',
      specLabel: '1440 x 900 · 16:10',
      frame: 'desktop',
      statusTime: '10:09',
    },
  ],
  materialModes: [
    {
      id: 'liquid-glass',
      label: 'iOS 26 Liquid Glass',
      badge: '.glassEffect',
      apiCall: '.versevaGlass(.z1) -> .glassEffect(.regular, in:)',
      surfaceMode: 'glass',
    },
    {
      id: 'material',
      label: 'iOS 17-25 Material',
      badge: '.ultraThinMaterial',
      apiCall: '.versevaGlass(.z1) -> .ultraThinMaterial',
      surfaceMode: 'soft-blur',
    },
    {
      id: 'reduced',
      label: 'Reduce Transparency',
      badge: 'Opaque solid',
      apiCall: 'accessibilityReduceTransparency -> VersevaPalette.surface',
      surfaceMode: 'solid',
    },
  ],
  tactileProfiles: [
    {
      id: 'subtle',
      label: 'Subtle',
      codeValue: '.subtle',
      pressScale: 0.986,
      shakePx: 2.5,
    },
    {
      id: 'standard',
      label: 'Standard',
      codeValue: '.standard',
      pressScale: 0.972,
      shakePx: 4,
    },
    {
      id: 'expressive',
      label: 'Expressive',
      codeValue: '.expressive',
      pressScale: 0.955,
      shakePx: 5.5,
    },
  ],
  haptics: [
    {
      pattern: 'tap',
      label: 'Tap',
      api: 'UIImpactFeedbackGenerator(style: .light)',
      fallback: 'macOS: NSHapticFeedbackManager (.generic)',
      webMs: [8],
    },
    {
      pattern: 'detent',
      label: 'Detent',
      api: 'UISelectionFeedbackGenerator.selectionChanged()',
      fallback: 'macOS: NSHapticFeedbackManager (.alignment)',
      webMs: [5],
    },
    {
      pattern: 'tick',
      label: 'Tick',
      api: 'UIImpactFeedbackGenerator(style: .rigid / .medium)',
      fallback: 'macOS: NSHapticFeedbackManager (.levelChange)',
      webMs: [4],
    },
    {
      pattern: 'success',
      label: 'Success',
      api: 'UINotificationFeedbackGenerator(.success)',
      fallback: 'macOS: NSHapticFeedbackManager (.generic)',
      webMs: [10, 40, 14],
    },
    {
      pattern: 'error',
      label: 'Error',
      api: 'UINotificationFeedbackGenerator(.error)',
      fallback: 'macOS: NSHapticFeedbackManager (.generic)',
      webMs: [18, 30, 18, 30, 24],
    },
    {
      pattern: 'warning',
      label: 'Warning',
      api: 'UINotificationFeedbackGenerator(.warning)',
      fallback: 'macOS: NSHapticFeedbackManager (.levelChange)',
      webMs: [12, 35, 12],
    },
  ],
  scenarios: [
    {
      id: 'workspace',
      label: 'Workspace',
      fileName: 'WorkspaceView.swift',
      code: `import SwiftUI
import VersevaDesign

struct WorkspaceView: View {
  @State private var pill = VersevaFeedbackPillController()
  @State private var filter = "All"

  @Environment(\\.colorScheme) private var colorScheme
  @Environment(\\.versevaBrand) private var brand

  var body: some View {
    let palette = brand.palette(for: colorScheme)

    ZStack(alignment: .top) {
      VStack(spacing: VersevaSpacing.s4) {
        HStack(spacing: VersevaSpacing.s3) {
          VersevaBentoTile {
            VStack(alignment: .leading, spacing: VersevaSpacing.s1) {
              Text("Deploy latency")
                .foregroundStyle(palette.text2.color)
              Text("142ms")
                .font(.title2.monospacedDigit().weight(.semibold))
            }
          }
          VersevaBentoTile {
            VStack(alignment: .leading, spacing: VersevaSpacing.s1) {
              Text("P99 availability")
                .foregroundStyle(palette.text2.color)
              Text("99.98%")
                .font(.title2.monospacedDigit().weight(.semibold))
            }
          }
        }

        VersevaBentoTile {
          VStack(alignment: .leading, spacing: VersevaSpacing.s3) {
            HStack(spacing: VersevaSpacing.s2) {
              VersevaCommandPill("All", isActive: filter == "All") {
                filter = "All"
                pill.success("Showing all targets")
              }
              VersevaCommandPill("Active", systemImage: "checkmark.circle", isActive: filter == "Active") {
                filter = "Active"
                pill.success("Active targets")
              }
            }
            VersevaGlassWell(nested: true) {
              VStack(alignment: .leading, spacing: VersevaSpacing.s2) {
                Text("iOS App Store · v3.4.0")
                Text("macOS Tahoe · arm64")
                  .foregroundStyle(palette.text2.color)
              }
            }
          }
        }
      }
      .padding(VersevaSpacing.s4)

      VersevaFeedbackPill(controller: pill)
    }
    .versevaTheme(brand: .signature, tactile: .standard)
  }
}`,
    },
    {
      id: 'security',
      label: 'Security flow',
      fileName: 'SecuritySheetView.swift',
      code: `import SwiftUI
import VersevaDesign

struct SecuritySheetView: View {
  @State private var pill = VersevaFeedbackPillController()
  @State private var revoked = false

  @Environment(\\.colorScheme) private var colorScheme
  @Environment(\\.versevaBrand) private var brand

  var body: some View {
    let palette = brand.palette(for: colorScheme)

    ZStack(alignment: .top) {
      VersevaBentoTile {
        VStack(alignment: .leading, spacing: VersevaSpacing.s4) {
          VersevaGlassWell(nested: true) {
            VStack(alignment: .leading, spacing: VersevaSpacing.s1) {
              Text("prod-apns-cert-04")
                .font(.headline.monospaced())
              Text(revoked ? "Revoked" : "apns_live_****_9f4c")
                .foregroundStyle(revoked ? palette.danger.color : palette.text2.color)
            }
          }

          HStack(spacing: VersevaSpacing.s3) {
            VersevaActionButton(
              "Save APNs key",
              variant: .primary,
              pendingLabel: "Saving key...",
              successLabel: "APNs key saved",
              errorLabel: "Sync failed · Retry"
            ) {
              pill.pending("Saving key...")
              try await Task.sleep(nanoseconds: 650_000_000)
              pill.success("APNs key saved")
            }

            VersevaHoldButton(
              "Hold to revoke key",
              duration: 0.9,
              variant: .destructive,
              shortHoldLabel: "Hold longer",
              confirmedLabel: "Key revoked"
            ) {
              revoked = true
              pill.success("Key revoked")
            }
          }
        }
      }
      .padding(VersevaSpacing.s4)

      VersevaFeedbackPill(controller: pill)
    }
    .versevaTheme(brand: .signature, tactile: .standard)
  }
}`,
    },
    {
      id: 'optics',
      label: 'D12 optics',
      fileName: 'OpticsStackView.swift',
      code: `import SwiftUI
import VersevaDesign

struct OpticsStackView: View {
  @State private var pill = VersevaFeedbackPillController()

  @Environment(\\.colorScheme) private var colorScheme
  @Environment(\\.versevaBrand) private var brand
  @Environment(\\.accessibilityReduceTransparency) private var reduced

  var body: some View {
    let palette = brand.palette(for: colorScheme)
    let innerR = versevaConcentricRadius(
      outer: VersevaRadius.rBento,
      border: 1,
      padding: VersevaSpacing.s2,
      natural: VersevaRadius.rInner
    )

    ZStack(alignment: .top) {
      palette.bg.color.ignoresSafeArea()

      VStack(spacing: VersevaSpacing.s4) {
        VersevaBentoTile(padding: VersevaSpacing.s4, cornerRadius: VersevaRadius.rBento) {
          VersevaGlassWell(nested: true, cornerRadius: innerR) {
            Text(reduced ? "Opaque solid ladder" : "Z1 Bento -> Nested Well")
          }
        }

        VersevaGlassWell(nested: false) {
          Text("Z0 top-level matte well")
        }

        HStack(spacing: VersevaSpacing.s2) {
          VersevaCommandPill("Z2 Capsule", systemImage: "sparkles", isActive: true) {
            pill.success(reduced ? "Solid fallback active" : "Liquid Glass active")
          }
        }
        .padding(VersevaSpacing.s2)
        .versevaGlass(.z2)
      }
      .padding(VersevaSpacing.s4)

      VersevaFeedbackPill(controller: pill)
    }
    .versevaTheme(brand: .signature, tactile: .standard)
  }
}`,
    },
  ],
  surfaces: [
    {
      id: 'bento',
      name: 'Bento platter',
      symbol: 'VersevaBentoTile',
      tier: 'Z1 · rBento 20pt',
      code: `VersevaBentoTile(padding: VersevaSpacing.s5) {
  Text("Deploy latency")
}`,
    },
    {
      id: 'well',
      name: 'Reading & form well',
      symbol: 'VersevaGlassWell',
      tier: 'Z0 matte / Z1 nested',
      code: `VersevaGlassWell(nested: true) {
  Text("prod-apns-cert-04")
}`,
    },
    {
      id: 'pill',
      name: 'Command capsule',
      symbol: 'VersevaCommandPill',
      tier: 'Pill · Capsule · 44pt',
      code: `VersevaCommandPill("Filter", systemImage: "line.3.horizontal.decrease", isActive: true) {
  applyFilter()
}`,
    },
    {
      id: 'concentric',
      name: 'Concentric radius',
      symbol: 'versevaConcentricRadius',
      tier: 'outer - border - padding',
      code: `let r = versevaConcentricRadius(
  outer: VersevaRadius.rBento,
  border: 1,
  padding: VersevaSpacing.s2
)`,
    },
  ],
  tactileLayers: [
    {
      layer: 1,
      id: 'press-haptics',
      name: 'Press & Haptics',
      symbol: 'VersevaHaptics.trigger()',
      meta: 'pressScale 0.972 · UIKit / AppKit',
      code: `VersevaHaptics.trigger(
  .detent,
  reducedMotion: reduceMotion,
  intensity: tactile
)`,
    },
    {
      layer: 2,
      id: 'async-action',
      name: 'Async Action',
      symbol: 'VersevaActionButton',
      meta: 'VersevaActionRunGate · ZStack lock · 4pt shake',
      code: `VersevaActionButton("Save APNs key", variant: .primary) {
  try await keyStore.save("prod-apns-cert-04")
}`,
    },
    {
      layer: 3,
      id: 'destructive-hold',
      name: 'Destructive Hold',
      symbol: 'VersevaHoldButton',
      meta: '0.9s · 25/50/75% ticks · Hold longer reset',
      code: `VersevaHoldButton("Hold to revoke key", duration: 0.9, variant: .destructive) {
  keyStore.revoke("prod-apns-cert-04")
}`,
    },
    {
      layer: 4,
      id: 'surface-state',
      name: 'Surface & State',
      symbol: 'VersevaBentoTile · VersevaGlassWell',
      meta: 'Z1/Z2 glass · nested well · Capsule pill',
      code: `VersevaBentoTile {
  VersevaGlassWell(nested: true) { Text("prod-apns-cert-04") }
}
.versevaGlass(.z1)`,
    },
    {
      layer: 5,
      id: 'floating-feedback',
      name: 'Floating Feedback',
      symbol: 'VersevaFeedbackPill',
      meta: 'Z2 Capsule · 1.8s auto-hide · VoiceOver',
      code: `pill.pending("Saving key...")
pill.success("APNs key saved", autoHideSeconds: 1.8)
VersevaFeedbackPill(controller: pill)`,
    },
  ],
  tokens: [
    {
      role: 'bg',
      symbol: 'VersevaPalettes.signature.bg',
      dark: '#070809',
      light: '#F6F7F8',
      cssVar: '--bg',
    },
    {
      role: 'surface',
      symbol: 'VersevaPalettes.signature.surface',
      dark: '#111214',
      light: '#FFFFFF',
      cssVar: '--surface',
    },
    {
      role: 'surfaceSunken',
      symbol: 'VersevaPalettes.signature.surfaceSunken',
      dark: '#050607',
      light: '#ECEEF0',
      cssVar: '--surface-sunken',
    },
    {
      role: 'text1',
      symbol: 'VersevaPalettes.signature.text1',
      dark: '#F4F5F7',
      light: '#0C0D0F',
      cssVar: '--text-1',
    },
    {
      role: 'text2',
      symbol: 'VersevaPalettes.signature.text2',
      dark: '#C6C7CA',
      light: '#434548',
      cssVar: '--text-2',
    },
    {
      role: 'accent',
      symbol: 'VersevaPalettes.signature.accent',
      dark: '#D92B24',
      light: '#C42B21',
      cssVar: '--accent',
    },
    {
      role: 'danger',
      symbol: 'VersevaPalettes.signature.danger',
      dark: '#F2ABA0',
      light: '#9B1C42',
      cssVar: '--danger',
    },
    {
      role: 'success',
      symbol: 'VersevaPalettes.signature.success',
      dark: '#8FCEA8',
      light: '#2C6E4B',
      cssVar: '--success',
    },
    {
      role: 'rBento',
      symbol: 'VersevaRadius.rBento',
      dark: '20.0 pt',
      light: '20.0 pt',
    },
    {
      role: 'rInner',
      symbol: 'VersevaRadius.rInner',
      dark: '12.0 pt',
      light: '12.0 pt',
    },
    {
      role: 's4',
      symbol: 'VersevaSpacing.s4',
      dark: '16.0 pt',
      light: '16.0 pt',
    },
    {
      role: 'pressScale',
      symbol: 'VersevaTactile.standard.pressScale',
      dark: '0.972',
      light: '0.972',
    },
  ],
  d12Boundary: [
    {
      label: '5 Themes x 2 Modes',
      value: 'VersevaPalettes (Dark Carbon + Light Snow)',
      state: 'emitted',
    },
    {
      label: 'Concentric rBento 20 / rInner 12',
      value: 'VersevaRadius + versevaConcentricRadius()',
      state: 'emitted',
    },
    {
      label: 'Bundled Variable Fonts',
      value: 'Archivo, Manrope, JetBrains Mono (OFL 1.1)',
      state: 'emitted',
    },
    {
      label: 'Liquid Glass / Material',
      value: '.glassEffect(.regular) / .ultraThinMaterial',
      state: 'platform',
    },
    {
      label: 'Capsule Shape',
      value: 'Capsule(style: .continuous) (no --r-pill)',
      state: 'platform',
    },
    {
      label: 'UIKit / AppKit Haptics',
      value: 'UIKit generators + NSHapticFeedbackManager',
      state: 'platform',
    },
  ],
  packageTableTitle: 'SwiftPM targets & resources',
  packageRows: [
    {
      entry: 'VersevaDesign',
      contents: 'SwiftPM library + VersevaTheme (.versevaTheme, VersevaPalette, versevaConcentricRadius)',
      meta: 'Swift 6.0',
    },
    {
      entry: 'Tokens.generated.swift',
      contents: 'VersevaPalettes (5 themes), VersevaSpacing, VersevaRadius, VersevaMotion, VersevaElevation, VersevaTactile',
      meta: 'Emitted',
    },
    {
      entry: 'VersevaGlass.swift',
      contents: '.versevaGlass(.z1 | .z2 | .pill), VersevaBentoTile, VersevaGlassWell, VersevaCommandPill',
      meta: 'iOS 17+ / macOS 14+',
    },
    {
      entry: 'VersevaHaptics.swift',
      contents: 'VersevaHapticPattern (6 cases), VersevaHaptics.trigger() for UIKit, AppKit, Linux no-op',
      meta: 'MainActor safe',
    },
    {
      entry: 'ActionButton / HoldButton / FeedbackPill',
      contents: 'VersevaActionButton + VersevaActionRunGate, VersevaHoldButton (25/50/75%), VersevaFeedbackPillController',
      meta: '5-Layer Tactile',
    },
    {
      entry: 'Resources/Fonts',
      contents: 'Archivo[wdth,wght].ttf, Manrope[wght].ttf, JetBrainsMono[wght].ttf + SIL OFL 1.1',
      meta: 'Bundled',
    },
  ],
  installSteps: [
    {
      title: 'Add SwiftPM dependency',
      cmd: `// Package.swift
dependencies: [
  .package(url: "https://github.com/VERSEVA/design", from: "3.4.0"),
]
// Target dependency:
.product(name: "VersevaDesign", package: "design")`,
    },
    {
      title: 'Apply VersevaTheme',
      cmd: `import SwiftUI
import VersevaDesign

@main struct StudioApp: App {
  var body: some Scene {
    WindowGroup {
      WorkspaceView()
        .versevaTheme(brand: .signature, tactile: .standard)
    }
  }
}`,
    },
    {
      title: 'Verify locally & CI',
      cmd: `swift test
node bin/emit-swift-tokens.mjs --check`,
    },
  ],
  heroMetric: {
    label: 'Weekly availability',
    value: '99.98%',
    delta: '+0.02%',
    caption: 'iOS 26 + macOS 26',
    points: [86, 89, 88, 92, 91, 95, 96, 94, 98, 99, 98, 100],
  },
  workspaceKpis: [
    { label: 'Deploy latency', value: '142ms', delta: '-18ms' },
    { label: 'P99 availability', value: '99.98%', delta: '+0.02%' },
  ],
  workspaceRows: [
    {
      id: 'ios-prod',
      title: 'iOS App · v3.4.0',
      meta: 'iOS 26 Liquid Glass',
      status: 'active',
      metric: '99.98%',
    },
    {
      id: 'macos-tahoe',
      title: 'macOS · arm64',
      meta: 'AppKit · arm64',
      status: 'active',
      metric: '142ms',
    },
    {
      id: 'testflight-beta',
      title: 'TestFlight · #418',
      meta: 'iOS 17 Material',
      status: 'review',
      metric: '48 seats',
    },
  ],
  securityTarget: {
    actionLabel: 'Save APNs key',
    actionDone: 'APNs key saved',
    actionPending: 'Saving key...',
    actionError: 'Sync failed · Retry',
    holdLabel: 'Hold to revoke key',
    holdDone: 'Key revoked',
    keyName: 'prod-apns-cert-04',
    keyMask: 'apns_live_****_9f4c',
  },
};

export function SwiftPage() {
  return <NativePlatformPage config={SWIFT_CONFIG} />;
}
