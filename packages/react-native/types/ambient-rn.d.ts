/**
 * Monorepo-only ambient declarations for react-native and optional native peer modules.
 * Referenced strictly by packages/react-native/tsconfig.json and excluded from npm
 * package `files` so consumer apps resolve 100% against real @types/react-native.
 */

declare function setTimeout(callback: (...args: unknown[]) => void, ms?: number): ReturnType<typeof Object> | number;
declare function clearTimeout(id?: unknown): void;
declare function setInterval(callback: (...args: unknown[]) => void, ms?: number): ReturnType<typeof Object> | number;
declare function clearInterval(id?: unknown): void;
declare const require: ((id: string) => unknown) | undefined;

declare module 'react-native' {
  import type * as React from 'react';

  export type ColorValue = string;
  export type DimensionValue = number | 'auto' | `${number}%` | null;
  export type Falsy = undefined | null | false | '';

  export type StyleProp<T> = T | Falsy | ReadonlyArray<StyleProp<T>>;

  export interface Insets {
    top?: number;
    left?: number;
    bottom?: number;
    right?: number;
  }

  export interface FlexStyle {
    alignContent?: 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'space-between' | 'space-around';
    alignItems?: 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'baseline';
    alignSelf?: 'auto' | 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'baseline';
    aspectRatio?: number | string;
    borderBottomWidth?: number;
    borderEndWidth?: number;
    borderLeftWidth?: number;
    borderRightWidth?: number;
    borderStartWidth?: number;
    borderTopWidth?: number;
    borderWidth?: number;
    bottom?: DimensionValue;
    columnGap?: number;
    direction?: 'inherit' | 'ltr' | 'rtl';
    display?: 'none' | 'flex';
    end?: DimensionValue;
    flex?: number;
    flexBasis?: DimensionValue;
    flexDirection?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
    flexGrow?: number;
    flexShrink?: number;
    flexWrap?: 'wrap' | 'nowrap' | 'wrap-reverse';
    gap?: number;
    height?: DimensionValue;
    justifyContent?: 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
    left?: DimensionValue;
    margin?: DimensionValue;
    marginBottom?: DimensionValue;
    marginEnd?: DimensionValue;
    marginHorizontal?: DimensionValue;
    marginLeft?: DimensionValue;
    marginRight?: DimensionValue;
    marginStart?: DimensionValue;
    marginTop?: DimensionValue;
    marginVertical?: DimensionValue;
    maxHeight?: DimensionValue;
    maxWidth?: DimensionValue;
    minHeight?: DimensionValue;
    minWidth?: DimensionValue;
    overflow?: 'visible' | 'hidden' | 'scroll';
    padding?: DimensionValue;
    paddingBottom?: DimensionValue;
    paddingEnd?: DimensionValue;
    paddingHorizontal?: DimensionValue;
    paddingLeft?: DimensionValue;
    paddingRight?: DimensionValue;
    paddingStart?: DimensionValue;
    paddingTop?: DimensionValue;
    paddingVertical?: DimensionValue;
    position?: 'absolute' | 'relative' | 'static';
    right?: DimensionValue;
    rowGap?: number;
    start?: DimensionValue;
    top?: DimensionValue;
    width?: DimensionValue;
    zIndex?: number;
  }

  export type TransformItem =
    | { perspective: number | Animated.Value | Animated.AnimatedInterpolation<number> }
    | { rotate: string | Animated.AnimatedInterpolation<string> }
    | { rotateX: string }
    | { rotateY: string }
    | { rotateZ: string }
    | { scale: number | Animated.Value | Animated.AnimatedInterpolation<number> }
    | { scaleX: number | Animated.Value | Animated.AnimatedInterpolation<number> }
    | { scaleY: number | Animated.Value | Animated.AnimatedInterpolation<number> }
    | { translateX: number | Animated.Value | Animated.AnimatedInterpolation<number> }
    | { translateY: number | Animated.Value | Animated.AnimatedInterpolation<number> };

  export interface ShadowStyleIOS {
    shadowColor?: ColorValue;
    shadowOffset?: { readonly width: number; readonly height: number };
    shadowOpacity?: number;
    shadowRadius?: number;
  }

  export interface ViewStyle extends FlexStyle, ShadowStyleIOS {
    backfaceVisibility?: 'visible' | 'hidden';
    backgroundColor?: ColorValue;
    borderBottomColor?: ColorValue;
    borderBottomEndRadius?: number;
    borderBottomLeftRadius?: number;
    borderBottomRightRadius?: number;
    borderBottomStartRadius?: number;
    borderColor?: ColorValue;
    borderCurve?: 'circular' | 'continuous';
    borderEndColor?: ColorValue;
    borderLeftColor?: ColorValue;
    borderRadius?: number;
    borderRightColor?: ColorValue;
    borderStartColor?: ColorValue;
    borderStyle?: 'solid' | 'dotted' | 'dashed';
    borderTopColor?: ColorValue;
    borderTopEndRadius?: number;
    borderTopLeftRadius?: number;
    borderTopRightRadius?: number;
    borderTopStartRadius?: number;
    elevation?: number;
    opacity?: number | Animated.Value | Animated.AnimatedInterpolation<number>;
    pointerEvents?: 'box-none' | 'none' | 'box-only' | 'auto';
    transform?: ReadonlyArray<TransformItem>;
  }

  export interface TextStyle extends ViewStyle {
    color?: ColorValue;
    fontFamily?: string;
    fontSize?: number;
    fontStyle?: 'normal' | 'italic';
    fontVariant?: ReadonlyArray<'small-caps' | 'oldstyle-nums' | 'lining-nums' | 'tabular-nums' | 'proportional-nums'>;
    fontWeight?: 'normal' | 'bold' | '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';
    includeFontPadding?: boolean;
    letterSpacing?: number;
    lineHeight?: number;
    textAlign?: 'auto' | 'left' | 'right' | 'center' | 'justify';
    textDecorationLine?: 'none' | 'underline' | 'line-through' | 'underline line-through';
    textTransform?: 'none' | 'capitalize' | 'uppercase' | 'lowercase';
  }

  export type AccessibilityRole =
    | 'none'
    | 'button'
    | 'link'
    | 'search'
    | 'image'
    | 'keyboardkey'
    | 'text'
    | 'adjustable'
    | 'imagebutton'
    | 'header'
    | 'summary'
    | 'alert'
    | 'checkbox'
    | 'combobox'
    | 'menu'
    | 'menubar'
    | 'menuitem'
    | 'progressbar'
    | 'radio'
    | 'radiogroup'
    | 'scrollbar'
    | 'spinbutton'
    | 'switch'
    | 'tab'
    | 'tablist'
    | 'timer'
    | 'toolbar';

  export interface AccessibilityState {
    disabled?: boolean;
    selected?: boolean;
    checked?: boolean | 'mixed';
    busy?: boolean;
    expanded?: boolean;
  }

  export interface AccessibilityValue {
    min?: number;
    max?: number;
    now?: number;
    text?: string;
  }

  export interface AccessibilityProps {
    accessible?: boolean;
    accessibilityActions?: ReadonlyArray<{ name: string; label?: string }>;
    accessibilityElementsHidden?: boolean;
    accessibilityHint?: string;
    accessibilityLabel?: string;
    accessibilityLiveRegion?: 'none' | 'polite' | 'assertive';
    accessibilityRole?: AccessibilityRole;
    accessibilityState?: AccessibilityState;
    accessibilityValue?: AccessibilityValue;
    importantForAccessibility?: 'auto' | 'yes' | 'no' | 'no-hide-descendants';
  }

  export interface LayoutRectangle {
    x: number;
    y: number;
    width: number;
    height: number;
  }

  export interface LayoutChangeEvent {
    nativeEvent: {
      layout: LayoutRectangle;
    };
  }

  export interface GestureResponderEvent {
    nativeEvent: {
      locationX: number;
      locationY: number;
      pageX: number;
      pageY: number;
      timestamp: number;
    };
    preventDefault?: () => void;
    stopPropagation?: () => void;
  }

  export interface ViewProps extends AccessibilityProps {
    children?: React.ReactNode;
    style?: StyleProp<ViewStyle>;
    onLayout?: (event: LayoutChangeEvent) => void;
    pointerEvents?: 'box-none' | 'none' | 'box-only' | 'auto';
    testID?: string;
  }

  export interface TextProps extends AccessibilityProps {
    children?: React.ReactNode;
    style?: StyleProp<TextStyle>;
    numberOfLines?: number;
    ellipsizeMode?: 'head' | 'middle' | 'tail' | 'clip';
    selectable?: boolean;
    testID?: string;
  }

  export interface PressableStateCallbackType {
    readonly pressed: boolean;
  }

  export interface PressableProps extends Omit<ViewProps, 'style' | 'children'> {
    children?: React.ReactNode | ((state: PressableStateCallbackType) => React.ReactNode);
    style?: StyleProp<ViewStyle> | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>);
    disabled?: boolean | null;
    hitSlop?: Insets | number | null;
    onPress?: ((event: GestureResponderEvent) => void) | null;
    onPressIn?: ((event: GestureResponderEvent) => void) | null;
    onPressOut?: ((event: GestureResponderEvent) => void) | null;
    onLongPress?: ((event: GestureResponderEvent) => void) | null;
    delayLongPress?: number | null;
  }

  export interface ActivityIndicatorProps extends AccessibilityProps {
    animating?: boolean;
    color?: ColorValue;
    hidesWhenStopped?: boolean;
    size?: number | 'small' | 'large';
    style?: StyleProp<ViewStyle>;
    testID?: string;
  }

  export const View: React.ComponentType<ViewProps>;
  export const Text: React.ComponentType<TextProps>;
  export const Pressable: React.ComponentType<PressableProps>;
  export const ActivityIndicator: React.ComponentType<ActivityIndicatorProps>;

  export type ColorSchemeName = 'light' | 'dark' | null | undefined;
  export function useColorScheme(): ColorSchemeName;

  export interface EmitterSubscription {
    remove: () => void;
  }

  export const AccessibilityInfo: {
    isReduceMotionEnabled(): Promise<boolean>;
    isReduceTransparencyEnabled?: () => Promise<boolean>;
    addEventListener(
      eventName: 'reduceMotionChanged' | 'reduceTransparencyChanged' | 'screenReaderChanged',
      handler: (enabled: boolean) => void,
    ): EmitterSubscription;
    announceForAccessibility(announcement: string): void;
  };

  export const Platform: {
    readonly OS: 'ios' | 'android' | 'windows' | 'macos' | 'web';
    readonly Version: number | string;
    select<T>(specifics: Partial<Record<'ios' | 'android' | 'web' | 'default', T>>): T | undefined;
  };

  export const Vibration: {
    vibrate(pattern?: number | number[], repeat?: boolean): void;
    cancel(): void;
  };

  export type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle };
  export const StyleSheet: {
    create<T extends NamedStyles<T>>(styles: T): T;
    readonly absoluteFill: ViewStyle;
    readonly absoluteFillObject: ViewStyle;
    readonly hairlineWidth: number;
    flatten<T>(style?: StyleProp<T>): T;
  };

  export namespace Easing {
    export type EasingFunction = (value: number) => number;
    export const linear: EasingFunction;
    export function bezier(x1: number, y1: number, x2: number, y2: number): EasingFunction;
    export function out(easing: EasingFunction): EasingFunction;
    export const cubic: EasingFunction;
  }

  export namespace Animated {
    export interface EndResult {
      readonly finished: boolean;
    }
    export type EndCallback = (result: EndResult) => void;

    export interface CompositeAnimation {
      start(callback?: EndCallback): void;
      stop(): void;
      reset(): void;
    }

    export interface InterpolationConfigType<OutputT extends number | string> {
      inputRange: readonly number[];
      outputRange: readonly OutputT[];
      extrapolate?: 'extend' | 'identity' | 'clamp';
    }

    export class AnimatedInterpolation<OutputT extends number | string> {
      interpolate<NextT extends number | string>(config: InterpolationConfigType<NextT>): AnimatedInterpolation<NextT>;
    }

    export class Value {
      constructor(value: number);
      setValue(value: number): void;
      stopAnimation(callback?: (value: number) => void): void;
      interpolate<OutputT extends number | string>(config: InterpolationConfigType<OutputT>): AnimatedInterpolation<OutputT>;
    }

    export interface AnimatedViewStyle extends Omit<ViewStyle, 'width' | 'height'> {
      width?: DimensionValue | AnimatedInterpolation<string> | AnimatedInterpolation<number> | Value;
      height?: DimensionValue | AnimatedInterpolation<string> | AnimatedInterpolation<number> | Value;
    }

    export interface AnimatedViewProps extends Omit<ViewProps, 'style'> {
      style?: StyleProp<AnimatedViewStyle>;
    }

    export const View: React.ComponentType<AnimatedViewProps>;
    export const Text: React.ComponentType<TextProps>;

    export function timing(
      value: Value,
      config: {
        toValue: number;
        duration?: number;
        easing?: (value: number) => number;
        delay?: number;
        useNativeDriver: boolean;
      },
    ): CompositeAnimation;

    export function spring(
      value: Value,
      config: {
        toValue: number;
        stiffness?: number;
        damping?: number;
        mass?: number;
        speed?: number;
        bounciness?: number;
        overshootClamping?: boolean;
        useNativeDriver: boolean;
      },
    ): CompositeAnimation;

    export function sequence(animations: CompositeAnimation[]): CompositeAnimation;
    export function parallel(animations: CompositeAnimation[]): CompositeAnimation;
  }
}

declare module 'expo-haptics' {
  export const ImpactFeedbackStyle: {
    readonly Light: string;
    readonly Medium: string;
    readonly Heavy: string;
    readonly Rigid?: string;
    readonly Soft?: string;
  };
  export const NotificationFeedbackType: {
    readonly Success: string;
    readonly Warning: string;
    readonly Error: string;
  };
  export function impactAsync(style?: string): Promise<void>;
  export function notificationAsync(type?: string): Promise<void>;
  export function selectionAsync(): Promise<void>;
}

declare module 'react-native-haptic-feedback' {
  export interface HapticOptions {
    enableVibrateFallback?: boolean;
    ignoreAndroidSystemSettings?: boolean;
  }
  export function trigger(type: string, options?: HapticOptions): void;
  const fallback: {
    trigger(type: string, options?: HapticOptions): void;
  };
  export default fallback;
}

declare module 'expo-blur' {
  import type * as React from 'react';
  import type { ViewProps } from 'react-native';

  export type BlurTint = 'light' | 'dark' | 'default' | 'systemMaterial' | 'systemChromeMaterial' | 'systemThinMaterial';
  export interface BlurViewProps extends ViewProps {
    intensity?: number;
    tint?: BlurTint;
    experimentalBlurMethod?: 'none' | 'dimezisBlurView';
  }
  export const BlurView: React.ComponentType<BlurViewProps>;
}

declare module 'expo-glass-effect' {
  import type * as React from 'react';
  import type { ViewProps } from 'react-native';

  export type GlassStyle = 'clear' | 'regular';
  export interface GlassViewProps extends ViewProps {
    glassEffectStyle?: GlassStyle;
    isInteractive?: boolean;
    tintColor?: string;
  }
  export const GlassView: React.ComponentType<GlassViewProps>;
  export function isLiquidGlassAvailable(): boolean;
}
