import { useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

interface FetchOptions extends RequestInit {
  skipAuth?: boolean;
}

/**
 * Custom hook for making authenticated API requests
 * Automatically injects auth headers and handles 401 errors with session refresh
 */
export function useAuthenticatedFetch() {
  const { session, getAuthHeaders, signOut } = useAuth();

  const authenticatedFetch = useCallback(
    async (url: string, options: FetchOptions = {}) => {
      const { skipAuth, ...fetchOptions } = options;

      // Build headers with authentication
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...fetchOptions.headers,
      };

      // Add auth token if available and not skipped
      if (!skipAuth) {
        const authHeaders = getAuthHeaders();
        Object.assign(headers, authHeaders);
      }

      try {
        // Make the API request
        const response = await fetch(url, {
          ...fetchOptions,
          headers,
        });

        // Handle 401 Unauthorized
        if (response.status === 401) {
          console.warn('[Auth] Received 401 - attempting session refresh');

          // Try to refresh the session
          const { data, error } = await supabase.auth.refreshSession();

          if (error || !data.session) {
            console.error('[Auth] Session refresh failed:', error);
            // Session is truly invalid - sign out user
            await signOut();
            throw new Error('Authentication expired. Please sign in again.');
          }

          console.log('[Auth] Session refreshed successfully, retrying request');

          // Retry the request with the new token
          const retryHeaders: HeadersInit = {
            'Content-Type': 'application/json',
            ...fetchOptions.headers,
            Authorization: `Bearer ${data.session.access_token}`,
          };

          const retryResponse = await fetch(url, {
            ...fetchOptions,
            headers: retryHeaders,
          });

          return retryResponse;
        }

        return response;
      } catch (error) {
        console.error('[Auth] Fetch error:', error);
        throw error;
      }
    },
    [session, getAuthHeaders, signOut]
  );

  return { authenticatedFetch };
}
