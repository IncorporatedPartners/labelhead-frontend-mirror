import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Mail, ArrowRight, Loader2, CheckCircle, ChevronDown } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

// ─── Dev-only session injector ────────────────────────────────────────────────
// Renders only in development mode (import.meta.env.DEV).
// Lets you paste a Supabase session JSON copied from app.labelhead.co so you
// can authenticate in the preview window without touching a magic link.
//
// How to get the session JSON from your logged-in browser:
//   1. Go to https://app.labelhead.co (already logged in)
//   2. Open DevTools → Console
//   3. Run: copy(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('sb-'))))
//   4. Paste the result in the box below and click Inject Session
// ─────────────────────────────────────────────────────────────────────────────
const DevSessionInjector: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [sessionJson, setSessionJson] = useState('');
  const [status, setStatus] = useState<'idle' | 'ok' | 'error'>('idle');
  const [errMsg, setErrMsg] = useState('');

  const handleInject = async () => {
    setStatus('idle');
    setErrMsg('');
    try {
      const parsed = JSON.parse(sessionJson.trim());
      const accessToken: string = parsed.access_token ?? parsed.accessToken;
      const refreshToken: string = parsed.refresh_token ?? parsed.refreshToken;
      if (!accessToken || !refreshToken) {
        throw new Error('Parsed JSON is missing access_token or refresh_token');
      }
      const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
      if (error) throw error;
      setStatus('ok');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unknown error');
      setStatus('error');
    }
  };

  return (
    <div className="mt-6 border-t border-border-subtle pt-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-left text-[10px] font-[600] uppercase tracking-[0.12em] text-text-dim hover:text-text-muted transition-colors active:scale-[0.97]"
      >
        <span>Dev: inject session</span>
        <ChevronDown
          className="h-3.5 w-3.5 transition-transform duration-150"
          style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)' }}
        />
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          <p className="text-[10px] leading-relaxed text-text-dim">
            In your logged-in browser at{' '}
            <span className="text-text-muted">app.labelhead.co</span>, open DevTools → Console and run:
          </p>
          <pre className="overflow-x-auto rounded-lg bg-bg-elevated px-3 py-2 text-[10px] text-text-metadata" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {`copy(localStorage.getItem(Object.keys(localStorage).find(k=>k.startsWith('sb-'))))`}
          </pre>
          <p className="text-[10px] text-text-dim">Then paste the result here:</p>
          <textarea
            value={sessionJson}
            onChange={(e) => { setSessionJson(e.target.value); setStatus('idle'); }}
            placeholder='{"access_token":"...", "refresh_token":"..."}'
            rows={3}
            className="w-full resize-none rounded-lg border border-border-default bg-bg-input px-3 py-2 text-[11px] text-text-heading placeholder:text-text-dim focus:border-border-hover focus:outline-none"
          />
          {status === 'error' && (
            <p className="text-[11px] text-red-400">{errMsg}</p>
          )}
          {status === 'ok' && (
            <p className="text-[11px] text-brand-accent">Session injected. Redirecting...</p>
          )}
          <button
            type="button"
            disabled={!sessionJson.trim() || status === 'ok'}
            onClick={handleInject}
            className="w-full rounded-lg border border-border-default bg-bg-elevated py-2 text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata transition-colors hover:border-border-hover hover:text-text-heading active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Inject Session
          </button>
        </div>
      )}
    </div>
  );
};

export const LoginPage: React.FC = () => {
  const { user, loading, signInWithMagicLink, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Redirect if already logged in
  if (!loading && user) {
    return <Navigate to="/home" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    if (!email.trim()) return;

    setIsSubmitting(true);
    const result = await signInWithMagicLink(email.trim());
    setIsSubmitting(false);

    if (result.success) {
      setEmailSent(true);
    }
  };

  if (emailSent) {
    return (
      <div className="min-h-screen bg-bg-base flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="bg-bg-section border border-border-subtle rounded-2xl p-8 text-center">
            <div className="w-16 h-16 bg-brand-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-8 h-8 text-brand-accent" />
            </div>
            <h1 className="text-2xl font-bold text-text-primary mb-3">Check your email</h1>
            <p className="text-text-metadata mb-6">
              We sent a magic link to <span className="text-text-primary font-medium">{email}</span>
            </p>
            <p className="text-text-muted text-sm">
              Click the link in your email to sign in. The link expires in 24 hours.
            </p>
            <button
              onClick={() => {
                setEmailSent(false);
                setEmail('');
              }}
              className="mt-6 text-brand-accent text-sm font-medium hover:underline"
            >
              Use a different email
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-base flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/">
            <img
              src="/brand/labelhead-logo-lockup-cropped.png"
              alt="LabelHead"
              className="h-8 mx-auto mb-6"
              style={{ mixBlendMode: 'screen' }}
            />
          </Link>
          <h1 className="text-2xl font-bold text-text-primary mb-2">Welcome back</h1>
          <p className="text-text-metadata">Sign in to your label</p>
        </div>

        {/* Login Form */}
        <div className="bg-bg-section border border-border-subtle rounded-2xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-[11px] font-medium text-text-metadata uppercase tracking-wider mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-dim" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-bg-input border border-border-default rounded-xl py-3.5 pl-12 pr-4 text-text-primary placeholder:text-text-dim focus:border-brand-accent focus:outline-none focus:ring-1 focus:ring-brand-accent/20 transition-colors"
                  disabled={isSubmitting}
                  required
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || !email.trim()}
              className="w-full bg-brand-accent text-black font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:bg-brand-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  Send Magic Link
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-border-subtle text-center">
            <p className="text-text-muted text-sm">
              Don't have an account?{' '}
              <Link to="/signup" className="text-brand-accent font-medium hover:underline">
                Join with invite code
              </Link>
            </p>
          </div>

          <div className="mt-4 text-center">
            <Link to="/methodology" className="text-text-muted text-sm hover:text-brand-accent transition-colors">
              New to LabelHead? Read the methodology
            </Link>
          </div>

          {import.meta.env.DEV && <DevSessionInjector />}
        </div>

        {/* Footer */}
        <p className="text-center text-text-dim text-xs mt-6">
          By signing in, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
};
