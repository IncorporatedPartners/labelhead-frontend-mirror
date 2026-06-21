import { useState, useEffect, useCallback } from 'react';
import { fetchLeaderboard, type LeaderboardEntry } from '../lib/api';

const LEADERBOARD_REFRESH_INTERVAL_MS = 60_000;

interface UseLeaderboardReturn {
  leaderboard: LeaderboardEntry[];
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

export const useLeaderboard = (): UseLeaderboardReturn => {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runFetch = useCallback(async (showLoader: boolean) => {
    try {
      if (showLoader) {
        setLoading(true);
      }
      setError(null);

      const data = await fetchLeaderboard();
      setLeaderboard(data.leaderboard);
    } catch (err) {
      console.error('Error fetching leaderboard:', err);
      setError(err instanceof Error ? err.message : 'Failed to load leaderboard');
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
    }, LEADERBOARD_REFRESH_INTERVAL_MS);

    return () => {
      window.clearInterval(interval);
    };
  }, [runFetch]);

  return { leaderboard, loading, error, refetch };
};
