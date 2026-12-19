package com.verseva.design

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * Lifecycle phase rendered by [VersevaFeedbackPill].
 */
enum class VersevaFeedbackPillState {
  Idle,
  Pending,
  Success,
  Error,
}

/**
 * Stateful controller driving [VersevaFeedbackPill] with coroutine auto-hide support.
 */
@Stable
class VersevaFeedbackPillController(
  private val scope: CoroutineScope,
  private val defaultAutoHideMs: Long = 1800L,
) {
  var state: VersevaFeedbackPillState by mutableStateOf(VersevaFeedbackPillState.Idle)
    private set

  var label: String by mutableStateOf("")
    private set

  val visible: Boolean
    get() = state != VersevaFeedbackPillState.Idle

  private var autoHideJob: Job? = null

  fun pending(message: String) {
    autoHideJob?.cancel()
    autoHideJob = null
    state = VersevaFeedbackPillState.Pending
    label = message
  }

  fun success(message: String, hideAfterMs: Long = defaultAutoHideMs) {
    autoHideJob?.cancel()
    autoHideJob = null
    state = VersevaFeedbackPillState.Success
    label = message
    scheduleAutoHide(hideAfterMs)
  }

  fun error(message: String, hideAfterMs: Long? = null) {
    autoHideJob?.cancel()
    autoHideJob = null
    state = VersevaFeedbackPillState.Error
    label = message
    if (hideAfterMs != null) {
      scheduleAutoHide(hideAfterMs)
    }
  }

  fun clear() {
    autoHideJob?.cancel()
    autoHideJob = null
    state = VersevaFeedbackPillState.Idle
    label = ""
  }

  private fun scheduleAutoHide(delayMs: Long) {
    if (delayMs <= 0L) return
    autoHideJob = scope.launch {
      delay(delayMs)
      state = VersevaFeedbackPillState.Idle
      label = ""
      autoHideJob = null
    }
  }
}

/**
 * Remembers a [VersevaFeedbackPillController] bound to the current composition coroutine scope.
 */
@Composable
fun rememberVersevaFeedbackPill(
  autoHideMs: Long = 1800L,
): VersevaFeedbackPillController {
  val scope = rememberCoroutineScope()
  val controller = remember(scope, autoHideMs) {
    VersevaFeedbackPillController(scope = scope, defaultAutoHideMs = autoHideMs)
  }
  DisposableEffect(controller) {
    onDispose { controller.clear() }
  }
  return controller
}

/**
 * Floating top acknowledgement pill driven by [VersevaFeedbackPillController].
 */
@Composable
fun VersevaFeedbackPill(
  controller: VersevaFeedbackPillController,
  modifier: Modifier = Modifier,
  dismissLabel: String = "Dismiss",
) {
  VersevaFeedbackPill(
    state = controller.state,
    label = controller.label,
    modifier = modifier,
    visible = controller.visible,
    onDismiss = { controller.clear() },
    dismissLabel = dismissLabel,
  )
}

/**
 * Floating top Z2 Spatial Glass acknowledgement pill (Law 8):
 * - Spinner (`Pending`), animated checkmark (`Success`), or warning triangle (`Error`)
 * - Optional dismiss button with accessible touch target
 * - `LiveRegionMode.Assertive` for errors and `LiveRegionMode.Polite` for pending/success
 * - Honors [LocalVersevaReducedTransparency] and [LocalVersevaReducedMotion]
 */
@Composable
fun VersevaFeedbackPill(
  state: VersevaFeedbackPillState,
  label: String,
  modifier: Modifier = Modifier,
  visible: Boolean = state != VersevaFeedbackPillState.Idle,
  onDismiss: (() -> Unit)? = null,
  dismissLabel: String = "Dismiss",
) {
  val palette = LocalVersevaPalette.current
  val darkTheme = LocalVersevaDarkTheme.current
  val reducedTransparency = LocalVersevaReducedTransparency.current
  val reducedMotion = LocalVersevaReducedMotion.current

  val glassStyle = remember(palette, darkTheme, reducedTransparency) {
    resolveVersevaGlassStyle(VersevaGlassTier.Z2, palette, darkTheme, reducedTransparency)
  }

  val borderOverride = when (state) {
    VersevaFeedbackPillState.Success -> palette.successBorder
    VersevaFeedbackPillState.Error -> palette.dangerBorder
    VersevaFeedbackPillState.Pending,
    VersevaFeedbackPillState.Idle,
    -> null
  }

  val labelColor = if (state == VersevaFeedbackPillState.Error) palette.danger else palette.text1
  val textStyle = remember(labelColor) {
    TextStyle(
      color = labelColor,
      fontSize = 14.sp,
      fontWeight = FontWeight.Medium,
    )
  }

  val enterTransition = if (reducedMotion) {
    fadeIn(animationSpec = tween(durationMillis = VersevaMotion.durFade))
  } else {
    fadeIn(
      animationSpec = tween(
        durationMillis = VersevaMotion.dur2,
        easing = VersevaMotion.easeEntrance,
      ),
    ) + slideInVertically(
      animationSpec = tween(
        durationMillis = VersevaMotion.dur2,
        easing = VersevaMotion.easeSpringSnappy,
      ),
      initialOffsetY = { fullHeight -> -fullHeight / 3 },
    )
  }

  val exitTransition = if (reducedMotion) {
    fadeOut(animationSpec = tween(durationMillis = VersevaMotion.durFade))
  } else {
    fadeOut(
      animationSpec = tween(
        durationMillis = VersevaMotion.durExit,
        easing = VersevaMotion.easeExit,
      ),
    ) + slideOutVertically(
      animationSpec = tween(
        durationMillis = VersevaMotion.durExit,
        easing = VersevaMotion.easeExit,
      ),
      targetOffsetY = { fullHeight -> -fullHeight / 3 },
    )
  }

  AnimatedVisibility(
    visible = visible,
    modifier = modifier,
    enter = enterTransition,
    exit = exitTransition,
  ) {
    Row(
      modifier = Modifier
        .widthIn(max = 420.dp)
        .defaultMinSize(minHeight = 44.dp)
        .versevaGlassSurface(
          style = glassStyle,
          shape = CircleShape,
          cornerInset = VersevaRadius.rMd,
          borderColorOverride = borderOverride,
        )
        .semantics {
          liveRegion = if (state == VersevaFeedbackPillState.Error) {
            LiveRegionMode.Assertive
          } else {
            LiveRegionMode.Polite
          }
          if (label.isNotEmpty()) {
            contentDescription = label
          }
        }
        .padding(
          start = VersevaSpacing.s3,
          end = if (onDismiss != null) VersevaSpacing.s1 else VersevaSpacing.s3,
          top = VersevaSpacing.s1,
          bottom = VersevaSpacing.s1,
        ),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(VersevaSpacing.s2),
    ) {
      when (state) {
        VersevaFeedbackPillState.Pending -> VersevaSpinnerIcon(
          color = palette.text1,
          reducedMotion = reducedMotion,
        )
        VersevaFeedbackPillState.Success -> VersevaCheckIcon(
          color = palette.success,
          reducedMotion = reducedMotion,
        )
        VersevaFeedbackPillState.Error -> VersevaWarnIcon(color = palette.danger)
        VersevaFeedbackPillState.Idle -> Unit
      }

      if (label.isNotEmpty()) {
        BasicText(
          text = label,
          style = textStyle,
          maxLines = 1,
          softWrap = false,
          overflow = TextOverflow.Ellipsis,
          modifier = Modifier.weight(1f, fill = false),
        )
      }

      if (onDismiss != null) {
        val dismissInteraction = remember { MutableInteractionSource() }
        Box(
          modifier = Modifier
            .defaultMinSize(minWidth = 44.dp, minHeight = 44.dp)
            .clip(CircleShape)
            .semantics {
              role = Role.Button
              contentDescription = dismissLabel
            }
            .clickable(
              interactionSource = dismissInteraction,
              indication = null,
              role = Role.Button,
              onClick = onDismiss,
            ),
          contentAlignment = Alignment.Center,
        ) {
          VersevaCloseIcon(color = palette.text2)
        }
      }
    }
  }
}
