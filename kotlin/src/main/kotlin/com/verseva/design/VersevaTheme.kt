package com.verseva.design

import android.provider.Settings
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Shipped VERSEVA Design brand presets.
 * Appearance (dark/light), brand accent, and tactile intensity are independent axes (Law 9).
 */
enum class VersevaBrand(
  val slug: String,
  val palettes: VersevaThemePalettes,
) {
  Signature("signature", VersevaPalettes.signature),
  Cobalt("cobalt", VersevaPalettes.cobalt),
  Forest("forest", VersevaPalettes.forest),
  Slate("slate", VersevaPalettes.slate),
  Violet("violet", VersevaPalettes.violet),
  ;

  fun palette(darkTheme: Boolean): VersevaPalette = palettes.resolve(darkTheme)
}

/**
 * Tactile feedback intensity axis matching `[data-tactile="subtle"|"expressive"]` (Law 8).
 */
enum class VersevaTactileIntensity {
  Subtle,
  Default,
  Expressive,
  ;

  fun profile(reducedMotion: Boolean = false): VersevaTactileProfile =
    resolveVersevaTactileProfile(this, reducedMotion)
}

/**
 * Pure tactile profile resolver. Collapses compression scales to 1f and shake to 0.dp when
 * reduced motion is active while preserving HoldButton safety duration.
 */
fun resolveVersevaTactileProfile(
  intensity: VersevaTactileIntensity,
  reducedMotion: Boolean,
): VersevaTactileProfile {
  if (reducedMotion) return VersevaTactile.reduced
  return when (intensity) {
    VersevaTactileIntensity.Subtle -> VersevaTactile.subtle
    VersevaTactileIntensity.Default -> VersevaTactile.default
    VersevaTactileIntensity.Expressive -> VersevaTactile.expressive
  }
}

val LocalVersevaPalette = staticCompositionLocalOf<VersevaPalette> {
  VersevaPalettes.signature.light
}

val LocalVersevaDarkTheme = staticCompositionLocalOf<Boolean> {
  false
}

val LocalVersevaTactile = staticCompositionLocalOf<VersevaTactileIntensity> {
  VersevaTactileIntensity.Default
}

val LocalVersevaReducedTransparency = staticCompositionLocalOf<Boolean> {
  false
}

val LocalVersevaReducedMotion = staticCompositionLocalOf<Boolean> {
  false
}

/**
 * Reads Android's system animator duration scale (`Settings.Global.ANIMATOR_DURATION_SCALE == 0f`)
 * to detect OS reduced-motion preferences safely.
 */
@Composable
fun rememberSystemReducedMotion(): Boolean {
  val context = LocalContext.current
  return remember(context) {
    try {
      Settings.Global.getFloat(
        context.contentResolver,
        Settings.Global.ANIMATOR_DURATION_SCALE,
        1f,
      ) == 0f
    } catch (_: Throwable) {
      false
    }
  }
}

/**
 * Root CompositionLocal provider for VERSEVA Spatial Glass tokens, mode, tactile intensity,
 * and assistive transparency/motion flags.
 */
@Composable
fun VersevaTheme(
  brand: VersevaBrand = VersevaBrand.Signature,
  darkTheme: Boolean = isSystemInDarkTheme(),
  tactile: VersevaTactileIntensity = VersevaTactileIntensity.Default,
  reducedTransparency: Boolean = false,
  reducedMotion: Boolean = rememberSystemReducedMotion(),
  content: @Composable () -> Unit,
) {
  val palette = remember(brand, darkTheme) { brand.palette(darkTheme) }
  CompositionLocalProvider(
    LocalVersevaPalette provides palette,
    LocalVersevaDarkTheme provides darkTheme,
    LocalVersevaTactile provides tactile,
    LocalVersevaReducedTransparency provides reducedTransparency,
    LocalVersevaReducedMotion provides reducedMotion,
    content = content,
  )
}

/**
 * Concentric nested corner calculator (Law 7):
 * - Tight padding: `inner = outer - border - padding` while `>= outer / 2`.
 * - Large padding: floors at `outer / 2`, then interpolates linearly back to `natural`
 *   as `padding` approaches `2 * outer`.
 */
fun versevaConcentricRadiusDp(
  outer: Dp,
  border: Dp = 1.dp,
  padding: Dp,
  natural: Dp = VersevaRadius.rSm,
): Dp {
  val outerVal = outer.value.coerceAtLeast(0f)
  val borderVal = border.value.coerceAtLeast(0f)
  val paddingVal = padding.value.coerceAtLeast(0f)
  val naturalVal = natural.value.coerceAtLeast(0f)

  if (outerVal == 0f) return naturalVal.dp

  val gap = borderVal + paddingVal
  val raw = outerVal - gap
  val half = outerVal / 2f

  val inner = if (raw >= half) {
    raw
  } else {
    val start = outerVal - half - borderVal
    val denom = (2f * outerVal) - start
    val t = if (denom <= 0f) {
      1f
    } else {
      ((paddingVal - start) / denom).coerceIn(0f, 1f)
    }
    half + t * (naturalVal - half)
  }
  return inner.coerceAtLeast(0f).dp
}
