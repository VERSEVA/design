import * as React from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { hasNativeGlassModule, NativeGlassBackdrop } from './glass';
import { FEEDBACK_PILL_LABELS, type FeedbackPillLabels } from './state';
import { useVersevaTheme } from './theme';
import { VERSEVA_RADIUS, VERSEVA_SPACING } from './tokens.generated';

export type FeedbackPillState = 'idle' | 'pending' | 'success' | 'error';

export interface FeedbackPillProps extends Omit<ViewProps, 'style'> {
  /** Lifecycle phase rendered by the pill. */
  state: FeedbackPillState;
  /** Short acknowledgement message. */
  label?: string;
  /** Explicit visibility toggle. Defaults to `state !== 'idle'`. */
  visible?: boolean;
  /** Optional dismiss handler; renders a compact close button with >= 44pt hit slop. */
  onDismiss?: () => void;
  /** Built-in label overrides. */
  labels?: Partial<FeedbackPillLabels>;
  /** Forces opaque solid Z2 fallback regardless of OS preference. */
  reducedTransparency?: boolean;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

export interface FeedbackPillController {
  state: FeedbackPillState;
  label: string;
  pending: (label: string) => void;
  success: (label: string, hideAfterMs?: number) => void;
  error: (label: string, hideAfterMs?: number) => void;
  clear: () => void;
  props: {
    state: FeedbackPillState;
    label: string;
    visible: boolean;
    onDismiss: () => void;
  };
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

function WarnMark({ color }: { color: string }): React.ReactElement {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.warnCircle, { borderColor: color }]}
    >
      <View style={[styles.warnStem, { backgroundColor: color }]} />
      <View style={[styles.warnDot, { backgroundColor: color }]} />
    </View>
  );
}

/**
 * Top floating Z2 acknowledgement pill for React Native:
 * renders D12 native Z2 glass chrome (with opaque solid fallback under reducedTransparency),
 * morphs cleanly across `idle` / `pending` / `success` / `error`, provides an accessible
 * dismiss button, and announces updates via `AccessibilityInfo.announceForAccessibility`.
 */
export function FeedbackPill({
  state,
  label,
  visible,
  onDismiss,
  labels,
  reducedTransparency,
  style,
  labelStyle,
  ...rest
}: FeedbackPillProps): React.ReactElement | null {
  const theme = useVersevaTheme();
  const L: FeedbackPillLabels = { ...FEEDBACK_PILL_LABELS, ...labels };
  const isVisible = visible ?? state !== 'idle';
  const isReduced = reducedTransparency ?? theme.reducedTransparency;
  const nativeBlurActive = !isReduced && hasNativeGlassModule();

  const [rendered, setRendered] = React.useState(isVisible);
  const [lastShown, setLastShown] = React.useState<{ state: FeedbackPillState; label?: string }>({
    state,
    label,
  });

  if (isVisible && !rendered) {
    setRendered(true);
  }
  if (isVisible && (lastShown.state !== state || lastShown.label !== label)) {
    setLastShown({ state, label });
  }

  const displayState = isVisible ? state : lastShown.state;
  const displayLabel = isVisible ? label : lastShown.label;

  const opacityAnim = React.useRef(new Animated.Value(isVisible ? 1 : 0)).current;
  const translateYAnim = React.useRef(new Animated.Value(isVisible ? 0 : -10)).current;
  const animRef = React.useRef<Animated.CompositeAnimation | null>(null);
  const lastAnnouncedRef = React.useRef<string>('');

  React.useEffect(() => {
    animRef.current?.stop();
    animRef.current = null;

    if (!isVisible) {
      lastAnnouncedRef.current = '';
      if (!rendered) return;
      if (theme.reducedMotion) {
        opacityAnim.setValue(0);
        translateYAnim.setValue(0);
        setRendered(false);
        return;
      }
      const exitAnim = Animated.parallel([
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: theme.motion.durations.durExit,
          useNativeDriver: true,
        }),
        Animated.timing(translateYAnim, {
          toValue: -10,
          duration: theme.motion.durations.durExit,
          useNativeDriver: true,
        }),
      ]);
      animRef.current = exitAnim;
      exitAnim.start(({ finished }) => {
        if (finished) setRendered(false);
      });
      return () => {
        animRef.current?.stop();
        animRef.current = null;
      };
    }

    const token = `${state}:${label ?? ''}`;
    if (label && lastAnnouncedRef.current !== token) {
      lastAnnouncedRef.current = token;
      try {
        AccessibilityInfo?.announceForAccessibility?.(label);
      } catch {
        /* Screen reader API unavailable in this environment. */
      }
    }

    if (theme.reducedMotion) {
      opacityAnim.setValue(1);
      translateYAnim.setValue(0);
      return;
    }

    const enterAnim = Animated.parallel([
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: theme.motion.durations.dur2,
        useNativeDriver: true,
      }),
      Animated.spring(translateYAnim, {
        toValue: 0,
        stiffness: theme.motion.spring.snappy.stiffness,
        damping: theme.motion.spring.snappy.damping,
        mass: theme.motion.spring.snappy.mass,
        overshootClamping: true,
        useNativeDriver: true,
      }),
    ]);
    animRef.current = enterAnim;
    enterAnim.start();
    return () => {
      animRef.current?.stop();
      animRef.current = null;
    };
  }, [
    isVisible,
    rendered,
    state,
    label,
    theme.reducedMotion,
    theme.motion.durations.dur2,
    theme.motion.durations.durExit,
    theme.motion.spring.snappy,
    opacityAnim,
    translateYAnim,
  ]);

  const borderColor =
    displayState === 'success'
      ? theme.colors.successBorder
      : displayState === 'error'
        ? theme.colors.dangerBorder
        : isReduced
          ? theme.colors.hairlineStrong
          : theme.materials.z2Border;

  const backgroundColor = nativeBlurActive ? theme.materials.z1Tint : theme.materials.z2Solid;
  const textColor = displayState === 'error' ? theme.colors.danger : theme.colors.text1;

  const pillSurfaceStyle = React.useMemo<ViewStyle>(
    () => ({
      backgroundColor,
      borderColor,
      borderRadius: theme.radius.pill,
      ...theme.elevation.e2,
    }),
    [backgroundColor, borderColor, theme.radius.pill, theme.elevation.e2],
  );

  const labelTextStyle = React.useMemo<TextStyle>(
    () => ({
      color: textColor,
      fontSize: theme.typography.size.sm,
      fontWeight: '500',
    }),
    [textColor, theme.typography.size.sm],
  );

  const dismissTextStyle = React.useMemo<TextStyle>(
    () => ({
      color: theme.colors.text2,
      fontSize: theme.typography.size.body,
      lineHeight: theme.typography.size.body,
    }),
    [theme.colors.text2, theme.typography.size.body],
  );

  if (!rendered) return null;

  return (
    <Animated.View
      pointerEvents={isVisible ? 'auto' : 'none'}
      accessibilityRole={displayState === 'error' ? 'alert' : 'summary'}
      accessibilityLiveRegion={displayState === 'error' ? 'assertive' : 'polite'}
      style={[
        styles.wrapper,
        {
          opacity: opacityAnim,
          transform: [{ translateY: translateYAnim }],
        },
        style,
      ]}
      {...rest}
    >
      <View style={[styles.pill, pillSurfaceStyle]}>
        <NativeGlassBackdrop tier="z2" reducedTransparency={isReduced} />
        <View style={styles.content}>
          {displayState === 'pending' ? (
            <ActivityIndicator size="small" color={theme.colors.text2} />
          ) : displayState === 'success' ? (
            <CheckMark color={theme.colors.success} />
          ) : displayState === 'error' ? (
            <WarnMark color={theme.colors.danger} />
          ) : null}
          {displayLabel ? (
            <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.label, labelTextStyle, labelStyle]}>
              {displayLabel}
            </Text>
          ) : null}
          {onDismiss && isVisible ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={L.dismiss}
              hitSlop={DISMISS_HIT_SLOP}
              onPress={onDismiss}
              style={styles.dismissBtn}
            >
              <Text style={dismissTextStyle}>×</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Animated.View>
  );
}

/**
 * Stateful controller hook for `<FeedbackPill>`:
 * `const pill = useFeedbackPill(); pill.pending('Saving...'); pill.success('Saved');`
 * Spread `pill.props` directly onto `<FeedbackPill {...pill.props} />`.
 */
export function useFeedbackPill(autoHideMs = 1800): FeedbackPillController {
  const [state, setState] = React.useState<FeedbackPillState>('idle');
  const [label, setLabel] = React.useState('');
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = React.useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  React.useEffect(() => clearTimer, [clearTimer]);

  const clear = React.useCallback(() => {
    clearTimer();
    setState('idle');
    setLabel('');
  }, [clearTimer]);

  const pending = React.useCallback(
    (nextLabel: string) => {
      clearTimer();
      setState('pending');
      setLabel(nextLabel);
    },
    [clearTimer],
  );

  const success = React.useCallback(
    (nextLabel: string, hideAfterMs?: number) => {
      clearTimer();
      setState('success');
      setLabel(nextLabel);
      const delay = hideAfterMs ?? autoHideMs;
      if (delay > 0 && Number.isFinite(delay)) {
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          setState('idle');
          setLabel('');
        }, delay);
      }
    },
    [clearTimer, autoHideMs],
  );

  const error = React.useCallback(
    (nextLabel: string, hideAfterMs?: number) => {
      clearTimer();
      setState('error');
      setLabel(nextLabel);
      if (hideAfterMs !== undefined && hideAfterMs > 0 && Number.isFinite(hideAfterMs)) {
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          setState('idle');
          setLabel('');
        }, hideAfterMs);
      }
    },
    [clearTimer],
  );

  const props = React.useMemo(
    () => ({
      state,
      label,
      visible: state !== 'idle',
      onDismiss: clear,
    }),
    [state, label, clear],
  );

  return { state, label, pending, success, error, clear, props };
}

const DISMISS_HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 };

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: VERSEVA_SPACING.s4,
    left: VERSEVA_SPACING.s4,
    right: VERSEVA_SPACING.s4,
    alignItems: 'center',
    zIndex: 85,
  },
  pill: {
    borderWidth: 1,
    borderRadius: VERSEVA_RADIUS.pill,
    overflow: 'hidden',
    maxWidth: 420,
    minHeight: 38,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: VERSEVA_SPACING.s2,
    paddingVertical: VERSEVA_SPACING.s2,
    paddingHorizontal: VERSEVA_SPACING.s3,
  },
  label: {
    flexShrink: 1,
  },
  dismissBtn: {
    width: 24,
    height: 24,
    borderRadius: VERSEVA_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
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
  warnCircle: {
    width: 15,
    height: 15,
    borderRadius: VERSEVA_RADIUS.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  warnStem: {
    width: 1.5,
    height: 5,
    borderRadius: 1,
    marginBottom: 1.5,
  },
  warnDot: {
    width: 2,
    height: 2,
    borderRadius: 1,
  },
});
