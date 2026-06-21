/**
 * Shared signal-state machine — FE-04 §1.1 / FE-05 second consumer.
 *
 * One pure derivation from real window history → one canonical state label.
 * Replaces the 4+ disagreeing surfaces (cycleTrendLabel, viewTrendLabel,
 * curated statusTags hero badges, Market Position isRisingTrend).
 *
 * Anchors to a 4-window lookback (same as the old cycleTrendLabel). Not the
 * 2-point chartDelta — that was the per-view inconsistency source.
 */

export type ArtistSignalState = 'new' | 'rising_fast' | 'rising' | 'stable' | 'cooling';

interface WindowEntry {
  composite_score: number;
}

export function deriveArtistSignalState(windowHistory: WindowEntry[]): ArtistSignalState {
  if (windowHistory.length < 2) return 'new';
  const latest = windowHistory[windowHistory.length - 1].composite_score;
  const prior = windowHistory[Math.max(0, windowHistory.length - 4)].composite_score;
  const delta = latest - prior;
  if (delta > 2.0) return 'rising_fast';
  if (delta > 0.5) return 'rising';
  if (delta < -1.0) return 'cooling';
  return 'stable';
}

export const SIGNAL_STATE_LABEL: Record<ArtistSignalState, string> = {
  new: 'New',
  rising_fast: 'Rising Fast',
  rising: 'Rising',
  stable: 'Stable',
  cooling: 'Cooling',
};

export const SIGNAL_STATE_COLOR: Record<
  ArtistSignalState,
  { text: string; bg: string; border: string }
> = {
  new: {
    text: '#888888',
    bg: 'rgba(136,136,136,0.07)',
    border: 'rgba(136,136,136,0.18)',
  },
  rising_fast: {
    text: '#00C48C',
    bg: 'rgba(0,196,140,0.09)',
    border: 'rgba(0,196,140,0.28)',
  },
  rising: {
    text: '#00E5FF',
    bg: 'rgba(0,229,255,0.07)',
    border: 'rgba(0,229,255,0.2)',
  },
  stable: {
    text: '#FFA800',
    bg: 'rgba(255,168,0,0.07)',
    border: 'rgba(255,168,0,0.2)',
  },
  cooling: {
    text: '#FF4D4D',
    bg: 'rgba(255,77,77,0.07)',
    border: 'rgba(255,77,77,0.2)',
  },
};
