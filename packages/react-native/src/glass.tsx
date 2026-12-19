import * as React from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { triggerNativeHaptic, type TactileWeight } from './haptics';
import { concentricRadius } from './state';
import { useVersevaTheme } from './theme';
import { VERSEVA_RADIUS, VERSEVA_SPACING } from './tokens.generated';

/** Tracks whether a surface is rendered inside a Z1/Z2 platter so GlassWell recesses automatically. */
export const SurfaceDepthContext = React.createContext<boolean>(false);

export type GlassTier = 'z1' | 'z2' | 'pill';

export interface ExpoGlassEffectLike {
  GlassView?: React.ComponentType<{
    glassEffectStyle?: 'clear' | 'regular';
    isInteractive?: boolean;
    tintColor?: string;
    style?: StyleProp<ViewStyle>;
    pointerEvents?: ViewProps['pointerEvents'];
  }>;
  isLiquidGlassAvailable?: () => boolean;
}

export interface ExpoBlurLike {
  BlurView?: React.ComponentType<{
    intensity?: number;
    tint?: 'light' | 'dark' | 'default' | 'systemMaterial' | 'systemChromeMaterial' | 'systemThinMaterial';
    style?: StyleProp<ViewStyle>;
    pointerEvents?: ViewProps['pointerEvents'];
  }>;
}

export interface NativeGlassConfig {
  expoGlassEffect?: ExpoGlassEffectLike | null;
  expoBlur?: ExpoBlurLike | null;
}

export type NativeMaterialsConfig = NativeGlassConfig;

interface ResolvedMaterials {
  expoGlassEffect: ExpoGlassEffectLike | null;
  expoBlur: ExpoBlurLike | null;
}

let cachedMaterials: ResolvedMaterials | null = null;
let materialsOverride: NativeGlassConfig | null = null;

function tryLoadMaterial<T>(id: string): T | null {
  try {
    const g = globalThis as { require?: (name: string) => unknown };
    const loader = typeof g.require === 'function' ? g.require : typeof require === 'function' ? require : null;
    if (!loader) return null;
    return loader(id) as T;
  } catch {
    return null;
  }
}

function resolveMaterialModules(): ResolvedMaterials {
  if (cachedMaterials) return cachedMaterials;
  const expoGlassEffect =
    materialsOverride && 'expoGlassEffect' in materialsOverride
      ? (materialsOverride.expoGlassEffect ?? null)
      : tryLoadMaterial<ExpoGlassEffectLike>('expo-glass-effect');
  const expoBlur =
    materialsOverride && 'expoBlur' in materialsOverride
      ? (materialsOverride.expoBlur ?? null)
      : tryLoadMaterial<ExpoBlurLike>('expo-blur');
  cachedMaterials = { expoGlassEffect, expoBlur };
  return cachedMaterials;
}

/**
 * Wires optional native glass/blur modules (`expo-glass-effect`, `expo-blur`) for Metro
 * static bundlers or deterministic tests. Merges partial configs; pass `null` to reset.
 */
export function configureNativeGlass(config: NativeGlassConfig | null): void {
  materialsOverride = config === null ? null : { ...(materialsOverride ?? {}), ...config };
  cachedMaterials = null;
}

/** Alias for `configureNativeGlass`. */
export const configureNativeMaterials = configureNativeGlass;

export interface NativeGlassBackdropProps {
  tier: GlassTier;
  reducedTransparency?: boolean;
  interactive?: boolean;
}

/**
 * Internal D12 material backdrop layer:
 * 1. Under reducedTransparency -> returns null (parent solid fallback carries surface).
 * 2. When `expo-glass-effect` is installed and liquid glass is available -> renders `GlassView`.
 * 3. When `expo-blur` is installed -> renders `BlurView` calibrated to tier (Z1 / Z2 / Pill).
 * 4. Otherwise -> returns null (parent solid fallback carries surface with zero crash).
 */
export function NativeGlassBackdrop({
  tier,
  reducedTransparency,
  interactive,
}: NativeGlassBackdropProps): React.ReactElement | null {
  const theme = useVersevaTheme();
  const isReduced = reducedTransparency ?? theme.reducedTransparency;
  if (isReduced) return null;

  const { expoGlassEffect, expoBlur } = resolveMaterialModules();
  if (expoGlassEffect?.GlassView) {
    let available = true;
    if (typeof expoGlassEffect.isLiquidGlassAvailable === 'function') {
      try {
        available = Boolean(expoGlassEffect.isLiquidGlassAvailable());
      } catch {
        available = false;
      }
    }
    if (available) {
      const GlassView = expoGlassEffect.GlassView;
      return (
        <GlassView
          pointerEvents="none"
          glassEffectStyle={tier === 'pill' ? 'clear' : 'regular'}
          isInteractive={Boolean(interactive)}
          tintColor={theme.materials.z1Tint}
          style={StyleSheet.absoluteFill}
        />
      );
    }
  }

  if (expoBlur?.BlurView) {
    const BlurView = expoBlur.BlurView;
    const intensity = tier === 'z2' ? 60 : tier === 'pill' ? 28 : 44;
    return (
      <BlurView
        pointerEvents="none"
        tint={theme.isDark ? 'dark' : 'light'}
        intensity={intensity}
        style={StyleSheet.absoluteFill}
      />
    );
  }

  return null;
}

/** Returns whether an optional native glass or blur module is currently active for non-reduced rendering. */
export function hasNativeGlassModule(): boolean {
  const { expoGlassEffect, expoBlur } = resolveMaterialModules();
  if (expoGlassEffect?.GlassView) {
    if (typeof expoGlassEffect.isLiquidGlassAvailable !== 'function') return true;
    try {
      if (expoGlassEffect.isLiquidGlassAvailable()) return true;
    } catch {
      /* Fall through to expo-blur check. */
    }
  }
  return Boolean(expoBlur?.BlurView);
}

/* ============================================================================
   BentoTile (Z1 / Z2 native Spatial Glass platter)
   ========================================================================= */

export interface BentoTileProps extends ViewProps {
  /** Optical frost plane. Default 'z1'. */
  tier?: 'z1' | 'z2';
  /** Applies default VERSEVA card spacing (`s4`). Default true. */
  padded?: boolean;
  /** Explicit border radius override. Defaults to `--r-bento` (20pt). */
  radius?: number;
  /** Forces opaque solid fallback regardless of OS preference. */
  reducedTransparency?: boolean;
  /** Optional press handler turning the platter into a tactile pressable surface. */
  onPress?: (event: GestureResponderEvent) => void;
  /** Disables interaction when `onPress` is supplied. */
  disabled?: boolean;
  /** Emit tap haptic when interactive. Default true. */
  haptic?: boolean;
  /** Tactile weight hint for haptics. */
  weight?: TactileWeight;
}

/**
 * D12 native Z1/Z2 Bento platter (`rBento: 20pt`). Uses `expo-glass-effect` or
 * `expo-blur` when installed, cleanly falls back to opaque solid `--glass-z1-solid` /
 * `--glass-z2-solid` under reduced transparency or when optional blur packages are absent,
 * and marks nested descendants via `SurfaceDepthContext` so child `GlassWell` surfaces recess.
 */
export function BentoTile({
  tier = 'z1',
  padded = true,
  radius,
  reducedTransparency,
  onPress,
  disabled = false,
  haptic = true,
  weight,
  style,
  children,
  ...rest
}: BentoTileProps): React.ReactElement {
  const theme = useVersevaTheme();
  const isReduced = reducedTransparency ?? theme.reducedTransparency;
  const nativeBlurActive = !isReduced && hasNativeGlassModule();
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  const borderRadius = radius ?? theme.radius.bento;
  const backgroundColor = nativeBlurActive
    ? theme.materials.z1Tint
    : tier === 'z2'
      ? theme.materials.z2Solid
      : theme.materials.z1Solid;
  const borderColor = isReduced
    ? theme.colors.hairlineStrong
    : tier === 'z2'
      ? theme.materials.z2Border
      : theme.materials.glassBorder;
  const shadow = tier === 'z2' ? theme.elevation.e2 : theme.elevation.e1;

  const containerStyle = React.useMemo<ViewStyle>(
    () => ({
      backgroundColor,
      borderColor,
      borderRadius,
      borderCurve: 'continuous',
      ...shadow,
      opacity: disabled ? theme.opacity.disabled : 1,
    }),
    [backgroundColor, borderColor, borderRadius, shadow, disabled, theme.opacity.disabled],
  );

  const handlePressIn = React.useCallback(() => {
    if (disabled || theme.reducedMotion) return;
    Animated.spring(scaleAnim, {
      toValue: theme.tactileProfile.pressScale,
      stiffness: theme.motion.spring.snappy.stiffness,
      damping: theme.motion.spring.snappy.damping,
      mass: theme.motion.spring.snappy.mass,
      overshootClamping: true,
      useNativeDriver: true,
    }).start();
  }, [disabled, theme.reducedMotion, theme.tactileProfile.pressScale, theme.motion.spring.snappy, scaleAnim]);

  const handlePressOut = React.useCallback(() => {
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

  const handlePress = React.useCallback(
    (e: GestureResponderEvent) => {
      if (disabled) return;
      if (haptic) {
        triggerNativeHaptic('tap', { reducedMotion: theme.reducedMotion, weight: weight ?? theme.tactile });
      }
      onPress?.(e);
    },
    [disabled, haptic, theme.reducedMotion, theme.tactile, weight, onPress],
  );

  const inner = (
    <SurfaceDepthContext.Provider value={true}>
      <NativeGlassBackdrop tier={tier} reducedTransparency={isReduced} interactive={Boolean(onPress)} />
      <View style={padded ? styles.tilePadded : styles.tileFlush}>{children}</View>
    </SurfaceDepthContext.Provider>
  );

  if (onPress) {
    return (
      <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={handlePress}
          style={[styles.tileBase, containerStyle, style]}
          {...rest}
        >
          {inner}
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <View style={[styles.tileBase, containerStyle, style]} {...rest}>
      {inner}
    </View>
  );
}

/* ============================================================================
   GlassWell (Top-level Z0 matte quartz vs nested recess inside Z1/Z2 platters)
   ========================================================================= */

export interface GlassWellProps extends ViewProps {
  /**
   * Explicitly sets top-level Z0 (`false`) vs nested platter recess (`true`).
   * Defaults to automatic detection via `SurfaceDepthContext`.
   */
  nested?: boolean;
  /** Applies calm reading padding suited for long-form prose and multi-field forms. */
  reading?: boolean;
  /** Forces opaque solid fallback regardless of OS preference. */
  reducedTransparency?: boolean;
}

/**
 * Calm optical well for reading prose, dense tables, and multi-field forms (Law 1).
 * Top-level wells on Z0 render on luminous matte quartz (`--glass-well`); wells nested
 * inside Z1/Z2 platters automatically recess on `--glass-well-nested` with concentric corners.
 */
export function GlassWell({
  nested,
  reading = false,
  reducedTransparency,
  style,
  children,
  ...rest
}: GlassWellProps): React.ReactElement {
  const theme = useVersevaTheme();
  const insidePlatter = React.useContext(SurfaceDepthContext);
  const isNested = nested ?? insidePlatter;
  const isReduced = reducedTransparency ?? theme.reducedTransparency;

  const backgroundColor = isReduced
    ? isNested
      ? theme.materials.wellNestedSolid
      : theme.materials.wellSolid
    : isNested
      ? theme.materials.wellNested
      : theme.materials.well;

  const borderColor = isReduced
    ? theme.colors.hairlineStrong
    : isNested
      ? theme.materials.wellNestedBorder
      : theme.materials.wellBorder;

  const borderRadius = isNested
    ? concentricRadius(theme.radius.bento, 1, theme.spacing.s3, theme.radius.md)
    : theme.radius.md;

  const wellStyle = React.useMemo<ViewStyle>(
    () => ({
      backgroundColor,
      borderColor,
      borderRadius,
      borderCurve: 'continuous',
    }),
    [backgroundColor, borderColor, borderRadius],
  );

  return (
    <View
      style={[styles.wellBase, reading ? styles.wellReading : styles.wellDefault, wellStyle, style]}
      {...rest}
    >
      {children}
    </View>
  );
}

/* ============================================================================
   CommandPill (Tier 3 Clear Crystal capsule, >= 44pt touch target)
   ========================================================================= */

export interface CommandPillProps extends Omit<PressableProps, 'style' | 'children'> {
  /** Optional text label rendered inside the pill. */
  label?: string;
  /** Highlights the capsule as active (neutral border emphasis per Law 3 accent budget). */
  active?: boolean;
  /** Forces opaque solid fallback regardless of OS preference. */
  reducedTransparency?: boolean;
  /** Emit tap haptic on press. Default true. */
  haptic?: boolean;
  /** Tactile weight hint for haptics. */
  weight?: TactileWeight;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
  children?: React.ReactNode;
}

/**
 * Tier 3 Clear Crystal floating command capsule (`rPill: 999`) with a 44pt minimum touch target.
 * Uses `expo-glass-effect` (`clear`) or `expo-blur` when installed, with clean solid fallback
 * under reduced transparency or when optional packages are absent.
 */
export function CommandPill({
  label,
  active = false,
  disabled = false,
  reducedTransparency,
  haptic = true,
  weight,
  onPress,
  onPressIn,
  onPressOut,
  style,
  labelStyle,
  children,
  accessibilityLabel,
  accessibilityState,
  ...rest
}: CommandPillProps): React.ReactElement {
  const theme = useVersevaTheme();
  const isReduced = reducedTransparency ?? theme.reducedTransparency;
  const nativeBlurActive = !isReduced && hasNativeGlassModule();
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  const backgroundColor = nativeBlurActive ? theme.materials.z1Tint : theme.materials.z2Solid;
  const borderColor = isReduced
    ? theme.colors.hairlineStrong
    : active
      ? theme.colors.text2
      : theme.materials.pillBorder;

  const pillSurfaceStyle = React.useMemo<ViewStyle>(
    () => ({
      backgroundColor,
      borderColor,
      borderRadius: theme.radius.pill,
      ...theme.elevation.e1,
      opacity: disabled ? theme.opacity.disabled : 1,
    }),
    [backgroundColor, borderColor, theme.radius.pill, theme.elevation.e1, disabled, theme.opacity.disabled],
  );

  const textColorStyle = React.useMemo<TextStyle>(
    () => ({
      color: disabled ? theme.colors.disabledInk : theme.colors.text1,
      fontSize: theme.typography.size.sm,
      fontWeight: theme.typography.weight.button,
    }),
    [disabled, theme.colors.disabledInk, theme.colors.text1, theme.typography.size.sm, theme.typography.weight.button],
  );

  const handlePressIn = React.useCallback(
    (e: GestureResponderEvent) => {
      onPressIn?.(e);
      if (disabled || theme.reducedMotion) return;
      Animated.spring(scaleAnim, {
        toValue: theme.tactileProfile.pressScale,
        stiffness: theme.motion.spring.snappy.stiffness,
        damping: theme.motion.spring.snappy.damping,
        mass: theme.motion.spring.snappy.mass,
        overshootClamping: true,
        useNativeDriver: true,
      }).start();
    },
    [onPressIn, disabled, theme.reducedMotion, theme.tactileProfile.pressScale, theme.motion.spring.snappy, scaleAnim],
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
      if (disabled) return;
      if (haptic) {
        triggerNativeHaptic('tap', { reducedMotion: theme.reducedMotion, weight: weight ?? theme.tactile });
      }
      onPress?.(e);
    },
    [disabled, haptic, theme.reducedMotion, theme.tactile, weight, onPress],
  );

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ ...accessibilityState, disabled: Boolean(disabled), selected: active }}
        disabled={Boolean(disabled)}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        style={[styles.pillBase, pillSurfaceStyle, style]}
        {...rest}
      >
        <SurfaceDepthContext.Provider value={true}>
          <NativeGlassBackdrop tier="pill" reducedTransparency={isReduced} interactive />
          <View style={styles.pillContent}>
            {children ?? (label ? <Text style={[textColorStyle, labelStyle]}>{label}</Text> : null)}
          </View>
        </SurfaceDepthContext.Provider>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  tileBase: {
    borderWidth: 1,
    overflow: 'hidden',
    borderRadius: VERSEVA_RADIUS.bento,
  },
  tilePadded: {
    padding: VERSEVA_SPACING.s4,
  },
  tileFlush: {
    padding: 0,
  },
  wellBase: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  wellDefault: {
    padding: VERSEVA_SPACING.s4,
  },
  wellReading: {
    paddingVertical: VERSEVA_SPACING.s5,
    paddingHorizontal: VERSEVA_SPACING.s5,
  },
  pillBase: {
    minHeight: VERSEVA_SPACING.rowH,
    minWidth: VERSEVA_SPACING.rowH,
    borderWidth: 1,
    overflow: 'hidden',
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pillContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: VERSEVA_SPACING.s2,
    paddingVertical: VERSEVA_SPACING.s2,
    paddingHorizontal: VERSEVA_SPACING.s4,
  },
});
