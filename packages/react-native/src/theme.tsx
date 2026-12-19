import * as React from 'react';
import { AccessibilityInfo, Platform, useColorScheme, Vibration } from 'react-native';
import { configureNativeHaptics, setGlobalReducedMotion } from './haptics';
import {
  VERSEVA_ELEVATION,
  VERSEVA_MATERIALS,
  VERSEVA_MOTION,
  VERSEVA_OPACITY,
  VERSEVA_RADIUS,
  VERSEVA_SPACING,
  VERSEVA_TACTILE,
  VERSEVA_THEMES,
  VERSEVA_TYPOGRAPHY,
  type VersevaColorMode,
  type VersevaColorPalette,
  type VersevaElevationScale,
  type VersevaMaterialTokens,
  type VersevaTactileIntensity,
  type VersevaTactileProfile,
  type VersevaThemeName,
} from './tokens.generated';

export { concentricRadius } from './state';

export interface VersevaThemeValue {
  readonly brand: VersevaThemeName;
  readonly mode: VersevaColorMode;
  readonly isDark: boolean;
  readonly tactile: VersevaTactileIntensity;
  readonly tactileProfile: VersevaTactileProfile;
  readonly reducedMotion: boolean;
  readonly reducedTransparency: boolean;
  readonly colors: VersevaColorPalette;
  readonly materials: VersevaMaterialTokens;
  readonly spacing: typeof VERSEVA_SPACING;
  readonly radius: typeof VERSEVA_RADIUS;
  readonly typography: typeof VERSEVA_TYPOGRAPHY;
  readonly motion: typeof VERSEVA_MOTION;
  readonly elevation: VersevaElevationScale;
  readonly opacity: typeof VERSEVA_OPACITY;
}

export interface VersevaProviderProps {
  /** Brand preset axis (independent of dark/light mode per Law 9). Default 'signature'. */
  brand?: VersevaThemeName;
  /** Appearance mode. 'system' follows OS color scheme and defaults to Light Studio Snow. */
  mode?: VersevaColorMode | 'system';
  /** 5-Layer Tactile intensity profile. Default 'crisp'. */
  tactile?: VersevaTactileIntensity;
  /** Explicit reduced-motion override. Defaults to OS AccessibilityInfo preference. */
  reducedMotion?: boolean;
  /** Explicit reduced-transparency override. Defaults to OS AccessibilityInfo preference. */
  reducedTransparency?: boolean;
  children?: React.ReactNode;
}

function buildThemeValue(
  brand: VersevaThemeName,
  mode: VersevaColorMode,
  tactile: VersevaTactileIntensity,
  reducedMotion: boolean,
  reducedTransparency: boolean,
): VersevaThemeValue {
  const safeBrand: VersevaThemeName = Object.prototype.hasOwnProperty.call(VERSEVA_THEMES, brand)
    ? brand
    : 'signature';
  return {
    brand: safeBrand,
    mode,
    isDark: mode === 'dark',
    tactile,
    tactileProfile: reducedMotion ? VERSEVA_TACTILE.reduced : VERSEVA_TACTILE[tactile],
    reducedMotion,
    reducedTransparency,
    colors: VERSEVA_THEMES[safeBrand][mode],
    materials: VERSEVA_MATERIALS[mode],
    spacing: VERSEVA_SPACING,
    radius: VERSEVA_RADIUS,
    typography: VERSEVA_TYPOGRAPHY,
    motion: VERSEVA_MOTION,
    elevation: VERSEVA_ELEVATION[mode],
    opacity: VERSEVA_OPACITY,
  };
}

/** Subscribes to OS Reduce Motion via React Native AccessibilityInfo. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    if (typeof AccessibilityInfo?.isReduceMotionEnabled === 'function') {
      void Promise.resolve(AccessibilityInfo.isReduceMotionEnabled())
        .then((enabled) => {
          if (active) setReduced(Boolean(enabled));
        })
        .catch(() => {});
    }
    let sub: { remove?: () => void } | undefined;
    try {
      sub = AccessibilityInfo?.addEventListener?.('reduceMotionChanged', (enabled) => {
        if (active) setReduced(Boolean(enabled));
      });
    } catch {
      /* Event listener unsupported in this environment. */
    }
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);

  return reduced;
}

/** Subscribes to OS Reduce Transparency via React Native AccessibilityInfo (iOS + supported runtimes). */
export function useReducedTransparency(): boolean {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    if (typeof AccessibilityInfo?.isReduceTransparencyEnabled === 'function') {
      void Promise.resolve(AccessibilityInfo.isReduceTransparencyEnabled())
        .then((enabled) => {
          if (active) setReduced(Boolean(enabled));
        })
        .catch(() => {});
    }
    let sub: { remove?: () => void } | undefined;
    try {
      sub = AccessibilityInfo?.addEventListener?.('reduceTransparencyChanged', (enabled) => {
        if (active) setReduced(Boolean(enabled));
      });
    } catch {
      /* Event listener unsupported on this platform. */
    }
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);

  return reduced;
}

/* Auto-wire required peer react-native Vibration + Platform.OS for Metro bundles
 * without overwriting explicit user overrides (e.g. expo-haptics). */
if (Vibration && typeof Vibration.vibrate === 'function') {
  configureNativeHaptics(
    { vibration: Vibration, platformOS: Platform?.OS },
    { fallbackOnly: true },
  );
}

const DEFAULT_THEME: VersevaThemeValue = buildThemeValue('signature', 'light', 'crisp', false, false);

export const VersevaThemeContext = React.createContext<VersevaThemeValue>(DEFAULT_THEME);

/**
 * Root theme provider resolving appearance mode, brand palette, tactile profile,
 * and AccessibilityInfo reduced-motion / reduced-transparency preferences.
 */
export function VersevaProvider({
  brand = 'signature',
  mode = 'system',
  tactile = 'crisp',
  reducedMotion,
  reducedTransparency,
  children,
}: VersevaProviderProps): React.ReactElement {
  const systemScheme = useColorScheme();
  const osReducedMotion = useReducedMotion();
  const osReducedTransparency = useReducedTransparency();

  const resolvedMode: VersevaColorMode =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;
  const resolvedReducedMotion = reducedMotion ?? osReducedMotion;
  const resolvedReducedTransparency = reducedTransparency ?? osReducedTransparency;

  React.useEffect(() => {
    if (Vibration && typeof Vibration.vibrate === 'function') {
      configureNativeHaptics(
        { vibration: Vibration, platformOS: Platform?.OS },
        { fallbackOnly: true },
      );
    }
  }, []);

  React.useEffect(() => {
    setGlobalReducedMotion(resolvedReducedMotion);
  }, [resolvedReducedMotion]);

  const value = React.useMemo(
    () =>
      buildThemeValue(
        brand,
        resolvedMode,
        tactile,
        resolvedReducedMotion,
        resolvedReducedTransparency,
      ),
    [brand, resolvedMode, tactile, resolvedReducedMotion, resolvedReducedTransparency],
  );

  return React.createElement(VersevaThemeContext.Provider, { value }, children);
}

/** Reads the active VERSEVA Design native theme tokens and accessibility flags. */
export function useVersevaTheme(): VersevaThemeValue {
  return React.useContext(VersevaThemeContext);
}
