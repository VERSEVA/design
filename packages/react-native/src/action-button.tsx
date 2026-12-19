import * as React from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { triggerNativeHaptic, type TactileWeight } from './haptics';
import { ACTION_BUTTON_LABELS, type ActionButtonLabels } from './state';
import { useVersevaTheme } from './theme';
import { VERSEVA_RADIUS, VERSEVA_SPACING } from './tokens.generated';

export type ActionState = 'idle' | 'pending' | 'success' | 'error';
export type ActionButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';
export type ActionButtonSize = 'sm' | 'md' | 'lg';

export interface ActionButtonProps extends Omit<PressableProps, 'onPress' | 'style' | 'children'> {
  /** Press handler. Returning a Promise drives idle -> pending -> success/error automatically when uncontrolled. */
  onPress?: (event: GestureResponderEvent) => void | Promise<unknown>;
  /** Visual variant. Default 'primary'. */
  variant?: ActionButtonVariant;
  /** Size tier (all tiers enforce >= 44pt touch target floor). Default 'md'. */
  size?: ActionButtonSize;
  /** Shorthand loading flag when uncontrolled. */
  loading?: boolean;
  /** Controlled state override. */
  state?: ActionState;
  /** Label shown and announced while pending. Default "Working...". */
  pendingLabel?: string;
  /** Label shown and announced after resolving. Default "Saved". */
  successLabel?: string;
  /** Label shown and announced after rejecting. Default "Failed · Retry". */
  errorLabel?: string;
  /** Auto-reset delay in ms after success before returning to idle. Default 1400. Pass 0 to stay settled. */
  resetMs?: number;
  /** Emit tactile haptics on press and settlement. Default true. */
  haptic?: boolean;
  /** Optional tactile weight override. */
  weight?: TactileWeight;
  /** Built-in label overrides. */
  labels?: Partial<ActionButtonLabels>;
  /** Notified whenever the state machine transitions. */
  onStateChange?: (state: ActionState) => void;
  /** Primary button label when children is omitted. */
  label?: string;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  children?: React.ReactNode;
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

function ErrorMark({ color }: { color: string }): React.ReactElement {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.errorCircle, { borderColor: color }]}
    >
      <View style={[styles.errorStem, { backgroundColor: color }]} />
      <View style={[styles.errorDot, { backgroundColor: color }]} />
    </View>
  );
}

function announce(message: string): void {
  if (!message) return;
  try {
    AccessibilityInfo?.announceForAccessibility?.(message);
  } catch {
    /* Screen reader API unavailable in this environment. */
  }
}

/**
 * Width-locked async tactile ActionButton for React Native:
 * spring press compression (`0.972` crisp), synchronous double-tap ref lock,
 * automatic `idle -> pending -> success -> error` Promise lifecycle, damped horizontal
 * error shake, AccessibilityInfo announcements, and >= 44pt touch target floor.
 */
export function ActionButton({
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  state,
  pendingLabel,
  successLabel,
  errorLabel,
  resetMs = 1400,
  haptic = true,
  weight,
  labels,
  onStateChange,
  label,
  disabled = false,
  onPressIn,
  onPressOut,
  style,
  labelStyle,
  children,
  accessibilityLabel,
  accessibilityState,
  ...rest
}: ActionButtonProps): React.ReactElement {
  const theme = useVersevaTheme();
  const L: ActionButtonLabels = { ...ACTION_BUTTON_LABELS, ...labels };
  const pendingText = pendingLabel ?? L.pending;
  const successText = successLabel ?? L.success;
  const errorText = errorLabel ?? L.error;

  const isControlled = state !== undefined;
  const [internalState, setInternalState] = React.useState<ActionState>('idle');
  const activeState: ActionState = isControlled ? state : loading ? 'pending' : internalState;

  const [idleWidth, setIdleWidth] = React.useState<number | undefined>(undefined);

  const mountedRef = React.useRef(true);
  const runIdRef = React.useRef(0);
  const inFlightRef = React.useRef(false);
  const resetTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevControlledRef = React.useRef<ActionState | undefined>(state);
  const prevAnnouncedRef = React.useRef<ActionState>('idle');

  const scaleAnim = React.useRef(new Animated.Value(1)).current;
  const shakeAnim = React.useRef(new Animated.Value(0)).current;

  const clearResetTimer = React.useCallback(() => {
    if (resetTimerRef.current !== null) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearResetTimer();
    };
  }, [clearResetTimer]);

  const runErrorShake = React.useCallback(() => {
    const px = theme.tactileProfile.shakePx;
    if (theme.reducedMotion || px <= 0) {
      shakeAnim.setValue(0);
      return;
    }
    const stepMs = Math.max(35, Math.round(theme.motion.durations.dur3 / 6));
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: px, duration: stepMs, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -px, duration: stepMs, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: px * 0.6, duration: stepMs, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -px * 0.35, duration: stepMs, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: stepMs, useNativeDriver: true }),
    ]).start();
  }, [theme.reducedMotion, theme.tactileProfile.shakePx, theme.motion.durations.dur3, shakeAnim]);

  React.useEffect(() => {
    if (!isControlled) {
      prevControlledRef.current = undefined;
      return;
    }
    const prev = prevControlledRef.current;
    prevControlledRef.current = state;
    if (prev === state || prev === undefined) return;
    if (haptic) {
      if (state === 'success') {
        triggerNativeHaptic('success', { reducedMotion: theme.reducedMotion, weight: weight ?? theme.tactile });
      } else if (state === 'error') {
        triggerNativeHaptic('error', { reducedMotion: theme.reducedMotion, weight: weight ?? theme.tactile });
      }
    }
    if (state === 'error') runErrorShake();
    onStateChange?.(state);
  }, [isControlled, state, haptic, weight, theme.reducedMotion, theme.tactile, onStateChange, runErrorShake]);

  React.useEffect(() => {
    if (prevAnnouncedRef.current === activeState) return;
    prevAnnouncedRef.current = activeState;
    if (activeState === 'pending') announce(pendingText);
    else if (activeState === 'success') announce(successText);
    else if (activeState === 'error') announce(errorText);
  }, [activeState, pendingText, successText, errorText]);

  const transition = React.useCallback(
    (next: ActionState) => {
      if (!isControlled) setInternalState(next);
      onStateChange?.(next);
    },
    [isControlled, onStateChange],
  );

  const handleLayout = React.useCallback(
    (e: LayoutChangeEvent) => {
      if (activeState !== 'idle') return;
      const w = Math.ceil(e.nativeEvent.layout.width);
      if (w > 0) setIdleWidth(w);
    },
    [activeState],
  );

  const handlePressIn = React.useCallback(
    (e: GestureResponderEvent) => {
      onPressIn?.(e);
      if (disabled || activeState === 'pending' || inFlightRef.current || theme.reducedMotion) return;
      Animated.spring(scaleAnim, {
        toValue: theme.tactileProfile.pressScale,
        stiffness: theme.motion.spring.snappy.stiffness,
        damping: theme.motion.spring.snappy.damping,
        mass: theme.motion.spring.snappy.mass,
        overshootClamping: true,
        useNativeDriver: true,
      }).start();
    },
    [
      onPressIn,
      disabled,
      activeState,
      theme.reducedMotion,
      theme.tactileProfile.pressScale,
      theme.motion.spring.snappy,
      scaleAnim,
    ],
  );

  const handlePressOut = React.useCallback(
    (e: GestureResponderEvent) => {
      onPressOut?.(e);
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
    },
    [onPressOut, theme.reducedMotion, theme.motion.spring.snappy, scaleAnim],
  );

  const handlePress = React.useCallback(
    (e: GestureResponderEvent) => {
      if (disabled || activeState === 'pending' || inFlightRef.current) return;
      clearResetTimer();
      const hapticOpts = { reducedMotion: theme.reducedMotion, weight: weight ?? theme.tactile };
      if (haptic) triggerNativeHaptic('tap', hapticOpts);
      if (!onPress) return;

      let result: void | Promise<unknown>;
      try {
        result = onPress(e);
      } catch (err) {
        if (!isControlled) {
          transition('error');
          runErrorShake();
          if (haptic) triggerNativeHaptic('error', hapticOpts);
          return;
        }
        throw err;
      }

      if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
        if (isControlled) return;
        inFlightRef.current = true;
        const myRun = ++runIdRef.current;
        transition('pending');
        Promise.resolve(result).then(
          () => {
            if (runIdRef.current === myRun) inFlightRef.current = false;
            if (!mountedRef.current || runIdRef.current !== myRun) return;
            transition('success');
            if (haptic) triggerNativeHaptic('success', hapticOpts);
            if (resetMs > 0 && Number.isFinite(resetMs)) {
              resetTimerRef.current = setTimeout(() => {
                resetTimerRef.current = null;
                if (mountedRef.current && runIdRef.current === myRun) {
                  transition('idle');
                }
              }, resetMs);
            }
          },
          () => {
            if (runIdRef.current === myRun) inFlightRef.current = false;
            if (!mountedRef.current || runIdRef.current !== myRun) return;
            transition('error');
            runErrorShake();
            if (haptic) triggerNativeHaptic('error', hapticOpts);
          },
        );
      }
    },
    [
      disabled,
      activeState,
      clearResetTimer,
      theme.reducedMotion,
      theme.tactile,
      weight,
      haptic,
      onPress,
      isControlled,
      transition,
      runErrorShake,
      resetMs,
    ],
  );

  const isDisabled = Boolean(disabled);
  const isPending = activeState === 'pending';

  const palette = React.useMemo(() => {
    const c = theme.colors;
    if (isDisabled) {
      return {
        bg: c.disabledBg,
        border: c.disabledBorder,
        ink: c.disabledInk,
        shadow: undefined,
      };
    }
    let bg = c.accent;
    let border = c.accent;
    let ink = c.accentInk;
    let shadow: ViewStyle | undefined = theme.elevation.e1;

    if (variant === 'secondary') {
      bg = c.surface;
      border = c.secBorder;
      ink = c.text1;
    } else if (variant === 'ghost') {
      bg = c.accent2;
      border = c.accent2;
      ink = c.text1;
      shadow = undefined;
    } else if (variant === 'destructive') {
      bg = c.dangerSolid;
      border = c.dangerSolid;
      ink = c.dangerInk;
    }

    if (activeState === 'success') {
      border = c.successBorder;
      if (variant !== 'primary' && variant !== 'destructive') ink = c.success;
    } else if (activeState === 'error') {
      border = c.dangerBorder;
      if (variant !== 'primary' && variant !== 'destructive') {
        bg = c.dangerBg;
        ink = c.danger;
      }
    }

    return { bg, border, ink, shadow };
  }, [theme.colors, theme.elevation.e1, isDisabled, variant, activeState]);

  const containerStyle = React.useMemo<ViewStyle>(
    () => ({
      backgroundColor: palette.bg,
      borderColor: palette.border,
      borderRadius: theme.radius.btn,
      borderCurve: 'continuous',
      minWidth: activeState !== 'idle' ? idleWidth : undefined,
      opacity: isDisabled ? theme.opacity.disabled : 1,
      ...(palette.shadow ?? {}),
    }),
    [palette, theme.radius.btn, activeState, idleWidth, isDisabled, theme.opacity.disabled],
  );

  const textStyle = React.useMemo<TextStyle>(
    () => ({
      color: palette.ink,
      fontSize: size === 'sm' ? theme.typography.size.xs : size === 'lg' ? theme.typography.size.ui : theme.typography.size.sm,
      fontWeight: theme.typography.weight.button,
    }),
    [palette.ink, size, theme.typography.size.xs, theme.typography.size.sm, theme.typography.size.ui, theme.typography.weight.button],
  );

  const activeText =
    activeState === 'pending'
      ? pendingText
      : activeState === 'success'
        ? successText
        : errorText;

  const sizeStyle = size === 'sm' ? styles.sizeSm : size === 'lg' ? styles.sizeLg : styles.sizeMd;

  const idleContent =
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
    <Animated.View style={{ transform: [{ translateX: shakeAnim }, { scale: scaleAnim }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? (activeState === 'idle' ? label : activeText)}
        accessibilityState={{
          ...accessibilityState,
          disabled: isDisabled || isPending,
          busy: isPending,
        }}
        disabled={isDisabled}
        onLayout={handleLayout}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        style={[styles.base, sizeStyle, containerStyle, style]}
        {...rest}
      >
        {activeState === 'idle' ? (
          <View style={styles.slot}>{idleContent}</View>
        ) : (
          <View style={styles.slot}>
            {activeState === 'pending' ? (
              <ActivityIndicator size="small" color={palette.ink} />
            ) : activeState === 'success' ? (
              <CheckMark color={palette.ink} />
            ) : (
              <ErrorMark color={palette.ink} />
            )}
            <Text numberOfLines={1} style={[textStyle, labelStyle]}>
              {activeText}
            </Text>
          </View>
        )}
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
  slot: {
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
  errorCircle: {
    width: 15,
    height: 15,
    borderRadius: VERSEVA_RADIUS.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorStem: {
    width: 1.5,
    height: 5,
    borderRadius: 1,
    marginBottom: 1.5,
  },
  errorDot: {
    width: 2,
    height: 2,
    borderRadius: 1,
  },
});
