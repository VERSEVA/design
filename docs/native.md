# Native Ports (D12 Multi-Platform Reference)

`@verseva/design@3.4.0` extends VERSEVA Spatial Glass and 5-Layer Tactile Haptics across four platforms from a single token source of truth (`tokens.css` and `themes/*.css`):

| Platform | Package / Artifact | Runtime Floor | Material Engine | Token Emitter |
|---|---|---|---|---|
| **Web (React + CSS)** | `@verseva/design` | Node 22+, modern CSS | Spatial Glass Z0/Z1/Z2/Pill CSS | `tokens.css` (source) |
| **Apple (Swift 6 + SwiftUI)** | `VersevaDesign` (SwiftPM) | Swift 6.0, iOS 17+, macOS 14+ | iOS 26 / macOS 26 `.glassEffect`, iOS 17-25 `Material`, solid fallback | `bin/emit-swift-tokens.mjs` |
| **React Native (iOS + Android)** | `@verseva/design-native` | React 18+, RN 0.74+ | `expo-glass-effect` -> `expo-blur` -> solid fallback | `bin/emit-rn-tokens.mjs` |
| **Android (Kotlin + Compose)** | `com.verseva:design` | Android API 26+, Kotlin 2.0.21 | Compose foundation surfaces + concentric corners, zero Material 3 | `bin/emit-kotlin-tokens.mjs` |

Interactive Studio showcase pages (live device playgrounds, D12 material toggles, 5-layer tactile haptics, and generated token maps):

- **SwiftUI Showcase:** [https://design.verseva.com/swift](https://design.verseva.com/swift)
- **React Native Showcase:** [https://design.verseva.com/react-native](https://design.verseva.com/react-native)
- **Kotlin Compose Showcase:** [https://design.verseva.com/kotlin](https://design.verseva.com/kotlin)

## 1. D12 Native Platform Boundary (Law 13)

Craft laws are platform-invariant across Web, Apple, React Native, and Android:

- **Emitted to every native target:** all 5 contrast-proven themes (`signature`, `cobalt`, `forest`, `slate`, `violet`) in Dark Carbon (`#070809`) and Light Studio Snow (`#F6F7F8`), WCAG AA/AAA text/surface/accent/status ladders, 4px spacing scale (`--s-1..10`), soft-large radius posture including `--r-bento: 20px` and concentric `--r-inner: 12px` (Swift `VersevaRadius.rBento` / `VersevaRadius.rInner`, React Native `VERSEVA_RADIUS.bento` / `VERSEVA_RADIUS.inner`, Kotlin `VersevaRadius.rBento` / `VersevaRadius.rInner`), durations and easing curves, elevation tokens, and tactile profiles (`VersevaTactile.standard.pressScale`, `VERSEVA_TACTILE.crisp.pressScale`, `VersevaTactile.default.pressScale`).
- **Platform material boundary:** Swift 6 and Kotlin exclude web CSS material mechanics (`--z0-*`, `--glass-*`, `--nav-*`, `--accent-bloom`, `--surface-body`, `--r-pill`) so Apple surfaces inherit native Liquid Glass / `Capsule` and Android surfaces use Compose `CircleShape` / elevation optics. React Native excludes web-only `--z0-*`, `--nav-*`, `--accent-bloom`, and `--surface-body` while emitting `VERSEVA_MATERIALS` solid/well/blur fallback tokens and `VERSEVA_RADIUS.pill` (`999`) for `expo-glass-effect` / `expo-blur` adapters.
- **Mandatory assistive fallbacks:** every native port honors OS Reduced Transparency (collapsing translucent tiers to opaque ladder fills with strong hairlines) and OS Reduced Motion (collapsing spring press scales to `1`, shake amplitude to `0`, and suppressing haptics while keeping `HoldButton` safety hold duration intact).

## 2. Swift 6 + SwiftUI (`VersevaDesign`)

### Install (Swift Package Manager)

Add the repository package URL in Xcode or `Package.swift`:

```swift
dependencies: [
  .package(url: "https://github.com/VERSEVA/design", from: "3.4.0"),
]
```

Target dependency: `.product(name: "VersevaDesign", package: "design")`.

`Package.swift` bundles the VERSEVA variable font trio (Archivo, Manrope, JetBrains Mono) with SIL OFL 1.1 licenses under `swift/Sources/VersevaDesign/Resources/Fonts`.

### Core APIs & Usage

- **Theme & tokens:** `VersevaTheme` (`VersevaBrand`), `VersevaAppearance`, `VersevaPalette`, `VersevaSpacing`, `VersevaRadius`, `VersevaMotion`, `VersevaElevation`, `VersevaTactile`, `VersevaTactileIntensity`, `versevaConcentricRadius(...)`, and `.versevaTheme(brand:tactile:)`.
- **D12 Spatial Glass surfaces:** `.versevaGlass(.z1 | .z2 | .pill)` (uses native `.glassEffect(.regular, in:)` on iOS 26 / macOS 26+, system `.ultraThinMaterial` / `.regularMaterial` on iOS 17-25 / macOS 14-25, and solid `VersevaPalette` surfaces under `accessibilityReduceTransparency`), `VersevaBentoTile`, `VersevaGlassWell(nested:)`, and `VersevaCommandPill`.
- **Tactile controls & haptics:** `VersevaHaptics.trigger(_:enabled:reducedMotion:intensity:)`, `VersevaActionButton`, `VersevaHoldButton`, `VersevaFeedbackPill`, and `VersevaFeedbackPillController`.

```swift
import SwiftUI
import VersevaDesign

struct WorkspaceView: View {
  @State private var pill = VersevaFeedbackPillController()

  var body: some View {
    ZStack(alignment: .top) {
      VStack(spacing: VersevaSpacing.s4) {
        VersevaBentoTile {
          VStack(alignment: .leading, spacing: VersevaSpacing.s3) {
            VersevaGlassWell(nested: true) {
              Text("Dense form or data content")
            }
            VersevaActionButton("Save changes") {
              pill.pending("Saving...")
              try await Task.sleep(nanoseconds: 500_000_000)
              pill.success("Saved")
            }
            VersevaHoldButton("Hold to revoke key") {
              pill.success("Key revoked")
            }
          }
        }
        VersevaCommandPill("Filter", systemImage: "line.3.horizontal.decrease") {
          pill.success("Filter applied")
        }
      }
      .padding(VersevaSpacing.s4)

      VersevaFeedbackPill(controller: pill)
    }
    .versevaTheme(brand: .signature, tactile: .standard)
  }
}
```

Verify locally or on Linux CI:

```sh
swift test
```

## 3. React Native (`@verseva/design-native`)

### Install

```sh
# Expo (recommended)
npm install @verseva/design-native
npx expo install expo-haptics expo-blur expo-glass-effect

# Bare React Native
npm install @verseva/design-native
npm install react-native-haptic-feedback
```

All native glass and haptic peer packages are optional: `VersevaProvider` auto-wires React Native `Vibration` + `Platform.OS` out of the box in Metro, and degrades cleanly to opaque solid `VERSEVA_MATERIALS` surfaces when optional blur/glass packages are absent. For Metro-safe static wiring of Expo adapters, call `configureNativeHaptics({ expoHaptics })` and `configureNativeGlass({ expoGlassEffect, expoBlur })` once at app startup.

### Subpath Exports

| Subpath | Contents |
|---|---|
| `@verseva/design-native` | Full component, theme, token, glass, haptic, and state barrel |
| `@verseva/design-native/tokens` | Generated `VERSEVA_THEMES`, `VERSEVA_MATERIALS`, `VERSEVA_SPACING`, `VERSEVA_RADIUS` (`bento`, `inner`, `pill`), `VERSEVA_TYPOGRAPHY`, `VERSEVA_MOTION`, `VERSEVA_TACTILE`, `VERSEVA_ELEVATION` |
| `@verseva/design-native/theme` | `VersevaProvider` (auto-wires RN `Vibration` + `Platform.OS`), `useVersevaTheme`, `useReducedMotion`, `useReducedTransparency` |
| `@verseva/design-native/glass` | `BentoTile`, `GlassWell` (auto-nested via `SurfaceDepthContext`), `CommandPill`, `configureNativeGlass` |
| `@verseva/design-native/haptics` | `triggerNativeHaptic`, `detectHapticBackend`, `configureNativeHaptics`, `HAPTIC_PATTERNS` |
| `@verseva/design-native/action-button` | Width-locked async `ActionButton` |
| `@verseva/design-native/hold-button` | `900ms` progressive destructive `HoldButton` |
| `@verseva/design-native/feedback-pill` | Floating Z2 `FeedbackPill` + `useFeedbackPill` |
| `@verseva/design-native/state` | Pure platform-agnostic state machines (`activity`, `bounded`, `combobox`, `command`, `console`, `date-range`, `widget`) + `concentricRadius` |

### Usage

```tsx
import {
  ActionButton,
  BentoTile,
  CommandPill,
  FeedbackPill,
  GlassWell,
  HoldButton,
  VersevaProvider,
  useFeedbackPill,
} from '@verseva/design-native';

export function App() {
  return (
    <VersevaProvider brand="signature" mode="system" tactile="crisp">
      <WorkspaceScreen />
    </VersevaProvider>
  );
}
```

## 4. Kotlin + Jetpack Compose (`com.verseva:design`)

Zero Material 3 dependency: built directly on `androidx.compose.ui`, `androidx.compose.foundation`, `androidx.compose.animation`, and `androidx.compose.runtime` (`minSdk = 26`, `compileSdk = 35`, Kotlin `2.0.21`, Compose BOM `2024.10.01`, JDK 17 / Gradle `8.10.2`).

### Install (Gradle)

```kotlin
// app/build.gradle.kts
dependencies {
  implementation("com.verseva:design:3.4.0")
}
```

Or consume locally as a Gradle composite build in `settings.gradle.kts`:

```kotlin
includeBuild("../design/kotlin")
```

### Usage

```kotlin
import com.verseva.design.VersevaActionButton
import com.verseva.design.VersevaBentoTile
import com.verseva.design.VersevaBrand
import com.verseva.design.VersevaFeedbackPill
import com.verseva.design.VersevaGlassWell
import com.verseva.design.VersevaHoldButton
import com.verseva.design.VersevaTactileIntensity
import com.verseva.design.VersevaTheme
import com.verseva.design.rememberVersevaFeedbackPill

@Composable
fun SettingsScreen() {
  VersevaTheme(brand = VersevaBrand.Signature, tactile = VersevaTactileIntensity.Default) {
    val pill = rememberVersevaFeedbackPill()
    VersevaBentoTile {
      VersevaGlassWell(nested = true) { /* dense reading or form */ }
      VersevaActionButton(label = "Save changes", onAction = { pill.success("Saved") })
      VersevaHoldButton(label = "Hold to revoke key", onConfirm = { pill.success("Key revoked") })
    }
    VersevaFeedbackPill(controller = pill)
  }
}
```

Verify locally or in CI:

```sh
gradle -p kotlin testDebugUnitTest --no-daemon
```

## 5. Token Emitters & Drift Enforcement

All three native token files are generated deterministically from `tokens.css` and `themes/*.css` through `bin/token-resolver.mjs`. Never hand-edit generated files.

```sh
# Regenerate Swift 6, React Native, and Kotlin tokens together
npm run tokens:emit:all

# Verify zero token drift across all three native ports (enforced in CI)
npm run tokens:check:all
```

| Target | Emitter | Generated Output | Node Test |
|---|---|---|---|
| Swift 6 | `node bin/emit-swift-tokens.mjs` | `swift/Sources/VersevaDesign/Tokens.generated.swift` | `test/emit-swift-tokens.test.mjs` |
| React Native | `node bin/emit-rn-tokens.mjs` | `packages/react-native/src/tokens.generated.ts` | `test/emit-rn-tokens.test.mjs` |
| Kotlin + Compose | `node bin/emit-kotlin-tokens.mjs` | `kotlin/src/main/kotlin/com/verseva/design/Tokens.generated.kt` | `test/emit-kotlin-tokens.test.mjs` |

## 6. 5-Layer Tactile Haptics Parity

### Component & Interaction Layers

| Layer | Web (`@verseva/design`) | Apple SwiftUI (`VersevaDesign`) | React Native (`@verseva/design-native`) | Android Compose (`com.verseva:design`) |
|---|---|---|---|---|
| **1. Press & Haptics** | `--tactile-press-scale` (`0.972`), `--tactile-caustic`, `triggerHaptic()` (`navigator.vibrate` + opt-in Web Audio) | `VersevaTactile.standard.pressScale`, `VersevaHaptics.trigger()` (UIKit generators / `NSHapticFeedbackManager`) | `VERSEVA_TACTILE.crisp.pressScale`, `triggerNativeHaptic()` (`expo-haptics` -> `rn-haptic-feedback` -> `Vibration`) | `VersevaTactile.default.pressScale`, `rememberVersevaHaptics()` (`View.performHapticFeedback`) |
| **2. Async Action** | `ActionButton` (`.action-btn`), width lock, shimmer, `.tactile-check`, `--tactile-shake` (`4px`) | `VersevaActionButton` (`VersevaActionRunGate` double-tap guard, `ZStack` width lock, shake, VoiceOver) | `ActionButton` (width-locked async lifecycle, shake animation, accessible live announcements) | `VersevaActionButton` (double-tap guard, width lock, error shake, TalkBack semantics) |
| **3. Destructive Hold** | `HoldButton` (`.hold-btn`), `900ms`, 25/50/75% escalating ticks, `"Hold longer"` reset | `VersevaHoldButton`, `0.9s`, `VersevaHoldMilestones` 25/50/75% escalating ticks, `"Hold longer"` reset | `HoldButton`, `900ms`, 25/50/75% escalating ticks, `"Hold longer"` reset | `VersevaHoldButton`, `900ms`, 25/50/75% escalating ticks, `"Hold longer"` reset |
| **4. Surface & State** | `.lrow.is-pending` / `.is-confirmed` / `.is-rejected`, pure `react/*-state.ts` | `VersevaGlassWell`, `VersevaBentoTile`, `VersevaCommandPill` | `BentoTile`, `GlassWell`, `CommandPill`, `@verseva/design-native/state` | `VersevaBentoTile`, `VersevaGlassWell`, `VersevaCommandPill` |
| **5. Floating Feedback** | `FeedbackPill` (`.fpill`) + `useFeedbackPill()`, stacked `toast.promise()` | `VersevaFeedbackPill` + `VersevaFeedbackPillController` | `FeedbackPill` + `useFeedbackPill()` | `VersevaFeedbackPill` + `rememberVersevaFeedbackPill()` |
| **Intensity Axis** | `[data-tactile="subtle"\|"expressive"]` | `.versevaTheme(tactile: .subtle \| .standard \| .expressive)` | `<VersevaProvider tactile="subtle" \| "crisp" \| "expressive">` | `VersevaTheme(tactile = Subtle \| Default \| Expressive)` |
| **Reduced Motion** | `prefers-reduced-motion` + `[data-reduced-motion="true"]` (scales -> `1`, shake -> `0`, holds preserved) | `@Environment(\.accessibilityReduceMotion)` (scales -> `1`, shake -> `0`, haptics off, hold preserved) | `AccessibilityInfo.isReduceMotionEnabled` (scales -> `1`, shake -> `0`, haptics off, hold preserved) | `LocalVersevaReducedMotion` (scales -> `1`, shake -> `0`, haptics off, hold preserved) |

### Six Canonical Haptic Patterns

| Pattern | Web (`navigator.vibrate`) | Apple iOS (`UIKit`) / macOS (`AppKit`) | React Native (`expo-haptics`) | Android (`HapticFeedbackConstants`) |
|---|---|---|---|---|
| `tap` | `[8]` | `UIImpactFeedbackGenerator(.light)` / `.generic` | `impactAsync(Light/Medium/Heavy)` | `KEYBOARD_TAP` |
| `detent` | `[5]` | `UISelectionFeedbackGenerator` / `.alignment` | `selectionAsync()` | `CLOCK_TICK` |
| `tick` | `[4]` | `UIImpactFeedbackGenerator(.rigid/.medium)` / `.levelChange` | `selectionAsync()` | `CLOCK_TICK` |
| `success` | `[10, 40, 14]` | `UINotificationFeedbackGenerator(.success)` / `.generic` | `notificationAsync(Success)` | `CONFIRM` (API 30+) / `KEYBOARD_TAP` |
| `error` | `[18, 30, 18, 30, 24]` | `UINotificationFeedbackGenerator(.error)` / `.generic` | `notificationAsync(Error)` | `REJECT` (API 30+) / `LONG_PRESS` |
| `warning` | `[12, 35, 12]` | `UINotificationFeedbackGenerator(.warning)` / `.levelChange` | `notificationAsync(Warning)` | `LONG_PRESS` |
