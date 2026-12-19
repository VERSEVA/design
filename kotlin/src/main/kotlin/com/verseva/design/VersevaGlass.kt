package com.verseva.design

import android.os.Build
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.spring
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * Spatial Glass Z-plane tier for Android Compose surfaces (D12 Native Platform Boundary).
 */
enum class VersevaGlassTier {
  /** Bento and metric platter surface. */
  Z1,

  /** Elevated floating chrome, sheets, and acknowledgement pills. */
  Z2,

  /** Compact capsule controls. */
  Pill,
}

/**
 * Resolved achromatic surface tokens for a Spatial Glass tier, derived strictly from
 * [VersevaPalette] and [VersevaElevation] with zero hardcoded color literals.
 */
@Immutable
data class VersevaGlassStyle(
  val fill: Color,
  val border: Color,
  val borderWidth: Dp,
  val specularTop: Color,
  val elevation: Dp,
  val shadowColor: Color,
)

/**
 * Pure resolver mapping a [VersevaGlassTier] to achromatic surface tokens, respecting
 * reduced-transparency solid fallbacks and subtle API 31+ optical separation.
 */
fun resolveVersevaGlassStyle(
  tier: VersevaGlassTier,
  palette: VersevaPalette,
  darkTheme: Boolean,
  reducedTransparency: Boolean,
  sdkInt: Int = Build.VERSION.SDK_INT,
): VersevaGlassStyle {
  val api31Plus = sdkInt >= Build.VERSION_CODES.S
  val shadowSpec = when (tier) {
    VersevaGlassTier.Z1 -> VersevaElevation.e1Shadow
    VersevaGlassTier.Z2 -> VersevaElevation.e2Shadow
    VersevaGlassTier.Pill -> VersevaElevation.e1Shadow
  }
  val shadowColor = if (darkTheme) shadowSpec.darkColor else shadowSpec.lightColor

  if (reducedTransparency) {
    val solidFill = when (tier) {
      VersevaGlassTier.Z1 -> palette.surface
      VersevaGlassTier.Z2 -> if (darkTheme) palette.surface2 else palette.surface
      VersevaGlassTier.Pill -> if (darkTheme) palette.surface2 else palette.surface
    }
    val solidElevation = when (tier) {
      VersevaGlassTier.Z1 -> VersevaElevation.e1
      VersevaGlassTier.Z2 -> VersevaElevation.e2
      VersevaGlassTier.Pill -> VersevaElevation.e1
    }
    return VersevaGlassStyle(
      fill = solidFill,
      border = palette.hairlineStrong,
      borderWidth = 1.dp,
      specularTop = palette.highlight,
      elevation = solidElevation,
      shadowColor = shadowColor,
    )
  }

  val borderWidth = if (api31Plus) 0.75.dp else 1.dp
  return when (tier) {
    VersevaGlassTier.Z1 -> VersevaGlassStyle(
      fill = if (darkTheme) palette.surface2.copy(alpha = 0.86f) else palette.surface.copy(alpha = 0.88f),
      border = if (darkTheme) palette.hairlineStrong else palette.hairline,
      borderWidth = borderWidth,
      specularTop = if (darkTheme) palette.text1.copy(alpha = 0.14f) else palette.surface.copy(alpha = 0.94f),
      elevation = if (api31Plus) 2.dp else VersevaElevation.e1,
      shadowColor = shadowColor,
    )

    VersevaGlassTier.Z2 -> VersevaGlassStyle(
      fill = if (darkTheme) palette.surface3.copy(alpha = 0.90f) else palette.surface.copy(alpha = 0.94f),
      border = palette.hairlineStrong,
      borderWidth = borderWidth,
      specularTop = if (darkTheme) palette.text1.copy(alpha = 0.20f) else palette.surface,
      elevation = if (api31Plus) 8.dp else VersevaElevation.e2,
      shadowColor = shadowColor,
    )

    VersevaGlassTier.Pill -> VersevaGlassStyle(
      fill = if (darkTheme) palette.surface3.copy(alpha = 0.88f) else palette.surface.copy(alpha = 0.92f),
      border = palette.hairlineStrong,
      borderWidth = borderWidth,
      specularTop = if (darkTheme) palette.text1.copy(alpha = 0.18f) else palette.surface,
      elevation = if (api31Plus) 4.dp else VersevaElevation.e1,
      shadowColor = shadowColor,
    )
  }
}

internal fun Modifier.versevaGlassSurface(
  style: VersevaGlassStyle,
  shape: Shape,
  cornerInset: Dp,
  borderColorOverride: Color? = null,
): Modifier {
  val activeBorder = borderColorOverride ?: style.border
  return this
    .shadow(
      elevation = style.elevation,
      shape = shape,
      clip = false,
      ambientColor = style.shadowColor,
      spotColor = style.shadowColor,
    )
    .clip(shape)
    .background(style.fill, shape)
    .border(BorderStroke(style.borderWidth, activeBorder), shape)
    .drawWithContent {
      drawContent()
      if (style.specularTop.alpha > 0f && size.width > 0f) {
        val insetPx = cornerInset.toPx().coerceIn(0f, size.width / 3f)
        val strokePx = 1.dp.toPx()
        val y = strokePx * 0.5f
        drawLine(
          color = style.specularTop,
          start = Offset(insetPx, y),
          end = Offset(size.width - insetPx, y),
          strokeWidth = strokePx,
        )
      }
    }
}

/**
 * Z1 Bento platter surface using [VersevaRadius.rBento] (`20.dp`) with overhead meniscus rim,
 * reduced-transparency solid fallback, and optional tactile press compression when interactive.
 */
@Composable
fun VersevaBentoTile(
  modifier: Modifier = Modifier,
  tier: VersevaGlassTier = VersevaGlassTier.Z1,
  cornerRadius: Dp = VersevaRadius.rBento,
  contentPadding: PaddingValues = PaddingValues(VersevaSpacing.s5),
  onClick: (() -> Unit)? = null,
  enabled: Boolean = true,
  content: @Composable BoxScope.() -> Unit,
) {
  val palette = LocalVersevaPalette.current
  val darkTheme = LocalVersevaDarkTheme.current
  val reducedTransparency = LocalVersevaReducedTransparency.current
  val reducedMotion = LocalVersevaReducedMotion.current
  val tactileProfile = resolveVersevaTactileProfile(LocalVersevaTactile.current, reducedMotion)
  val haptics = rememberVersevaHaptics(enabled = onClick != null)

  val style = remember(tier, palette, darkTheme, reducedTransparency) {
    resolveVersevaGlassStyle(tier, palette, darkTheme, reducedTransparency)
  }
  val shape = remember(cornerRadius) { RoundedCornerShape(cornerRadius) }

  val interactionSource = remember { MutableInteractionSource() }
  val pressed by interactionSource.collectIsPressedAsState()
  val scale by animateFloatAsState(
    targetValue = if (onClick != null && pressed && enabled) tactileProfile.pressScale else 1f,
    animationSpec = if (reducedMotion) {
      snap()
    } else {
      spring(dampingRatio = Spring.DampingRatioNoBouncy, stiffness = Spring.StiffnessMedium)
    },
    label = "versevaBentoTileScale",
  )

  val interactiveModifier = if (onClick != null) {
    Modifier
      .defaultMinSize(minWidth = 48.dp, minHeight = 48.dp)
      .graphicsLayer {
        scaleX = scale
        scaleY = scale
      }
      .versevaGlassSurface(style = style, shape = shape, cornerInset = cornerRadius)
      .clickable(
        interactionSource = interactionSource,
        indication = null,
        enabled = enabled,
        role = Role.Button,
        onClick = {
          haptics.trigger(VersevaHapticPattern.Tap)
          onClick()
        },
      )
  } else {
    Modifier.versevaGlassSurface(style = style, shape = shape, cornerInset = cornerRadius)
  }

  Box(
    modifier = modifier
      .then(interactiveModifier)
      .padding(contentPadding),
    content = content,
  )
}

/**
 * Calm optical well for long-form prose, dense data tables, and multi-field forms (Law 1).
 * - `nested = false` (top-level on Z0): luminous matte quartz in Light (brighter than Studio Snow)
 *   and calm sunken obsidian in Dark.
 * - `nested = true` (inside a Z1/Z2 platter): subtle recessed tint in Light and sunken well in Dark.
 * Honors [LocalVersevaReducedTransparency] with solid `surface` / `surface2` fallbacks.
 */
@Composable
fun VersevaGlassWell(
  modifier: Modifier = Modifier,
  nested: Boolean = false,
  cornerRadius: Dp = if (nested) VersevaRadius.rInner else VersevaRadius.rMd,
  contentPadding: PaddingValues = PaddingValues(VersevaSpacing.s4),
  content: @Composable BoxScope.() -> Unit,
) {
  val palette = LocalVersevaPalette.current
  val darkTheme = LocalVersevaDarkTheme.current
  val reducedTransparency = LocalVersevaReducedTransparency.current

  val fillColor = when {
    reducedTransparency && nested -> palette.surface2
    reducedTransparency -> palette.surface
    darkTheme -> palette.surfaceSunken.copy(alpha = 0.84f)
    nested -> palette.text1.copy(alpha = 0.055f)
    else -> palette.surface.copy(alpha = 0.88f)
  }
  val borderColor = if (reducedTransparency) palette.hairlineStrong else palette.hairline
  val shape = remember(cornerRadius) { RoundedCornerShape(cornerRadius) }

  Box(
    modifier = modifier
      .clip(shape)
      .background(fillColor, shape)
      .border(BorderStroke(1.dp, borderColor), shape)
      .padding(contentPadding),
    content = content,
  )
}

/**
 * Tier 3 Clear Crystal capsule control (`CircleShape`) with 48.dp touch target floor,
 * neutral/selection token state, and tactile press compression.
 */
@Composable
fun VersevaCommandPill(
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  active: Boolean = false,
  enabled: Boolean = true,
  contentPadding: PaddingValues = PaddingValues(
    horizontal = VersevaSpacing.s4,
    vertical = VersevaSpacing.s2,
  ),
  content: @Composable RowScope.() -> Unit,
) {
  val palette = LocalVersevaPalette.current
  val darkTheme = LocalVersevaDarkTheme.current
  val reducedTransparency = LocalVersevaReducedTransparency.current
  val reducedMotion = LocalVersevaReducedMotion.current
  val tactileProfile = resolveVersevaTactileProfile(LocalVersevaTactile.current, reducedMotion)
  val haptics = rememberVersevaHaptics(enabled = enabled)

  val baseStyle = remember(palette, darkTheme, reducedTransparency) {
    resolveVersevaGlassStyle(VersevaGlassTier.Pill, palette, darkTheme, reducedTransparency)
  }
  val resolvedStyle = if (active) {
    baseStyle.copy(
      fill = if (reducedTransparency) palette.surface2 else palette.selectedBg,
      border = palette.hairlineStrong,
    )
  } else {
    baseStyle
  }

  val interactionSource = remember { MutableInteractionSource() }
  val pressed by interactionSource.collectIsPressedAsState()
  val scale by animateFloatAsState(
    targetValue = if (pressed && enabled) tactileProfile.pressScale else 1f,
    animationSpec = if (reducedMotion) {
      snap()
    } else {
      spring(dampingRatio = Spring.DampingRatioNoBouncy, stiffness = Spring.StiffnessMedium)
    },
    label = "versevaCommandPillScale",
  )

  Row(
    modifier = modifier
      .defaultMinSize(minWidth = 48.dp, minHeight = 48.dp)
      .graphicsLayer {
        scaleX = scale
        scaleY = scale
      }
      .versevaGlassSurface(
        style = resolvedStyle,
        shape = CircleShape,
        cornerInset = VersevaRadius.rMd,
      )
      .semantics {
        selected = active
      }
      .clickable(
        interactionSource = interactionSource,
        indication = null,
        enabled = enabled,
        role = Role.Button,
        onClick = {
          haptics.trigger(VersevaHapticPattern.Tap)
          onClick()
        },
      )
      .padding(contentPadding),
    verticalAlignment = Alignment.CenterVertically,
    horizontalArrangement = Arrangement.spacedBy(VersevaSpacing.s2),
    content = content,
  )
}
