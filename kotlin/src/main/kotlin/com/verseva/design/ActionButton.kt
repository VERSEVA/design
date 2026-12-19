package com.verseva.design

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Lifecycle state for [VersevaActionButton].
 */
enum class VersevaActionState {
  Idle,
  Pending,
  Success,
  Error,
}

/**
 * Fill hierarchy variants (Law 8: hierarchy comes from fill, not size).
 */
enum class VersevaButtonVariant {
  Primary,
  Secondary,
  Destructive,
  Ghost,
}

/**
 * Width-stable morphing async ActionButton:
 * - Spring press compression (`0.972` default, `1.0` under reduced motion)
 * - Coroutine `suspend () -> Unit` lifecycle (`Idle -> Pending -> Success/Error -> Idle`)
 *   with an in-flight guard against double submission
 * - Animated spinner, stroked checkmark, and horizontal error shake
 * - Live region semantics (Polite for pending/success, Assertive for error) and `48.dp` min touch target
 */
@Composable
fun VersevaActionButton(
  label: String,
  onAction: suspend () -> Unit,
  modifier: Modifier = Modifier,
  variant: VersevaButtonVariant = VersevaButtonVariant.Primary,
  state: VersevaActionState? = null,
  enabled: Boolean = true,
  pendingLabel: String = "Working...",
  successLabel: String = "Saved",
  errorLabel: String = "Failed \u00B7 Retry",
  resetDelayMs: Long = 1400L,
  haptic: Boolean = true,
  contentPadding: PaddingValues = PaddingValues(
    horizontal = VersevaSpacing.s4,
    vertical = VersevaSpacing.s3,
  ),
  onStateChange: ((VersevaActionState) -> Unit)? = null,
) {
  val palette = LocalVersevaPalette.current
  val reducedMotion = LocalVersevaReducedMotion.current
  val tactileProfile = resolveVersevaTactileProfile(LocalVersevaTactile.current, reducedMotion)
  val haptics = rememberVersevaHaptics(enabled = haptic)
  val scope = rememberCoroutineScope()
  val density = LocalDensity.current

  val currentOnAction by rememberUpdatedState(onAction)
  val currentOnStateChange by rememberUpdatedState(onStateChange)

  val isControlled = state != null
  var internalState by remember { mutableStateOf(VersevaActionState.Idle) }
  val activeState = state ?: internalState

  var runId by remember { mutableIntStateOf(0) }
  var inFlight by remember { mutableStateOf(false) }
  var errorEpoch by remember { mutableIntStateOf(0) }
  var resetJob by remember { mutableStateOf<Job?>(null) }

  var controlledInitialized by remember { mutableStateOf(false) }
  var previousControlled by remember { mutableStateOf(state) }

  LaunchedEffect(state) {
    if (state == null) {
      controlledInitialized = false
      previousControlled = null
      return@LaunchedEffect
    }
    if (!controlledInitialized) {
      controlledInitialized = true
      previousControlled = state
      return@LaunchedEffect
    }
    if (previousControlled != state) {
      previousControlled = state
      when (state) {
        VersevaActionState.Success -> if (haptic) haptics.trigger(VersevaHapticPattern.Success)
        VersevaActionState.Error -> {
          errorEpoch++
          if (haptic) haptics.trigger(VersevaHapticPattern.Error)
        }
        else -> Unit
      }
      currentOnStateChange?.invoke(state)
    }
  }

  val shakeOffset = remember { Animatable(0f) }
  LaunchedEffect(activeState, errorEpoch, reducedMotion, tactileProfile.shakeDp) {
    if (activeState == VersevaActionState.Error && !reducedMotion && tactileProfile.shakeDp.value > 0f) {
      val ampPx = with(density) { tactileProfile.shakeDp.toPx() }
      val stepMs = (VersevaMotion.dur3 / 5).coerceAtLeast(32)
      val spec = tween<Float>(durationMillis = stepMs, easing = VersevaMotion.easeStandard)
      shakeOffset.snapTo(0f)
      shakeOffset.animateTo(ampPx, spec)
      shakeOffset.animateTo(-ampPx, spec)
      shakeOffset.animateTo(ampPx * 0.55f, spec)
      shakeOffset.animateTo(-ampPx * 0.3f, spec)
      shakeOffset.animateTo(0f, spec)
    } else {
      shakeOffset.snapTo(0f)
    }
  }

  val interactionSource = remember { MutableInteractionSource() }
  val pressed by interactionSource.collectIsPressedAsState()
  val pressScale by animateFloatAsState(
    targetValue = if (pressed && enabled && activeState != VersevaActionState.Pending) {
      tactileProfile.pressScale
    } else {
      1f
    },
    animationSpec = if (reducedMotion) {
      snap()
    } else {
      spring(dampingRatio = Spring.DampingRatioNoBouncy, stiffness = Spring.StiffnessMedium)
    },
    label = "versevaActionPressScale",
  )

  val backgroundColor = when (variant) {
    VersevaButtonVariant.Primary -> if (!enabled) palette.disabledBg else palette.accent
    VersevaButtonVariant.Secondary -> when {
      !enabled -> palette.disabledBg
      activeState == VersevaActionState.Error -> palette.dangerBg
      else -> palette.surface
    }
    VersevaButtonVariant.Destructive -> if (!enabled) palette.disabledBg else palette.dangerSolid
    VersevaButtonVariant.Ghost -> when {
      !enabled -> palette.disabledBg
      activeState == VersevaActionState.Error -> palette.dangerBg
      pressed -> palette.washActive
      else -> palette.highlight
    }
  }

  val contentColor = when (variant) {
    VersevaButtonVariant.Primary -> if (!enabled) palette.disabledInk else palette.accentInk
    VersevaButtonVariant.Secondary -> when {
      !enabled -> palette.disabledInk
      activeState == VersevaActionState.Success -> palette.success
      activeState == VersevaActionState.Error -> palette.danger
      else -> palette.text1
    }
    VersevaButtonVariant.Destructive -> if (!enabled) palette.disabledInk else palette.dangerInk
    VersevaButtonVariant.Ghost -> when {
      !enabled -> palette.disabledInk
      activeState == VersevaActionState.Success -> palette.success
      activeState == VersevaActionState.Error -> palette.danger
      else -> palette.text1
    }
  }

  val borderColor = when {
    !enabled -> palette.disabledBorder
    activeState == VersevaActionState.Success -> palette.successBorder
    activeState == VersevaActionState.Error -> palette.dangerBorder
    variant == VersevaButtonVariant.Primary -> palette.accent
    variant == VersevaButtonVariant.Destructive -> palette.dangerSolid
    variant == VersevaButtonVariant.Secondary -> palette.secBorder
    else -> palette.highlight
  }

  val activeStatusText = when (activeState) {
    VersevaActionState.Idle -> ""
    VersevaActionState.Pending -> pendingLabel
    VersevaActionState.Success -> successLabel
    VersevaActionState.Error -> errorLabel
  }

  val shape = remember { RoundedCornerShape(VersevaRadius.rBtn) }
  val textStyle = remember(contentColor) {
    TextStyle(
      color = contentColor,
      fontSize = 14.sp,
      fontWeight = FontWeight.SemiBold,
    )
  }

  val canTap = enabled && activeState != VersevaActionState.Pending && !inFlight

  Box(
    modifier = modifier
      .defaultMinSize(minWidth = 48.dp, minHeight = 48.dp)
      .graphicsLayer {
        scaleX = pressScale
        scaleY = pressScale
        translationX = shakeOffset.value
      }
      .clip(shape)
      .background(backgroundColor, shape)
      .border(BorderStroke(1.dp, borderColor), shape)
      .semantics(mergeDescendants = true) {
        role = Role.Button
        if (!enabled || activeState == VersevaActionState.Pending) {
          disabled()
        }
        liveRegion = if (activeState == VersevaActionState.Error) {
          LiveRegionMode.Assertive
        } else {
          LiveRegionMode.Polite
        }
        stateDescription = activeStatusText
        contentDescription = if (activeStatusText.isEmpty()) label else "$label, $activeStatusText"
      }
      .clickable(
        interactionSource = interactionSource,
        indication = null,
        enabled = canTap,
        role = Role.Button,
        onClick = {
          if (!canTap) return@clickable
          resetJob?.cancel()
          resetJob = null
          if (haptic) haptics.trigger(VersevaHapticPattern.Tap)

          if (isControlled) {
            inFlight = true
            scope.launch {
              try {
                currentOnAction()
              } finally {
                inFlight = false
              }
            }
          } else {
            inFlight = true
            val myRun = ++runId
            internalState = VersevaActionState.Pending
            currentOnStateChange?.invoke(VersevaActionState.Pending)
            scope.launch {
              try {
                currentOnAction()
                if (runId == myRun) {
                  inFlight = false
                  internalState = VersevaActionState.Success
                  currentOnStateChange?.invoke(VersevaActionState.Success)
                  if (haptic) haptics.trigger(VersevaHapticPattern.Success)
                  if (resetDelayMs > 0L) {
                    resetJob = scope.launch {
                      delay(resetDelayMs)
                      if (runId == myRun) {
                        internalState = VersevaActionState.Idle
                        currentOnStateChange?.invoke(VersevaActionState.Idle)
                      }
                    }
                  }
                }
              } catch (ce: CancellationException) {
                if (runId == myRun) inFlight = false
                throw ce
              } catch (_: Throwable) {
                if (runId == myRun) {
                  inFlight = false
                  internalState = VersevaActionState.Error
                  errorEpoch++
                  currentOnStateChange?.invoke(VersevaActionState.Error)
                  if (haptic) haptics.trigger(VersevaHapticPattern.Error)
                }
              }
            }
          }
        },
      )
      .padding(contentPadding),
    contentAlignment = Alignment.Center,
  ) {
    /* Idle slot remains in layout at alpha 0f while active to guarantee zero width shift. */
    BasicText(
      text = label,
      style = textStyle,
      maxLines = 1,
      softWrap = false,
      overflow = TextOverflow.Ellipsis,
      modifier = Modifier.alpha(if (activeState == VersevaActionState.Idle) 1f else 0f),
    )

    if (activeState != VersevaActionState.Idle) {
      Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(VersevaSpacing.s2),
      ) {
        when (activeState) {
          VersevaActionState.Pending -> VersevaSpinnerIcon(
            color = contentColor,
            reducedMotion = reducedMotion,
          )
          VersevaActionState.Success -> VersevaCheckIcon(
            color = contentColor,
            reducedMotion = reducedMotion,
          )
          VersevaActionState.Error -> VersevaErrorIcon(color = contentColor)
          VersevaActionState.Idle -> Unit
        }
        BasicText(
          text = activeStatusText,
          style = textStyle,
          maxLines = 1,
          softWrap = false,
          overflow = TextOverflow.Ellipsis,
        )
      }
    }
  }
}

@Composable
internal fun VersevaSpinnerIcon(
  color: Color,
  reducedMotion: Boolean,
  size: Dp = 15.dp,
) {
  val angle = if (reducedMotion) {
    0f
  } else {
    val transition = rememberInfiniteTransition(label = "versevaSpinner")
    transition.animateFloat(
      initialValue = 0f,
      targetValue = 360f,
      animationSpec = infiniteRepeatable(
        animation = tween(durationMillis = 720, easing = LinearEasing),
        repeatMode = RepeatMode.Restart,
      ),
      label = "versevaSpinnerAngle",
    ).value
  }

  Canvas(modifier = Modifier.size(size)) {
    val strokePx = 2.dp.toPx()
    val inset = strokePx / 2f
    val arcSize = Size(this.size.width - strokePx, this.size.height - strokePx)
    drawArc(
      color = color.copy(alpha = 0.24f),
      startAngle = 0f,
      sweepAngle = 360f,
      useCenter = false,
      topLeft = Offset(inset, inset),
      size = arcSize,
      style = Stroke(width = strokePx, cap = StrokeCap.Round),
    )
    drawArc(
      color = color,
      startAngle = angle - 90f,
      sweepAngle = 220f,
      useCenter = false,
      topLeft = Offset(inset, inset),
      size = arcSize,
      style = Stroke(width = strokePx, cap = StrokeCap.Round),
    )
  }
}

@Composable
internal fun VersevaCheckIcon(
  color: Color,
  reducedMotion: Boolean,
  size: Dp = 15.dp,
) {
  val progress = remember { Animatable(if (reducedMotion) 1f else 0f) }
  LaunchedEffect(reducedMotion) {
    if (reducedMotion) {
      progress.snapTo(1f)
    } else {
      progress.snapTo(0f)
      progress.animateTo(
        targetValue = 1f,
        animationSpec = tween(
          durationMillis = VersevaMotion.dur2,
          easing = VersevaMotion.easeEntrance,
        ),
      )
    }
  }

  Canvas(modifier = Modifier.size(size)) {
    val p = progress.value.coerceIn(0f, 1f)
    if (p <= 0f) return@Canvas
    val w = this.size.width
    val h = this.size.height
    val p0 = Offset(w * 0.20f, h * 0.53f)
    val p1 = Offset(w * 0.41f, h * 0.74f)
    val p2 = Offset(w * 0.80f, h * 0.29f)
    val split = 0.36f

    val path = Path().apply {
      moveTo(p0.x, p0.y)
      if (p <= split) {
        val f = p / split
        lineTo(p0.x + (p1.x - p0.x) * f, p0.y + (p1.y - p0.y) * f)
      } else {
        lineTo(p1.x, p1.y)
        val f = (p - split) / (1f - split)
        lineTo(p1.x + (p2.x - p1.x) * f, p1.y + (p2.y - p1.y) * f)
      }
    }
    drawPath(
      path = path,
      color = color,
      style = Stroke(
        width = 2.dp.toPx(),
        cap = StrokeCap.Round,
        join = StrokeJoin.Round,
      ),
    )
  }
}

@Composable
internal fun VersevaErrorIcon(
  color: Color,
  size: Dp = 15.dp,
) {
  Canvas(modifier = Modifier.size(size)) {
    val strokePx = 1.8.dp.toPx()
    val w = this.size.width
    val h = this.size.height
    drawCircle(
      color = color,
      radius = (minOf(w, h) - strokePx) * 0.42f,
      style = Stroke(width = strokePx),
    )
    drawLine(
      color = color,
      start = Offset(w * 0.5f, h * 0.31f),
      end = Offset(w * 0.5f, h * 0.53f),
      strokeWidth = strokePx,
      cap = StrokeCap.Round,
    )
    drawCircle(
      color = color,
      radius = strokePx * 0.55f,
      center = Offset(w * 0.5f, h * 0.70f),
    )
  }
}

@Composable
internal fun VersevaWarnIcon(
  color: Color,
  size: Dp = 15.dp,
) {
  Canvas(modifier = Modifier.size(size)) {
    val strokePx = 1.7.dp.toPx()
    val w = this.size.width
    val h = this.size.height
    val path = Path().apply {
      moveTo(w * 0.50f, h * 0.15f)
      lineTo(w * 0.88f, h * 0.82f)
      lineTo(w * 0.12f, h * 0.82f)
      close()
    }
    drawPath(
      path = path,
      color = color,
      style = Stroke(
        width = strokePx,
        cap = StrokeCap.Round,
        join = StrokeJoin.Round,
      ),
    )
    drawLine(
      color = color,
      start = Offset(w * 0.50f, h * 0.40f),
      end = Offset(w * 0.50f, h * 0.59f),
      strokeWidth = strokePx,
      cap = StrokeCap.Round,
    )
    drawCircle(
      color = color,
      radius = strokePx * 0.5f,
      center = Offset(w * 0.50f, h * 0.71f),
    )
  }
}

@Composable
internal fun VersevaCloseIcon(
  color: Color,
  size: Dp = 12.dp,
) {
  Canvas(modifier = Modifier.size(size)) {
    val strokePx = 1.6.dp.toPx()
    val pad = this.size.minDimension * 0.22f
    drawLine(
      color = color,
      start = Offset(pad, pad),
      end = Offset(this.size.width - pad, this.size.height - pad),
      strokeWidth = strokePx,
      cap = StrokeCap.Round,
    )
    drawLine(
      color = color,
      start = Offset(this.size.width - pad, pad),
      end = Offset(pad, this.size.height - pad),
      strokeWidth = strokePx,
      cap = StrokeCap.Round,
    )
  }
}
