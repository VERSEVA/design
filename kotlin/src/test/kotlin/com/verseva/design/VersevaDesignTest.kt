package com.verseva.design

import android.view.HapticFeedbackConstants
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.pow
import kotlin.math.roundToInt

class VersevaDesignTest {

  private fun Color.argbLong(): Long = toArgb().toLong() and 0xFFFFFFFFL

  private fun srgbLinear(channelByte: Int): Double {
    val c = channelByte / 255.0
    return if (c <= 0.04045) c / 12.92 else ((c + 0.055) / 1.055).pow(2.4)
  }

  private fun relativeLuminance(argb: Long): Double {
    val r = ((argb ushr 16) and 0xFFL).toInt()
    val g = ((argb ushr 8) and 0xFFL).toInt()
    val b = (argb and 0xFFL).toInt()
    return 0.2126 * srgbLinear(r) + 0.7152 * srgbLinear(g) + 0.0722 * srgbLinear(b)
  }

  private fun compositeOver(fg: Color, bg: Color): Color {
    val fa = fg.alpha.toDouble()
    val ba = bg.alpha.toDouble()
    val outA = fa + ba * (1.0 - fa)
    if (outA <= 0.0) return Color(0x00000000L)
    val r = ((fg.red * 255.0 * fa + bg.red * 255.0 * ba * (1.0 - fa)) / outA).roundToInt().coerceIn(0, 255)
    val g = ((fg.green * 255.0 * fa + bg.green * 255.0 * ba * (1.0 - fa)) / outA).roundToInt().coerceIn(0, 255)
    val b = ((fg.blue * 255.0 * fa + bg.blue * 255.0 * ba * (1.0 - fa)) / outA).roundToInt().coerceIn(0, 255)
    val a = (outA * 255.0).roundToInt().coerceIn(0, 255)
    val argb = (a.toLong() shl 24) or (r.toLong() shl 16) or (g.toLong() shl 8) or b.toLong()
    return Color(argb)
  }

  private fun contrastRatio(fg: Color, bg: Color): Double {
    val resolvedFg = if (fg.alpha < 1f) compositeOver(fg, bg) else fg
    val l1 = relativeLuminance(resolvedFg.argbLong())
    val l2 = relativeLuminance(bg.argbLong())
    val hi = maxOf(l1, l2)
    val lo = minOf(l1, l2)
    return (hi + 0.05) / (lo + 0.05)
  }

  @Test
  fun studioSnowAndDarkCarbonBackgroundsMatchSpec() {
    assertEquals(0xFFF6F7F8L, VersevaPalettes.signature.light.bg.argbLong())
    assertEquals(0xFF070809L, VersevaPalettes.signature.dark.bg.argbLong())
    assertEquals(0xFFECEEF0L, VersevaPalettes.signature.light.surfaceSunken.argbLong())
    assertEquals(0xFFD92B24L, VersevaPalettes.signature.dark.accent.argbLong())
    assertEquals(0xFFC42B21L, VersevaPalettes.signature.light.accent.argbLong())

    val snow = VersevaColor.from(VersevaPalettes.signature.light.bg)
    assertEquals(0xFFF6F7F8L, snow.argb)
    assertEquals(255, snow.alpha)
    assertEquals(246, snow.red)
    assertEquals(247, snow.green)
    assertEquals(248, snow.blue)
    assertEquals(VersevaPalettes.signature.light.bg, snow.color)
  }

  @Test
  fun allFiveBrandsMeetWcagAaContrastInDarkAndLight() {
    assertEquals(5, VersevaBrand.entries.size)
    assertEquals(5, VersevaPalettes.all.size)

    for (brand in VersevaBrand.entries) {
      for (darkTheme in listOf(true, false)) {
        val mode = if (darkTheme) "dark" else "light"
        val p = brand.palette(darkTheme)

        val bodyPairs = listOf(
          "text1/bg" to (p.text1 to p.bg),
          "text1/surface" to (p.text1 to p.surface),
          "text1/surface2" to (p.text1 to p.surface2),
          "text2/bg" to (p.text2 to p.bg),
          "text2/surface" to (p.text2 to p.surface),
          "text2/surface2" to (p.text2 to p.surface2),
          "text3/bg" to (p.text3 to p.bg),
          "text3/surface" to (p.text3 to p.surface),
          "text3/surface2" to (p.text3 to p.surface2),
          "accentInk/accent" to (p.accentInk to p.accent),
          "accentInk/accentHover" to (p.accentInk to p.accentHover),
          "dangerInk/dangerSolid" to (p.dangerInk to p.dangerSolid),
          "success/bg" to (p.success to p.bg),
          "success/surface" to (p.success to p.surface),
          "success/successBg+surface" to (p.success to compositeOver(p.successBg, p.surface)),
          "warn/bg" to (p.warn to p.bg),
          "warn/surface" to (p.warn to p.surface),
          "warn/warnBg+surface" to (p.warn to compositeOver(p.warnBg, p.surface)),
          "danger/bg" to (p.danger to p.bg),
          "danger/surface" to (p.danger to p.surface),
          "danger/dangerBg+surface" to (p.danger to compositeOver(p.dangerBg, p.surface)),
          "info/bg" to (p.info to p.bg),
          "info/surface" to (p.info to p.surface),
          "info/infoBg+surface" to (p.info to compositeOver(p.infoBg, p.surface)),
        )

        for ((name, pair) in bodyPairs) {
          val ratio = contrastRatio(pair.first, pair.second)
          assertTrue(
            "${brand.slug}/$mode $name contrast $ratio < 4.5",
            ratio >= 4.5,
          )
        }

        val uiPairs = listOf(
          "accent/bg" to (p.accent to p.bg),
          "accent/surface" to (p.accent to p.surface),
          "focus/bg" to (p.focus to p.bg),
          "focus/surface" to (p.focus to p.surface),
          "focus/surface2" to (p.focus to p.surface2),
          "dataAlt/bg" to (p.dataAlt to p.bg),
          "dataAlt/surface" to (p.dataAlt to p.surface),
        )

        for ((name, pair) in uiPairs) {
          val ratio = contrastRatio(pair.first, pair.second)
          assertTrue(
            "${brand.slug}/$mode $name contrast $ratio < 3.0",
            ratio >= 3.0,
          )
        }
      }
    }
  }

  @Test
  fun spacingScaleMatches4DpGrid() {
    assertEquals(4.dp, VersevaSpacing.s1)
    assertEquals(8.dp, VersevaSpacing.s2)
    assertEquals(12.dp, VersevaSpacing.s3)
    assertEquals(16.dp, VersevaSpacing.s4)
    assertEquals(24.dp, VersevaSpacing.s5)
    assertEquals(32.dp, VersevaSpacing.s6)
    assertEquals(48.dp, VersevaSpacing.s7)
    assertEquals(64.dp, VersevaSpacing.s8)
    assertEquals(96.dp, VersevaSpacing.s9)
    assertEquals(128.dp, VersevaSpacing.s10)
  }

  @Test
  fun radiusScaleIncludesBentoAndConcentricInner() {
    assertEquals(10.dp, VersevaRadius.rSm)
    assertEquals(14.dp, VersevaRadius.rMd)
    assertEquals(20.dp, VersevaRadius.rBento)
    assertEquals(12.dp, VersevaRadius.rInner)
    assertEquals(22.dp, VersevaRadius.rLg)
    assertEquals(14.dp, VersevaRadius.rBtn)
  }

  @Test
  fun tactileProfilesMatchSpatialGlassSpec() {
    assertEquals(0.972f, VersevaTactile.pressScale, 0.0001f)
    assertEquals(0.92f, VersevaTactile.iconScale, 0.0001f)
    assertEquals(4.dp, VersevaTactile.shakeDp)

    assertEquals(0.986f, VersevaTactile.subtle.pressScale, 0.0001f)
    assertEquals(0.96f, VersevaTactile.subtle.iconScale, 0.0001f)
    assertEquals(2.5.dp, VersevaTactile.subtle.shakeDp)

    assertEquals(0.955f, VersevaTactile.expressive.pressScale, 0.0001f)
    assertEquals(0.89f, VersevaTactile.expressive.iconScale, 0.0001f)
    assertEquals(5.5.dp, VersevaTactile.expressive.shakeDp)

    assertEquals(VersevaTactile.reduced, VersevaTactileIntensity.Expressive.profile(reducedMotion = true))
    assertEquals(1f, VersevaTactile.reduced.pressScale, 0.0001f)
    assertEquals(0.dp, VersevaTactile.reduced.shakeDp)
  }

  @Test
  fun concentricRadiusMathMatchesSpec() {
    /* Tight padding without border: 12 - 4 = 8 */
    assertEquals(8.dp, versevaConcentricRadiusDp(outer = 12.dp, border = 0.dp, padding = 4.dp, natural = 10.dp))
    /* Tight padding with 1dp border: 12 - 1 - 4 = 7 */
    assertEquals(7.dp, versevaConcentricRadiusDp(outer = 12.dp, border = 1.dp, padding = 4.dp, natural = 10.dp))
    /* Bento tile concentric pairing matches VersevaRadius.rInner (20 - 1 - 7 = 12, 20 - 0 - 8 = 12) */
    assertEquals(
      VersevaRadius.rInner,
      versevaConcentricRadiusDp(outer = VersevaRadius.rBento, border = 1.dp, padding = 7.dp, natural = VersevaRadius.rSm),
    )
    assertEquals(
      VersevaRadius.rInner,
      versevaConcentricRadiusDp(outer = VersevaRadius.rBento, border = 0.dp, padding = VersevaSpacing.s2, natural = VersevaRadius.rSm),
    )
    /* Compact card concentric pairing: 14 - 1 - 4 = 9 */
    assertEquals(
      9.dp,
      versevaConcentricRadiusDp(
        outer = VersevaRadius.rMd,
        border = 1.dp,
        padding = VersevaSpacing.s1,
        natural = VersevaRadius.rSm,
      ),
    )
    /* Floor at outer / 2 when gap hits half: 12 - 1 - 5 = 6 */
    assertEquals(6.dp, versevaConcentricRadiusDp(outer = 12.dp, border = 1.dp, padding = 5.dp, natural = 10.dp))
    /* Eases back to natural at padding == 2 * outer */
    assertEquals(10.dp, versevaConcentricRadiusDp(outer = 12.dp, border = 1.dp, padding = 24.dp, natural = 10.dp))
    /* Linear midpoint interpolation between start (6) and 2*outer (24) at padding = 15 */
    assertEquals(8.dp, versevaConcentricRadiusDp(outer = 12.dp, border = 0.dp, padding = 15.dp, natural = 10.dp))
  }

  @Test
  fun hapticPatternsAndAndroidMappingAreComplete() {
    assertEquals(6, VersevaHapticPattern.entries.size)
    assertEquals(HapticFeedbackConstants.KEYBOARD_TAP, resolveAndroidHapticConstant(VersevaHapticPattern.Tap, sdkInt = 30))
    assertEquals(HapticFeedbackConstants.CLOCK_TICK, resolveAndroidHapticConstant(VersevaHapticPattern.Detent, sdkInt = 30))
    assertEquals(HapticFeedbackConstants.CLOCK_TICK, resolveAndroidHapticConstant(VersevaHapticPattern.Tick, sdkInt = 30))
    assertEquals(HapticFeedbackConstants.CONFIRM, resolveAndroidHapticConstant(VersevaHapticPattern.Success, sdkInt = 30))
    assertEquals(HapticFeedbackConstants.REJECT, resolveAndroidHapticConstant(VersevaHapticPattern.Error, sdkInt = 30))
    assertEquals(HapticFeedbackConstants.LONG_PRESS, resolveAndroidHapticConstant(VersevaHapticPattern.Warning, sdkInt = 30))

    /* API 29 fallback when CONFIRM / REJECT are unavailable */
    assertEquals(HapticFeedbackConstants.KEYBOARD_TAP, resolveAndroidHapticConstant(VersevaHapticPattern.Success, sdkInt = 29))
    assertEquals(HapticFeedbackConstants.LONG_PRESS, resolveAndroidHapticConstant(VersevaHapticPattern.Error, sdkInt = 29))
  }

  @Test
  fun motionElevationAndReducedTransparencyStylesMatchSpec() {
    assertEquals(120, VersevaMotion.dur1)
    assertEquals(200, VersevaMotion.dur2)
    assertEquals(320, VersevaMotion.dur3)
    assertEquals(480, VersevaMotion.dur4)
    assertEquals(150, VersevaMotion.durExit)
    assertEquals(120, VersevaMotion.durFade)
    assertEquals(40, VersevaMotion.staggerStep)
    assertEquals(240, VersevaMotion.staggerMax)

    assertEquals(1.dp, VersevaElevation.e1)
    assertEquals(6.dp, VersevaElevation.e2)
    assertEquals(20.dp, VersevaElevation.e3)

    val reduced = resolveVersevaGlassStyle(
      tier = VersevaGlassTier.Z1,
      palette = VersevaPalettes.signature.light,
      darkTheme = false,
      reducedTransparency = true,
      sdkInt = 31,
    )
    assertEquals(1f, reduced.fill.alpha, 0.0001f)
    assertEquals(0f, reduced.specularTop.alpha, 0.0001f)
  }
}
