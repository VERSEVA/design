export type NativePlatformId = 'swift' | 'react-native' | 'kotlin';

export type DeviceChrome = 'iphone' | 'macos' | 'android-phone' | 'android-tablet';

export type TactileProfileId = 'subtle' | 'standard' | 'expressive';

export type HapticPatternId = 'tap' | 'detent' | 'tick' | 'success' | 'error' | 'warning';

export type ScenarioId = 'workspace' | 'security' | 'optics';

export interface NativeSectionSpec {
  id: string;
  label: string;
  icon: string;
  children: ReadonlyArray<{ id: string; label: string }>;
}

export interface ViewportOption {
  id: DeviceChrome;
  label: string;
  osTag: string;
  specLabel: string;
  frame: 'phone' | 'desktop' | 'tablet';
  statusTime: string;
}

export interface HeroMetricSpec {
  label: string;
  value: string;
  delta: string;
  caption: string;
  points: ReadonlyArray<number>;
}

export interface MaterialModeOption {
  id: string;
  label: string;
  badge: string;
  apiCall: string;
  surfaceMode: 'glass' | 'soft-blur' | 'solid';
}

export interface TactileProfileOption {
  id: TactileProfileId;
  label: string;
  codeValue: string;
  pressScale: number;
  shakePx: number;
}

export interface HapticSpec {
  pattern: HapticPatternId;
  label: string;
  api: string;
  fallback: string;
  webMs: ReadonlyArray<number>;
}

export interface ScenarioSpec {
  id: ScenarioId;
  label: string;
  fileName: string;
  code: string;
}

export interface SurfaceSpecimenSpec {
  id: 'bento' | 'well' | 'pill' | 'concentric';
  name: string;
  symbol: string;
  tier: string;
  code: string;
}

export interface TactileLayerSpec {
  layer: number;
  id: string;
  name: string;
  symbol: string;
  meta: string;
  code: string;
}

export interface TokenSymbolRow {
  role: string;
  symbol: string;
  dark: string;
  light: string;
  cssVar?: string;
}

export interface BoundaryItem {
  label: string;
  value: string;
  state: 'emitted' | 'platform';
}

export interface PackageRow {
  entry: string;
  contents: string;
  meta: string;
}

export interface InstallStep {
  title: string;
  cmd: string;
}

export interface WorkspaceRowItem {
  id: string;
  title: string;
  meta: string;
  status: 'active' | 'review';
  metric: string;
}

export interface PlatformShowcaseConfig {
  id: NativePlatformId;
  path: string;
  title: string;
  packageName: string;
  runtimeFloor: string;
  emitterCmd: string;
  testCmd: string;
  langLabel: string;
  badges: ReadonlyArray<string>;
  viewports: ReadonlyArray<ViewportOption>;
  materialModes: ReadonlyArray<MaterialModeOption>;
  tactileProfiles: ReadonlyArray<TactileProfileOption>;
  haptics: ReadonlyArray<HapticSpec>;
  scenarios: ReadonlyArray<ScenarioSpec>;
  surfaces: ReadonlyArray<SurfaceSpecimenSpec>;
  tactileLayers: ReadonlyArray<TactileLayerSpec>;
  tokens: ReadonlyArray<TokenSymbolRow>;
  d12Boundary: ReadonlyArray<BoundaryItem>;
  packageTableTitle: string;
  packageRows: ReadonlyArray<PackageRow>;
  installSteps: ReadonlyArray<InstallStep>;
  heroMetric: HeroMetricSpec;
  workspaceRows: ReadonlyArray<WorkspaceRowItem>;
  workspaceKpis: ReadonlyArray<{ label: string; value: string; delta: string }>;
  securityTarget: {
    actionLabel: string;
    actionDone: string;
    actionPending: string;
    actionError: string;
    holdLabel: string;
    holdDone: string;
    keyName: string;
    keyMask: string;
  };
}

export const NATIVE_SECTIONS: ReadonlyArray<NativeSectionSpec> = [
  {
    id: 'nat-play',
    label: 'UI/UX in play',
    icon: 'nat-play',
    children: [
      { id: 'playground', label: 'Live device playground' },
      { id: 'haptic-telemetry', label: 'Haptic telemetry' },
    ],
  },
  {
    id: 'nat-surfaces',
    label: 'Spatial surfaces',
    icon: 'nat-surfaces',
    children: [
      { id: 'surfaces', label: 'D12 surface kit' },
      { id: 'concentric', label: 'Concentric geometry' },
    ],
  },
  {
    id: 'nat-tactile',
    label: 'Tactile & haptics',
    icon: 'nat-tactile',
    children: [
      { id: 'tactile-layers', label: '5-layer tactile kit' },
      { id: 'haptic-matrix', label: '6 haptic patterns' },
    ],
  },
  {
    id: 'nat-tokens',
    label: 'Tokens & API',
    icon: 'nat-tokens',
    children: [
      { id: 'tokens', label: 'Generated symbols' },
      { id: 'package-map', label: 'Package surface' },
    ],
  },
  {
    id: 'nat-install',
    label: 'Install & verify',
    icon: 'nat-install',
    children: [
      { id: 'install', label: 'Setup & CI' },
    ],
  },
];
