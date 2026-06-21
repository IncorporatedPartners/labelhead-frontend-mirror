import React, { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Mail, Ticket, ArrowRight, Loader2, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const SignupPage: React.FC = () => {
  const { user, loading, signUpWithInvite, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Redirect if already logged in
  if (!loading && user) {
    return <Navigate to="/home" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    if (!email.trim() || !inviteCode.trim()) return;

    setIsSubmitting(true);
    const result = await signUpWithInvite(email.trim(), inviteCode.trim());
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
              Click the link to complete your registration and start building your roster.
            </p>
            <button
              onClick={() => {
                setEmailSent(false);
                setEmail('');
                setInviteCode('');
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
          <h1 className="text-2xl font-bold text-text-primary mb-2">Join the Game</h1>
          <p className="text-text-metadata">Enter your invite code to create your label</p>
        </div>

        {/* Signup Form */}
        <div className="bg-bg-section border border-border-subtle rounded-2xl p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="inviteCode" className="block text-[11px] font-medium text-text-metadata uppercase tracking-wider mb-2">
                Invite Code
              </label>
              <div className="relative">
                <Ticket className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-dim" />
                <input
                  id="inviteCode"
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="ABCD1234"
                  className="w-full bg-bg-input border border-border-default rounded-xl py-3.5 pl-12 pr-4 text-text-primary uppercase tracking-widest placeholder:text-text-dim placeholder:normal-case placeholder:tracking-normal focus:border-brand-accent focus:outline-none focus:ring-1 focus:ring-brand-accent/20 transition-colors"
                  disabled={isSubmitting}
                  maxLength={8}
                  required
                />
              </div>
            </div>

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
              disabled={isSubmitting || !email.trim() || !inviteCode.trim()}
              className="w-full bg-brand-accent text-black font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 hover:bg-brand-accent/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Creating Account...
                </>
              ) : (
                <>
                  Create My Label
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-border-subtle text-center">
            <p className="text-text-muted text-sm">
              Already have an account?{' '}
              <Link to="/login" className="text-brand-accent font-medium hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </div>

        {/* Info Box */}
        <div className="mt-6 bg-bg-section/50 border border-border-subtle rounded-xl p-4">
          <h3 className="text-[11px] font-medium text-text-metadata uppercase tracking-wider mb-2">
            Founding Season
          </h3>
          <p className="text-text-muted text-sm leading-relaxed">
            Founding Season is invite-only. Your imprint name is generated on entry and can be changed once you're in.
          </p>
        </div>

        {/* Footer */}
        <p className="text-center text-text-dim text-xs mt-6">
          By signing up, you agree to our Terms of Service and Privacy Policy
        </p>
      </div>
    </div>
  );
};
