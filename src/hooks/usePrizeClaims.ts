import { useState, useEffect, useCallback } from 'react';
import { fetchMyPrizeClaims, submitPrizeClaim, type PrizeClaim, type PrizeClaimSubmission } from '../lib/api';
import { useAuth } from '../context/AuthContext';

interface UsePrizeClaimsReturn {
  claims: PrizeClaim[];
  pendingClaim: PrizeClaim | null;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  submitClaim: (claimId: string, data: PrizeClaimSubmission) => Promise<boolean>;
  refetch: () => Promise<void>;
}

export const usePrizeClaims = (): UsePrizeClaimsReturn => {
  const { user } = useAuth();
  const [claims, setClaims] = useState<PrizeClaim[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runFetch = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyPrizeClaims();
      setClaims(data.claims ?? []);
    } catch (err) {
      // Silently fail — prize claim endpoint may not exist yet
      console.warn('[usePrizeClaims] fetch failed:', err);
      setClaims([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void runFetch();
  }, [runFetch]);

  const submitClaim = useCallback(async (claimId: string, data: PrizeClaimSubmission): Promise<boolean> => {
    setSubmitting(true);
    setError(null);
    try {
      const result = await submitPrizeClaim(claimId, data);
      setClaims(prev => prev.map(c => c.id === claimId ? result.claim : c));
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit claim');
      return false;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const pendingClaim = claims.find(c => c.status === 'pending_claim') ?? null;

  return {
    claims,
    pendingClaim,
    loading,
    submitting,
    error,
    submitClaim,
    refetch: runFetch,
  };
};
