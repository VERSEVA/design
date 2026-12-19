import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { ActionButton } from '../../../react/action-button';
import { CopyButton } from '../../../react/copy-button';
import { FeedbackPill, useFeedbackPill } from '../../../react/feedback-pill';
import { isReducedMotion, stampOpticalContact, triggerHaptic, type TactileWeight } from '../../../react/haptics';
import { HoldButton } from '../../../react/hold-button';
import { isRtl } from '../../../react/inert';
import { BentoTile, CommandPill, GlassWell, SpatialStage } from '../../../react/spatial-glass';
import { version } from '../../../package.json';
import { SparkIcon } from '../shell/icons';
import { onStudioLink } from '../shell/router';
import { SpecimenGrid, SpecimenTile, tileIcon } from '../tiles/SpecimenTile';
import type {
  HapticPatternId,
  NativePlatformId,
  PlatformShowcaseConfig,
  ScenarioId,
  TactileProfileId,
} from './types';
import './native.css';

const PLATFORM_LINKS: ReadonlyArray<{ id: NativePlatformId; label: string; href: string }> = [
  { id: 'swift', label: 'SwiftUI', href: '/swift' },
  { id: 'react-native', label: 'React Native', href: '/react-native' },
  { id: 'kotlin', label: 'Kotlin Compose', href: '/kotlin' },
];

const ICON = {
  device: tileIcon(<><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M10 18h4" /></>),
  telemetry: tileIcon(<><path d="M3 12h4l2.5-6 4 12 2.5-6h5" /></>),
  surfaces: tileIcon(<><path d="m12 4 8 4-8 4-8-4z" /><path d="m4 12 8 4 8-4M4 16l8 4 8-4" /></>),
  concentric: tileIcon(<><rect x="3" y="3" width="18" height="18" rx="5" /><rect x="7.5" y="7.5" width="9" height="9" rx="2.5" /></>),
  layers: tileIcon(<><rect x="4" y="4" width="16" height="4" rx="1.5" /><rect x="4" y="10" width="16" height="4" rx="1.5" /><rect x="4" y="16" width="16" height="4" rx="1.5" /></>),
  haptics: tileIcon(<><circle cx="12" cy="12" r="3" /><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4" /></>),
  tokens: tileIcon(<><circle cx="8.5" cy="9" r="3.5" /><circle cx="15.5" cy="9" r="3.5" /><circle cx="12" cy="15.5" r="3.5" /></>),
  pkg: tileIcon(<><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="m12 12 8-4.5M12 12v9M12 12 4 7.5" /></>),
  install: tileIcon(<><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m7 9 3 3-3 3M13 15h4" /></>),
};

const SIGNAL_ICON = (
  <svg width="14" height="12" viewBox="0 0 14 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d="M2 10V8M5.5 10V6M9 10V4M12.5 10V2" />
  </svg>
);

const BATTERY_ICON = (
  <svg width="18" height="12" viewBox="0 0 18 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="1" y="2.5" width="13.5" height="7" rx="1.5" />
    <path d="M16.5 4.8v2.4" />
    <rect x="3" y="4.5" width="8.5" height="3" rx="0.6" fill="currentColor" stroke="none" />
  </svg>
);

const ROW_CHECK_ICON = (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3.2 8.5 6.6 11.8 12.8 4.6" />
  </svg>
);

const EMBLEM_MARK = (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 4.5 8 12.5 13 4.5" />
  </svg>
);

const KEY_ICON = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="8" cy="15" r="4" />
    <path d="m11 12 8-8M16 7l3 3M14 9l2 2" />
  </svg>
);

const DOCK_TABS: ReadonlyArray<{ id: ScenarioId; label: string; icon: ReactNode }> = [
  {
    id: 'workspace',
    label: 'Workspace',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
        <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
        <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" />
      </svg>
    ),
  },
  {
    id: 'security',
    label: 'Security',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z" />
        <path d="m9.5 12 1.8 1.8 3.6-3.8" />
      </svg>
    ),
  },
  {
    id: 'optics',
    label: 'Optics',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m12 4 8 4-8 4-8-4 8-4Z" />
        <path d="m4 12 8 4 8-4M4 16l8 4 8-4" />
      </svg>
    ),
  },
];

interface SecurityLogEntry {
  id: number;
  label: string;
  detail: string;
  tone: 'ok' | 'err' | 'warn' | 'neutral';
}

const INITIAL_SEC_EVENTS: ReadonlyArray<SecurityLogEntry> = [
  { id: 0, label: 'Credential verified', detail: 'Active', tone: 'ok' },
];

function buildSparkline(points: ReadonlyArray<number>): { linePath: string; areaPath: string; lastX: number; lastY: number } {
  const w = 240;
  const h = 44;
  const padX = 4;
  const padY = 6;
  const safe = points.length >= 2 ? points : [50, 50];
  let min = safe[0]!;
  let max = safe[0]!;
  for (const v of safe) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  const span = max - min || 1;
  const coords = safe.map((v, i) => {
    const x = padX + (i / (safe.length - 1)) * (w - padX * 2);
    const norm = (v - min) / span;
    const y = h - padY - norm * (h - padY * 2);
    return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
  });
  let linePath = `M ${coords[0]!.x} ${coords[0]!.y}`;
  for (let i = 1; i < coords.length; i++) {
    const prev = coords[i - 1]!;
    const cur = coords[i]!;
    const midX = Number(((prev.x + cur.x) / 2).toFixed(1));
    linePath += ` C ${midX} ${prev.y}, ${midX} ${cur.y}, ${cur.x} ${cur.y}`;
  }
  const last = coords[coords.length - 1]!;
  const areaPath = `${linePath} L ${last.x} ${h} L ${coords[0]!.x} ${h} Z`;
  return { linePath, areaPath, lastX: last.x, lastY: last.y };
}

type WorkspaceFilter = 'all' | 'active' | 'review';
type KeyState = 'active' | 'rotated' | 'revoked';
type ConcentricPresetId = 'bento' | 'sheet' | 'floor';

interface TelemetryEntry {
  id: number;
  time: string;
  pattern: HapticPatternId;
  source: string;
  api: string;
  fallback: string;
  webMs: ReadonlyArray<number>;
}

const CONCENTRIC_PRESETS: ReadonlyArray<{
  id: ConcentricPresetId;
  label: string;
  outer: string;
  border: string;
  pad: string;
  inner: string;
  mode: string;
}> = [
  { id: 'bento', label: 'Bento 20 / 7', outer: '20px', border: '1px', pad: '7px', inner: '12px', mode: 'Exact' },
  { id: 'sheet', label: 'Sheet 22 / 7', outer: '22px', border: '1px', pad: '7px', inner: '14px', mode: 'Exact' },
  { id: 'floor', label: 'Floor 20 / 12', outer: '20px', border: '1px', pad: '12px', inner: '10px', mode: 'Floor' },
];

const HOLD_MILESTONES_MS = [225, 450, 675] as const;

function toTactileWeight(id: TactileProfileId): TactileWeight {
  if (id === 'subtle') return 'subtle';
  if (id === 'expressive') return 'expressive';
  return 'crisp';
}

function patternBadgeTone(pattern: HapticPatternId): 'ok' | 'err' | 'warn' | 'neutral' {
  if (pattern === 'success') return 'ok';
  if (pattern === 'error') return 'err';
  if (pattern === 'warning') return 'warn';
  return 'neutral';
}

function pulseDurationBucket(ms: number): 's' | 'm' | 'l' {
  if (ms <= 8) return 's';
  if (ms <= 16) return 'm';
  return 'l';
}

function normalizeSwatchVar(cssVar?: string): string | undefined {
  if (!cssVar) return undefined;
  return cssVar === '--ok' ? '--success' : cssVar;
}

function formatEventTime(): string {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `${hh}:${mm}:${ss}.${ms}`;
}

function buildNativeAgentBrief(config: PlatformShowcaseConfig): string {
  const surfaceLines = config.surfaces.map((s) => `- ${s.name}: \`${s.symbol}\` (${s.tier})`);
  const tactileLines = config.tactileLayers.map((l) => `- L${l.layer} ${l.name}: \`${l.symbol}\` (${l.meta})`);
  const hapticLines = config.haptics.map((h) => `- ${h.pattern}: ${h.api} (fallback: ${h.fallback})`);
  const stepLines = config.installSteps.flatMap((step, i) => [
    `### ${i + 1}. ${step.title}`,
    '```',
    step.cmd,
    '```',
  ]);
  return [
    `# VERSEVA Design ${version} Native Agent Brief: ${config.title} (${config.path})`,
    '',
    `- Package: ${config.packageName}`,
    `- Runtime floor: ${config.runtimeFloor}`,
    `- Badges: ${config.badges.join(', ')}`,
    '',
    '## Install',
    ...stepLines,
    '',
    '## D12 Surfaces',
    ...surfaceLines,
    '',
    '## 5-Layer Tactile Kit',
    ...tactileLines,
    '',
    '## 6 Haptic Patterns',
    ...hapticLines,
    '',
    '## Hard Constraints (Law 13 D12)',
    '- Consume generated tokens directly; never hardcode hex or RGB literals.',
    '- Honor Reduce Transparency with opaque solid fills and hairline borders.',
    '- Honor Reduce Motion by disabling press scale, shake, and non-essential motion.',
    '- Keep nested surfaces concentric: rInner = max(rOuter / 2, rOuter - border - padding).',
    '',
    '## Verify Before Ship',
    '```sh',
    config.emitterCmd,
    config.testCmd,
    '```',
  ].join('\n');
}

async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* fall back to execCommand */
    }
  }
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false;
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.className = 'sr-only';
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
  }
}

interface SegOption<T extends string> {
  id: T;
  label: string;
}

function RadioSeg<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: ReadonlyArray<SegOption<T>>;
  value: T;
  onChange: (next: T) => void;
}) {
  const lblId = useId();
  const groupRef = useRef<HTMLDivElement>(null);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const dir = isRtl(e.currentTarget) ? -1 : 1;
    let next = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (index + dir + options.length) % options.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (index - dir + options.length) % options.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = options.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onChange(options[next]!.id);
    groupRef.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  };

  return (
    <div className="nat-ctrl">
      <span id={lblId} className="nat-ctrl-lbl">{label}</span>
      <div ref={groupRef} className="seg" role="radiogroup" aria-labelledby={lblId}>
        {options.map((opt, i) => {
          const checked = opt.id === value;
          return (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              onClick={() => onChange(opt.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function NativePlatformPage({ config }: { config: PlatformShowcaseConfig }) {
  const pill = useFeedbackPill(1900);
  const errorSwitchId = useId();

  const [scenarioId, setScenarioId] = useState<ScenarioId>(config.scenarios[0]?.id ?? 'workspace');
  const [viewportId, setViewportId] = useState(config.viewports[0]?.id ?? 'iphone');
  const [materialId, setMaterialId] = useState(config.materialModes[0]?.id ?? 'glass');
  const [tactileId, setTactileId] = useState<TactileProfileId>(
    config.tactileProfiles.find((p) => p.id === 'standard')?.id ?? config.tactileProfiles[0]?.id ?? 'standard',
  );

  const [copiedAi, setCopiedAi] = useState(false);
  const [workspaceFilter, setWorkspaceFilter] = useState<WorkspaceFilter>('all');
  const [confirmedRows, setConfirmedRows] = useState<ReadonlyArray<string>>([]);
  const [settlingRow, setSettlingRow] = useState<string | null>(null);

  const [simulateError, setSimulateError] = useState(false);
  const [keyStatus, setKeyStatus] = useState<KeyState>('active');
  const [holdGen, setHoldGen] = useState(0);
  const [secEvents, setSecEvents] = useState<ReadonlyArray<SecurityLogEntry>>(INITIAL_SEC_EVENTS);
  const [opticsPillActive, setOpticsPillActive] = useState(true);

  const [bentoDemoCount, setBentoDemoCount] = useState(0);
  const [wellDemoNested, setWellDemoNested] = useState(false);
  const [pillDemoActive, setPillDemoActive] = useState(true);
  const [concPreset, setConcPreset] = useState<ConcentricPresetId>('bento');

  const [pulsingPattern, setPulsingPattern] = useState<HapticPatternId | null>(null);
  const [telemetry, setTelemetry] = useState<ReadonlyArray<TelemetryEntry>>([]);

  const seqRef = useRef(0);
  const secSeqRef = useRef(0);
  const mountedRef = useRef(true);
  const prevConfigIdRef = useRef(config.id);
  const activeScenarioRef = useRef<ScenarioId>(scenarioId);
  activeScenarioRef.current = scenarioId;

  const actionRunRef = useRef(0);
  const actionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const holdActiveRef = useRef(false);
  const holdConfirmedRef = useRef(false);
  const matrixTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rowSettleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearActionTimer = useCallback(() => {
    actionRunRef.current += 1;
    if (actionTimerRef.current !== null) {
      clearTimeout(actionTimerRef.current);
      actionTimerRef.current = null;
    }
  }, []);

  const clearHoldTimers = useCallback(() => {
    for (const t of holdTimersRef.current) clearTimeout(t);
    holdTimersRef.current = [];
  }, []);

  const clearMatrixTimers = useCallback(() => {
    for (const t of matrixTimersRef.current) clearTimeout(t);
    matrixTimersRef.current = [];
  }, []);

  const clearCopyTimer = useCallback(() => {
    if (copyTimerRef.current !== null) {
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, []);

  const clearRowSettleTimer = useCallback(() => {
    if (rowSettleTimerRef.current !== null) {
      clearTimeout(rowSettleTimerRef.current);
      rowSettleTimerRef.current = null;
    }
  }, []);

  const clearPill = pill.clear;

  const cancelInteractiveTimers = useCallback(() => {
    clearActionTimer();
    clearHoldTimers();
    clearRowSettleTimer();
    holdActiveRef.current = false;
    setSettlingRow(null);
    clearPill();
  }, [clearActionTimer, clearHoldTimers, clearRowSettleTimer, clearPill]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearActionTimer();
      clearHoldTimers();
      clearMatrixTimers();
      clearCopyTimer();
      clearRowSettleTimer();
      holdActiveRef.current = false;
    };
  }, [clearActionTimer, clearHoldTimers, clearMatrixTimers, clearCopyTimer, clearRowSettleTimer]);

  useEffect(() => {
    if (prevConfigIdRef.current === config.id) return;
    prevConfigIdRef.current = config.id;
    cancelInteractiveTimers();
    clearMatrixTimers();
    clearCopyTimer();
    holdConfirmedRef.current = false;
    setScenarioId(config.scenarios[0]?.id ?? 'workspace');
    setViewportId(config.viewports[0]?.id ?? 'iphone');
    setMaterialId(config.materialModes[0]?.id ?? 'glass');
    setTactileId(
      config.tactileProfiles.find((p) => p.id === 'standard')?.id
        ?? config.tactileProfiles[0]?.id
        ?? 'standard',
    );
    setCopiedAi(false);
    setWorkspaceFilter('all');
    setConfirmedRows([]);
    setSimulateError(false);
    setKeyStatus('active');
    setHoldGen((g) => g + 1);
    setSecEvents(INITIAL_SEC_EVENTS);
    setOpticsPillActive(true);
    setBentoDemoCount(0);
    setWellDemoNested(false);
    setPillDemoActive(true);
    setConcPreset('bento');
    setPulsingPattern(null);
    setTelemetry([]);
  }, [config, cancelInteractiveTimers, clearMatrixTimers, clearCopyTimer]);

  const activeScenario = useMemo(
    () => config.scenarios.find((s) => s.id === scenarioId) ?? config.scenarios[0]!,
    [config.scenarios, scenarioId],
  );
  const activeViewport = useMemo(
    () => config.viewports.find((v) => v.id === viewportId) ?? config.viewports[0]!,
    [config.viewports, viewportId],
  );
  const activeMaterial = useMemo(
    () => config.materialModes.find((m) => m.id === materialId) ?? config.materialModes[0]!,
    [config.materialModes, materialId],
  );
  const activeTactile = useMemo(
    () => config.tactileProfiles.find((t) => t.id === tactileId) ?? config.tactileProfiles[0]!,
    [config.tactileProfiles, tactileId],
  );
  const tactileWeight = toTactileWeight(activeTactile.id);

  const hapticByPattern = useMemo(() => {
    const map = new Map<HapticPatternId, (typeof config.haptics)[number]>();
    for (const h of config.haptics) map.set(h.pattern, h);
    return map;
  }, [config.haptics]);

  const logHaptic = useCallback(
    (pattern: HapticPatternId, source: string, fireDeviceHaptic = false) => {
      if (fireDeviceHaptic) {
        triggerHaptic(pattern, { weight: tactileWeight });
      }
      const spec = hapticByPattern.get(pattern) ?? config.haptics[0];
      if (!spec) return;
      const entry: TelemetryEntry = {
        id: ++seqRef.current,
        time: formatEventTime(),
        pattern,
        source,
        api: spec.api,
        fallback: spec.fallback,
        webMs: spec.webMs,
      };
      setTelemetry((prev) => [entry, ...prev].slice(0, 5));
    },
    [hapticByPattern, config.haptics, tactileWeight],
  );

  const pushSecEvent = useCallback((label: string, detail: string, tone: SecurityLogEntry['tone']) => {
    const entry: SecurityLogEntry = { id: ++secSeqRef.current, label, detail, tone };
    setSecEvents((prev) => [entry, ...prev].slice(0, 3));
  }, []);

  const selectScenario = useCallback((next: ScenarioId, logToTelemetry = false) => {
    if (next === activeScenarioRef.current) return;
    activeScenarioRef.current = next;
    cancelInteractiveTimers();
    setScenarioId(next);
    if (logToTelemetry) {
      logHaptic('detent', `Tab: ${next}`, true);
    } else {
      triggerHaptic('detent', { weight: tactileWeight });
    }
  }, [cancelInteractiveTimers, logHaptic, tactileWeight]);

  const handleCopyAi = () => {
    const brief = buildNativeAgentBrief(config);
    void copyText(brief).then(() => {
      if (!mountedRef.current) return;
      clearCopyTimer();
      setCopiedAi(true);
      copyTimerRef.current = setTimeout(() => {
        copyTimerRef.current = null;
        if (mountedRef.current) setCopiedAi(false);
      }, 1600);
    });
  };

  const filteredRows = useMemo(() => {
    if (workspaceFilter === 'all') return config.workspaceRows;
    return config.workspaceRows.filter((r) => r.status === workspaceFilter);
  }, [config.workspaceRows, workspaceFilter]);

  const activeCount = useMemo(
    () => config.workspaceRows.filter((r) => r.status === 'active').length,
    [config.workspaceRows],
  );
  const reviewCount = useMemo(
    () => config.workspaceRows.filter((r) => r.status === 'review').length,
    [config.workspaceRows],
  );

  const handleFilterChange = (next: WorkspaceFilter, label: string) => {
    setWorkspaceFilter(next);
    logHaptic('detent', `Filter: ${label}`, true);
    pill.success(`Filter: ${label}`);
  };

  const handleRowToggle = (rowId: string, title: string, e: MouseEvent<HTMLButtonElement>) => {
    stampOpticalContact(e.currentTarget, e.clientX || undefined, e.clientY || undefined);
    const wasConfirmed = confirmedRows.includes(rowId);
    setConfirmedRows((prev) => (wasConfirmed ? prev.filter((id) => id !== rowId) : [...prev, rowId]));
    clearRowSettleTimer();
    setSettlingRow(rowId);
    rowSettleTimerRef.current = setTimeout(() => {
      rowSettleTimerRef.current = null;
      if (mountedRef.current) {
        setSettlingRow((cur) => (cur === rowId ? null : cur));
      }
    }, 520);
    logHaptic('tap', title, true);
    pill.success(wasConfirmed ? `${title} reset` : `${title} synced`);
  };

  const handleErrorSwitchToggle = (checked: boolean) => {
    setSimulateError(checked);
    logHaptic('detent', checked ? 'Simulate error: on' : 'Simulate error: off', true);
  };

  const runSecurityAction = () => {
    clearActionTimer();
    const runId = ++actionRunRef.current;
    const shouldFail = simulateError;
    const shakeLabel = `${activeTactile.shakePx}px shake`;
    logHaptic('tap', config.securityTarget.actionLabel, false);
    pill.pending(config.securityTarget.actionPending);
    const delay = isReducedMotion() ? 180 : 650;
    return new Promise<void>((resolve, reject) => {
      actionTimerRef.current = setTimeout(() => {
        actionTimerRef.current = null;
        if (!mountedRef.current || actionRunRef.current !== runId || activeScenarioRef.current !== 'security') {
          return;
        }
        if (shouldFail) {
          logHaptic('error', config.securityTarget.actionError, false);
          pushSecEvent('Rotation failed', shakeLabel, 'err');
          pill.error(config.securityTarget.actionError);
          reject(new Error(config.securityTarget.actionError));
        } else {
          setKeyStatus('rotated');
          logHaptic('success', config.securityTarget.actionDone, false);
          pushSecEvent('Key rotated', `${delay}ms`, 'ok');
          pill.success(config.securityTarget.actionDone);
          resolve();
        }
      }, delay);
    });
  };

  const beginHoldTelemetry = () => {
    if (holdActiveRef.current || holdConfirmedRef.current || activeScenarioRef.current !== 'security') return;
    holdActiveRef.current = true;
    clearHoldTimers();
    logHaptic('tap', config.securityTarget.holdLabel, false);
    pill.pending('Holding...');
    HOLD_MILESTONES_MS.forEach((ms, idx) => {
      const pct = (idx + 1) * 25;
      const t = setTimeout(() => {
        if (
          mountedRef.current
          && holdActiveRef.current
          && !holdConfirmedRef.current
          && activeScenarioRef.current === 'security'
        ) {
          logHaptic('tick', `Hold ${pct}%`, false);
        }
      }, ms);
      holdTimersRef.current.push(t);
    });
  };

  const abortHoldTelemetry = () => {
    if (!holdActiveRef.current || holdConfirmedRef.current) return;
    holdActiveRef.current = false;
    clearHoldTimers();
    if (activeScenarioRef.current !== 'security') return;
    logHaptic('warning', 'Hold longer', true);
    pushSecEvent('Hold cancelled', 'Hold longer', 'warn');
    pill.error('Hold longer', 1500);
  };

  const handleHoldConfirm = () => {
    holdActiveRef.current = false;
    clearHoldTimers();
    if (!mountedRef.current || activeScenarioRef.current !== 'security') return;
    holdConfirmedRef.current = true;
    setKeyStatus('revoked');
    logHaptic('success', config.securityTarget.holdDone, false);
    pushSecEvent('Key revoked', '900ms hold', 'err');
    pill.success(config.securityTarget.holdDone, 0);
  };

  const handleResetSecurity = () => {
    cancelInteractiveTimers();
    holdConfirmedRef.current = false;
    setKeyStatus('active');
    setHoldGen((g) => g + 1);
    pushSecEvent('Key restored', 'Reset', 'neutral');
    logHaptic('detent', 'Reset key state', true);
  };

  const handleMatrixPad = (pattern: HapticPatternId, label: string, e: MouseEvent<HTMLButtonElement>) => {
    stampOpticalContact(e.currentTarget, e.clientX || undefined, e.clientY || undefined);
    logHaptic(pattern, label, true);
    clearMatrixTimers();
    setPulsingPattern(null);
    const startId = setTimeout(() => {
      if (!mountedRef.current) return;
      setPulsingPattern(pattern);
      const endId = setTimeout(() => {
        if (mountedRef.current) {
          setPulsingPattern((cur) => (cur === pattern ? null : cur));
        }
      }, 360);
      matrixTimersRef.current.push(endId);
    }, 16);
    matrixTimersRef.current.push(startId);
  };

  const surfaceById = useMemo(() => {
    const map = new Map<string, (typeof config.surfaces)[number]>();
    for (const s of config.surfaces) map.set(s.id, s);
    return map;
  }, [config.surfaces]);

  const bentoSurf = surfaceById.get('bento') ?? config.surfaces[0];
  const wellSurf = surfaceById.get('well') ?? config.surfaces[1];
  const pillSurf = surfaceById.get('pill') ?? config.surfaces[2];
  const concSurf = surfaceById.get('concentric');
  const activeConc = CONCENTRIC_PRESETS.find((p) => p.id === concPreset) ?? CONCENTRIC_PRESETS[0]!;

  const keyBadge =
    keyStatus === 'revoked'
      ? { cls: 'badge err', label: 'Revoked' }
      : keyStatus === 'rotated'
        ? { cls: 'badge info', label: 'Rotated' }
        : { cls: 'badge ok', label: 'Active' };

  const isWideViewport = activeViewport.frame !== 'phone';
  const heroMetric = config.heroMetric;
  const spark = useMemo(() => buildSparkline(heroMetric?.points ?? [82, 86, 90, 94, 98]), [heroMetric?.points]);

  const scenarioContent = (
    <div className="nat-device-body">
      {activeScenario.id === 'workspace' && (
        <>
          <div className="nat-app-head">
            <span className="nat-app-id">
              <span className="nat-app-emblem" aria-hidden="true">{EMBLEM_MARK}</span>
              <span className="nat-app-title">{config.packageName}</span>
            </span>
            <span className="badge neutral">{activeMaterial.badge}</span>
          </div>

          <div className="nat-ws-top">
            {heroMetric && (
              <BentoTile className="nat-hero-bento">
                <div className="nat-hero-bento-top">
                  <span className="nat-hero-lbl">{heroMetric.label}</span>
                  <span className="badge ok">{heroMetric.delta}</span>
                </div>
                <div className="nat-hero-bento-val">
                  <span className="nat-hero-num kpi-value">{heroMetric.value}</span>
                  <span className="nat-hero-cap">{heroMetric.caption}</span>
                </div>
                <svg
                  className="nat-sparkline"
                  viewBox="0 0 240 44"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path className="nat-spark-area" d={spark.areaPath} />
                  <path className="nat-spark-line" d={spark.linePath} />
                  <circle className="nat-spark-dot" cx={spark.lastX} cy={spark.lastY} r="2.75" />
                </svg>
              </BentoTile>
            )}

            <div className="nat-kpi-grid">
              {config.workspaceKpis.map((kpi) => (
                <BentoTile key={kpi.label} className="nat-kpi-tile">
                  <span className="nat-kpi-lbl">{kpi.label}</span>
                  <div className="nat-kpi-row">
                    <span className="nat-kpi-num kpi-value">{kpi.value}</span>
                    <span className="badge ok">{kpi.delta}</span>
                  </div>
                </BentoTile>
              ))}
            </div>
          </div>

          <BentoTile className="nat-panel-tile">
            <div className="nat-filter-row" role="group" aria-label="Filter workspace rows">
              <CommandPill
                active={workspaceFilter === 'all'}
                onClick={() => handleFilterChange('all', 'All')}
              >
                {`All (${config.workspaceRows.length})`}
              </CommandPill>
              <CommandPill
                active={workspaceFilter === 'active'}
                onClick={() => handleFilterChange('active', 'Active')}
              >
                {`Active (${activeCount})`}
              </CommandPill>
              <CommandPill
                active={workspaceFilter === 'review'}
                onClick={() => handleFilterChange('review', 'Review')}
              >
                {`Review (${reviewCount})`}
              </CommandPill>
            </div>

            <GlassWell className="nat-well-list">
              {filteredRows.map((row) => {
                const confirmed = confirmedRows.includes(row.id);
                const settling = settlingRow === row.id;
                return (
                  <button
                    key={row.id}
                    type="button"
                    className={`btn btn-ghost nat-wrow${settling ? ' is-confirmed' : ''}`}
                    data-caustic=""
                    aria-pressed={confirmed}
                    onClick={(e) => handleRowToggle(row.id, row.title, e)}
                  >
                    <span className="nat-wrow-info">
                      <span className="nat-wrow-title">{row.title}</span>
                      <span className="nat-wrow-meta">{row.meta}</span>
                    </span>
                    <span className="nat-wrow-end">
                      <span className="nat-wrow-metric">{row.metric}</span>
                      {confirmed ? (
                        <span className="badge ok">
                          {ROW_CHECK_ICON}
                          <span>Synced</span>
                        </span>
                      ) : (
                        <span className={row.status === 'active' ? 'badge ok' : 'badge warn'}>
                          {row.status === 'active' ? 'Active' : 'Review'}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </GlassWell>
          </BentoTile>
        </>
      )}

      {activeScenario.id === 'security' && (
        <>
          <div className="nat-app-head">
            <span className="nat-app-title">Access &amp; Keys</span>
            <span className="badge neutral">{`${activeTactile.label} · ${activeTactile.shakePx}px`}</span>
          </div>

          <BentoTile className="nat-sec-card">
            <div className="nat-sec-top">
              <div className="nat-sec-lead">
                <span className="nat-sec-icon" aria-hidden="true">{KEY_ICON}</span>
                <div className="nat-sec-id">
                  <span className="nat-sec-name">{config.securityTarget.keyName}</span>
                  <code className="nat-sec-mask">{config.securityTarget.keyMask}</code>
                </div>
              </div>
              <span className={keyBadge.cls}>{keyBadge.label}</span>
            </div>

            <div className="nat-sec-chips">
              <span className="tchip">Production</span>
              <span className="tchip">84d TTL</span>
            </div>

            <GlassWell className="nat-sec-well">
              <label className="sel switch-wrap nat-sec-switch" htmlFor={errorSwitchId}>
                <input
                  id={errorSwitchId}
                  type="checkbox"
                  className="sw"
                  checked={simulateError}
                  onChange={(e) => handleErrorSwitchToggle(e.target.checked)}
                />
                <span className="switch" aria-hidden="true" />
                <span>Simulate error</span>
              </label>
              <span className={simulateError ? 'badge err' : 'badge ok'}>
                {simulateError ? 'Reject' : 'Resolve'}
              </span>
            </GlassWell>

            <div className="nat-sec-acts">
              <ActionButton
                key={`action-${holdGen}`}
                variant="primary"
                weight={tactileWeight}
                pendingLabel={config.securityTarget.actionPending}
                successLabel={config.securityTarget.actionDone}
                errorLabel={config.securityTarget.actionError}
                onClick={runSecurityAction}
              >
                {config.securityTarget.actionLabel}
              </ActionButton>

              <HoldButton
                key={holdGen}
                duration={900}
                variant="destructive"
                weight={tactileWeight}
                confirmedLabel={config.securityTarget.holdDone}
                shortHoldLabel="Hold longer"
                onConfirm={handleHoldConfirm}
                onPointerDown={(e) => {
                  if (typeof e.button === 'number' && e.button !== 0) return;
                  beginHoldTelemetry();
                }}
                onPointerUp={abortHoldTelemetry}
                onPointerLeave={abortHoldTelemetry}
                onPointerCancel={abortHoldTelemetry}
                onKeyDown={(e) => {
                  if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                    beginHoldTelemetry();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    abortHoldTelemetry();
                  }
                }}
                onBlur={abortHoldTelemetry}
              >
                {config.securityTarget.holdLabel}
              </HoldButton>
            </div>

            {keyStatus === 'revoked' && (
              <div className="nat-sec-reset-row">
                <span className="badge err">{config.securityTarget.holdDone}</span>
                <button
                  type="button"
                  className="btn btn-secondary sm"
                  onClick={handleResetSecurity}
                >
                  Reset
                </button>
              </div>
            )}
          </BentoTile>

          <GlassWell className="nat-sec-log">
            <div className="nat-sec-log-hd">
              <span>Security activity</span>
              <span className="badge neutral">{`${secEvents.length} / 3`}</span>
            </div>
            <ul className="nat-sec-log-list" aria-live="polite" aria-label="Security activity log">
              {secEvents.map((ev) => (
                <li key={ev.id} className="nat-sec-log-row">
                  <span className="nat-sec-log-lbl">{ev.label}</span>
                  <span className={`badge ${ev.tone} nat-sec-log-meta`}>{ev.detail}</span>
                </li>
              ))}
            </ul>
          </GlassWell>
        </>
      )}

      {activeScenario.id === 'optics' && (
        <>
          <div className="nat-app-head">
            <span className="nat-app-title">D12 Optics</span>
            <span className="badge neutral">{activeMaterial.badge}</span>
          </div>

          <div className="nat-optics-stack">
            <div className="nat-opt-z0">
              <span>Z0 Canvas</span>
              <span className="mono">--bg · --z0-field</span>
            </div>

            <BentoTile className="nat-opt-platter">
              <div className="nat-opt-hd">
                <span>Z1 Bento Platter</span>
                <span className="badge neutral">r = 20px</span>
              </div>
              <GlassWell className="nat-opt-well">
                <span>Nested GlassWell</span>
                <span className="mono">r = 12px · 1px · 7px</span>
              </GlassWell>
            </BentoTile>

            <GlassWell className="nat-opt-well">
              <span>Top-level GlassWell (Z0)</span>
              <span className="mono">--glass-well</span>
            </GlassWell>

            <div className="nat-opt-z2-row">
              <CommandPill
                active={opticsPillActive}
                onClick={() => {
                  const next = !opticsPillActive;
                  setOpticsPillActive(next);
                  logHaptic('detent', 'Z2 CommandPill', true);
                  pill.success(`Optics: ${activeMaterial.badge}`);
                }}
              >
                Z2 CommandPill
              </CommandPill>
              <button
                type="button"
                className="btn btn-secondary sm"
                data-caustic=""
                onClick={(e) => {
                  stampOpticalContact(e.currentTarget, e.clientX || undefined, e.clientY || undefined);
                  logHaptic('detent', 'Preview FeedbackPill', true);
                  pill.success(`Z2 · ${activeMaterial.badge}`);
                }}
              >
                Preview FeedbackPill
              </button>
            </div>

            <div className="nat-opt-api">
              <code>{activeMaterial.apiCall}</code>
              <span>{`${activeTactile.codeValue} · press ${activeTactile.pressScale} · shake ${activeTactile.shakePx}px`}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <section className="page nat-page" data-platform={config.id}>
      <header className="nat-hero">
        <div className="nat-topbar">
          <nav className="nat-switcher" aria-label="Native platforms">
            {PLATFORM_LINKS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                className="nat-switch-pill"
                aria-current={item.id === config.id ? 'page' : undefined}
                onClick={onStudioLink}
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="nat-topbar-acts">
            <button
              type="button"
              className="btn btn-ghost sm"
              onClick={handleCopyAi}
              aria-label={`Copy ${config.title} agent brief`}
            >
              <SparkIcon />
              <span aria-live="polite">{copiedAi ? 'Copied brief' : 'Copy for AI'}</span>
            </button>
            <a className="btn btn-secondary sm" href="/docs/native.md" target="_blank" rel="noopener">
              docs/native.md
            </a>
          </div>
        </div>

        <h1 className="display">{config.title}</h1>

        <div className="nat-meta-row">
          <span className="badge nat-pkg-badge">{config.packageName}</span>
          <span className="badge neutral">{config.runtimeFloor}</span>
          {config.badges.map((badge) => (
            <span className="badge neutral" key={badge}>{badge}</span>
          ))}
        </div>
      </header>

      {/* Section 1: UI/UX in play */}
      <section className="section nat-section" id="nat-play">
        <header className="cwb-sec-hd">
          <h2>UI/UX in play<span className="sr-only"> · </span><span className="badge neutral">2</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>

        <SpecimenGrid>
          <SpecimenTile
            id="playground"
            name="Live device playground"
            level={3}
            icon={ICON.device}
            size="xl"
            meta={`${activeViewport.label} · ${activeMaterial.badge} · ${activeTactile.label}`}
          >
            <div className="nat-controls">
              <RadioSeg
                label="Scenario"
                options={config.scenarios.map((s) => ({ id: s.id, label: s.label }))}
                value={activeScenario.id}
                onChange={(next) => selectScenario(next, false)}
              />
              <RadioSeg
                label="Viewport"
                options={config.viewports.map((v) => ({ id: v.id, label: v.label }))}
                value={activeViewport.id}
                onChange={(next) => {
                  setViewportId(next);
                  triggerHaptic('detent', { weight: tactileWeight });
                }}
              />
              <RadioSeg
                label="Material"
                options={config.materialModes.map((m) => ({ id: m.id, label: m.label }))}
                value={activeMaterial.id}
                onChange={(next) => {
                  setMaterialId(next);
                  triggerHaptic('detent', { weight: tactileWeight });
                }}
              />
              <RadioSeg
                label="Tactile"
                options={config.tactileProfiles.map((t) => ({ id: t.id, label: t.label }))}
                value={activeTactile.id}
                onChange={(next) => {
                  setTactileId(next);
                  triggerHaptic('detent', { weight: toTactileWeight(next) });
                }}
              />
            </div>

            <div className="nat-play-split" data-layout={isWideViewport ? 'wide' : 'split'}>
              <SpatialStage
                className="nat-stage-canvas"
                gaze={activeMaterial.surfaceMode === 'glass'}
                reducedTransparency={activeMaterial.surfaceMode === 'solid'}
              >
                <div
                  className="nat-device"
                  data-chrome={activeViewport.id}
                  data-frame={activeViewport.frame}
                  data-surface-mode={activeMaterial.surfaceMode}
                  data-tactile={activeTactile.id}
                  data-pill-open={pill.props.visible ? 'true' : undefined}
                  data-reduced-transparency={activeMaterial.surfaceMode === 'solid' ? 'true' : undefined}
                >
                  {activeViewport.id === 'iphone' && (
                    <>
                      <span className="nat-hw-btn" data-key="action" aria-hidden="true" />
                      <span className="nat-hw-btn" data-key="vol-up" aria-hidden="true" />
                      <span className="nat-hw-btn" data-key="vol-down" aria-hidden="true" />
                      <span className="nat-hw-btn" data-key="power" aria-hidden="true" />
                    </>
                  )}

                  {activeViewport.id === 'android-phone' && (
                    <>
                      <span className="nat-hw-btn" data-key="galaxy-vol" aria-hidden="true" />
                      <span className="nat-hw-btn" data-key="galaxy-power" aria-hidden="true" />
                    </>
                  )}

                  {activeViewport.id === 'macos' && (
                    <div className="nat-mac-bar" aria-hidden="true">
                      <span className="nat-mac-dots">
                        <span className="nat-mac-dot" data-tone="close" />
                        <span className="nat-mac-dot" data-tone="min" />
                        <span className="nat-mac-dot" data-tone="max" />
                      </span>
                      <span className="nat-mac-title">{config.packageName}</span>
                      <span className="nat-mac-meta">{`${activeViewport.osTag} · ${activeViewport.statusTime}`}</span>
                    </div>
                  )}

                  <div className="nat-device-screen">
                    {activeViewport.id !== 'macos' && (
                      <div className="nat-os-bar" aria-hidden="true">
                        <span className="nat-os-time">{activeViewport.statusTime}</span>
                        {activeViewport.id === 'iphone' ? (
                          <span className="nat-island">
                            <span className="nat-island-lens" />
                          </span>
                        ) : (
                          <span className="nat-punchhole" />
                        )}
                        <span className="nat-os-right">
                          {SIGNAL_ICON}
                          {BATTERY_ICON}
                        </span>
                      </div>
                    )}

                    <FeedbackPill {...pill.props} className="nat-device-pill" />

                    {isWideViewport ? (
                      <div className="nat-wide-shell">
                        <aside className="nat-wide-rail" aria-label="Device navigation">
                          <div className="nat-wide-brand">
                            <span className="nat-app-emblem" aria-hidden="true">{EMBLEM_MARK}</span>
                            <div className="nat-wide-brand-tx">
                              <b>{config.packageName}</b>
                              <span>{activeViewport.osTag}</span>
                            </div>
                          </div>
                          <nav className="nat-wide-nav" aria-label="Device views">
                            {DOCK_TABS.map((tab) => {
                              const active = activeScenario.id === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  className="btn btn-ghost nat-wide-nav-btn"
                                  data-active={active ? 'true' : undefined}
                                  aria-current={active ? 'page' : undefined}
                                  onClick={() => selectScenario(tab.id, true)}
                                >
                                  {tab.icon}
                                  <span>{tab.label}</span>
                                </button>
                              );
                            })}
                          </nav>
                          <div className="nat-wide-rail-foot">
                            <span className="badge neutral">{activeMaterial.badge}</span>
                          </div>
                        </aside>
                        {scenarioContent}
                      </div>
                    ) : (
                      <>
                        {scenarioContent}
                        <div className="nat-device-dock-wrap">
                          <nav className="nat-device-dock" aria-label="Device navigation">
                            {DOCK_TABS.map((tab) => {
                              const active = activeScenario.id === tab.id;
                              return (
                                <button
                                  key={tab.id}
                                  type="button"
                                  className="btn btn-ghost nat-dock-tab"
                                  data-active={active ? 'true' : undefined}
                                  aria-pressed={active}
                                  onClick={() => selectScenario(tab.id, true)}
                                >
                                  {tab.icon}
                                  <span>{tab.label}</span>
                                </button>
                              );
                            })}
                          </nav>
                        </div>
                      </>
                    )}

                    {activeViewport.id !== 'macos' && (
                      <div className="nat-device-foot" aria-hidden="true">
                        <span className={activeViewport.id === 'iphone' ? 'nat-home-bar' : 'nat-gesture-bar'} />
                      </div>
                    )}
                  </div>
                </div>

                {activeViewport.specLabel && (
                  <div className="nat-device-spec">
                    {`${activeViewport.label} · ${activeViewport.specLabel}`}
                  </div>
                )}
              </SpatialStage>

              <div className="nat-code-card">
                <div className="nat-code-hd">
                  <div className="nat-code-file">
                    <code>{activeScenario.fileName}</code>
                    <span className="badge neutral">{config.langLabel}</span>
                  </div>
                  <CopyButton
                    value={activeScenario.code}
                    label="Copy"
                    aria-label={`Copy ${activeScenario.fileName}`}
                  />
                </div>
                <pre className="nat-code" tabIndex={0}>
                  <code>{activeScenario.code}</code>
                </pre>
                <div className="nat-code-foot">
                  <code>{activeMaterial.apiCall}</code>
                  <span>{`${activeTactile.codeValue} · scale ${activeTactile.pressScale}`}</span>
                </div>
              </div>
            </div>
          </SpecimenTile>

          <SpecimenTile
            id="haptic-telemetry"
            name="Haptic telemetry"
            level={3}
            icon={ICON.telemetry}
            size="xl"
            meta={telemetry.length > 0 ? `${telemetry.length} / 5 events` : 'Idle'}
          >
            <div className="nat-telem-hd">
              <span className="badge neutral">
                {`${activeTactile.codeValue} · press ${activeTactile.pressScale} · shake ${activeTactile.shakePx}px`}
              </span>
              <button
                type="button"
                className="btn btn-ghost sm"
                disabled={telemetry.length === 0}
                onClick={() => setTelemetry([])}
              >
                Clear
              </button>
            </div>

            <GlassWell className="nat-table-well">
              <ul className="nat-telem-list" aria-live="polite" aria-label="Haptic telemetry log">
                {telemetry.length === 0 ? (
                  <li className="nat-telem-empty">
                    <span>Tap any control above</span>
                    <span className="badge neutral">Idle</span>
                  </li>
                ) : (
                  telemetry.map((ev) => {
                    const tone = patternBadgeTone(ev.pattern);
                    return (
                      <li key={ev.id} className="nat-telem-row">
                        <span className="nat-telem-ts">{ev.time}</span>
                        <span className={`badge ${tone}`}>{ev.pattern}</span>
                        <div className="nat-telem-api">
                          <code>{ev.api}</code>
                          <span>{`Fallback: ${ev.fallback}`}</span>
                        </div>
                        <span className="nat-pulse-bar" aria-hidden="true">
                          {ev.webMs.map((ms, idx) => (
                            <span
                              key={`${ev.id}-${idx}`}
                              className="nat-pulse-seg"
                              data-kind={idx % 2 === 0 ? 'on' : 'gap'}
                              data-dur={pulseDurationBucket(ms)}
                              data-tone={idx % 2 === 0 ? tone : undefined}
                            />
                          ))}
                        </span>
                      </li>
                    );
                  })
                )}
              </ul>
            </GlassWell>
          </SpecimenTile>
        </SpecimenGrid>
      </section>

      {/* Section 2: Spatial surfaces */}
      <section className="section nat-section" id="nat-surfaces">
        <header className="cwb-sec-hd">
          <h2>Spatial surfaces<span className="sr-only"> · </span><span className="badge neutral">2</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>

        <SpecimenGrid>
          <SpecimenTile
            id="surfaces"
            name="D12 surface kit"
            level={3}
            icon={ICON.surfaces}
            size="xl"
            meta="3 tiers"
          >
            <div className="nat-surface-grid">
              {bentoSurf && (
                <div className="nat-surf-card">
                  <div className="nat-surf-hd">
                    <div className="nat-surf-id">
                      <b>{bentoSurf.name}</b>
                      <code>{bentoSurf.symbol}</code>
                    </div>
                    <span className="badge neutral">{bentoSurf.tier}</span>
                  </div>
                  <SpatialStage className="nat-surf-stage">
                    <BentoTile className="nat-surf-preview-tile">
                      <button
                        type="button"
                        className="btn btn-ghost nat-surf-preview-btn"
                        data-caustic=""
                        onClick={(e) => {
                          stampOpticalContact(e.currentTarget, e.clientX || undefined, e.clientY || undefined);
                          setBentoDemoCount((c) => c + 1);
                          logHaptic('tap', bentoSurf.symbol, true);
                        }}
                      >
                        <span>Z1 Platter</span>
                        <span className="badge neutral">
                          {bentoDemoCount > 0 ? `Tap ${bentoDemoCount}` : 'r = 20px'}
                        </span>
                      </button>
                    </BentoTile>
                  </SpatialStage>
                  <div className="nat-snip-box">
                    <div className="nat-snip-hd">
                      <span className="badge neutral">{config.langLabel}</span>
                      <CopyButton value={bentoSurf.code} label="Copy" aria-label={`Copy ${bentoSurf.name}`} />
                    </div>
                    <pre className="nat-snip"><code>{bentoSurf.code}</code></pre>
                  </div>
                </div>
              )}

              {wellSurf && (
                <div className="nat-surf-card">
                  <div className="nat-surf-hd">
                    <div className="nat-surf-id">
                      <b>{wellSurf.name}</b>
                      <code>{wellSurf.symbol}</code>
                    </div>
                    <span className="badge neutral">{wellSurf.tier}</span>
                  </div>
                  <div className="nat-surf-toggle">
                    <RadioSeg
                      label="Placement"
                      options={[
                        { id: 'z0', label: 'Z0 top-level' },
                        { id: 'nested', label: 'Nested in Z1' },
                      ]}
                      value={wellDemoNested ? 'nested' : 'z0'}
                      onChange={(next) => {
                        setWellDemoNested(next === 'nested');
                        logHaptic('detent', `${wellSurf.symbol} ${next}`, true);
                      }}
                    />
                  </div>
                  <SpatialStage className="nat-surf-stage">
                    {wellDemoNested ? (
                      <BentoTile className="nat-surf-nested-outer">
                        <GlassWell className="nat-surf-preview-well">
                          <span>Nested well</span>
                          <span className="mono">r = 12px</span>
                        </GlassWell>
                      </BentoTile>
                    ) : (
                      <GlassWell className="nat-surf-preview-well">
                        <span>Top-level well</span>
                        <span className="mono">--glass-well</span>
                      </GlassWell>
                    )}
                  </SpatialStage>
                  <div className="nat-snip-box">
                    <div className="nat-snip-hd">
                      <span className="badge neutral">{config.langLabel}</span>
                      <CopyButton value={wellSurf.code} label="Copy" aria-label={`Copy ${wellSurf.name}`} />
                    </div>
                    <pre className="nat-snip"><code>{wellSurf.code}</code></pre>
                  </div>
                </div>
              )}

              {pillSurf && (
                <div className="nat-surf-card">
                  <div className="nat-surf-hd">
                    <div className="nat-surf-id">
                      <b>{pillSurf.name}</b>
                      <code>{pillSurf.symbol}</code>
                    </div>
                    <span className="badge neutral">{pillSurf.tier}</span>
                  </div>
                  <SpatialStage className="nat-surf-stage">
                    <CommandPill
                      active={pillDemoActive}
                      onClick={() => {
                        setPillDemoActive((a) => !a);
                        logHaptic('detent', pillSurf.symbol, true);
                      }}
                    >
                      {pillDemoActive ? 'Active pill' : 'Idle pill'}
                    </CommandPill>
                  </SpatialStage>
                  <div className="nat-snip-box">
                    <div className="nat-snip-hd">
                      <span className="badge neutral">{config.langLabel}</span>
                      <CopyButton value={pillSurf.code} label="Copy" aria-label={`Copy ${pillSurf.name}`} />
                    </div>
                    <pre className="nat-snip"><code>{pillSurf.code}</code></pre>
                  </div>
                </div>
              )}
            </div>
          </SpecimenTile>

          <SpecimenTile
            id="concentric"
            name="Concentric geometry"
            level={3}
            icon={ICON.concentric}
            size="xl"
            meta={`${activeConc.outer} - ${activeConc.border} - ${activeConc.pad} -> ${activeConc.inner}`}
          >
            <div className="nat-conc-grid">
              <div className="nat-conc-box">
                <RadioSeg
                  label="Geometry preset"
                  options={CONCENTRIC_PRESETS.map((p) => ({ id: p.id, label: p.label }))}
                  value={concPreset}
                  onChange={(next) => {
                    setConcPreset(next);
                    logHaptic('detent', `Concentric ${next}`, true);
                  }}
                />

                <SpatialStage className="nat-conc-stage">
                  <BentoTile className="nat-conc-outer" data-preset={activeConc.id}>
                    <GlassWell className="nat-conc-inner">
                      <span className="mono">{`rInner = ${activeConc.inner}`}</span>
                      <span className={activeConc.mode === 'Exact' ? 'badge ok' : 'badge neutral'}>
                        {activeConc.mode}
                      </span>
                    </GlassWell>
                  </BentoTile>
                </SpatialStage>

                <dl className="nat-conc-metrics">
                  <div>
                    <dt>rOuter</dt>
                    <dd>{activeConc.outer}</dd>
                  </div>
                  <div>
                    <dt>border</dt>
                    <dd>{activeConc.border}</dd>
                  </div>
                  <div>
                    <dt>padding</dt>
                    <dd>{activeConc.pad}</dd>
                  </div>
                  <div>
                    <dt>rInner</dt>
                    <dd>{activeConc.inner}</dd>
                  </div>
                </dl>

                {concSurf && (
                  <div className="nat-snip-box">
                    <div className="nat-snip-hd">
                      <code className="mono">{concSurf.symbol}</code>
                      <CopyButton value={concSurf.code} label="Copy" aria-label={`Copy ${concSurf.name}`} />
                    </div>
                    <pre className="nat-snip"><code>{concSurf.code}</code></pre>
                  </div>
                )}
              </div>

              <ul className="nat-boundary-list" aria-label="D12 emitted versus platform boundary">
                {config.d12Boundary.map((item) => (
                  <li key={item.label} className="nat-boundary-row">
                    <div className="nat-boundary-text">
                      <b>{item.label}</b>
                      <code>{item.value}</code>
                    </div>
                    <span className={item.state === 'emitted' ? 'badge ok' : 'badge neutral'}>
                      {item.state === 'emitted' ? 'Emitted' : 'Platform'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </SpecimenTile>
        </SpecimenGrid>
      </section>

      {/* Section 3: Tactile & haptics */}
      <section className="section nat-section" id="nat-tactile">
        <header className="cwb-sec-hd">
          <h2>Tactile &amp; haptics<span className="sr-only"> · </span><span className="badge neutral">2</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>

        <SpecimenGrid>
          <SpecimenTile
            id="tactile-layers"
            name="5-layer tactile kit"
            level={3}
            icon={ICON.layers}
            size="xl"
            meta={`${config.tactileLayers.length} layers`}
          >
            <div className="nat-layer-list">
              {config.tactileLayers.map((layer) => (
                <div key={layer.id} className="nat-layer-row">
                  <div className="nat-layer-info">
                    <span className="nat-layer-num" aria-hidden="true">{`L${layer.layer}`}</span>
                    <div className="nat-layer-meta">
                      <div className="nat-layer-head">
                        <b>{layer.name}</b>
                        <span className="badge neutral">{layer.meta}</span>
                      </div>
                      <code className="nat-layer-sym">{layer.symbol}</code>
                    </div>
                  </div>
                  <div className="nat-layer-code">
                    <pre className="nat-snip"><code>{layer.code}</code></pre>
                    <CopyButton value={layer.code} label="Copy" aria-label={`Copy ${layer.name}`} />
                  </div>
                </div>
              ))}
            </div>
          </SpecimenTile>

          <SpecimenTile
            id="haptic-matrix"
            name="6 haptic patterns"
            level={3}
            icon={ICON.haptics}
            size="xl"
            meta={`${config.haptics.length} patterns`}
          >
            <div className="nat-haptic-grid">
              {config.haptics.map((h) => {
                const tone = patternBadgeTone(h.pattern);
                return (
                  <button
                    key={h.pattern}
                    type="button"
                    className="btn btn-secondary nat-haptic-btn"
                    data-caustic=""
                    data-pulsing={pulsingPattern === h.pattern ? 'true' : undefined}
                    onClick={(e) => handleMatrixPad(h.pattern, h.label, e)}
                  >
                    <span className="nat-haptic-top">
                      <span className="nat-haptic-title">
                        <span className="nat-haptic-ring" aria-hidden="true" />
                        <span>{h.label}</span>
                      </span>
                      <span className={`badge ${tone}`}>{h.pattern}</span>
                    </span>
                    <span className="nat-haptic-apis">
                      <code className="nat-haptic-api">{h.api}</code>
                      <span className="nat-haptic-fb">{h.fallback}</span>
                    </span>
                    <span className="nat-haptic-foot">
                      <span>{`${h.webMs.join(' / ')}ms`}</span>
                      <span>Tap</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </SpecimenTile>
        </SpecimenGrid>
      </section>

      {/* Section 4: Tokens & API */}
      <section className="section nat-section" id="nat-tokens">
        <header className="cwb-sec-hd">
          <h2>Tokens &amp; API<span className="sr-only"> · </span><span className="badge neutral">2</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>

        <SpecimenGrid>
          <SpecimenTile
            id="tokens"
            name="Generated symbols"
            level={3}
            icon={ICON.tokens}
            size="xl"
            meta={`${config.tokens.length} symbols`}
          >
            <GlassWell className="nat-table-well table-wrap">
              <table className="table nat-table">
                <thead>
                  <tr>
                    <th scope="col">Role</th>
                    <th scope="col">Platform symbol</th>
                    <th scope="col">Dark Carbon</th>
                    <th scope="col">Light Snow</th>
                  </tr>
                </thead>
                <tbody>
                  {config.tokens.map((row) => {
                    const swatchVar = normalizeSwatchVar(row.cssVar);
                    return (
                      <tr key={`${row.role}-${row.symbol}`}>
                        <td>
                          <span className="nat-role-cell">
                            {swatchVar ? (
                              <span
                                className="nat-swatch"
                                style={{ backgroundColor: `var(${swatchVar})` }}
                                aria-hidden="true"
                              />
                            ) : (
                              <span className="nat-swatch-chip" aria-hidden="true">#</span>
                            )}
                            <span>{row.role}</span>
                          </span>
                        </td>
                        <td><code>{row.symbol}</code></td>
                        <td className="nat-val-cell">{row.dark}</td>
                        <td className="nat-val-cell">{row.light}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </GlassWell>
          </SpecimenTile>

          <SpecimenTile
            id="package-map"
            name={config.packageTableTitle}
            level={3}
            icon={ICON.pkg}
            size="xl"
            meta={`${config.packageRows.length} entries`}
          >
            <GlassWell className="nat-table-well table-wrap">
              <table className="table nat-table">
                <thead>
                  <tr>
                    <th scope="col">Entry</th>
                    <th scope="col">Exports / Contents</th>
                    <th scope="col">Target</th>
                  </tr>
                </thead>
                <tbody>
                  {config.packageRows.map((row) => (
                    <tr key={row.entry}>
                      <td><code>{row.entry}</code></td>
                      <td>{row.contents}</td>
                      <td><span className="badge neutral">{row.meta}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </GlassWell>
          </SpecimenTile>
        </SpecimenGrid>
      </section>

      {/* Section 5: Install & verify */}
      <section className="section nat-section" id="nat-install">
        <header className="cwb-sec-hd">
          <h2>Install &amp; verify<span className="sr-only"> · </span><span className="badge neutral">1</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>

        <SpecimenGrid>
          <SpecimenTile
            id="install"
            name="Setup & CI"
            level={3}
            icon={ICON.install}
            size="xl"
            meta={`${config.installSteps.length} steps`}
          >
            <div className="nat-steps">
              {config.installSteps.map((step, i) => (
                <div key={step.title} className="nat-step">
                  <div className="nat-step-hd">
                    <span className="nat-step-num" aria-hidden="true">{i + 1}</span>
                    <span className="nat-step-title">{step.title}</span>
                    <CopyButton value={step.cmd} label="Copy" aria-label={`Copy ${step.title}`} />
                  </div>
                  <pre className="cmd">{step.cmd}</pre>
                </div>
              ))}
            </div>

            <div className="nat-cmd-bar">
              <div className="nat-cmd-row">
                <div className="nat-cmd-text">
                  <span>Token emitter</span>
                  <code>{config.emitterCmd}</code>
                </div>
                <CopyButton value={config.emitterCmd} label="Copy" aria-label="Copy token emitter command" />
              </div>
              <div className="nat-cmd-row">
                <div className="nat-cmd-text">
                  <span>CI verify</span>
                  <code>{config.testCmd}</code>
                </div>
                <CopyButton value={config.testCmd} label="Copy" aria-label="Copy CI verify command" />
              </div>
            </div>
          </SpecimenTile>
        </SpecimenGrid>
      </section>
    </section>
  );
}
