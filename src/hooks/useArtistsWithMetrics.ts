import { useState, useEffect, useCallback } from 'react';
import { fetchArtistsWithMetrics, type ArtistWithMetrics } from '../lib/api';

const LIVE_METRICS_REFRESH_INTERVAL_MS = 60_000;

interface UseArtistsWithMetricsReturn {
  artists: ArtistWithMetrics[];
  weekStart: string | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export const useArtistsWithMetrics = (): UseArtistsWithMetricsReturn => {
  const [artists, setArtists] = useState<ArtistWithMetrics[]>([]);
  const [weekStart, setWeekStart] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runFetch = useCallback(async (showLoader: boolean) => {
    try {
      if (showLoader) {
        setLoading(true);
      }
      setError(null);

      const data = await fetchArtistsWithMetrics();
      // Preserve the API payload verbatim.
      // Consumers decide whether to use raw composite momentum or a listener-delta-derived display score.
      setArtists(data.artists);
      setWeekStart(data.weekStart);
    } catch (err) {
      console.error('Error fetching artists with metrics:', err);
      setError(err instanceof Error ? err.message : 'Failed to load artists');
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }, []);

  const refetch = useCallback(async () => {
    await runFetch(true);
  }, [runFetch]);

  useEffect(() => {
    void runFetch(true);

    const interval = window.setInterval(() => {
      void runFetch(false);
    }, LIVE_METRICS_REFRESH_INTERVAL_MS);

    return () => {
      window.clearInterval(interval);
    };
  }, [runFetch]);

  return { artists, weekStart, loading, error, refetch };
};

// Helper to get top momentum artists (for signals)
export const useTopMomentumArtists = (limit = 10) => {
  const { artists, weekStart, loading, error, refetch } = useArtistsWithMetrics();

  // Artists are already sorted by momentum from the API
  const topArtists = artists.slice(0, limit);

  return { artists: topArtists, weekStart, loading, error, refetch };
};
