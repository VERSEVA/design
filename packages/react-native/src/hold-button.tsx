import * as React from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { triggerNativeHaptic, type TactileWeight } from './haptics';
import { HOLD_BUTTON_LABELS, type HoldButtonLabels } from './state';
import { useVersevaTheme } from './theme';
import { VERSEVA_RADIUS, VERSEVA_SPACING } from './tokens.generated';

export type HoldButtonVariant = 'destructive' | 'primary' | 'secondary';
export type HoldButtonSize = 'sm' | 'md' | 'lg';
export type HoldStatus = 'idle' | 'holding' | 'short' | 'confirmed';

export interface HoldButtonProps extends Omit<PressableProps, 'onPress' | 'style' | 'children'> {
  /** Hold duration in ms required to confirm. Default 900. */
  duration?: number;
  /** Called once hold progress reaches 100%. May return a Promise. */
  onConfirm: () => void | Promise<unknown>;
  /** Button tone variant. Default 'destructive'. */
  variant?: HoldButtonVariant;
  /** Size tier (all tiers enforce >= 44pt hit target floor). Default 'md'. */
  size?: HoldButtonSize;
  /** Idle label when children is omitted. */
  label?: string;
  /** Optional label displayed while holding. */
  holdingLabel?: string;
  /** Polite prompt shown and announced when released early. Default "Hold longer". */
  shortHoldLabel?: string;
  /** Label shown and announced after confirmation. Default "Confirmed". */
  confirmedLabel?: string;
  /** Emit escalating tactile haptics at start, 25/50/75%, and commit. Default true. */
  haptic?: boolean;
  /** Optional tactile weight override. */
  weight?: TactileWeight;
  /** Built-in label overrides. */
  labels?: Partial<HoldButtonLabels>;
  /** Optional delay in ms to reset after confirmation. Default 0 (stays confirmed). */
  resetMs?: number;
  /** Notified whenever the hold status transitions. */
  onStatusChange?: (status: HoldStatus) => void;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  children?: React.ReactNode;
}

const MILESTONES = [25, 50, 75] as const;
const SHORT_HOLD_RESET_MS = 1500;

function announce(message: string): void {
  if (!message) return;
  try {
    AccessibilityInfo?.announceForAccessibility?.(message);
  } catch {
    /* Screen reader API unavailable in this environment. */
  }
}

function CheckMark({ color }: { color: string }): React.ReactElement {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.iconBox}
    >
      <View
        style={[
          styles.checkStroke,
          { borderBottomColor: color, borderRightColor: color },
        ]}
      />
    </View>
  );
}

/**
 * 900ms press-and-hold destructive control for React Native:
 * drives an Animated progress fill paired with a 2px high-contrast solid bottom rail,
 * emits escalating 25/50/75% haptic ticks, commits `onConfirm()` + `success` haptic at 100%,
 * politely resets with "Hold longer" on early release, cleanly aborts if `disabled` flips
 * mid-hold, honors reduced motion while preserving the safety hold duration, and maintains
 * a >= 44pt touch target floor.
 */
export function HoldButton({
  duration = 900,
  onConfirm,
  variant = 'destructive',
  size = 'md',
  label,
  holdingLabel,
  shortHoldLabel,
  confirmedLabel,
  haptic = true,
  weight,
  labels,
  resetMs = 0,
  onStatusChange,
  disabled = false,
  onPressIn,
  onPressOut,
  style,
  labelStyle,
  children,
  accessibilityLabel,
  accessibilityHint,
  accessibilityState,
  ...rest
}: HoldButtonProps): React.ReactElement {
  const theme = useVersevaTheme();
  const L: HoldButtonLabels = { ...HOLD_BUTTON_LABELS, ...labels };
  const shortText = shortHoldLabel ?? L.shortHold;
  const confirmedText = confirmedLabel ?? L.confirmed;

  const [status, setStatus] = React.useState<HoldStatus>('idle');

  const disabledRef = React.useRef(Boolean(disabled));
  disabledRef.current = Boolean(disabled);
  const holdingRef = React.useRef(false);
  const confirmedRef = React.useRef(false);
  const onConfirmRef = React.useRef(onConfirm);
  onConfirmRef.current = onConfirm;
  const onStatusChangeRef = React.useRef(onStatusChange);
  onStatusChangeRef.current = onStatusChange;

  const progressAnim = React.useRef(new Animated.Value(0)).current;
  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  const holdAnimRef = React.useRef<Animated.CompositeAnimation | null>(null);
  const milestoneTimersRef = React.useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const commitTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const shortTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const resetTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const updateStatus = React.useCallback((next: HoldStatus) => {
    setStatus(next);
    onStatusChangeRef.current?.(next);
  }, []);

  const clearHoldTimers = React.useCallback(() => {
    for (const t of milestoneTimersRef.current) clearTimeout(t);
    milestoneTimersRef.current = [];
    if (commitTimerRef.current !== null) {
      clearTimeout(commitTimerRef.current);
      commitTimerRef.current = null;
    }
    holdAnimRef.current?.stop();
    holdAnimRef.current = null;
  }, []);

  const clearShortTimer = React.useCallback(() => {
    if (shortTimerRef.current !== null) {
      clearTimeout(shortTimerRef.current);
      shortTimerRef.current = null;
    }
  }, []);

  const clearResetTimer = React.useCallback(() => {
    if (resetTimerRef.current !== null) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  const releaseScale = React.useCallback(() => {
    if (theme.reducedMotion) {
      scaleAnim.setValue(1);
      return;
    }
    Animated.spring(scaleAnim, {
      toValue: 1,
      stiffness: theme.motion.spring.snappy.stiffness,
      damping: theme.motion.spring.snappy.damping,
      mass: theme.motion.spring.snappy.mass,
      overshootClamping: true,
      useNativeDriver: true,
    }).start();
  }, [theme.reducedMotion, theme.motion.spring.snappy, scaleAnim]);

  React.useEffect(() => {
    return () => {
      holdingRef.current = false;
      clearHoldTimers();
      clearShortTimer();
      clearResetTimer();
    };
  }, [clearHoldTimers, clearShortTimer, clearResetTimer]);

  /* Mid-hold abort when disabled becomes true. */
  React.useEffect(() => {
    if (disabled && holdingRef.current) {
      holdingRef.current = false;
      clearHoldTimers();
      clearShortTimer();
      progressAnim.setValue(0);
      releaseScale();
      updateStatus('idle');
    }
  }, [disabled, clearHoldTimers, clearShortTimer, progressAnim, releaseScale, updateStatus]);

  const commitHold = React.useCallback(() => {
    if (!holdingRef.current || disabledRef.current) return;
    holdingRef.current = false;
    clearHoldTimers();
    confirmedRef.current = true;
    progressAnim.setValue(1);
    releaseScale();
    updateStatus('confirmed');
    announce(confirmedText);
    if (haptic) {
      triggerNativeHaptic('success', {
        reducedMotion: theme.reducedMotion,
        weight: weight ?? theme.tactile,
      });
    }
    const res = onConfirmRef.current();
    if (res && typeof (res as PromiseLike<unknown>).then === 'function') {
      Promise.resolve(res).catch(() => {});
    }
    if (resetMs > 0 && Number.isFinite(resetMs)) {
      clearResetTimer();
      resetTimerRef.current = setTimeout(() => {
        resetTimerRef.current = null;
        confirmedRef.current = false;
        progressAnim.setValue(0);
        updateStatus('idle');
      }, resetMs);
    }
  }, [
    clearHoldTimers,
    clearResetTimer,
    progressAnim,
    releaseScale,
    updateStatus,
    confirmedText,
    haptic,
    theme.reducedMotion,
    theme.tactile,
    weight,
    resetMs,
  ]);

  const startHold = React.useCallback(() => {
    if (disabledRef.current || holdingRef.current || confirmedRef.current) return;
    clearShortTimer();
    clearHoldTimers();
    holdingRef.current = true;
    const targetMs = Math.max(50, duration);

    progressAnim.setValue(0);
    updateStatus('holding');

    if (!theme.reducedMotion) {
      Animated.spring(scaleAnim, {
        toValue: theme.tactileProfile.pressScale,
        stiffness: theme.motion.spring.snappy.stiffness,
        damping: theme.motion.spring.snappy.damping,
        mass: theme.motion.spring.snappy.mass,
        overshootClamping: true,
        useNativeDriver: true,
      }).start();
    }

    const hapticOpts = { reducedMotion: theme.reducedMotion, weight: weight ?? theme.tactile };
    if (haptic) {
      triggerNativeHaptic('tap', hapticOpts);
    }

    /* Safety hold progress runs for the full targetMs even under reduced motion (Law 8). */
    const anim = Animated.timing(progressAnim, {
      toValue: 1,
      duration: targetMs,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    holdAnimRef.current = anim;
    anim.start();

    milestoneTimersRef.current = MILESTONES.map((pct, i) =>
      setTimeout(() => {
        if (!holdingRef.current || disabledRef.current) return;
        if (haptic) {
          triggerNativeHaptic('tick', { ...hapticOpts, pitchBoost: i * 320 });
        }
      }, Math.round((targetMs * pct) / 100)),
    );

    commitTimerRef.current = setTimeout(() => {
      commitTimerRef.current = null;
      commitHold();
    }, targetMs);
  }, [
    clearShortTimer,
    clearHoldTimers,
    duration,
    progressAnim,
    updateStatus,
    theme.reducedMotion,
    theme.tactileProfile.pressScale,
    theme.motion.spring.snappy,
    theme.tactile,
    scaleAnim,
    weight,
    haptic,
    commitHold,
  ]);

  const cancelHold = React.useCallback(() => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    clearHoldTimers();
    releaseScale();
    if (theme.reducedMotion) {
      progressAnim.setValue(0);
    } else {
      Animated.timing(progressAnim, {
        toValue: 0,
        duration: theme.motion.durations.dur2,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }
    updateStatus('short');
    announce(shortText);
    clearShortTimer();
    shortTimerRef.current = setTimeout(() => {
      shortTimerRef.current = null;
      if (!holdingRef.current && !confirmedRef.current) {
        updateStatus('idle');
      }
    }, SHORT_HOLD_RESET_MS);
  }, [
    clearHoldTimers,
    releaseScale,
    theme.reducedMotion,
    theme.motion.durations.dur2,
    progressAnim,
    updateStatus,
    shortText,
    clearShortTimer,
  ]);

  const handlePressIn = React.useCallback(
    (e: GestureResponderEvent) => {
      onPressIn?.(e);
      if (disabledRef.current) return;
      startHold();
    },
    [onPressIn, startHold],
  );

  const handlePressOut = React.useCallback(
    (e: GestureResponderEvent) => {
      onPressOut?.(e);
      cancelHold();
    },
    [onPressOut, cancelHold],
  );

  const isDisabled = Boolean(disabled);

  const palette = React.useMemo(() => {
    const c = theme.colors;
    if (isDisabled) {
      return {
        bg: c.disabledBg,
        border: c.disabledBorder,
        ink: c.disabledInk,
        fillTint: c.disabledBg,
        railColor: c.disabledInk,
      };
    }
    if (variant === 'destructive') {
      if (status === 'confirmed') {
        return {
          bg: c.dangerSolid,
          border: c.dangerSolid,
          ink: c.dangerInk,
          fillTint: c.dangerBg,
          railColor: c.dangerSolid,
        };
      }
      return {
        bg: c.surface,
        border: status === 'holding' ? c.danger : c.dangerBorder,
        ink: c.danger,
        fillTint: c.dangerBg,
        railColor: c.dangerSolid,
      };
    }
    if (variant === 'primary') {
      return {
        bg: c.accent,
        border: c.accent,
        ink: c.accentInk,
        fillTint: c.washActive,
        railColor: c.accentInk,
      };
    }
    return {
      bg: c.surface,
      border: status === 'holding' ? c.text2 : c.secBorder,
      ink: c.text1,
      fillTint: c.washActive,
      railColor: c.text1,
    };
  }, [theme.colors, isDisabled, variant, status]);

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const containerStyle = React.useMemo<ViewStyle>(
    () => ({
      backgroundColor: palette.bg,
      borderColor: palette.border,
      borderRadius: theme.radius.btn,
      borderCurve: 'continuous',
      opacity: isDisabled ? theme.opacity.disabled : 1,
      ...theme.elevation.e1,
    }),
    [palette.bg, palette.border, theme.radius.btn, isDisabled, theme.opacity.disabled, theme.elevation.e1],
  );

  const textStyle = React.useMemo<TextStyle>(
    () => ({
      color: palette.ink,
      fontSize:
        size === 'sm'
          ? theme.typography.size.xs
          : size === 'lg'
            ? theme.typography.size.ui
            : theme.typography.size.sm,
      fontWeight: theme.typography.weight.button,
    }),
    [
      palette.ink,
      size,
      theme.typography.size.xs,
      theme.typography.size.sm,
      theme.typography.size.ui,
      theme.typography.weight.button,
    ],
  );

  const sizeStyle = size === 'sm' ? styles.sizeSm : size === 'lg' ? styles.sizeLg : styles.sizeMd;

  const idleNode =
    children !== undefined ? (
      typeof children === 'string' || typeof children === 'number' ? (
        <Text numberOfLines={1} style={[textStyle, labelStyle]}>
          {children}
        </Text>
      ) : (
        children
      )
    ) : label ? (
      <Text numberOfLines={1} style={[textStyle, labelStyle]}>
        {label}
      </Text>
    ) : null;

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          accessibilityLabel ??
          (status === 'confirmed'
            ? confirmedText
            : status === 'short'
              ? shortText
              : status === 'holding' && holdingLabel
                ? holdingLabel
                : label)
        }
        accessibilityHint={accessibilityHint ?? 'Press and hold to confirm'}
        accessibilityState={{
          ...accessibilityState,
          disabled: isDisabled,
          busy: status === 'holding',
        }}
        disabled={isDisabled}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[styles.base, sizeStyle, containerStyle, style]}
        {...rest}
      >
        {status !== 'confirmed' ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.fillTrack,
              {
                width: progressWidth,
                backgroundColor: palette.fillTint,
              },
            ]}
          >
            <View style={[styles.bottomRail, { backgroundColor: palette.railColor }]} />
          </Animated.View>
        ) : null}
        <View style={styles.content}>
          {status === 'confirmed' ? (
            <>
              <CheckMark color={palette.ink} />
              <Text numberOfLines={1} style={[textStyle, labelStyle]}>
                {confirmedText}
              </Text>
            </>
          ) : status === 'holding' && holdingLabel ? (
            <Text numberOfLines={1} style={[textStyle, labelStyle]}>
              {holdingLabel}
            </Text>
          ) : status === 'short' ? (
            <Text numberOfLines={1} style={[textStyle, labelStyle]}>
              {shortText}
            </Text>
          ) : (
            idleNode
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderRadius: VERSEVA_RADIUS.btn,
    overflow: 'hidden',
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sizeSm: {
    minHeight: VERSEVA_SPACING.rowH,
    paddingHorizontal: VERSEVA_SPACING.s3,
    paddingVertical: VERSEVA_SPACING.s2,
  },
  sizeMd: {
    minHeight: 46,
    paddingHorizontal: VERSEVA_SPACING.s4,
    paddingVertical: VERSEVA_SPACING.s3,
  },
  sizeLg: {
    minHeight: 52,
    paddingHorizontal: VERSEVA_SPACING.s5,
    paddingVertical: VERSEVA_SPACING.s3,
  },
  fillTrack: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  bottomRail: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 2,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: VERSEVA_SPACING.s2,
  },
  iconBox: {
    width: 15,
    height: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkStroke: {
    width: 6,
    height: 11,
    borderBottomWidth: 2,
    borderRightWidth: 2,
    transform: [{ rotate: '45deg' }, { translateY: -1 }],
  },
});
