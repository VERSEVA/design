package com.verseva.design

import android.os.Build
import android.view.HapticFeedbackConstants
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalView

/**
 * Six canonical VERSEVA tactile haptic patterns matching web/iOS parity (Law 8).
 */
enum class VersevaHapticPattern {
  Tap,
  Detent,
  Tick,
  Success,
  Error,
  Warning,
}

/**
 * Tactile haptic dispatcher bound to the host Android [android.view.View].
 */
@Stable
interface VersevaHaptics {
  fun trigger(pattern: VersevaHapticPattern)
}

/**
 * Maps a [VersevaHapticPattern] to the corresponding Android [HapticFeedbackConstants] value
 * with API 30+ `CONFIRM` / `REJECT` support and clean API 26..29 fallbacks.
 */
fun resolveAndroidHapticConstant(
  pattern: VersevaHapticPattern,
  sdkInt: Int = Build.VERSION.SDK_INT,
): Int = when (pattern) {
  VersevaHapticPattern.Tap -> HapticFeedbackConstants.KEYBOARD_TAP
  VersevaHapticPattern.Detent -> HapticFeedbackConstants.CLOCK_TICK
  VersevaHapticPattern.Tick -> HapticFeedbackConstants.CLOCK_TICK
  VersevaHapticPattern.Success ->
    if (sdkInt >= Build.VERSION_CODES.R) {
      HapticFeedbackConstants.CONFIRM
    } else {
      HapticFeedbackConstants.KEYBOARD_TAP
    }

  VersevaHapticPattern.Error ->
    if (sdkInt >= Build.VERSION_CODES.R) {
      HapticFeedbackConstants.REJECT
    } else {
      HapticFeedbackConstants.LONG_PRESS
    }

  VersevaHapticPattern.Warning -> HapticFeedbackConstants.LONG_PRESS
}

/**
 * Remembers a [VersevaHaptics] instance backed by `View.performHapticFeedback`.
 * Automatically suppresses all haptics when [enabled] is false or [LocalVersevaReducedMotion] is true.
 */
@Composable
fun rememberVersevaHaptics(
  enabled: Boolean = true,
): VersevaHaptics {
  val view = LocalView.current
  val reducedMotion = LocalVersevaReducedMotion.current
  return remember(view, enabled, reducedMotion) {
    object : VersevaHaptics {
      override fun trigger(pattern: VersevaHapticPattern) {
        if (!enabled || reducedMotion) return
        val constant = resolveAndroidHapticConstant(pattern, Build.VERSION.SDK_INT)
        view.performHapticFeedback(constant)
      }
    }
  }
}
