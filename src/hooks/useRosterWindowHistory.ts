// SWR hook for BE-12 Endpoint B: GET /api/rosters/:id/window-history
// Returns settled label-performance metrics for the Staff HQ (Feed A).
// Nulls render "—" per honesty doctrine — never default to 0.

import useSWR from 'swr';
import { fetchApi } from '../lib/api';

export interface WindowSettlement {
  totalPoints: number | null;
  rank: number | null;
  avgMultiplier: number | null;
}

export interface WindowHistoryEntry {
  windowId: string;
  windowNumber: number;
  cycleId: string;
  opensAt: string;
  closesAt: string;
  /** null = open / not yet settled — absent by design, never fabricated. */
  settled: WindowSettlement | null;
  picks: Array<{ artistId: string; artistName: string; points: number | null }>;
}

export interface RosterWindowHistoryResponse {
  /** All windows for this roster's season, newest first. Open windows have settled: null. */
  windows: WindowHistoryEntry[];
  /** Running season total across all settled windows. */
  seasonTotal: number | null;
  /** Current label rank (settled, from leaderboard_cache). */
  currentRank: number | null;
  /** Season-average A&R Alpha across all picks. */
  avgMultiplier: number | null;
}

async function fetcher(url: string): Promise<RosterWindowHistoryResponse> {
  return fetchApi<RosterWindowHistoryResponse>(url);
}

export function useRosterWindowHistory(rosterId: string | null | undefined) {
  return useSWR<RosterWindowHistoryResponse>(
    rosterId ? `/api/rosters/${rosterId}/window-history` : null,
    fetcher,
    { refreshInterval: 120_000 },
  );
}
