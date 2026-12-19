import { NativePlatformPage } from './NativeStage';
import { NATIVE_SECTIONS, type PlatformShowcaseConfig } from './types';

export const RN_SECTIONS = NATIVE_SECTIONS;

export const RN_CONFIG: PlatformShowcaseConfig = {
  id: 'react-native',
  path: '/react-native',
  title: 'React Native',
  packageName: '@verseva/design-native',
  runtimeFloor: 'React 18+ · RN 0.74+ · Expo SDK 52+',
  emitterCmd: 'node bin/emit-rn-tokens.mjs',
  testCmd: 'npm run tokens:check:all && npm run typecheck',
  langLabel: 'TSX',
  badges: ['Expo + Bare RN', 'Metro-safe', '9 subpath exports', '0 TS errors'],
  viewports: [
    {
      id: 'iphone',
      label: 'iPhone 16 Pro',
      osTag: 'Expo iOS',
      specLabel: '393 x 852 · 19.5:9',
      frame: 'phone',
      statusTime: '9:41',
    },
    {
      id: 'android-phone',
      label: 'Galaxy S25',
      osTag: 'Expo Android',
      specLabel: '412 x 915 · 20:9',
      frame: 'phone',
      statusTime: '10:08',
    },
  ],
  materialModes: [
    {
      id: 'expo-glass',
      label: 'expo-glass-effect',
      badge: 'GlassView',
      apiCall: 'configureNativeGlass({ expoGlassEffect }) -> GlassView',
      surfaceMode: 'glass',
    },
    {
      id: 'expo-blur',
      label: 'expo-blur',
      badge: 'BlurView',
      apiCall: 'configureNativeGlass({ expoBlur }) -> BlurView(44)',
      surfaceMode: 'soft-blur',
    },
    {
      id: 'solid',
      label: 'Solid Fallback',
      badge: 'Zero peers',
      apiCall: 'VERSEVA_MATERIALS[mode].z1Solid',
      surfaceMode: 'solid',
    },
  ],
  tactileProfiles: [
    { id: 'subtle', label: 'Subtle', codeValue: 'tactile="subtle"', pressScale: 0.986, shakePx: 2.5 },
    { id: 'standard', label: 'Crisp', codeValue: 'tactile="crisp"', pressScale: 0.972, shakePx: 4 },
    { id: 'expressive', label: 'Expressive', codeValue: 'tactile="expressive"', pressScale: 0.955, shakePx: 5.5 },
  ],
  haptics: [
    {
      pattern: 'tap',
      label: 'Tap',
      api: 'ExpoHaptics.impactAsync(Light | Medium | Heavy)',
      fallback: "rnHaptic.trigger('impactMedium') / Vibration.vibrate(8)",
      webMs: [8],
    },
    {
      pattern: 'detent',
      label: 'Detent',
      api: 'ExpoHaptics.selectionAsync()',
      fallback: "rnHaptic.trigger('selection') / Vibration.vibrate(5)",
      webMs: [5],
    },
    {
      pattern: 'tick',
      label: 'Tick',
      api: 'ExpoHaptics.selectionAsync()',
      fallback: "rnHaptic.trigger('clockTick') / Vibration.vibrate(4)",
      webMs: [4],
    },
    {
      pattern: 'success',
      label: 'Success',
      api: 'ExpoHaptics.notificationAsync(Success)',
      fallback: "rnHaptic.trigger('notificationSuccess') / Vibration.vibrate([10, 40, 14])",
      webMs: [10, 40, 14],
    },
    {
      pattern: 'error',
      label: 'Error',
      api: 'ExpoHaptics.notificationAsync(Error)',
      fallback: "rnHaptic.trigger('notificationError') / Vibration.vibrate([18, 30, 18, 30, 24])",
      webMs: [18, 30, 18, 30, 24],
    },
    {
      pattern: 'warning',
      label: 'Warning',
      api: 'ExpoHaptics.notificationAsync(Warning)',
      fallback: "rnHaptic.trigger('notificationWarning') / Vibration.vibrate([12, 35, 12])",
      webMs: [12, 35, 12],
    },
  ],
  scenarios: [
    {
      id: 'workspace',
      label: 'Workspace',
      fileName: 'WorkspaceScreen.tsx',
      code: `import * as React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  BentoTile,
  CommandPill,
  FeedbackPill,
  GlassWell,
  VersevaProvider,
  triggerNativeHaptic,
  useFeedbackPill,
  useVersevaTheme,
} from '@verseva/design-native';
import { VERSEVA_SPACING } from '@verseva/design-native/tokens';

function WorkspaceContent() {
  const theme = useVersevaTheme();
  const pill = useFeedbackPill(1800);
  const [filter, setFilter] = React.useState<'all' | 'active'>('all');

  const selectFilter = (next: 'all' | 'active') => {
    setFilter(next);
    triggerNativeHaptic('detent', { weight: theme.tactile });
    pill.success(next === 'all' ? 'All OTA tracks' : 'Active tracks');
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.bg }]}>
      <View style={styles.filters}>
        <CommandPill label="All" active={filter === 'all'} onPress={() => selectFilter('all')} />
        <CommandPill label="Active" active={filter === 'active'} onPress={() => selectFilter('active')} />
      </View>

      <BentoTile tier="z1">
        <Text style={[styles.heading, { color: theme.colors.text1 }]}>
          Active sessions · 4,820
        </Text>
        <GlassWell>
          <Text style={[styles.meta, { color: theme.colors.text2 }]}>
            iOS + Android EAS Update #418 · 99.94% crash-free
          </Text>
        </GlassWell>
      </BentoTile>

      <FeedbackPill {...pill.props} />
    </View>
  );
}

export function WorkspaceScreen() {
  return (
    <VersevaProvider brand="signature" mode="system" tactile="crisp">
      <WorkspaceContent />
    </VersevaProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: VERSEVA_SPACING.s4, gap: VERSEVA_SPACING.s3 },
  filters: { flexDirection: 'row', gap: VERSEVA_SPACING.s2 },
  heading: { fontSize: 16, fontWeight: '600', marginBottom: VERSEVA_SPACING.s2 },
  meta: { fontSize: 14 },
});`,
    },
    {
      id: 'security',
      label: 'Security flow',
      fileName: 'SecurityActionSheet.tsx',
      code: `import * as React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  ActionButton,
  BentoTile,
  FeedbackPill,
  GlassWell,
  HoldButton,
  useFeedbackPill,
  useVersevaTheme,
} from '@verseva/design-native';
import { VERSEVA_SPACING } from '@verseva/design-native/tokens';

export function SecurityActionSheet({
  onSave,
  onRevoke,
}: {
  onSave: () => Promise<void>;
  onRevoke: () => Promise<void>;
}) {
  const theme = useVersevaTheme();
  const pill = useFeedbackPill(1800);

  const handleSave = async () => {
    pill.pending('Saving...');
    try {
      await onSave();
      pill.success('Webhook saved');
    } catch {
      pill.error('Failed · Retry', 2400);
      throw new Error('webhook_failed');
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.bg }]}>
      <BentoTile tier="z1">
        <GlassWell>
          <Text style={[styles.keyName, { color: theme.colors.text1 }]}>expo-ota-key-09</Text>
          <Text style={[styles.keyMask, { color: theme.colors.text2 }]}>expo_live_••••9a4c</Text>
        </GlassWell>

        <View style={styles.actions}>
          <ActionButton
            label="Save webhook"
            pendingLabel="Saving..."
            successLabel="Webhook saved"
            errorLabel="Failed · Retry"
            onPress={handleSave}
          />
          <HoldButton
            label="Hold to revoke token"
            confirmedLabel="Token revoked"
            duration={900}
            variant="destructive"
            onConfirm={async () => {
              await onRevoke();
              pill.success('Token revoked');
            }}
          />
        </View>
      </BentoTile>

      <FeedbackPill {...pill.props} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: VERSEVA_SPACING.s4 },
  keyName: { fontSize: 15, fontWeight: '600' },
  keyMask: { fontSize: 13 },
  actions: { marginTop: VERSEVA_SPACING.s3, gap: VERSEVA_SPACING.s2 },
});`,
    },
    {
      id: 'optics',
      label: 'D12 optics',
      fileName: 'GlassAdapterSetup.tsx',
      code: `import * as ExpoBlur from 'expo-blur';
import * as ExpoGlassEffect from 'expo-glass-effect';
import * as ExpoHaptics from 'expo-haptics';
import { StyleSheet, Text, View } from 'react-native';
import {
  BentoTile,
  CommandPill,
  GlassWell,
  VersevaProvider,
  concentricRadius,
  configureNativeGlass,
  configureNativeHaptics,
  useVersevaTheme,
} from '@verseva/design-native';
import { VERSEVA_RADIUS, VERSEVA_SPACING } from '@verseva/design-native/tokens';

configureNativeHaptics({ expoHaptics: ExpoHaptics });
configureNativeGlass({ expoGlassEffect: ExpoGlassEffect, expoBlur: ExpoBlur });

function OpticsPreview() {
  const theme = useVersevaTheme();
  const nestedRadius = concentricRadius(
    VERSEVA_RADIUS.bento,
    1,
    VERSEVA_SPACING.s3,
    VERSEVA_RADIUS.md,
  );

  return (
    <View style={[styles.stack, { backgroundColor: theme.colors.bg }]}>
      <BentoTile tier="z1">
        <GlassWell>
          <Text style={{ color: theme.colors.text1 }}>
            Nested GlassWell (r={Math.round(nestedRadius)}pt in Z1 BentoTile)
          </Text>
        </GlassWell>
      </BentoTile>

      <GlassWell>
        <Text style={{ color: theme.colors.text2 }}>Top-level Z0 matte quartz GlassWell</Text>
      </GlassWell>

      <CommandPill label="Z2 Clear Crystal Pill" onPress={() => {}} />
    </View>
  );
}

export function GlassAdapterSetup() {
  return (
    <VersevaProvider brand="signature" mode="system" tactile="crisp">
      <OpticsPreview />
    </VersevaProvider>
  );
}

const styles = StyleSheet.create({
  stack: { flex: 1, padding: VERSEVA_SPACING.s4, gap: VERSEVA_SPACING.s3 },
});`,
    },
  ],
  surfaces: [
    {
      id: 'bento',
      name: 'BentoTile',
      symbol: 'BentoTile (tier="z1" | "z2")',
      tier: 'Z1 / Z2 · r=20pt',
      code: `<BentoTile tier="z1" padded>
  <GlassWell>
    <Text style={styles.body}>Auto-nested via SurfaceDepthContext</Text>
  </GlassWell>
</BentoTile>`,
    },
    {
      id: 'well',
      name: 'GlassWell',
      symbol: 'GlassWell + SurfaceDepthContext',
      tier: 'Z0 quartz / Z1 recess',
      code: `<GlassWell reading>
  <Text style={styles.body}>Auto-recesses inside BentoTile</Text>
</GlassWell>`,
    },
    {
      id: 'pill',
      name: 'CommandPill',
      symbol: 'CommandPill (rPill: 999)',
      tier: 'Pill · >= 44pt target',
      code: `<CommandPill
  label="Active"
  active={filter === 'active'}
  onPress={() => setFilter('active')}
/>`,
    },
    {
      id: 'concentric',
      name: 'Concentric radius',
      symbol: 'concentricRadius(outer, border, pad, natural)',
      tier: 'rBento 20 · rInner 12',
      code: `import { concentricRadius } from '@verseva/design-native/state';

const r = concentricRadius(
  VERSEVA_RADIUS.bento,
  1,
  VERSEVA_SPACING.s3,
  VERSEVA_RADIUS.md,
);`,
    },
  ],
  tactileLayers: [
    {
      layer: 1,
      id: 'press-haptics',
      name: 'Press & Haptics',
      symbol: 'VERSEVA_TACTILE.crisp + triggerNativeHaptic()',
      meta: '0.972 scale · 3-tier bridge',
      code: `triggerNativeHaptic('tap', {
  weight: theme.tactile,
  reducedMotion: theme.reducedMotion,
});`,
    },
    {
      layer: 2,
      id: 'async-action',
      name: 'Async Action',
      symbol: 'ActionButton',
      meta: 'Width-locked · 4px shake',
      code: `<ActionButton
  label="Save webhook"
  pendingLabel="Saving..."
  successLabel="Webhook saved"
  onPress={saveWebhook}
/>`,
    },
    {
      layer: 3,
      id: 'destructive-hold',
      name: 'Destructive Hold',
      symbol: 'HoldButton',
      meta: '900ms · 25/50/75% ticks',
      code: `<HoldButton
  label="Hold to revoke token"
  duration={900}
  variant="destructive"
  onConfirm={revokeToken}
/>`,
    },
    {
      layer: 4,
      id: 'surface-state',
      name: 'Surface & State',
      symbol: 'BentoTile · GlassWell · CommandPill · /state',
      meta: 'SurfaceDepthContext · zero DOM',
      code: `<BentoTile tier="z1">
  <GlassWell>
    <CommandPill label="Active" active onPress={toggle} />
  </GlassWell>
</BentoTile>`,
    },
    {
      layer: 5,
      id: 'floating-feedback',
      name: 'Floating Feedback',
      symbol: 'FeedbackPill + useFeedbackPill()',
      meta: 'Z2 pill · AccessibilityInfo',
      code: `const pill = useFeedbackPill(1800);
pill.success('Webhook saved');
<FeedbackPill {...pill.props} />`,
    },
  ],
  tokens: [
    { role: 'Canvas (Z0)', symbol: 'theme.colors.bg', dark: '#070809', light: '#F6F7F8', cssVar: '--bg' },
    { role: 'Surface', symbol: 'theme.colors.surface', dark: '#111214', light: '#FFFFFF', cssVar: '--surface' },
    { role: 'Primary Ink', symbol: 'theme.colors.text1', dark: '#F4F5F7', light: '#0C0D0F', cssVar: '--text-1' },
    { role: 'Secondary Ink', symbol: 'theme.colors.text2', dark: '#C6C7CA', light: '#434548', cssVar: '--text-2' },
    { role: 'Accent', symbol: 'theme.colors.accent', dark: '#D92B24', light: '#C42B21', cssVar: '--accent' },
    { role: 'Danger', symbol: 'theme.colors.danger', dark: '#F2ABA0', light: '#9B1C42', cssVar: '--danger' },
    { role: 'Success', symbol: 'theme.colors.success', dark: '#8FCEA8', light: '#2C6E4B', cssVar: '--success' },
    { role: 'Bento Radius', symbol: 'VERSEVA_RADIUS.bento', dark: '20pt', light: '20pt' },
    { role: 'Inner Radius', symbol: 'VERSEVA_RADIUS.inner', dark: '12pt', light: '12pt' },
    { role: 'Pill Radius', symbol: 'VERSEVA_RADIUS.pill', dark: '999', light: '999' },
    { role: 'Base Gap', symbol: 'VERSEVA_SPACING.s4', dark: '16pt', light: '16pt' },
    { role: 'Crisp Press Scale', symbol: 'VERSEVA_TACTILE.crisp.pressScale', dark: '0.972', light: '0.972' },
  ],
  d12Boundary: [
    {
      label: '5 Themes x 2 Modes',
      value: 'VERSEVA_THEMES (signature, cobalt, forest, slate, violet)',
      state: 'emitted',
    },
    {
      label: 'VERSEVA_MATERIALS Fallbacks',
      value: 'z1Solid, z2Solid, well, wellNested, blurZ1/Z2/Pill',
      state: 'emitted',
    },
    {
      label: 'VERSEVA_RADIUS.pill (999)',
      value: 'bento (20), inner (12), btn (14), pill (999)',
      state: 'emitted',
    },
    {
      label: 'Pure /state Machines',
      value: '7 zero-DOM modules + concentricRadius',
      state: 'emitted',
    },
    {
      label: 'GlassView / BlurView Adapters',
      value: 'expo-glass-effect -> expo-blur -> solid fallback',
      state: 'platform',
    },
    {
      label: 'Expo / RN Haptics Bridge',
      value: 'expo-haptics -> rn-haptic-feedback -> Vibration',
      state: 'platform',
    },
  ],
  packageTableTitle: 'Subpath exports (@verseva/design-native)',
  packageRows: [
    {
      entry: '@verseva/design-native',
      contents: 'Full component, theme, token, glass, haptic, and state barrel',
      meta: 'Root barrel',
    },
    {
      entry: '@verseva/design-native/tokens',
      contents: 'VERSEVA_THEMES, VERSEVA_MATERIALS, VERSEVA_SPACING, VERSEVA_RADIUS, VERSEVA_TYPOGRAPHY, VERSEVA_MOTION, VERSEVA_TACTILE, VERSEVA_ELEVATION',
      meta: 'Generated',
    },
    {
      entry: '@verseva/design-native/theme',
      contents: 'VersevaProvider, VersevaThemeContext, useVersevaTheme, useReducedMotion, useReducedTransparency',
      meta: 'RN + Expo',
    },
    {
      entry: '@verseva/design-native/glass',
      contents: 'BentoTile, GlassWell, CommandPill, SurfaceDepthContext, NativeGlassBackdrop, configureNativeGlass',
      meta: 'D12 Glass',
    },
    {
      entry: '@verseva/design-native/haptics',
      contents: 'triggerNativeHaptic, detectHapticBackend, configureNativeHaptics, HAPTIC_PATTERNS',
      meta: '3-tier bridge',
    },
    {
      entry: '@verseva/design-native/action-button',
      contents: 'ActionButton (width-locked async lifecycle, double-tap guard, error shake)',
      meta: 'Layer 2',
    },
    {
      entry: '@verseva/design-native/hold-button',
      contents: 'HoldButton (900ms fill, 25/50/75% ticks, Hold longer recovery)',
      meta: 'Layer 3',
    },
    {
      entry: '@verseva/design-native/feedback-pill',
      contents: 'FeedbackPill, useFeedbackPill (floating Z2 pill + AccessibilityInfo)',
      meta: 'Layer 5',
    },
    {
      entry: '@verseva/design-native/state',
      contents: 'concentricRadius + activity, bounded, combobox, command, console, date-range, widget',
      meta: 'Zero DOM',
    },
  ],
  installSteps: [
    {
      title: 'Install Expo packages',
      cmd: `npm install @verseva/design-native
npx expo install expo-haptics expo-blur expo-glass-effect`,
    },
    {
      title: 'Wire Metro-safe adapters',
      cmd: `import * as ExpoHaptics from 'expo-haptics';
import * as ExpoBlur from 'expo-blur';
import * as ExpoGlassEffect from 'expo-glass-effect';
import { configureNativeGlass, configureNativeHaptics } from '@verseva/design-native';

configureNativeHaptics({ expoHaptics: ExpoHaptics });
configureNativeGlass({ expoGlassEffect: ExpoGlassEffect, expoBlur: ExpoBlur });`,
    },
    {
      title: 'Wrap with VersevaProvider',
      cmd: `import { VersevaProvider } from '@verseva/design-native';

export default function App() {
  return (
    <VersevaProvider brand="signature" mode="system" tactile="crisp">
      <RootNavigator />
    </VersevaProvider>
  );
}`,
    },
  ],
  heroMetric: {
    label: 'Crash-free sessions',
    value: '99.94%',
    delta: '+0.04%',
    caption: 'Expo SDK 52 · Hermes',
    points: [84, 86, 85, 89, 91, 90, 93, 95, 94, 97, 98, 99],
  },
  workspaceKpis: [
    { label: 'Active sessions', value: '4,820', delta: '+6.2%' },
    { label: 'Crash-free', value: '99.94%', delta: '+0.04%' },
  ],
  workspaceRows: [
    {
      id: 'ota-ios-418',
      title: 'iOS · EAS #418',
      meta: 'Expo 52 · Hermes',
      status: 'active',
      metric: '99.96%',
    },
    {
      id: 'ota-android-418',
      title: 'Android · EAS #418',
      meta: 'RN 0.76 · New Arch',
      status: 'active',
      metric: '99.91%',
    },
    {
      id: 'ota-rc-419',
      title: 'RC #419 · Staging',
      meta: 'expo-glass-effect',
      status: 'review',
      metric: '15%',
    },
  ],
  securityTarget: {
    actionLabel: 'Save webhook',
    actionDone: 'Webhook saved',
    actionPending: 'Saving...',
    actionError: 'Failed · Retry',
    holdLabel: 'Hold to revoke token',
    holdDone: 'Token revoked',
    keyName: 'expo-ota-key-09',
    keyMask: 'expo_live_••••9a4c',
  },
};

export function ReactNativePage() {
  return <NativePlatformPage config={RN_CONFIG} />;
}
