import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { generateHandle } from '../lib/handleGenerator';
import type { User as SupabaseUser, Session } from '@supabase/supabase-js';
import type { User } from '../types/database';

interface AuthContextType {
  // Auth state
  user: SupabaseUser | null;
  session: Session | null;
  profile: User | null;
  loading: boolean;
  error: string | null;

  // Auth actions
  signInWithMagicLink: (email: string) => Promise<{ success: boolean; error?: string }>;
  signUpWithInvite: (
    email: string,
    inviteCode: string
  ) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  clearError: () => void;

  // Profile actions
  refreshProfile: () => Promise<void>;

  // Token helpers
  getAccessToken: () => string | null;
  getAuthHeaders: () => HeadersInit;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch user profile from database with retry logic
  const fetchProfile = useCallback(async (userId: string, retries = 2): Promise<User | null> => {
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        console.log(`[Auth] Fetching profile for ${userId} (attempt ${attempt + 1})`);

        // Use explicit column list to avoid issues with missing columns
        const { data, error: fetchError } = await supabase
          .from('users')
          .select('id, email, handle, display_name, avatar_url, cover_url, invited_by, invite_code_used, tier, referral_codes_remaining, handle_changed_at, created_at, updated_at')
          .eq('id', userId)
          .single();

        if (fetchError) {
          // User might not have a profile yet (just signed up)
          if (fetchError.code === 'PGRST116') {
            console.log('[Auth] No profile found (PGRST116) - user may need to complete signup');
            // Log additional info for debugging
            console.log('[Auth] Checking if ANY users exist...');
            const { data: allUsers, error: allError } = await supabase
              .from('users')
              .select('id, email')
              .limit(5);
            console.log('[Auth] Sample users:', allUsers, 'Error:', allError);
            return null;
          }
          console.error('[Auth] Error fetching profile:', {
            message: fetchError.message,
            code: fetchError.code,
            details: fetchError.details,
            hint: fetchError.hint,
          });

          // Retry on network/timeout errors
          if (attempt < retries) {
            await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
            continue;
          }
          return null;
        }

        console.log('[Auth] Profile fetched successfully:', data?.handle, data?.email);
        return {
          ...data,
          avatar_url: data?.avatar_url || null,
          cover_url: data?.cover_url || null,
        } as User;
      } catch (err) {
        console.error('[Auth] Exception fetching profile:', err);
        if (attempt < retries) {
          await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
          continue;
        }
        return null;
      }
    }
    return null;
  }, []);

  // Initialize auth state
  // NOTE: React StrictMode double-mounts components, which causes Supabase's
  // Web Lock ("lock:sb-*-auth-token") to be held by the first mount's getSession()
  // call. The second mount's getSession() waits 5s for the lock, then force-steals
  // it, which aborts the first call with AbortError. Our strategy:
  // 1. Use onAuthStateChange as the PRIMARY session restore mechanism
  // 2. Use getSession() as a secondary fallback
  // 3. Never time out before the lock recovery window (5s + buffer)
  useEffect(() => {
    let mounted = true;
    let resolved = false; // Track if auth has been resolved by ANY path
    let timeoutId: ReturnType<typeof setTimeout>;

    const resolveAuth = (
      newSession: Session | null,
      source: string
    ) => {
      if (!mounted || resolved) return;
      resolved = true;
      clearTimeout(timeoutId);
      console.log(`[Auth] Session resolved via ${source}:`, newSession ? 'authenticated' : 'no session');
      setSession(newSession);
      setUser(newSession?.user ?? null);
      if (newSession?.user) {
        fetchProfile(newSession.user.id).then(p => {
          if (mounted) setProfile(p);
        });
      }
      setLoading(false);
    };

    // Failsafe: ensure loading stops after 10 seconds max (must exceed
    // Supabase's 5s lock timeout + network latency)
    timeoutId = setTimeout(() => {
      if (mounted && !resolved) {
        console.warn('[Auth] Initialization timed out after 10s');
        resolved = true;
        setLoading(false);
      }
    }, 10000);

    // Path 1: getSession() — fast path when no lock contention
    const initAuth = async () => {
      try {
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();

        resolveAuth(initialSession, 'getSession');
      } catch (err) {
        // AbortError is expected under StrictMode — the lock was stolen
        // by the second mount. onAuthStateChange will handle the session.
        if (err instanceof Error && err.name === 'AbortError') {
          console.log('[Auth] getSession aborted (lock stolen) — waiting for onAuthStateChange');
        } else {
          console.error('[Auth] Error initializing auth:', err);
          // On unexpected errors, resolve as unauthenticated
          resolveAuth(null, 'getSession-error');
        }
      }
    };

    initAuth();

    // Path 2: onAuthStateChange — handles session restore after lock recovery,
    // token refresh, sign-in, and sign-out events
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      console.log('[Auth] State changed:', event);

      if (!mounted) return;

      if (event === 'INITIAL_SESSION') {
        // This fires when onAuthStateChange first sets up — use it as
        // fallback if getSession was aborted
        resolveAuth(newSession, 'INITIAL_SESSION');
        return;
      }

      if (event === 'SIGNED_IN' && newSession) {
        // Could fire on first load (after lock recovery) or on fresh sign-in
        if (!resolved) {
          resolveAuth(newSession, 'SIGNED_IN');
        } else {
          // Already resolved — just update state (e.g., fresh sign-in)
          setSession(newSession);
          setUser(newSession.user);
          const userProfile = await fetchProfile(newSession.user.id);
          if (mounted) setProfile(userProfile);
        }
      } else if (event === 'SIGNED_OUT') {
        setSession(null);
        setUser(null);
        setProfile(null);
        setLoading(false);
      } else if (event === 'TOKEN_REFRESHED' && newSession) {
        setSession(newSession);
        setUser(newSession.user);
      }
    });

    return () => {
      mounted = false;
      clearTimeout(timeoutId);
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

  // Sign in with magic link (existing users)
  const signInWithMagicLink = async (
    email: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      setError(null);

      const { error: signInError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signInError) {
        setError(signInError.message);
        return { success: false, error: signInError.message };
      }

      return { success: true };
    } catch (err) {
      // Network-level failures (e.g. Supabase auth endpoint down) produce a raw
      // "Failed to fetch" TypeError — surface something more user-friendly.
      const rawMessage = err instanceof Error ? err.message : '';
      const message =
        rawMessage.toLowerCase().includes('failed to fetch') ||
        rawMessage.toLowerCase().includes('networkerror') ||
        rawMessage.toLowerCase().includes('network request failed')
          ? 'Unable to reach the auth service. Please check your connection and try again.'
          : rawMessage || 'Failed to send magic link';
      setError(message);
      return { success: false, error: message };
    }
  };

  // Sign up with invite code (new users)
  const signUpWithInvite = async (
    email: string,
    inviteCode: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      setError(null);

      // 1. Validate invite code
      const { data: invite, error: inviteError } = await supabase
        .from('invites')
        .select('*')
        .eq('code', inviteCode.toUpperCase().trim())
        .eq('is_active', true)
        .is('redeemed_by', null)
        .single();

      if (inviteError || !invite) {
        const message = 'Invalid or expired invite code';
        setError(message);
        return { success: false, error: message };
      }

      // Type assertion for invite data
      const inviteData = invite as { expires_at: string | null; created_by: string | null };

      // 2. Check if invite is expired
      if (inviteData.expires_at && new Date(inviteData.expires_at) < new Date()) {
        const message = 'This invite code has expired';
        setError(message);
        return { success: false, error: message };
      }

      // 3. Send magic link for signup
      // Store invite code in localStorage to use after auth callback
      localStorage.setItem('pending_invite_code', inviteCode.toUpperCase().trim());
      localStorage.setItem('pending_invited_by', inviteData.created_by || '');

      const { error: signUpError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (signUpError) {
        localStorage.removeItem('pending_invite_code');
        localStorage.removeItem('pending_invited_by');
        setError(signUpError.message);
        return { success: false, error: signUpError.message };
      }

      return { success: true };
    } catch (err) {
      const rawMessage = err instanceof Error ? err.message : '';
      const message =
        rawMessage.toLowerCase().includes('failed to fetch') ||
        rawMessage.toLowerCase().includes('networkerror') ||
        rawMessage.toLowerCase().includes('network request failed')
          ? 'Unable to reach the auth service. Please check your connection and try again.'
          : rawMessage || 'Failed to sign up';
      setError(message);
      return { success: false, error: message };
    }
  };

  // Sign out with timeout fallback
  const signOut = async () => {
    console.log('[Auth] Sign out initiated');

    // Clear local state immediately
    setUser(null);
    setSession(null);
    setProfile(null);

    // Clear Supabase session from localStorage FIRST to prevent auto-restore
    // Supabase stores tokens under keys matching 'sb-*-auth-token'
    const keysToRemove = Object.keys(localStorage).filter(
      key => key.startsWith('sb-') && key.endsWith('-auth-token')
    );
    keysToRemove.forEach(key => localStorage.removeItem(key));

    try {
      // Attempt Supabase sign out with 3 second timeout
      const signOutPromise = supabase.auth.signOut();
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Sign out timeout')), 3000)
      );

      await Promise.race([signOutPromise, timeoutPromise]);
      console.log('[Auth] Sign out completed');
    } catch (err) {
      console.error('[Auth] Error signing out (continuing anyway):', err);
      // Even if Supabase sign out fails, we've already cleared local state
      // The session will expire naturally
    }

    // Clear any localStorage items related to auth
    localStorage.removeItem('pending_invite_code');
    localStorage.removeItem('pending_invited_by');
  };

  // Refresh profile data
  const refreshProfile = async () => {
    if (user) {
      const userProfile = await fetchProfile(user.id);
      setProfile(userProfile);
    }
  };

  // Clear error
  const clearError = () => setError(null);

  // Get current access token
  const getAccessToken = useCallback((): string | null => {
    return session?.access_token ?? null;
  }, [session]);

  // Get auth headers for API requests
  const getAuthHeaders = useCallback((): HeadersInit => {
    const token = session?.access_token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [session]);

  const value: AuthContextType = {
    user,
    session,
    profile,
    loading,
    error,
    signInWithMagicLink,
    signUpWithInvite,
    signOut,
    clearError,
    refreshProfile,
    getAccessToken,
    getAuthHeaders,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Hook for completing signup after magic link callback
export const useCompleteSignup = () => {
  const { user, refreshProfile } = useAuth();

  const completeSignup = async (): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      return { success: false, error: 'Not authenticated' };
    }

    const inviteCode = localStorage.getItem('pending_invite_code');
    const invitedBy = localStorage.getItem('pending_invited_by');

    if (!inviteCode) {
      // Not a new signup, just a login
      return { success: true };
    }

    try {
      // 1. Generate handle
      const handle = generateHandle();

      // 2. Create user profile
      const { error: profileError } = await supabase.from('users').insert({
        id: user.id,
        email: user.email!,
        handle,
        invite_code_used: inviteCode,
        invited_by: invitedBy || null,
        tier: 'founding', // Founding season users
      } as Record<string, unknown>);

      if (profileError) {
        // Profile might already exist (re-clicking magic link)
        if (profileError.code !== '23505') {
          console.error('Error creating profile:', profileError);
          return { success: false, error: 'Failed to create profile' };
        }
      }

      // 3. Mark invite as redeemed
      await supabase
        .from('invites')
        .update({
          redeemed_by: user.id,
          redeemed_at: new Date().toISOString(),
          is_active: false,
        } as Record<string, unknown>)
        .eq('code', inviteCode);

      // 4. Create referral codes for new user
      await supabase.rpc('create_user_referral_codes', {
        p_user_id: user.id,
        p_count: 3,
      } as Record<string, unknown>);

      // 5. Clean up localStorage
      localStorage.removeItem('pending_invite_code');
      localStorage.removeItem('pending_invited_by');

      // 6. Refresh profile
      await refreshProfile();

      return { success: true };
    } catch (err) {
      console.error('Error completing signup:', err);
      return { success: false, error: 'Failed to complete signup' };
    }
  };

  return { completeSignup };
};
