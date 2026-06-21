import { useState, useEffect, useCallback } from 'react';
import { fetchUserScores, type UserScoresResponse } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const USER_SCORES_REFRESH_INTERVAL_MS = 60_000;

interface UseUserScoresReturn {
  scores: UserScoresResponse | null;
  loading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

interface UseUserScoresOptions {
  userId?: string;
  weekId?: string;
}

export const useUserScores = (options: UseUserScoresOptions = {}): UseUserScoresReturn => {
  const { user } = useAuth();
  const userId = options.userId || user?.id;
  const { weekId } = options;

  const [scores, setScores] = useState<UserScoresResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const runFetch = useCallback(async (showLoader: boolean) => {
    if (!userId) {
      if (showLoader) {
        setLoading(false);
      }
      return;
    }

    try {
      if (showLoader) {
        setLoading(true);
      }
      setError(null);

      const data = await fetchUserScores(userId, weekId);
      setScores(data);
    } catch (err) {
      console.error('Error fetching user scores:', err);
      setError(err instanceof Error ? err.message : 'Failed to load scores');
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  }, [userId, weekId]);

  const refetch = useCallback(async () => {
    await runFetch(true);
  }, [runFetch]);

  useEffect(() => {
    void runFetch(true);

    const interval = window.setInterval(() => {
      void runFetch(false);
    }, USER_SCORES_REFRESH_INTERVAL_MS);

    return () => {
      window.clearInterval(interval);
    };
  }, [runFetch]);

  return { scores, loading, error, refetch };
};

// Convenience hook for current user's analytics
export const useMyAnalytics = (weekId?: string) => {
  const { scores, loading, error, refetch } = useUserScores({ weekId });

  return {
    // FE-03 P0-2: nullable — null distinguishes "no data / not loaded" from a real 0.
    // Render via <StatValue loading={loading} error={error} value={…} />; interior math
    // keeps an explicit `?? 0` guard. Never collapse pending/failed to 0 at the hook.
    rank: scores?.rank ?? null,
    totalScore: scores?.totalScore ?? null,
    seasonTotal: scores?.seasonTotal ?? null,
    breakdown: scores?.breakdown ?? {},
    weekStart: scores?.weekStart ?? null,
    loading,
    error,
    refetch,
  };
};
