import { useEffect, useMemo, useRef, useState } from 'react';
import { fetchApi, type MomentumComponents } from '../lib/api';

/**
 * useBulkMomentum — the ONE canonical Momentum source for multi-artist surfaces.
 *
 * Reads `GET /api/artists/momentum/bulk?ids=...` (BE commit e0e3377), which serves
 * the stored, overlay-corrected composite Momentum — parity-guaranteed with the
 * artist detail page's `/api/artists/{id}/momentum` (latest window `composite_score`).
 *
 * This replaces the homepage's four ad-hoc resolvers (live `momentum`,
 * `deltaToMomentum(listenersDelta)`, curated value, and the roster resolver). The
 * displayed Momentum number now comes from here on every homepage surface, so the
 * homepage and the artist page show the IDENTICAL corrected score for any artist.
 *
 * HONEST-EMPTY: an artist with no stored score is simply absent from the returned
 * map (value === undefined). Consumers render "—" — they must NOT fall back to a
 * delta/curated guess, because that re-introduces the divergence we removed.
 *
 * CONTRACT (confirmed against deployed e0e3377): the endpoint returns a bare array
 *   [{ artist_id, window_id, momentum, is_live_window }]
 * where `momentum` is the corrected composite. Parity verified live — for a sample
 * artist, bulk `momentum` === the per-artist endpoint's latest-window
 * `composite_score` to the digit (same window_id). `normalizeBulkResponse` reads the
 * `momentum` field and also tolerates `composite_score` / wrapper shapes, so a future
 * serialization change degrades gracefully — adjust the normalizer only, call sites
 * are stable.
 */

// Keep each GET's querystring well under typical 8KB URL limits.
const BULK_CHUNK_SIZE = 100;

export interface UseBulkMomentumReturn {
  /** artistId → corrected composite Momentum (1dp). Absent key = honest-empty. */
  momentumById: ReadonlyMap<string, number>;
  /**
   * artistId → canonical three-component breakdown { acceleration, culturalGravity,
   * longevity } (0–15 scale), when the bulk entry carries `momentumComponents`.
   * Absent key = component not served for that artist (honest-omit; do NOT zero-fill).
   * A real `0` (or any value) for a present artist is a legitimate value.
   */
  componentsById: ReadonlyMap<string, MomentumComponents>;
  loading: boolean;
  error: string | null;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Pull the corrected composite score out of one bulk-response entry. */
const scoreFromEntry = (entry: unknown): number | null => {
  if (typeof entry === 'number') return Number.isFinite(entry) ? entry : null;
  if (entry && typeof entry === 'object') {
    const e = entry as Record<string, unknown>;
    // Parity field first, then known aliases.
    const candidates = [e.composite_score, e.momentum_score, e.momentum, e.score];
    for (const c of candidates) {
      if (typeof c === 'number' && Number.isFinite(c)) return c;
    }
  }
  return null;
};

const idFromEntry = (entry: unknown, fallbackKey?: string): string | null => {
  if (entry && typeof entry === 'object') {
    const e = entry as Record<string, unknown>;
    const id = e.artist_id ?? e.id ?? e.artistId;
    if (typeof id === 'string' && id) return id;
  }
  return fallbackKey ?? null;
};

/**
 * Pull the canonical three-component breakdown out of one bulk-response entry.
 * Returns null unless ALL three components are finite numbers — a partial/garbled
 * breakdown is treated as absent (honest-omit), never zero-filled.
 */
const componentsFromEntry = (entry: unknown): MomentumComponents | null => {
  if (!entry || typeof entry !== 'object') return null;
  const mc = (entry as Record<string, unknown>).momentumComponents;
  if (!mc || typeof mc !== 'object') return null;
  const m = mc as Record<string, unknown>;
  const a = m.acceleration, c = m.culturalGravity, l = m.longevity;
  if (
    typeof a === 'number' && Number.isFinite(a) &&
    typeof c === 'number' && Number.isFinite(c) &&
    typeof l === 'number' && Number.isFinite(l)
  ) {
    return { acceleration: a, culturalGravity: c, longevity: l };
  }
  return null;
};

/**
 * Tolerant of array / {scores:[]} / {artists:[]} / {id: score|obj} map shapes.
 * When `intoComponents` is supplied, also harvests `momentumComponents` from each
 * entry that carries it (BE commit exposing canonical 0–15 components on bulk).
 */
export const normalizeBulkResponse = (
  data: unknown,
  into: Map<string, number>,
  intoComponents?: Map<string, MomentumComponents>,
): void => {
  if (!data) return;

  const ingestEntry = (id: string, entry: unknown) => {
    if (!intoComponents) return;
    const comp = componentsFromEntry(entry);
    if (comp) intoComponents.set(id, comp);
  };

  const ingestArray = (arr: unknown[]) => {
    for (const entry of arr) {
      const id = idFromEntry(entry);
      if (!id) continue;
      const score = scoreFromEntry(entry);
      if (score != null) into.set(id, round1(score));
      ingestEntry(id, entry);
    }
  };

  if (Array.isArray(data)) {
    ingestArray(data);
    return;
  }

  if (typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.scores)) { ingestArray(obj.scores); return; }
    if (Array.isArray(obj.artists)) { ingestArray(obj.artists); return; }
    if (Array.isArray(obj.momentum)) { ingestArray(obj.momentum); return; }
    // Plain id → (number | { composite_score, momentumComponents? }) map.
    for (const [key, value] of Object.entries(obj)) {
      const score = scoreFromEntry(value);
      if (score != null) into.set(key, round1(score));
      ingestEntry(key, value);
    }
  }
};

const chunk = <T,>(arr: T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
};

export const useBulkMomentum = (ids: string[]): UseBulkMomentumReturn => {
  const [momentumById, setMomentumById] = useState<ReadonlyMap<string, number>>(new Map());
  const [componentsById, setComponentsById] = useState<ReadonlyMap<string, MomentumComponents>>(new Map());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Stable, order-independent key so we refetch only when the id SET changes.
  const idsKey = useMemo(() => [...new Set(ids)].sort().join(','), [ids]);
  const reqId = useRef(0);

  useEffect(() => {
    const uniqueIds = idsKey ? idsKey.split(',') : [];
    if (uniqueIds.length === 0) {
      setMomentumById(new Map());
      setComponentsById(new Map());
      setLoading(false);
      setError(null);
      return;
    }

    const myReq = ++reqId.current;
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const merged = new Map<string, number>();
        const mergedComponents = new Map<string, MomentumComponents>();
        // One bulk call per chunk, fired in parallel — never per-artist.
        await Promise.all(
          chunk(uniqueIds, BULK_CHUNK_SIZE).map(async (batch) => {
            const qs = encodeURIComponent(batch.join(','));
            const data = await fetchApi<unknown>(`/api/artists/momentum/bulk?ids=${qs}`);
            normalizeBulkResponse(data, merged, mergedComponents);
          })
        );
        if (!cancelled && myReq === reqId.current) {
          setMomentumById(merged);
          setComponentsById(mergedComponents);
        }
      } catch (err) {
        if (!cancelled && myReq === reqId.current) {
          console.error('[useBulkMomentum] bulk fetch failed:', err);
          setError(err instanceof Error ? err.message : 'Failed to load momentum');
          // Honest-empty on failure — no divergent fallback.
          setMomentumById(new Map());
          setComponentsById(new Map());
        }
      } finally {
        if (!cancelled && myReq === reqId.current) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [idsKey]);

  return { momentumById, componentsById, loading, error };
};
