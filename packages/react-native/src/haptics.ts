/**
 * 5-Layer Tactile Haptics bridge for React Native (@verseva/design-native).
 * Dynamically probes optional native haptic engines in priority order:
 *   1. expo-haptics (iOS Taptic Engine + Android HapticFeedback)
 *   2. react-native-haptic-feedback (Bare RN native bridge)
 *   3. react-native Vibration.vibrate (universal fallback)
 *
 * Strictly SSR/Jest/Node-safe: performs zero top-level native module imports
 * and suppresses all haptics whenever reduced motion is active.
 */

export type HapticPattern = 'tap' | 'detent' | 'tick' | 'success' | 'error' | 'warning';
export type TactileWeight = 'subtle' | 'crisp' | 'expressive';
export type HapticBackend = 'expo-haptics' | 'react-native-haptic-feedback' | 'vibration' | 'none';

export interface NativeHapticOptions {
  /** Suppresses haptics when OS or app reduced motion is active. */
  reducedMotion?: boolean;
  /** Scales impact weight for tap haptics. Default 'crisp'. */
  weight?: TactileWeight;
  /** Escalating milestone hint in Hz (parity with web react/haptics.ts). */
  pitchBoost?: number;
}

export const HAPTIC_PATTERNS: Readonly<Record<HapticPattern, readonly number[]>> = {
  tap: [8],
  detent: [5],
  tick: [4],
  success: [10, 40, 14],
  error: [18, 30, 18, 30, 24],
  warning: [12, 35, 12],
};

export interface ExpoHapticsLike {
  ImpactFeedbackStyle?: {
    Light?: string;
    Medium?: string;
    Heavy?: string;
  };
  NotificationFeedbackType?: {
    Success?: string;
    Warning?: string;
    Error?: string;
  };
  impactAsync?: (style?: string) => Promise<void> | void;
  notificationAsync?: (type?: string) => Promise<void> | void;
  selectionAsync?: () => Promise<void> | void;
}

export interface RnHapticFeedbackLike {
  trigger?: (
    type: string,
    options?: { enableVibrateFallback?: boolean; ignoreAndroidSystemSettings?: boolean },
  ) => void;
  default?: {
    trigger?: (
      type: string,
      options?: { enableVibrateFallback?: boolean; ignoreAndroidSystemSettings?: boolean },
    ) => void;
  };
}

export interface VibrationLike {
  vibrate?: (pattern?: number | number[], repeat?: boolean) => void;
}

export interface NativeHapticsConfig {
  expoHaptics?: ExpoHapticsLike | null;
  rnHapticFeedback?: RnHapticFeedbackLike | null;
  vibration?: VibrationLike | null;
  platformOS?: string;
}

export interface ConfigureHapticsOptions {
  /** When true, only fills unconfigured default slots so explicit user overrides always win. */
  fallbackOnly?: boolean;
}

interface ResolvedEngines {
  expoHaptics: ExpoHapticsLike | null;
  rnHapticFeedback: RnHapticFeedbackLike | null;
  vibration: VibrationLike | null;
  platformOS: string;
}

let cachedEngines: ResolvedEngines | null = null;
let defaultConfig: NativeHapticsConfig = {};
let overrideConfig: NativeHapticsConfig | null = null;
let globalReducedMotion = false;

function tryLoadModule<T>(id: string): T | null {
  try {
    const g = globalThis as { require?: (name: string) => unknown };
    const loader = typeof g.require === 'function' ? g.require : typeof require === 'function' ? require : null;
    if (!loader) return null;
    return loader(id) as T;
  } catch {
    return null;
  }
}

function resolveEngines(): ResolvedEngines {
  if (cachedEngines) return cachedEngines;

  const expoHaptics =
    overrideConfig && 'expoHaptics' in overrideConfig
      ? (overrideConfig.expoHaptics ?? null)
      : defaultConfig.expoHaptics ?? tryLoadModule<ExpoHapticsLike>('expo-haptics');

  const rnHapticFeedback =
    overrideConfig && 'rnHapticFeedback' in overrideConfig
      ? (overrideConfig.rnHapticFeedback ?? null)
      : defaultConfig.rnHapticFeedback ?? tryLoadModule<RnHapticFeedbackLike>('react-native-haptic-feedback');

  let vibration: VibrationLike | null;
  let platformOS =
    overrideConfig && 'platformOS' in overrideConfig && overrideConfig.platformOS
      ? overrideConfig.platformOS
      : defaultConfig.platformOS ?? 'unknown';

  if (overrideConfig && 'vibration' in overrideConfig) {
    vibration = overrideConfig.vibration ?? null;
  } else if (defaultConfig.vibration !== undefined) {
    vibration = defaultConfig.vibration ?? null;
  } else {
    const rn = tryLoadModule<{ Vibration?: VibrationLike; Platform?: { OS?: string } }>('react-native');
    vibration = rn?.Vibration ?? null;
    if (platformOS === 'unknown' && typeof rn?.Platform?.OS === 'string') {
      platformOS = rn.Platform.OS;
    }
  }

  cachedEngines = { expoHaptics, rnHapticFeedback, vibration, platformOS };
  return cachedEngines;
}

/**
 * Configures native haptic adapters for Metro-safe static wiring or deterministic tests.
 * Pass `{ fallbackOnly: true }` to populate default fallbacks without overwriting explicit
 * user overrides. Pass `null` to reset explicit overrides.
 */
export function configureNativeHaptics(
  config: NativeHapticsConfig | null,
  options?: ConfigureHapticsOptions,
): void {
  if (config === null) {
    if (options?.fallbackOnly) {
      defaultConfig = {};
    } else {
      overrideConfig = null;
    }
    cachedEngines = null;
    return;
  }
  if (options?.fallbackOnly) {
    defaultConfig = {
      ...defaultConfig,
      ...(config.expoHaptics !== undefined && defaultConfig.expoHaptics === undefined
        ? { expoHaptics: config.expoHaptics }
        : {}),
      ...(config.rnHapticFeedback !== undefined && defaultConfig.rnHapticFeedback === undefined
        ? { rnHapticFeedback: config.rnHapticFeedback }
        : {}),
      ...(config.vibration !== undefined && defaultConfig.vibration === undefined
        ? { vibration: config.vibration }
        : {}),
      ...(config.platformOS !== undefined && defaultConfig.platformOS === undefined
        ? { platformOS: config.platformOS }
        : {}),
    };
  } else {
    overrideConfig = { ...(overrideConfig ?? {}), ...config };
  }
  cachedEngines = null;
}

/** Syncs app-wide reduced motion state (called automatically by VersevaProvider). */
export function setGlobalReducedMotion(enabled: boolean): void {
  globalReducedMotion = Boolean(enabled);
}

/** Returns the active native haptic backend discovered in the current runtime. */
export function detectHapticBackend(): HapticBackend {
  const { expoHaptics, rnHapticFeedback, vibration } = resolveEngines();
  if (
    expoHaptics &&
    (typeof expoHaptics.impactAsync === 'function' ||
      typeof expoHaptics.notificationAsync === 'function' ||
      typeof expoHaptics.selectionAsync === 'function')
  ) {
    return 'expo-haptics';
  }
  const triggerFn = rnHapticFeedback?.trigger ?? rnHapticFeedback?.default?.trigger;
  if (typeof triggerFn === 'function') {
    return 'react-native-haptic-feedback';
  }
  if (typeof vibration?.vibrate === 'function') {
    return 'vibration';
  }
  return 'none';
}

function fireExpoHaptics(expo: ExpoHapticsLike, pattern: HapticPattern, weight: TactileWeight): boolean {
  try {
    if (pattern === 'tick' || pattern === 'detent') {
      if (typeof expo.selectionAsync === 'function') {
        void Promise.resolve(expo.selectionAsync()).catch(() => {});
        return true;
      }
      if (typeof expo.impactAsync === 'function') {
        const style = expo.ImpactFeedbackStyle?.Light ?? 'light';
        void Promise.resolve(expo.impactAsync(style)).catch(() => {});
        return true;
      }
      return false;
    }
    if (pattern === 'tap') {
      if (typeof expo.impactAsync === 'function') {
        const style =
          weight === 'subtle'
            ? (expo.ImpactFeedbackStyle?.Light ?? 'light')
            : weight === 'expressive'
              ? (expo.ImpactFeedbackStyle?.Heavy ?? 'heavy')
              : (expo.ImpactFeedbackStyle?.Medium ?? 'medium');
        void Promise.resolve(expo.impactAsync(style)).catch(() => {});
        return true;
      }
      return false;
    }
    if (typeof expo.notificationAsync === 'function') {
      const kind =
        pattern === 'success'
          ? (expo.NotificationFeedbackType?.Success ?? 'success')
          : pattern === 'warning'
            ? (expo.NotificationFeedbackType?.Warning ?? 'warning')
            : (expo.NotificationFeedbackType?.Error ?? 'error');
      void Promise.resolve(expo.notificationAsync(kind)).catch(() => {});
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

function fireRnHapticFeedback(
  mod: RnHapticFeedbackLike,
  pattern: HapticPattern,
  weight: TactileWeight,
): boolean {
  const trigger = mod.trigger ?? mod.default?.trigger;
  if (typeof trigger !== 'function') return false;
  const method =
    pattern === 'tick'
      ? 'clockTick'
      : pattern === 'detent'
        ? 'selection'
        : pattern === 'tap'
          ? weight === 'subtle'
            ? 'impactLight'
            : weight === 'expressive'
              ? 'impactHeavy'
              : 'impactMedium'
          : pattern === 'success'
            ? 'notificationSuccess'
            : pattern === 'warning'
              ? 'notificationWarning'
              : 'notificationError';
  try {
    trigger(method, { enableVibrateFallback: false, ignoreAndroidSystemSettings: false });
    return true;
  } catch {
    return false;
  }
}

function fireVibration(vib: VibrationLike, pattern: HapticPattern, platformOS: string): boolean {
  if (typeof vib.vibrate !== 'function') return false;
  const seq = HAPTIC_PATTERNS[pattern];
  if (!seq || seq.length === 0) return false;
  try {
    if (seq.length === 1) {
      vib.vibrate(seq[0]);
    } else if (platformOS === 'android') {
      vib.vibrate([0, ...seq]);
    } else {
      vib.vibrate([...seq]);
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Triggers a native tactile haptic pattern using the highest-fidelity available engine:
 * `expo-haptics` -> `react-native-haptic-feedback` -> RN `Vibration.vibrate`.
 * Silently suppressed and returns `'none'` when reduced motion is active or no engine is available.
 */
export function triggerNativeHaptic(pattern: HapticPattern, opts?: NativeHapticOptions): HapticBackend {
  if (opts?.reducedMotion === true || (opts?.reducedMotion !== false && globalReducedMotion)) {
    return 'none';
  }
  if (!Object.prototype.hasOwnProperty.call(HAPTIC_PATTERNS, pattern)) {
    return 'none';
  }
  const weight: TactileWeight = opts?.weight ?? 'crisp';
  const { expoHaptics, rnHapticFeedback, vibration, platformOS } = resolveEngines();

  if (expoHaptics && fireExpoHaptics(expoHaptics, pattern, weight)) {
    return 'expo-haptics';
  }
  if (rnHapticFeedback && fireRnHapticFeedback(rnHapticFeedback, pattern, weight)) {
    return 'react-native-haptic-feedback';
  }
  if (vibration && fireVibration(vibration, pattern, platformOS)) {
    return 'vibration';
  }
  return 'none';
}
