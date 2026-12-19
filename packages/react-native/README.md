# @verseva/design-native

React Native native port of **@verseva/design** (Spatial Glass 3.4, D12 Native Platform Boundary).

Provides deterministic generated design tokens across all 5 presets (`signature`, `cobalt`, `forest`, `slate`, `violet`) in Dark (`#070809`) and Light Studio Snow (`#F6F7F8`), D12 native material wrappers, a 5-layer tactile haptics bridge, width-locked async `ActionButton`, `900ms` destructive `HoldButton`, floating Z2 `FeedbackPill`, and pure platform-agnostic state modules.

## Install

### Expo

```bash
npm install @verseva/design-native
npx expo install expo-haptics expo-blur expo-glass-effect
```

`expo-haptics`, `expo-blur`, and `expo-glass-effect` are optional peer dependencies. `VersevaProvider` automatically wires React Native `Vibration.vibrate` + `Platform.OS` out of the box in Metro bundles, and falls back to opaque solid Spatial Glass surfaces when optional glass/blur packages are absent or unconfigured.

Wire optional Expo modules once at app entry (Metro-safe static imports):

```ts
import * as ExpoHaptics from 'expo-haptics';
import * as ExpoBlur from 'expo-blur';
import * as ExpoGlassEffect from 'expo-glass-effect';
import { configureNativeGlass, configureNativeHaptics } from '@verseva/design-native';

configureNativeHaptics({ expoHaptics: ExpoHaptics });
configureNativeGlass({ expoGlassEffect: ExpoGlassEffect, expoBlur: ExpoBlur });
```

### Bare React Native

```bash
npm install @verseva/design-native
# Optional native haptics bridge:
npm install react-native-haptic-feedback
```

```ts
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import { configureNativeHaptics } from '@verseva/design-native';

configureNativeHaptics({ rnHapticFeedback: ReactNativeHapticFeedback });
```

## Quick Start

Wrap your root navigator or screen tree in `VersevaProvider`. Appearance (`mode`), brand preset (`brand`), and tactile intensity (`tactile`) are independent axes (Law 9).

```tsx
import * as React from 'react';
import { Text, View } from 'react-native';
import {
  ActionButton,
  BentoTile,
  CommandPill,
  FeedbackPill,
  GlassWell,
  HoldButton,
  VersevaProvider,
  useFeedbackPill,
  useVersevaTheme,
} from '@verseva/design-native';

function WorkspaceScreen() {
  const theme = useVersevaTheme();
  const pill = useFeedbackPill(1800);

  const handleSave = async () => {
    pill.pending('Saving changes...');
    await new Promise((r) => setTimeout(r, 600));
    pill.success('Saved');
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.bg, padding: theme.spacing.s4 }}>
      <BentoTile>
        <Text style={{ color: theme.colors.text1, fontSize: theme.typography.size.h3 }}>
          Spatial Glass 3.4
        </Text>
        <GlassWell reading>
          <Text style={{ color: theme.colors.text2, fontSize: theme.typography.size.sm }}>
            Nested wells automatically recess inside Z1/Z2 platters with concentric corners.
          </Text>
        </GlassWell>
        <ActionButton label="Save changes" onPress={handleSave} />
        <HoldButton label="Hold to revoke key" onConfirm={() => pill.success('Key revoked')} />
      </BentoTile>

      <CommandPill label="Filter" onPress={() => pill.success('Filter applied')} />
      <FeedbackPill {...pill.props} />
    </View>
  );
}

export default function App() {
  return (
    <VersevaProvider brand="signature" mode="system" tactile="crisp">
      <WorkspaceScreen />
    </VersevaProvider>
  );
}
```

## D12 Native Material Strategy

- **Craft tokens (`VERSEVA_THEMES`, `VERSEVA_SPACING`, `VERSEVA_RADIUS`, `VERSEVA_TYPOGRAPHY`, `VERSEVA_MOTION`, `VERSEVA_TACTILE`, `VERSEVA_ELEVATION`)**: platform-invariant across Web, SwiftUI, Jetpack Compose, and React Native, generated from `tokens.css` + `themes/*.css` via `node bin/emit-rn-tokens.mjs`.
- **Native glass chrome (`BentoTile`, `CommandPill`, `FeedbackPill`)**: probes `expo-glass-effect` (iOS 26+ Liquid Glass) first, then `expo-blur` (`BlurView`), and automatically collapses to opaque solid tokens (`materials.z1Solid` / `materials.z2Solid` with `colors.hairlineStrong`) whenever OS Reduce Transparency (`AccessibilityInfo.isReduceTransparencyEnabled`) is active or optional blur packages are not installed.
- **Optical wells (`GlassWell`)**: top-level wells on Z0 render luminous matte quartz (`materials.well`), while wells nested inside a `BentoTile` or `CommandPill` automatically detect depth via `SurfaceDepthContext` and recess on `materials.wellNested` with `concentricRadius(...)`.

## Tactile Haptics Priority

`triggerNativeHaptic(pattern, options)` resolves engines in priority order:

1. `expo-haptics` (`impactAsync`, `notificationAsync`, `selectionAsync`)
2. `react-native-haptic-feedback` (`trigger`)
3. React Native `Vibration.vibrate` (auto-wired by `VersevaProvider` / `@verseva/design-native` in Metro)

All haptics are automatically suppressed when OS Reduce Motion is enabled or `reducedMotion: true` is passed. Because Metro bundles static ES imports rather than dynamic runtime `require(id)` strings, call `configureNativeHaptics` and `configureNativeGlass` once at startup (shown above) to opt in to optional Expo or Bare native packages while keeping zero hard dependencies.

## Pure State Subpath

All platform-agnostic state machines (`activity`, `bounded`, `combobox`, `command`, `console`, `date-range`, `widget`) and `concentricRadius` are available from `@verseva/design-native/state` with zero React Native or DOM dependencies:

```ts
import { concentricRadius, filterComboboxOptions, compareVersions } from '@verseva/design-native/state';
```

## Regenerating Tokens

From the monorepo root:

```bash
node bin/emit-rn-tokens.mjs
node bin/emit-rn-tokens.mjs --check
```
