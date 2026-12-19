import { NativePlatformPage } from './NativeStage';
import { NATIVE_SECTIONS, type PlatformShowcaseConfig } from './types';

export const KOTLIN_SECTIONS = NATIVE_SECTIONS;

export const KOTLIN_CONFIG: PlatformShowcaseConfig = {
  id: 'kotlin',
  path: '/kotlin',
  title: 'Kotlin Compose',
  packageName: 'com.verseva:design',
  runtimeFloor: 'Kotlin 2.0.21 · API 26+ · Compose BOM 2024.10',
  emitterCmd: 'node bin/emit-kotlin-tokens.mjs',
  testCmd: 'gradle -p kotlin testDebugUnitTest --no-daemon',
  langLabel: 'Kotlin',
  badges: [
    'Zero Material 3',
    '310 WCAG JUnit checks',
    'API 26+ Haptics',
    'maven-publish',
  ],
  viewports: [
    {
      id: 'android-phone',
      label: 'Galaxy S25 Ultra',
      osTag: 'Android 15',
      specLabel: '412 x 915 · 20:9',
      frame: 'phone',
      statusTime: '10:08',
    },
    {
      id: 'android-tablet',
      label: 'Galaxy Tab S10',
      osTag: 'Android 15',
      specLabel: '1280 x 800 · 16:10',
      frame: 'tablet',
      statusTime: '10:08',
    },
  ],
  materialModes: [
    {
      id: 'spatial',
      label: 'Spatial Surface',
      badge: 'API 31+',
      apiCall: 'VersevaBentoTile -> translucent fill + meniscus hairline',
      surfaceMode: 'glass',
    },
    {
      id: 'api26',
      label: 'API 26-30 Matte',
      badge: 'Foundation',
      apiCall: 'resolveVersevaGlassStyle -> layered alpha surface + 1.dp hairline',
      surfaceMode: 'soft-blur',
    },
    {
      id: 'reduced',
      label: 'Reduce Transparency',
      badge: 'Opaque solid',
      apiCall: 'LocalVersevaReducedTransparency -> VersevaPalette.surface',
      surfaceMode: 'solid',
    },
  ],
  tactileProfiles: [
    {
      id: 'subtle',
      label: 'Subtle',
      codeValue: 'VersevaTactileIntensity.Subtle',
      pressScale: 0.986,
      shakePx: 2.5,
    },
    {
      id: 'standard',
      label: 'Default',
      codeValue: 'VersevaTactileIntensity.Default',
      pressScale: 0.972,
      shakePx: 4,
    },
    {
      id: 'expressive',
      label: 'Expressive',
      codeValue: 'VersevaTactileIntensity.Expressive',
      pressScale: 0.955,
      shakePx: 5.5,
    },
  ],
  haptics: [
    {
      pattern: 'tap',
      label: 'Tap',
      api: 'HapticFeedbackConstants.KEYBOARD_TAP',
      fallback: 'API 26+: KEYBOARD_TAP via View.performHapticFeedback',
      webMs: [8],
    },
    {
      pattern: 'detent',
      label: 'Detent',
      api: 'HapticFeedbackConstants.CLOCK_TICK',
      fallback: 'API 26+: CLOCK_TICK via View.performHapticFeedback',
      webMs: [5],
    },
    {
      pattern: 'tick',
      label: 'Tick',
      api: 'HapticFeedbackConstants.CLOCK_TICK',
      fallback: 'API 26+: CLOCK_TICK at 25/50/75% hold milestones',
      webMs: [4],
    },
    {
      pattern: 'success',
      label: 'Success',
      api: 'HapticFeedbackConstants.CONFIRM (API 30+)',
      fallback: 'API 26-29: HapticFeedbackConstants.KEYBOARD_TAP',
      webMs: [10, 40, 14],
    },
    {
      pattern: 'error',
      label: 'Error',
      api: 'HapticFeedbackConstants.REJECT (API 30+)',
      fallback: 'API 26-29: HapticFeedbackConstants.LONG_PRESS',
      webMs: [18, 30, 18, 30, 24],
    },
    {
      pattern: 'warning',
      label: 'Warning',
      api: 'HapticFeedbackConstants.LONG_PRESS',
      fallback: 'API 26+: LONG_PRESS via View.performHapticFeedback',
      webMs: [12, 35, 12],
    },
  ],
  scenarios: [
    {
      id: 'workspace',
      label: 'Workspace',
      fileName: 'WorkspaceScreen.kt',
      code: `import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import com.verseva.design.*

@Composable
fun WorkspaceScreen() {
  VersevaTheme(
    brand = VersevaBrand.Signature,
    tactile = VersevaTactileIntensity.Default,
  ) {
    val palette = LocalVersevaPalette.current
    val pill = rememberVersevaFeedbackPill()
    var activeTrack by remember { mutableStateOf("production") }

    Box(
      modifier = Modifier
        .fillMaxSize()
        .background(palette.bg)
        .padding(VersevaSpacing.s4),
    ) {
      Column(verticalArrangement = Arrangement.spacedBy(VersevaSpacing.s3)) {
        Row(horizontalArrangement = Arrangement.spacedBy(VersevaSpacing.s2)) {
          VersevaCommandPill(
            active = activeTrack == "production",
            onClick = {
              activeTrack = "production"
              pill.success("Production track selected")
            },
          ) {
            BasicText("Production", style = TextStyle(color = palette.text1))
          }
          VersevaCommandPill(
            active = activeTrack == "beta",
            onClick = { activeTrack = "beta" },
          ) {
            BasicText("Open beta", style = TextStyle(color = palette.text2))
          }
        }

        VersevaBentoTile(tier = VersevaGlassTier.Z1) {
          Column(verticalArrangement = Arrangement.spacedBy(VersevaSpacing.s3)) {
            BasicText("Cold start 312ms · Frame p99 6.4ms", style = TextStyle(color = palette.text1))
            VersevaGlassWell(nested = true) {
              BasicText(
                text = "Production 3.4.0 (34008) · 25% staged rollout",
                style = TextStyle(color = palette.text2),
              )
            }
          }
        }
      }

      VersevaFeedbackPill(
        controller = pill,
        modifier = Modifier.align(Alignment.TopCenter),
      )
    }
  }
}`,
    },
    {
      id: 'security',
      label: 'Security',
      fileName: 'SecurityActionSheet.kt',
      code: `import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import com.verseva.design.*
import kotlinx.coroutines.delay

@Composable
fun SecurityActionSheet(
  onSaveKey: suspend () -> Unit,
  onRevokeKey: () -> Unit,
) {
  val palette = LocalVersevaPalette.current
  val pill = rememberVersevaFeedbackPill()

  Box(modifier = Modifier.fillMaxSize().padding(VersevaSpacing.s4)) {
    VersevaBentoTile(tier = VersevaGlassTier.Z2) {
      Column(verticalArrangement = Arrangement.spacedBy(VersevaSpacing.s3)) {
        BasicText("play-upload-key-02", style = TextStyle(color = palette.text1))
        VersevaGlassWell(nested = true) {
          BasicText("SHA-256 · Play App Signing upload key", style = TextStyle(color = palette.text2))
        }
        Row(horizontalArrangement = Arrangement.spacedBy(VersevaSpacing.s2)) {
          VersevaActionButton(
            label = "Save signing key",
            pendingLabel = "Validating keystore...",
            successLabel = "Signing key saved",
            errorLabel = "Keystore mismatch · Retry",
            onAction = {
              pill.pending("Validating keystore...")
              delay(500)
              onSaveKey()
              pill.success("Signing key saved")
            },
          )
          VersevaHoldButton(
            label = "Hold to revoke key",
            durationMs = 900L,
            confirmedLabel = "Key revoked",
            onConfirm = {
              onRevokeKey()
              pill.success("Key revoked")
            },
          )
        }
      }
    }

    VersevaFeedbackPill(
      controller = pill,
      modifier = Modifier.align(Alignment.TopCenter),
    )
  }
}`,
    },
    {
      id: 'optics',
      label: 'Optics',
      fileName: 'OpticsStack.kt',
      code: `import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.dp
import com.verseva.design.*

@Composable
fun OpticsStack(reducedTransparency: Boolean) {
  VersevaTheme(
    brand = VersevaBrand.Signature,
    reducedTransparency = reducedTransparency,
  ) {
    val palette = LocalVersevaPalette.current
    val darkTheme = LocalVersevaDarkTheme.current
    val innerRadius = versevaConcentricRadiusDp(
      outer = VersevaRadius.rBento,
      border = 1.dp,
      padding = 7.dp,
      natural = VersevaRadius.rSm,
    )
    val z2Style = resolveVersevaGlassStyle(
      tier = VersevaGlassTier.Z2,
      palette = palette,
      darkTheme = darkTheme,
      reducedTransparency = LocalVersevaReducedTransparency.current,
    )

    VersevaBentoTile(
      tier = VersevaGlassTier.Z1,
      cornerRadius = VersevaRadius.rBento,
      contentPadding = PaddingValues(7.dp),
    ) {
      VersevaGlassWell(
        nested = true,
        cornerRadius = innerRadius,
      ) {
        BasicText(
          text = "rBento 20.dp -> rInner \${innerRadius.value.toInt()}.dp · Z2 elev \${z2Style.elevation}",
          style = TextStyle(color = palette.text2),
        )
      }
    }
  }
}`,
    },
  ],
  surfaces: [
    {
      id: 'bento',
      name: 'Bento Tile',
      symbol: 'VersevaBentoTile',
      tier: 'Z1 · rBento 20.dp',
      code: `VersevaBentoTile(
  tier = VersevaGlassTier.Z1,
  cornerRadius = VersevaRadius.rBento,
  onClick = { onSelectTrack() },
) {
  BasicText("Release telemetry", style = TextStyle(color = palette.text1))
}`,
    },
    {
      id: 'well',
      name: 'Glass Well',
      symbol: 'VersevaGlassWell',
      tier: 'Recessed · rInner 12.dp',
      code: `VersevaGlassWell(
  nested = true,
  cornerRadius = VersevaRadius.rInner,
) {
  BasicText("Dense form or release audit rows", style = TextStyle(color = palette.text2))
}`,
    },
    {
      id: 'pill',
      name: 'Command Pill',
      symbol: 'VersevaCommandPill',
      tier: 'Pill · CircleShape 48.dp',
      code: `VersevaCommandPill(
  active = isSelected,
  onClick = { onToggleFilter() },
) {
  BasicText("API 31+", style = TextStyle(color = palette.text1))
}`,
    },
    {
      id: 'concentric',
      name: 'Concentric Radius',
      symbol: 'versevaConcentricRadiusDp',
      tier: 'Law 7 · outer - border - pad',
      code: `val inner = versevaConcentricRadiusDp(
  outer = VersevaRadius.rBento, // 20.dp
  border = 1.dp,
  padding = 7.dp,
  natural = VersevaRadius.rSm,  // returns 12.dp (rInner)
)`,
    },
  ],
  tactileLayers: [
    {
      layer: 1,
      id: 'press-haptics',
      name: 'Press & Haptics',
      symbol: 'rememberVersevaHaptics()',
      meta: '0.972f pressScale · View.performHapticFeedback',
      code: `val haptics = rememberVersevaHaptics()
val profile = LocalVersevaTactile.current.profile(LocalVersevaReducedMotion.current)
haptics.trigger(VersevaHapticPattern.Tap) // scale -> profile.pressScale`,
    },
    {
      layer: 2,
      id: 'async-action',
      name: 'Async Action',
      symbol: 'VersevaActionButton',
      meta: 'Width-locked · double-tap guard · 4.dp error shake',
      code: `VersevaActionButton(
  label = "Save signing key",
  pendingLabel = "Validating keystore...",
  successLabel = "Signing key saved",
  onAction = { uploadKeystore() },
)`,
    },
    {
      layer: 3,
      id: 'destructive-hold',
      name: 'Destructive Hold',
      symbol: 'VersevaHoldButton',
      meta: '900ms · 25/50/75% ticks · TalkBack onLongClick',
      code: `VersevaHoldButton(
  label = "Hold to revoke key",
  durationMs = 900L,
  shortHoldLabel = "Hold longer",
  onConfirm = { revokeUploadKey() },
)`,
    },
    {
      layer: 4,
      id: 'surface-state',
      name: 'Surface & State',
      symbol: 'VersevaBentoTile · VersevaGlassWell',
      meta: 'Zero Material 3 · LocalVersevaReducedTransparency',
      code: `VersevaBentoTile(tier = VersevaGlassTier.Z1) {
  VersevaGlassWell(nested = true) {
    BasicText("Opaque solid fallback when reduced transparency is active")
  }
}`,
    },
    {
      layer: 5,
      id: 'floating-feedback',
      name: 'Floating Feedback',
      symbol: 'VersevaFeedbackPill',
      meta: 'Z2 pill · 1800ms auto-hide · Assertive error liveRegion',
      code: `val pill = rememberVersevaFeedbackPill(autoHideMs = 1800L)
pill.success("Signing key saved")
VersevaFeedbackPill(controller = pill)`,
    },
  ],
  tokens: [
    {
      role: 'Canvas (Z0)',
      symbol: 'palette.bg',
      dark: '#070809',
      light: '#F6F7F8',
      cssVar: '--bg',
    },
    {
      role: 'Surface (Z1)',
      symbol: 'palette.surface',
      dark: '#111214',
      light: '#FFFFFF',
      cssVar: '--surface',
    },
    {
      role: 'Surface 2 (Z2)',
      symbol: 'palette.surface2',
      dark: '#17181B',
      light: '#F0F1F3',
      cssVar: '--surface-2',
    },
    {
      role: 'Primary ink',
      symbol: 'palette.text1',
      dark: '#F4F5F7',
      light: '#0C0D0F',
      cssVar: '--text-1',
    },
    {
      role: 'Secondary ink',
      symbol: 'palette.text2',
      dark: '#C6C7CA',
      light: '#434548',
      cssVar: '--text-2',
    },
    {
      role: 'Brand accent',
      symbol: 'palette.accent',
      dark: '#D92B24',
      light: '#C42B21',
      cssVar: '--accent',
    },
    {
      role: 'Danger ink',
      symbol: 'palette.danger',
      dark: '#F2ABA0',
      light: '#9B1C42',
      cssVar: '--danger',
    },
    {
      role: 'Success ink',
      symbol: 'palette.success',
      dark: '#8FCEA8',
      light: '#2C6E4B',
      cssVar: '--success',
    },
    {
      role: 'Bento radius',
      symbol: 'VersevaRadius.rBento',
      dark: '20.dp',
      light: '20.dp',
    },
    {
      role: 'Concentric inner',
      symbol: 'VersevaRadius.rInner',
      dark: '12.dp',
      light: '12.dp',
    },
    {
      role: 'Base spacing',
      symbol: 'VersevaSpacing.s4',
      dark: '16.dp',
      light: '16.dp',
    },
    {
      role: 'Press scale',
      symbol: 'VersevaTactile.default.pressScale',
      dark: '0.972f',
      light: '0.972f',
    },
  ],
  d12Boundary: [
    {
      label: '5 Themes x 2 Modes',
      value: 'signature, cobalt, forest, slate, violet in Dark & Studio Snow',
      state: 'emitted',
    },
    {
      label: 'Zero Material 3 Deps',
      value: 'compose.ui + foundation + animation + runtime only',
      state: 'emitted',
    },
    {
      label: '310 WCAG Contrast JUnit',
      value: '24 body (>=4.5:1) + 7 UI (>=3:1) pairs across 10 palettes',
      state: 'emitted',
    },
    {
      label: 'Compose CircleShape',
      value: 'Native capsule geometry instead of CSS --r-pill',
      state: 'platform',
    },
    {
      label: 'API 26+ View Haptics',
      value: 'CONFIRM/REJECT on API 30+, KEYBOARD_TAP/LONG_PRESS fallback',
      state: 'platform',
    },
    {
      label: 'LocalVersevaReducedMotion',
      value: 'ANIMATOR_DURATION_SCALE -> scale 1f, shake 0.dp, hold preserved',
      state: 'platform',
    },
  ],
  packageTableTitle: 'Gradle library modules (com.verseva:design)',
  packageRows: [
    {
      entry: 'Tokens.generated.kt',
      contents: 'VersevaPalettes (5 brands x 2), VersevaSpacing, VersevaRadius, VersevaMotion, VersevaTactile, VersevaElevation',
      meta: 'Emitted · ARGB Long',
    },
    {
      entry: 'VersevaTheme.kt',
      contents: 'VersevaTheme, VersevaBrand, VersevaTactileIntensity, LocalVerseva* locals, versevaConcentricRadiusDp',
      meta: 'CompositionLocal root',
    },
    {
      entry: 'VersevaGlass.kt',
      contents: 'VersevaBentoTile, VersevaGlassWell, VersevaCommandPill, resolveVersevaGlassStyle, VersevaGlassTier',
      meta: 'API 31+ / 26-30 / Solid',
    },
    {
      entry: 'VersevaHaptics.kt',
      contents: 'VersevaHapticPattern (6), rememberVersevaHaptics, resolveAndroidHapticConstant',
      meta: 'View.performHapticFeedback',
    },
    {
      entry: 'ActionButton / HoldButton / FeedbackPill',
      contents: 'VersevaActionButton, VersevaHoldButton (900ms), VersevaFeedbackPill + rememberVersevaFeedbackPill',
      meta: '48.dp targets · TalkBack',
    },
    {
      entry: 'VersevaDesignTest.kt',
      contents: '310 WCAG AA/UI contrast checks, 4.dp grid, concentric radius, haptic fallbacks, reduced transparency',
      meta: 'JUnit 4 · JDK 17',
    },
  ],
  installSteps: [
    {
      title: 'Add Gradle dependency',
      cmd: `// app/build.gradle.kts (Compose BOM 2024.10.01 · minSdk 26 · compileSdk 35)
dependencies {
  implementation("com.verseva:design:3.4.0")
}

// Or consume locally as a composite build in settings.gradle.kts
includeBuild("../design/kotlin")`,
    },
    {
      title: 'Wrap in VersevaTheme',
      cmd: `@Composable
fun AppRoot() {
  VersevaTheme(
    brand = VersevaBrand.Signature,
    tactile = VersevaTactileIntensity.Default,
  ) {
    WorkspaceScreen()
  }
}`,
    },
    {
      title: 'Run unit & WCAG suite',
      cmd: `node bin/emit-kotlin-tokens.mjs --check
gradle -p kotlin testDebugUnitTest --no-daemon`,
    },
  ],
  heroMetric: {
    label: 'Frame stability',
    value: '120 Hz',
    delta: '6.4ms p99',
    caption: 'Zero Material 3',
    points: [91, 93, 92, 95, 96, 94, 97, 98, 97, 99, 98, 100],
  },
  workspaceKpis: [
    { label: 'Cold start', value: '312ms', delta: '-18ms' },
    { label: 'Frame p99', value: '6.4ms', delta: '120Hz budget' },
  ],
  workspaceRows: [
    {
      id: 'prod-rollout',
      title: 'Production · 3.4.0',
      meta: 'Play Console · 25%',
      status: 'active',
      metric: '99.94%',
    },
    {
      id: 'open-beta',
      title: 'Open beta · 3.4',
      meta: 'S25 Ultra · 120Hz',
      status: 'review',
      metric: '6.4ms',
    },
    {
      id: 'internal-track',
      title: 'Internal · baseline',
      meta: 'R8 full · zero M3',
      status: 'active',
      metric: '312ms',
    },
  ],
  securityTarget: {
    actionLabel: 'Save signing key',
    actionDone: 'Signing key saved',
    actionPending: 'Validating keystore...',
    actionError: 'Keystore mismatch · Retry',
    holdLabel: 'Hold to revoke key',
    holdDone: 'Key revoked',
    keyName: 'play-upload-key-02',
    keyMask: 'SHA-256 · 4F:91:••:••:C8:0A',
  },
};

export function KotlinPage() {
  return <NativePlatformPage config={KOTLIN_CONFIG} />;
}
