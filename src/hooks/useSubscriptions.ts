import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import type { StaffIdType } from '../types/database';

interface SubscriptionState {
  ar: boolean; // Always true (free)
  an: boolean;
  pr: boolean;
  mi: boolean;
  tf: boolean;
  ap: boolean;
}

interface UseSubscriptionsReturn {
  subscriptions: SubscriptionState;
  loading: boolean;
  error: string | null;
  isSubscribed: (staffId: StaffIdType) => boolean;
  refresh: () => Promise<void>;
}

const DEFAULT_SUBSCRIPTIONS: SubscriptionState = {
  ar: true, // A&R Scout is always free
  an: false,
  pr: false,
  mi: false,
  tf: false,
  ap: false,
};

export const useSubscriptions = (): UseSubscriptionsReturn => {
  const { user } = useAuth();
  const [subscriptions, setSubscriptions] = useState<SubscriptionState>(DEFAULT_SUBSCRIPTIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSubscriptions = useCallback(async () => {
    if (!user) {
      setSubscriptions(DEFAULT_SUBSCRIPTIONS);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      // Query staff_subscriptions (canonical table) with fallback to user_subscriptions
      let data: any[] | null = null;
      let fetchError: any = null;

      const primary = await supabase
        .from('staff_subscriptions')
        .select('staff_id, status, expires_at')
        .eq('user_id', user.id)
        .eq('status', 'active');

      if (!primary.error && primary.data && primary.data.length > 0) {
        data = primary.data;
      } else {
        // Fallback to user_subscriptions
        const fallback = await supabase
          .from('user_subscriptions')
          .select('staff_id, status, expires_at')
          .eq('user_id', user.id)
          .eq('status', 'active');
        data = fallback.data;
        fetchError = fallback.error;
      }

      if (fetchError) {
        // If table doesn't exist yet, use defaults silently
        if (fetchError.code === '42P01') {
          console.log('Subscriptions table not yet created, using defaults');
          setSubscriptions(DEFAULT_SUBSCRIPTIONS);
        } else {
          console.error('Error fetching subscriptions:', fetchError);
          setError('Failed to load subscriptions');
        }
        return;
      }

      // Build subscription state from database
      const newState: SubscriptionState = { ...DEFAULT_SUBSCRIPTIONS };

      if (data) {
        for (const sub of data) {
          // Check if subscription is still valid (not expired)
          const isValid = !sub.expires_at || new Date(sub.expires_at) > new Date();
          if (isValid && sub.staff_id in newState) {
            newState[sub.staff_id as keyof SubscriptionState] = true;
          }
        }
      }

      setSubscriptions(newState);
    } catch (err) {
      console.error('Error in fetchSubscriptions:', err);
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchSubscriptions();
  }, [fetchSubscriptions]);

  const isSubscribed = useCallback(
    (staffId: StaffIdType): boolean => {
      return subscriptions[staffId] ?? false;
    },
    [subscriptions]
  );

  return {
    subscriptions,
    loading,
    error,
    isSubscribed,
    refresh: fetchSubscriptions,
  };
};
