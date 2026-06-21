import { useState, useEffect } from 'react';
import { fetchApi } from '../lib/api';
import type { LegacyLeague, LegacyLeagueDetail } from '../types/legacy';

interface UseLegacyLeaguesResult {
  leagues: LegacyLeague[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useLegacyLeagues(): UseLegacyLeaguesResult {
  const [leagues, setLeagues] = useState<LegacyLeague[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    fetchApi<{ leagues: LegacyLeague[] } | LegacyLeague[]>('/api/legacy/leagues')
      .then((data) => {
        if (!cancelled) {
          const list = Array.isArray(data) ? data : (data as { leagues: LegacyLeague[] }).leagues ?? [];
          setLeagues(list);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load.');
          setIsLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [tick]);

  return { leagues, isLoading, error, refetch: () => setTick((t) => t + 1) };
}

export function useLegacyLeagueDetail(id: string): {
  league: LegacyLeagueDetail | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const [league, setLeague] = useState<LegacyLeagueDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    Promise.all([
      fetchApi<LegacyLeagueDetail>(`/api/legacy/leagues/${id}`),
      fetchApi<{ standings: import('../types/legacy').LegacyStandingsEntry[] }>(
        `/api/legacy/leagues/${id}/standings`
      ).catch(() => ({ standings: [] })),
    ])
      .then(([detail, standingsData]) => {
        if (!cancelled) {
          setLeague({ ...detail, standings: standingsData.standings ?? [] });
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load.');
          setIsLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [id, tick]);

  return { league, isLoading, error, refetch: () => setTick((t) => t + 1) };
}
