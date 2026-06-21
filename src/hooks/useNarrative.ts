// SWR hooks for the Narrative/Media scoring layer.
// All hooks use canonical backend routes and the adapter for normalization.
// Error states are surfaced honestly — no silent empty renders.

import useSWR from 'swr';
import type {
  NarrativeContribution,
  MediaSource,
  NarrativeEventAdmin,
} from '../types/narrative';
import { fetchApi } from '../lib/api';
import {
  mapArtistNarrative,
  mapMediaSource,
  mapAdminEvent,
  type BackendArtistNarrative,
} from '../lib/narrativeAdapter';

// ─── Full event feed for an artist (BE-19) ───────────────────────────────────

export interface NarrativeEventRaw {
  eventId: string;
  kind: 'media' | 'beef';
  eventDate: string | null;
  eventType: string;
  label: string | null;
  summary: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  mediaTier: string | null;
}

interface NarrativeEventsData {
  artistId: string;
  coverage: { status: string; total: number };
  events: NarrativeEventRaw[];
  pagination: { limit: number; offset: number; total: number; nextOffset: number | null };
}

/**
 * GET /api/artists/:id/narrative-events — full factual event feed (BE-19).
 * No date filter, no status filter. Paginated at `limit` (default 20, max 50).
 */
export function useArtistNarrativeEvents(artistId: string | undefined, limit = 20) {
  const { data, error, isLoading } = useSWR<NarrativeEventsData>(
    artistId ? `/api/artists/${artistId}/narrative-events?limit=${limit}` : null,
    fetchApi,
  );
  return { data, error, isLoading };
}

// ─── Narrative contribution for a single artist ───

export type NarrativeFetchState = 'loading' | 'ok' | 'unavailable' | 'error';

interface UseNarrativeResult {
  data: NarrativeContribution | null;
  fetchState: NarrativeFetchState;
  isLoading: boolean;
  error: Error | undefined;
}

/**
 * GET /api/artists/:artistId/narrative — canonical frontend narrative endpoint.
 * Returns adapted NarrativeContribution with honest fetchState.
 */
export function useNarrativeContribution(artistId: string | undefined): UseNarrativeResult {
  const { data: rawData, error, isLoading } = useSWR(
    artistId ? `/api/artists/${artistId}/narrative` : null,
    async (url: string) => fetchApi<BackendArtistNarrative>(url),
    { refreshInterval: 60000 },
  );

  if (isLoading) {
    return { data: null, fetchState: 'loading', isLoading: true, error: undefined };
  }

  if (error) {
    const is404 = error.message?.includes('404') || error.message?.includes('Not Found');
    return {
      data: null,
      fetchState: is404 ? 'unavailable' : 'error',
      isLoading: false,
      error,
    };
  }

  if (!rawData || typeof rawData !== 'object') {
    return { data: null, fetchState: 'unavailable', isLoading: false, error: undefined };
  }

  // Backend returns availability: 'unavailable' on internal errors — respect it
  if (rawData.availability === 'unavailable') {
    return { data: null, fetchState: 'unavailable', isLoading: false, error: undefined };
  }

  try {
    const mapped = mapArtistNarrative(rawData);
    return { data: mapped, fetchState: 'ok', isLoading: false, error: undefined };
  } catch {
    return { data: null, fetchState: 'error', isLoading: false, error: undefined };
  }
}

// ─── Admin access check ───

export type AdminAccessState = 'loading' | 'admin' | 'denied' | 'error';

interface UseAdminAccessResult {
  isAdmin: boolean;
  state: AdminAccessState;
}

/**
 * GET /api/admin/access — canonical admin determination.
 * Does NOT rely on client-side tier check.
 */
export function useAdminAccess(): UseAdminAccessResult {
  const { data, error, isLoading } = useSWR(
    '/api/admin/access',
    async (url: string) => fetchApi<{ isAdmin: boolean }>(url),
    { revalidateOnFocus: false },
  );

  if (isLoading) return { isAdmin: false, state: 'loading' };
  if (error) return { isAdmin: false, state: 'error' };
  if (data?.isAdmin) return { isAdmin: true, state: 'admin' };
  return { isAdmin: false, state: 'denied' };
}

// ─── Admin: media sources ───

export type AdminFetchState = 'loading' | 'ok' | 'unauthorized' | 'error';

interface UseMediaSourcesResult {
  data: MediaSource[];
  fetchState: AdminFetchState;
  isLoading: boolean;
  error: Error | undefined;
  mutate: () => void;
}

/**
 * GET /api/admin/media-sources — admin source list.
 * Requires admin access. Returns adapted MediaSource[] with honest state.
 */
export function useMediaSources(): UseMediaSourcesResult {
  const { data: rawData, error, isLoading, mutate } = useSWR(
    '/api/admin/media-sources',
    async (url: string) => fetchApi<{ sources: Record<string, unknown>[] }>(url),
    { refreshInterval: 30000 },
  );

  if (isLoading) {
    return { data: [], fetchState: 'loading', isLoading: true, error: undefined, mutate };
  }

  if (error) {
    const isAuth = error.message?.includes('401') || error.message?.includes('403')
      || error.message?.includes('Admin') || error.message?.includes('Founding');
    return {
      data: [],
      fetchState: isAuth ? 'unauthorized' : 'error',
      isLoading: false,
      error,
      mutate,
    };
  }

  if (!rawData?.sources || !Array.isArray(rawData.sources)) {
    return { data: [], fetchState: 'ok', isLoading: false, error: undefined, mutate };
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mapped = rawData.sources.map((s: any) => mapMediaSource(s));
    return { data: mapped, fetchState: 'ok', isLoading: false, error: undefined, mutate };
  } catch {
    return { data: [], fetchState: 'error', isLoading: false, error: undefined, mutate };
  }
}

// ─── Admin: narrative events ───

interface UseNarrativeEventsAdminResult {
  data: NarrativeEventAdmin[];
  fetchState: AdminFetchState;
  isLoading: boolean;
  error: Error | undefined;
  mutate: () => void;
}

/**
 * GET /api/admin/narrative-events — canonical admin event list.
 */
export function useNarrativeEventsAdmin(): UseNarrativeEventsAdminResult {
  const { data: rawData, error, isLoading, mutate } = useSWR(
    '/api/admin/narrative-events',
    async (url: string) => fetchApi<{ events: Record<string, unknown>[] }>(url),
    { refreshInterval: 30000 },
  );

  if (isLoading) {
    return { data: [], fetchState: 'loading', isLoading: true, error: undefined, mutate };
  }

  if (error) {
    const isAuth = error.message?.includes('401') || error.message?.includes('403')
      || error.message?.includes('Admin');
    return {
      data: [],
      fetchState: isAuth ? 'unauthorized' : 'error',
      isLoading: false,
      error,
      mutate,
    };
  }

  const events = rawData?.events;
  if (!Array.isArray(events)) {
    return { data: [], fetchState: 'ok', isLoading: false, error: undefined, mutate };
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mapped = events.map((e: any) => mapAdminEvent(e));
    return { data: mapped, fetchState: 'ok', isLoading: false, error: undefined, mutate };
  } catch {
    return { data: [], fetchState: 'error', isLoading: false, error: undefined, mutate };
  }
}
