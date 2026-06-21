import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';

export const AuthCallbackPage = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Get the full URL including hash
        const hash = window.location.hash;
        const search = window.location.search;

        // Log for debugging (remove after fix confirmed)
        console.log('Auth callback - hash:', hash?.slice(0, 50));
        console.log('Auth callback - search:', search?.slice(0, 50));

        // Method 1: Implicit flow uses tokens in hash fragment
        if (hash && hash.includes('access_token')) {
          console.log('Found access_token in hash, getting session...');
          // Supabase automatically processes hash tokens when detectSessionInUrl is true
          // Just wait for the session to be established
          const { data: { session }, error } = await supabase.auth.getSession();
          if (error) throw error;
          if (session) {
            console.log('Session established via hash token');
            await handlePostAuth(session.user.id);
            return;
          }

          // If getSession didn't return a session yet, wait for onAuthStateChange
          const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, session) => {
              console.log('Auth state change:', event);
              if (event === 'SIGNED_IN' && session) {
                subscription.unsubscribe();
                await handlePostAuth(session.user.id);
              } else if (event === 'TOKEN_REFRESHED' && session) {
                subscription.unsubscribe();
                await handlePostAuth(session.user.id);
              }
            }
          );

          // Fallback timeout
          setTimeout(() => {
            subscription.unsubscribe();
            setError('Session timeout. Please try again.');
          }, 10000);
          return;
        }

        // Method 2: PKCE fallback — code in query params
        const params = new URLSearchParams(search);
        const code = params.get('code');

        if (code) {
          console.log('Found code, exchanging...');
          try {
            const { data, error } = await supabase.auth.exchangeCodeForSession(code);
            if (error) throw error;
            if (data.session) {
              console.log('Session established via code exchange');
              await handlePostAuth(data.session.user.id);
              return;
            }
          } catch (pkceErr) {
            console.warn('PKCE exchange failed, trying session fallback:', pkceErr);
            // Fall through to session check below
          }
        }

        // Method 3: Maybe already have a session (user navigated here directly)
        const { data: { session } } = await supabase.auth.getSession();
        if (session) {
          await handlePostAuth(session.user.id);
          return;
        }

        // No token found anywhere
        console.log('No token found in URL');
        setError('No authentication token found. Please try signing in again.');

      } catch (err: unknown) {
        console.error('Auth callback error:', err);
        setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
      }
    };

    // Handle post-authentication: check if new user needs profile creation
    const handlePostAuth = async (userId: string) => {
      try {
        // Check if user has a profile
        const { data: profile, error: profileError } = await supabase
          .from('users')
          .select('id, handle')
          .eq('id', userId)
          .maybeSingle();

        if (profileError && profileError.code !== 'PGRST116') {
          console.error('Error checking profile:', profileError);
        }

        if (profile) {
          // Existing user — go to home
          console.log('Existing user, redirecting to home');
          navigate('/home', { replace: true });
          return;
        }

        // New user — check for pending invite and complete signup
        const inviteCode = localStorage.getItem('pending_invite_code');
        const invitedBy = localStorage.getItem('pending_invited_by');

        if (inviteCode) {
          console.log('New user with invite code, creating profile...');

          const email = (await supabase.auth.getUser()).data.user?.email;
          const profileCreated = await createUserProfileWithRetry(userId, email || '', inviteCode, invitedBy || null);

          if (!profileCreated) {
            setError('Failed to create profile. Please try again.');
            return;
          }

          // Mark invite as redeemed
          await supabase
            .from('invites')
            .update({
              redeemed_by: userId,
              redeemed_at: new Date().toISOString(),
              is_active: false,
            })
            .eq('code', inviteCode);

          // Create referral codes
          await supabase.rpc('create_user_referral_codes', {
            p_user_id: userId,
            p_count: 3,
          });

          // Clean up
          localStorage.removeItem('pending_invite_code');
          localStorage.removeItem('pending_invited_by');
        }

        navigate('/home', { replace: true });
      } catch (err: unknown) {
        console.error('Post-auth error:', err);
        setError(err instanceof Error ? err.message : 'Failed to complete signup.');
      }
    };

    handleCallback();
  }, [navigate]);

  // Error state
  if (error) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        background: '#0A0A0A',
        gap: 16,
      }}>
        <div style={{
          width: 40,
          height: 40,
          borderRadius: '50%',
          background: 'rgba(255,80,80,0.15)',
          border: '1px solid rgba(255,80,80,0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 18,
          color: '#ff5050',
        }}>!</div>
        <div style={{
          fontFamily: "'Cabinet Grotesk', sans-serif",
          fontSize: 16,
          fontWeight: 700,
          color: '#F2F0EB',
        }}>Something went wrong</div>
        <div style={{
          fontFamily: "'Cabinet Grotesk', sans-serif",
          fontSize: 13,
          color: '#888',
          maxWidth: 300,
          textAlign: 'center',
        }}>{error}</div>
        <button
          onClick={() => window.location.href = '/login'}
          style={{
            marginTop: 8,
            padding: '10px 24px',
            background: '#00E5FF',
            color: '#0A0A0A',
            border: 'none',
            borderRadius: 20,
            fontFamily: "'Cabinet Grotesk', sans-serif",
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Try Again
        </button>
      </div>
    );
  }

  // Loading state
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      height: '100vh',
      background: '#0A0A0A',
      fontSize: 11,
      letterSpacing: '0.12em',
      textTransform: 'uppercase',
      color: '#444',
    }}>
      SIGNING IN...
    </div>
  );
};

// Simple handle generator (inline to avoid import issues)
function generateHandle(): string {
  const adjectives = ['swift', 'bold', 'keen', 'wise', 'dark', 'bright', 'rare', 'vast'];
  const nouns = ['scout', 'vinyl', 'label', 'sound', 'wave', 'pulse', 'beat', 'bass'];
  const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num = Math.floor(Math.random() * 999);
  return `${adj}${noun}${num}`;
}

const MAX_HANDLE_RETRIES = 5;

async function createUserProfileWithRetry(
  userId: string,
  email: string,
  inviteCode: string,
  invitedBy: string | null,
  retries = 0
): Promise<boolean> {
  const handle = generateHandle();

  const { error } = await supabase.from('users').insert({
    id: userId,
    email,
    handle,
    display_name: handle,
    tier: 'founding',
    invite_code_used: inviteCode,
    invited_by: invitedBy,
  });

  if (error) {
    // 23505 = PostgreSQL unique violation (handle already taken)
    if (error.code === '23505' && retries < MAX_HANDLE_RETRIES) {
      console.log(`[AuthCallback] Handle "${handle}" taken, retrying... (${retries + 1}/${MAX_HANDLE_RETRIES})`);
      return createUserProfileWithRetry(userId, email, inviteCode, invitedBy, retries + 1);
    }
    // Profile already exists (same user re-clicking magic link) — that's OK
    if (error.code === '23505') {
      return true;
    }
    console.error('[AuthCallback] Profile creation failed:', error);
    return false;
  }

  return true;
}

export default AuthCallbackPage;
