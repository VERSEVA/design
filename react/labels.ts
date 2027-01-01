/**
 * Built-in words and limits for parts that have no state module of their own. Pure and
 * React-free, so server code can read and spread them; the client files re-export them.
 */

export interface SmartStackLabels {
  pause: string;
  resume: string;
  /** Dot name. */
  show: (label: string, index: number, total: number) => string;
  /** Slide name. */
  slide: (label: string, index: number, total: number) => string;
  /** Step buttons, used instead of dots above three pages; index is the page they go to. */
  prev: (index: number, total: number) => string;
  next: (index: number, total: number) => string;
}

export const SMART_STACK_LABELS: SmartStackLabels = {
  pause: 'Pause rotation',
  resume: 'Resume rotation',
  show: (label) => `Show ${label}`,
  slide: (label, i, n) => `${i + 1} of ${n}: ${label}`,
  prev: (i, n) => `Previous: ${i + 1} of ${n}`,
  next: (i, n) => `Next: ${i + 1} of ${n}`,
};
/** A one-row tile fits the pause button and three 44px dots; above that the nav steps instead. */
export const MAX_DOTS = 3;

/** The chart kit's copy (viz.tsx): a product passes its own words through `vizLabels`. */
export interface VizLabels {
  /** Named where a value is withheld, after a series or item name: a null in a line on hover, a suppressed bar with no display in its title, an all-null chart in its plot. */
  withheld: string;
  /** The column header of the hidden data table on a one-series part (Sparkline, Bars, HBars). */
  value: string;
  /** The hidden data table's name when the part has no `label` (a LineChart is named by its series instead). */
  table: string;
  /** The one mark the items past `cap` fold into (Bars, HBars). */
  other: string;
  /** What a suppressed Other prints: the floor label. */
  floor: string;
  /** The note a windowed LineChart shows, and adds to its table caption: n is the points kept. */
  window: (n: number) => string;
  /** Join word between two series names in a LineChart accessible name or caption. */
  vs: string;
}

export const VIZ_LABELS: VizLabels = {
  withheld: 'withheld',
  value: 'Value',
  table: 'Chart data',
  other: 'Other',
  floor: '<5',
  window: (n) => `Last ${n}`,
  vs: 'vs',
};
/** The privacy floor: an Other whose own total is under this is suppressed. */
export const VIZ_FLOOR = 5;

/** The step funnel's copy (funnel.tsx): a product passes its own words through `labels`. */
export interface FunnelLabels {
  /** Names the list, and captions the hidden table when no `label` is given. */
  list: string;
  /** Column labels: the panel's head row and the hidden table's header. */
  step: string;
  count: string;
  /** Share of the first step, e.g. "Of landing" where the first step is landing views. */
  share: string;
  drop: string;
  /** The neutral chip on the biggest drop. */
  biggest: string;
  /** The empty state. */
  empty: string;
  /** Read before a share, for a screen reader: "of first 25%". */
  shareSr: string;
  /** A fall from the previous step, read for a screen reader. */
  dropSr: (percent: number) => string;
  /** A rise from the previous step, read for a screen reader. */
  riseSr: (percent: number) => string;
  /** A drop beside a withheld step: never exact, printed as a dash. */
  notExact: string;
}

export const FUNNEL_LABELS: FunnelLabels = {
  list: 'Funnel steps',
  step: 'Step',
  count: 'Count',
  share: 'Of first',
  drop: 'Drop',
  biggest: 'Biggest drop',
  empty: 'No funnel events',
  shareSr: 'of first',
  dropSr: (p) => `drop ${p}%`,
  riseSr: (p) => `rise ${p}%`,
  notExact: 'drop not exact',
};

export interface SecretFieldLabels {
  /** The badge beside the label once a value is stored. */
  set: string;
  replace: string;
  save: string;
  cancel: string;
  /** What is being stored, e.g. "token": Save and Replace then read "Save token" and "Replace token". Empty for none. */
  noun: string;
  /** Announced, and read in place of the Save label, while the save runs. */
  saving: string;
  /** Announced when a save lands. */
  saved: string;
  /** Shown and announced when a save fails. Static text that says how to fix it: never a
      rejection reason, never anything built from the typed value. */
  error: string;
}

export const SECRET_FIELD_LABELS: SecretFieldLabels = {
  set: 'Set',
  replace: 'Replace',
  save: 'Save',
  cancel: 'Cancel',
  noun: '',
  saving: 'Saving',
  saved: 'Saved',
  error: 'Not saved. Check the value and try again.',
};

export interface ToastLabels {
  dismiss: string;
}

export const TOAST_LABELS: ToastLabels = {
  dismiss: 'Dismiss',
};

export interface CalloutLabels {
  dismiss: string;
}

export const CALLOUT_LABELS: CalloutLabels = {
  dismiss: 'Dismiss',
};

export interface CopyButtonLabels {
  copy: string;
  copied: string;
  failed: string;
}

export const COPY_BUTTON_LABELS: CopyButtonLabels = {
  copy: 'Copy',
  copied: 'Copied',
  failed: 'Copy failed',
};

export interface PaginationLabels {
  nav: string;
  prev: string;
  next: string;
  page: (n: number) => string;
}

export const PAGINATION_LABELS: PaginationLabels = {
  nav: 'Pagination',
  prev: 'Previous',
  next: 'Next',
  page: (n) => `Page ${n}`,
};

export interface DataTableLabels {
  selectAll: string;
  selectRow: (label: string) => string;
  selected: (count: number) => string;
  clearSelection: string;
  allPageSelected: (count: number) => string;
  selectAllMatching: (total: number) => string;
  allMatchingSelected: (total: number) => string;
  empty: string;
}

export const DATA_TABLE_LABELS: DataTableLabels = {
  selectAll: 'Select all rows',
  selectRow: (label) => `Select ${label}`,
  selected: (n) => `${n} selected`,
  clearSelection: 'Clear selection',
  allPageSelected: (count) => `All ${count} on this page selected.`,
  selectAllMatching: (total) => `Select all ${total} matching`,
  allMatchingSelected: (total) => `All ${total} matching items selected.`,
  empty: 'No rows',
};

export interface FormErrorSummaryLabels {
  title: (count: number) => string;
}

export const FORM_ERROR_SUMMARY_LABELS: FormErrorSummaryLabels = {
  title: (n) => (n === 1 ? 'Fix 1 issue before continuing' : `Fix ${n} issues before continuing`),
};

export interface OverlayLabels {
  close: string;
}

export const OVERLAY_LABELS: OverlayLabels = {
  close: 'Close',
};

export interface ActionButtonLabels {
  pending: string;
  success: string;
  error: string;
}

export const ACTION_BUTTON_LABELS: ActionButtonLabels = {
  pending: 'Working...',
  success: 'Saved',
  error: 'Failed · Retry',
};

export interface HoldButtonLabels {
  holding: string;
  shortHold: string;
  confirmed: string;
}

export const HOLD_BUTTON_LABELS: HoldButtonLabels = {
  holding: 'Keep holding...',
  shortHold: 'Hold longer',
  confirmed: 'Confirmed',
};

export interface FeedbackPillLabels {
  dismiss: string;
}

export const FEEDBACK_PILL_LABELS: FeedbackPillLabels = {
  dismiss: 'Dismiss',
};

export interface HighCraftLabels {
  working: string;
  searching: string;
  listening: string;
  speaking: string;
  idle: string;
  create: string;
  comparison: string;
  before: string;
  after: string;
  confirming: string;
  confirmed: string;
  confirmFailed: string;
  mergedClusters: (clusters: number, items: number) => string;
}

export const HIGH_CRAFT_LABELS: HighCraftLabels = {
  working: 'Working',
  searching: 'Searching',
  listening: 'Listening',
  speaking: 'Speaking',
  idle: 'Idle',
  create: 'Create',
  comparison: 'Before and after comparison',
  before: 'Before',
  after: 'After',
  confirming: 'Confirming...',
  confirmed: 'Confirmed',
  confirmFailed: 'Action failed. Try again.',
  mergedClusters: (clusters, items) => (
    clusters === 1
      ? `1 cluster of ${items}`
      : `${clusters} clusters of ${items}`
  ),
};

export interface AiUxLabels {
  promptsLabel: string;
  stepsLabel: string;
  reasoningLabel: string;
  approve: string;
  dismiss: string;
  approving: string;
  approved: string;
  dismissed: string;
  approvalFailed: string;
  citation: (index: number) => string;
  closeCitation: string;
  openSource: string;
  loading: string;
}

export const AI_UX_LABELS: AiUxLabels = {
  promptsLabel: 'Suggested prompts',
  stepsLabel: 'Agent progress',
  reasoningLabel: 'Reasoning trace',
  approve: 'Approve',
  dismiss: 'Dismiss',
  approving: 'Approving...',
  approved: 'Approved',
  dismissed: 'Dismissed',
  approvalFailed: 'Approval failed. Try again.',
  citation: (index) => `Citation ${index}`,
  closeCitation: 'Close citation',
  openSource: 'Open source',
  loading: 'Working',
};

export interface CraftControlsLabels {
  otpLabel: string;
  otpSlot: (index: number, total: number) => string;
  otpVerified: string;
  otpInvalid: string;
  showPassword: string;
  hidePassword: string;
  strengthLevels: readonly [string, string, string, string, string];
  searchOpen: string;
  searchClose: string;
  searchPlaceholder: string;
  sliderEditHint: string;
  like: string;
  unlike: string;
  likeFailed: string;
}

export const CRAFT_CONTROLS_LABELS: CraftControlsLabels = {
  otpLabel: 'Verification code',
  otpSlot: (index, total) => `Digit ${index + 1} of ${total}`,
  otpVerified: 'Verified',
  otpInvalid: 'Code rejected. Check the digits and retry.',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  strengthLevels: ['Empty', 'Weak', 'Fair', 'Good', 'Strong'],
  searchOpen: 'Search',
  searchClose: 'Close search',
  searchPlaceholder: 'Search',
  sliderEditHint: 'Double-click or hold to enter an exact value',
  like: 'Like',
  unlike: 'Unlike',
  likeFailed: 'Could not update reaction. Try again.',
};
