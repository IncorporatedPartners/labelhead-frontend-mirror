// SWR-based hooks for the Window Scoring System
// Development can fall back to mock data; production surfaces real API errors.

import useSWR, { mutate as globalMutate } from 'swr';
import type {
  ScoringWindow,
  RosterDailyScore,
  WindowLeaderboardEntry,
  PendingRosterChange,
  ArtistMomentumPoint,
} from '../types/window';
import { mockFallback, mockSubmitRosterChange, mockPendingChanges } from '../mocks/windowScoring';
import { fetchApi, fetchApiResponse } from '../lib/api';

const runtimeProcess = globalThis as typeof globalThis & {
  process?: {
    env?: {
      NODE_ENV?: string;
    };
  };
};

const IS_DEVELOPMENT =
  import.meta.env.DEV || runtimeProcess.process?.env?.NODE_ENV === 'development';

/** SWR fetcher: try real API, fall back to mocks on failure */
async function windowFetcher<T>(url: string): Promise<T> {
  try {
    return await fetchApi<T>(url);
  } catch (error) {
    if (IS_DEVELOPMENT) {
      return mockFallback(url) as T;
    }

    throw error;
  }
}

function getPendingChangesFetcher(rosterId: string) {
  return async (url: string): Promise<PendingRosterChange[]> => {
    try {
      return await fetchApi<PendingRosterChange[]>(url);
    } catch (error) {
      if (IS_DEVELOPMENT) {
        return mockPendingChanges(rosterId);
      }

      throw error;
    }
  };
}

function handleDevelopmentRosterChangeFallback(
  rosterId: string,
  dropArtistId: string,
  addArtistId: string,
): PendingRosterChange {
  const mock = mockSubmitRosterChange(rosterId, dropArtistId, addArtistId);
  globalMutate(`/api/rosters/${rosterId}/changes`, (current: PendingRosterChange[] | undefined) => {
    return [...(current || []), mock.change];
  }, false);
  return mock.change;
}

function optimisticallyRemovePendingChange(rosterId: string, changeId: string) {
  globalMutate(`/api/rosters/${rosterId}/changes`, (current: PendingRosterChange[] | undefined) => {
    return (current || []).filter((c) => c.id !== changeId);
  }, false);
}

// ─────────────────────────────────────────────────────────────
// Hooks
// ─────────────────────────────────────────────────────────────

/** Current open scoring window — polls every 30s */
export function useCurrentWindow() {
  return useSWR<ScoringWindow>(
    '/api/windows/current',
    windowFetcher,
    { refreshInterval: 30000 },
  );
}

/** All Daily scores for a roster this cycle — polls every 60s. Canonical /dailies route. */
export function useRosterWindows(rosterId: string | undefined) {
  return useSWR<RosterDailyScore[]>(
    rosterId ? `/api/rosters/${rosterId}/dailies` : null,
    windowFetcher,
    { refreshInterval: 60000 },
  );
}

/** Leaderboard for a single Daily — polls every 60s. Canonical /dailies route. */
export function useWindowLeaderboard(dailyId: string | undefined) {
  return useSWR<WindowLeaderboardEntry[]>(
    dailyId ? `/api/dailies/${dailyId}/leaderboard` : null,
    windowFetcher,
    { refreshInterval: 60000 },
  );
}

/** Leaderboard for an entire cycle — polls every 60s */
export function useCycleLeaderboard(cycleId: string | undefined) {
  return useSWR<WindowLeaderboardEntry[]>(
    cycleId ? `/api/cycles/${cycleId}/leaderboard` : null,
    windowFetcher,
    { refreshInterval: 60000 },
  );
}

/** Last 5 window momentum scores for an artist — no polling */
export function useArtistMomentumHistory(artistId: string | undefined) {
  return useSWR<ArtistMomentumPoint[]>(
    artistId ? `/api/artists/${artistId}/momentum` : null,
    windowFetcher,
  );
}

/** Pending roster changes — with optimistic mutation support */
export function usePendingChanges(rosterId: string | undefined) {
  const key = rosterId ? `/api/rosters/${rosterId}/changes` : null;
  const result = useSWR<PendingRosterChange[]>(key, rosterId ? getPendingChangesFetcher(rosterId) : null);
  return result;
}

/**
 * Submit a roster change (drop/add) through the server endpoint so the server can
 * capture ownership_saturation_at_pick and draft_timing_score for A&R Alpha.
 * Body shape matches the API contract: { dropArtistId, addArtistId, slotIndex }.
 * For an add-only pick pass dropArtistId = null.
 */
export async function submitRosterChange(
  rosterId: string,
  dropArtistId: string | null,
  addArtistId: string | null,
  slotIndex: number,
): Promise<PendingRosterChange> {
  try {
    const res = await fetchApiResponse(`/api/rosters/${rosterId}/changes`, {
      method: 'POST',
      body: JSON.stringify({ dropArtistId, addArtistId, slotIndex }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    // Revalidate pending changes
    globalMutate(`/api/rosters/${rosterId}/changes`);
    return data.change ?? data;
  } catch (error) {
    if (IS_DEVELOPMENT) {
      return handleDevelopmentRosterChangeFallback(rosterId, dropArtistId ?? '', addArtistId ?? '');
    }

    throw error;
  }
}

/** Cancel a pending roster change */
export async function cancelRosterChange(
  rosterId: string,
  changeId: string,
): Promise<void> {
  optimisticallyRemovePendingChange(rosterId, changeId);

  try {
    const response = await fetchApiResponse(`/api/rosters/${rosterId}/changes/${changeId}`, {
      method: 'DELETE',
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    globalMutate(`/api/rosters/${rosterId}/changes`);
  } catch (error) {
    if (IS_DEVELOPMENT) {
      return;
    }

    globalMutate(`/api/rosters/${rosterId}/changes`);
    throw error;
  }
}

/** Invalidate all window scoring data (call when window status changes) */
export function invalidateWindowData() {
  globalMutate((key) => typeof key === 'string' && (
    key.includes('/dailies') || key.includes('/windows') || key.includes('/leaderboard') || key.includes('/changes')
  ));
}
