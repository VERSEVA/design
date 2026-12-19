package com.verseva.design

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.onLongClick
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

private val HOLD_MILESTONES = intArrayOf(25, 50, 75)
private const val SHORT_HOLD_RESET_MS = 1500L

/**
 * Interaction phase for [VersevaHoldButton].
 */
enum class VersevaHoldStatus {
  Idle,
  Holding,
  ShortHold,
  Confirmed,
}

/**
 * Press-and-hold destructive safety control (Law 8):
 * - Default `900L` ms hold duration via `pointerInput` (`awaitEachGesture`)
 * - Smooth progressive fill + `2.dp` bottom solid rail so destructive foreground text holds
 *   WCAG AA >= 4.5:1 contrast across the entire hold before morphing to solid `dangerSolid` on commit
 * - Escalating `Tick` haptics at 25%, 50%, 75% and `Success` commit at 100%
 * - Early release resets smoothly with polite `"Hold longer"` prompt
 * - Aborts cleanly if `enabled` becomes `false` mid-hold
 * - `48.dp` min touch target and TalkBack `onLongClick` accessibility support
 */
@Composable
fun VersevaHoldButton(
  label: String,
  onConfirm: () -> Unit,
  modifier: Modifier = Modifier,
  durationMs: Long = 900L,
  variant: VersevaButtonVariant = VersevaButtonVariant.Destructive,
  holdingLabel: String? = null,
  shortHoldLabel: String = "Hold longer",
  confirmedLabel: String = "Confirmed",
  haptic: Boolean = true,
  enabled: Boolean = true,
  contentPadding: PaddingValues = PaddingValues(
    horizontal = VersevaSpacing.s4,
    vertical = VersevaSpacing.s3,
  ),
) {
  val palette = LocalVersevaPalette.current
  val reducedMotion = LocalVersevaReducedMotion.current
  val tactileProfile = resolveVersevaTactileProfile(LocalVersevaTactile.current, reducedMotion)
  val haptics = rememberVersevaHaptics(enabled = haptic)
  val scope = rememberCoroutineScope()

  val currentOnConfirm by rememberUpdatedState(onConfirm)
  val currentEnabled by rememberUpdatedState(enabled)
  val currentDurationMs by rememberUpdatedState(durationMs.coerceAtLeast(50L))
  val currentHaptic by rememberUpdatedState(haptic)

  var status by remember { mutableStateOf(VersevaHoldStatus.Idle) }
  val progress = remember { Animatable(0f) }
  var holdJob by remember { mutableStateOf<Job?>(null) }
  var shortResetJob by remember { mutableStateOf<Job?>(null) }

  DisposableEffect(Unit) {
    onDispose {
      holdJob?.cancel()
      shortResetJob?.cancel()
    }
  }

  /* Abort immediately if disabled flips mid-hold. */
  LaunchedEffect(enabled) {
    if (!enabled && status == VersevaHoldStatus.Holding) {
      holdJob?.cancel()
      holdJob = null
      shortResetJob?.cancel()
      shortResetJob = null
      status = VersevaHoldStatus.Idle
      progress.snapTo(0f)
    }
  }

  val pressScale by animateFloatAsState(
    targetValue = if (status == VersevaHoldStatus.Holding && enabled) {
      tactileProfile.pressScale
    } else {
      1f
    },
    animationSpec = if (reducedMotion) {
      snap()
    } else {
      spring(dampingRatio = Spring.DampingRatioNoBouncy, stiffness = Spring.StiffnessMedium)
    },
    label = "versevaHoldPressScale",
  )

  val isConfirmed = status == VersevaHoldStatus.Confirmed
  val isHolding = status == VersevaHoldStatus.Holding

  val backgroundColor = when (variant) {
    VersevaButtonVariant.Destructive -> when {
      !enabled -> palette.disabledBg
      isConfirmed -> palette.dangerSolid
      else -> palette.surface
    }
    VersevaButtonVariant.Primary -> if (!enabled) palette.disabledBg else palette.accent
    VersevaButtonVariant.Secondary -> if (!enabled) palette.disabledBg else palette.surface
    VersevaButtonVariant.Ghost -> if (!enabled) palette.disabledBg else palette.highlight
  }

  val contentColor = when (variant) {
    VersevaButtonVariant.Destructive -> when {
      !enabled -> palette.disabledInk
      isConfirmed -> palette.dangerInk
      else -> palette.danger
    }
    VersevaButtonVariant.Primary -> if (!enabled) palette.disabledInk else palette.accentInk
    VersevaButtonVariant.Secondary -> if (!enabled) palette.disabledInk else palette.text1
    VersevaButtonVariant.Ghost -> if (!enabled) palette.disabledInk else palette.text1
  }

  val borderColor = when (variant) {
    VersevaButtonVariant.Destructive -> when {
      !enabled -> palette.disabledBorder
      isConfirmed -> palette.dangerSolid
      isHolding -> palette.danger
      else -> palette.dangerBorder
    }
    VersevaButtonVariant.Primary -> if (!enabled) palette.disabledBorder else palette.accent
    VersevaButtonVariant.Secondary -> if (!enabled) palette.disabledBorder else palette.secBorder
    VersevaButtonVariant.Ghost -> if (!enabled) palette.disabledBorder else palette.hairlineStrong
  }

  val progressFillColor = when (variant) {
    VersevaButtonVariant.Destructive -> palette.dangerSolid.copy(alpha = 0.14f)
    VersevaButtonVariant.Primary -> palette.accentInk.copy(alpha = 0.18f)
    VersevaButtonVariant.Secondary,
    VersevaButtonVariant.Ghost,
    -> palette.text1.copy(alpha = 0.10f)
  }

  val progressRailColor = when (variant) {
    VersevaButtonVariant.Destructive -> palette.dangerSolid
    VersevaButtonVariant.Primary -> palette.accentInk
    VersevaButtonVariant.Secondary,
    VersevaButtonVariant.Ghost,
    -> palette.text1
  }

  val visibleLabel = when (status) {
    VersevaHoldStatus.Confirmed -> confirmedLabel
    VersevaHoldStatus.Holding -> holdingLabel ?: label
    VersevaHoldStatus.ShortHold -> shortHoldLabel
    VersevaHoldStatus.Idle -> label
  }

  val announcement = when (status) {
    VersevaHoldStatus.Confirmed -> confirmedLabel
    VersevaHoldStatus.ShortHold -> shortHoldLabel
    VersevaHoldStatus.Holding -> holdingLabel ?: "Holding"
    VersevaHoldStatus.Idle -> ""
  }

  val shape = remember { RoundedCornerShape(VersevaRadius.rBtn) }
  val textStyle = remember(contentColor) {
    TextStyle(
      color = contentColor,
      fontSize = 14.sp,
      fontWeight = FontWeight.SemiBold,
    )
  }

  Box(
    modifier = modifier
      .defaultMinSize(minWidth = 48.dp, minHeight = 48.dp)
      .graphicsLayer {
        scaleX = pressScale
        scaleY = pressScale
      }
      .clip(shape)
      .background(backgroundColor, shape)
      .border(BorderStroke(1.dp, borderColor), shape)
      .semantics(mergeDescendants = true) {
        role = Role.Button
        if (!enabled) disabled()
        liveRegion = LiveRegionMode.Polite
        stateDescription = announcement
        contentDescription = visibleLabel
        onLongClick(label = label) {
          if (currentEnabled && status != VersevaHoldStatus.Confirmed) {
            holdJob?.cancel()
            shortResetJob?.cancel()
            status = VersevaHoldStatus.Confirmed
            scope.launch { progress.snapTo(1f) }
            if (currentHaptic) haptics.trigger(VersevaHapticPattern.Success)
            currentOnConfirm()
            true
          } else {
            false
          }
        }
      }
      .pointerInput(enabled) {
        if (!enabled) return@pointerInput
        awaitEachGesture {
          awaitFirstDown(requireUnconsumed = false)
          if (!currentEnabled || status == VersevaHoldStatus.Confirmed) return@awaitEachGesture

          shortResetJob?.cancel()
          shortResetJob = null
          holdJob?.cancel()

          status = VersevaHoldStatus.Holding
          if (currentHaptic) haptics.trigger(VersevaHapticPattern.Tap)

          val startedJob = scope.launch {
            progress.snapTo(0f)
            val targetMs = currentDurationMs
            val fired = mutableSetOf<Int>()
            val startNanos = withFrameNanos { it }
            var completed = false

            while (isActive && currentEnabled) {
              val nowNanos = withFrameNanos { it }
              val elapsedMs = ((nowNanos - startNanos) / 1_000_000L).coerceAtLeast(0L)
              val p = (elapsedMs.toFloat() / targetMs.toFloat()).coerceIn(0f, 1f)
              progress.snapTo(p)

              val pct = (p * 100f).toInt()
              for (milestone in HOLD_MILESTONES) {
                if (pct >= milestone && fired.add(milestone)) {
                  if (currentHaptic) haptics.trigger(VersevaHapticPattern.Tick)
                }
              }

              if (p >= 1f) {
                completed = true
                break
              }
            }

            if (completed && currentEnabled) {
              status = VersevaHoldStatus.Confirmed
              if (currentHaptic) haptics.trigger(VersevaHapticPattern.Success)
              currentOnConfirm()
            }
          }
          holdJob = startedJob

          waitForUpOrCancellation()

          if (status == VersevaHoldStatus.Holding) {
            startedJob.cancel()
            holdJob = null
            status = VersevaHoldStatus.ShortHold
            scope.launch {
              if (reducedMotion) {
                progress.snapTo(0f)
              } else {
                progress.animateTo(
                  targetValue = 0f,
                  animationSpec = tween(
                    durationMillis = VersevaMotion.dur3,
                    easing = VersevaMotion.easeSpringSnappy,
                  ),
                )
              }
            }
            shortResetJob?.cancel()
            shortResetJob = scope.launch {
              delay(SHORT_HOLD_RESET_MS)
              if (status == VersevaHoldStatus.ShortHold) {
                status = VersevaHoldStatus.Idle
              }
            }
          }
        }
      },
    contentAlignment = Alignment.Center,
  ) {
    /* Subtle destructive tint backdrop preserving AA contrast with palette.danger text. */
    if (variant == VersevaButtonVariant.Destructive && enabled && !isConfirmed) {
      Box(
        modifier = Modifier
          .matchParentSize()
          .background(palette.dangerBg),
      )
    }

    /* Smooth hold progress fill + 2.dp bottom solid rail for high-contrast progression. */
    if (!isConfirmed && progress.value > 0f) {
      Canvas(modifier = Modifier.matchParentSize()) {
        val fillWidth = size.width * progress.value.coerceIn(0f, 1f)
        drawRect(
          color = progressFillColor,
          topLeft = Offset.Zero,
          size = Size(fillWidth, size.height),
        )
        val railHeight = 2.dp.toPx()
        drawRect(
          color = progressRailColor,
          topLeft = Offset(0f, size.height - railHeight),
          size = Size(fillWidth, railHeight),
        )
      }
    }

    Row(
      modifier = Modifier.padding(contentPadding),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(VersevaSpacing.s2),
    ) {
      if (isConfirmed) {
        VersevaCheckIcon(
          color = contentColor,
          reducedMotion = reducedMotion,
        )
      }
      BasicText(
        text = visibleLabel,
        style = textStyle,
        maxLines = 1,
        softWrap = false,
        overflow = TextOverflow.Ellipsis,
      )
    }
  }
}
