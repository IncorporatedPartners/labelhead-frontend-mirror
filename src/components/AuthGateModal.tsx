import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowRight, Loader2, CheckCircle, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthGateModalProps {
  isOpen: boolean;
  onClose?: () => void;
  dismissable?: boolean;
}

export const AuthGateModal: React.FC<AuthGateModalProps> = ({ isOpen, onClose, dismissable = false }) => {
  const { signInWithMagicLink } = useAuth();
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError('');
    setIsSubmitting(true);
    const result = await signInWithMagicLink(email.trim());
    setIsSubmitting(false);
    if (result.success) {
      setEmailSent(true);
    } else {
      setError(result.error || 'Something went wrong. Try again.');
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (dismissable && e.target === e.currentTarget) onClose?.();
  };

  return (
    <div
      onClick={handleBackdropClick}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9998,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 16px',
        background: '#0A0A0A',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
    >
      <img
        src="/images/hero-listener.jpg"
        alt=""
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, left: 'auto', width: 'auto', height: '100%', maxWidth: 'none', objectFit: 'contain', objectPosition: 'right center', opacity: 0.32, pointerEvents: 'none' }}
      />
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #0A0A0A 0%, rgba(10,10,10,0.96) 44%, rgba(10,10,10,0.68) 64%, rgba(10,10,10,0.38) 100%)', pointerEvents: 'none' }} />
      <div
        style={{
          background: 'var(--color-bg-section)',
          border: '1px solid var(--color-border-default)',
          borderRadius: 24,
          padding: '40px 36px 36px',
          maxWidth: 420,
          width: '100%',
          position: 'relative',
          zIndex: 1,
          boxShadow: '0 32px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,229,255,0.06)',
        }}
      >
        {/* Accent top line */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 32,
          right: 32,
          height: 2,
          background: 'linear-gradient(90deg, transparent, var(--color-brand-accent), transparent)',
          borderRadius: '0 0 2px 2px',
        }} />

        {dismissable && onClose && (
          <button
            onClick={onClose}
            aria-label="Close"
            style={{
              position: 'absolute',
              top: 16,
              right: 16,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--color-text-dim)',
              padding: 4,
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'color 150ms',
            }}
            className="hover:!text-[color:var(--color-text-muted)]"
          >
            <X size={16} />
          </button>
        )}

        {emailSent ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: 56,
              height: 56,
              borderRadius: '50%',
              background: 'rgba(0,229,255,0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px',
            }}>
              <CheckCircle size={24} color="var(--color-brand-accent)" />
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--color-text-heading)', marginBottom: 8 }}>
              Check your email
            </h2>
            <p style={{ fontSize: 13, color: 'var(--color-text-metadata)', lineHeight: 1.6 }}>
              Magic link sent to{' '}
              <span style={{ color: 'var(--color-text-primary)', fontWeight: 600 }}>{email}</span>.
              Click it to sign in — the link expires in 24 hours.
            </p>
            <button
              onClick={() => { setEmailSent(false); setEmail(''); }}
              style={{
                marginTop: 20,
                fontSize: 12,
                color: 'var(--color-brand-accent)',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >
              Use a different email
            </button>
          </div>
        ) : (
          <>
            {/* Logo mark */}
            <div style={{ marginBottom: 24, textAlign: 'center' }}>
              <img
                src="/brand/labelhead-logo-lockup-cropped.png"
                alt="LabelHead"
                style={{ height: 28, margin: '0 auto 16px', mixBlendMode: 'screen' as const, display: 'block' }}
              />
              <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--color-text-heading)', marginBottom: 6 }}>
                Founding Season is live
              </h2>
              <p style={{ fontSize: 13, color: 'var(--color-text-metadata)', lineHeight: 1.5 }}>
                Sign in to compete, or request an invite to join.
              </p>
            </div>

            {/* Sign-in form */}
            <form onSubmit={handleSubmit} style={{ marginBottom: 20 }}>
              <label
                htmlFor="gate-email"
                style={{
                  display: 'block',
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: 'var(--color-text-metadata)',
                  marginBottom: 8,
                }}
              >
                Email Address
              </label>
              <div style={{ position: 'relative', marginBottom: 12 }}>
                <Mail
                  size={16}
                  style={{
                    position: 'absolute',
                    left: 14,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--color-text-dim)',
                  }}
                />
                <input
                  id="gate-email"
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  placeholder="you@example.com"
                  required
                  disabled={isSubmitting}
                  style={{
                    width: '100%',
                    background: 'var(--color-bg-input)',
                    border: '1px solid var(--color-border-default)',
                    borderRadius: 12,
                    padding: '12px 14px 12px 38px',
                    fontSize: 14,
                    color: 'var(--color-text-primary)',
                    outline: 'none',
                    boxSizing: 'border-box',
                    transition: 'border-color 150ms',
                  }}
                  onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--color-brand-accent)'; }}
                  onBlur={(e) => { e.currentTarget.style.borderColor = 'var(--color-border-default)'; }}
                />
              </div>

              {error && (
                <div style={{
                  background: 'rgba(255,77,77,0.1)',
                  border: '1px solid rgba(255,77,77,0.2)',
                  borderRadius: 8,
                  padding: '8px 12px',
                  fontSize: 12,
                  color: '#FF6B6B',
                  marginBottom: 12,
                }}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !email.trim()}
                style={{
                  width: '100%',
                  background: 'var(--color-brand-accent)',
                  color: '#000',
                  border: 'none',
                  borderRadius: 12,
                  padding: '13px 20px',
                  fontSize: 13,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  cursor: isSubmitting || !email.trim() ? 'not-allowed' : 'pointer',
                  opacity: isSubmitting || !email.trim() ? 0.5 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  transition: 'opacity 150ms, transform 80ms',
                  boxSizing: 'border-box',
                }}
                onMouseDown={(e) => { if (!isSubmitting && email.trim()) (e.currentTarget as HTMLButtonElement).style.transform = 'scale(0.97)'; }}
                onMouseUp={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)'; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)'; }}
              >
                {isSubmitting ? (
                  <><Loader2 size={15} className="animate-spin" /> Sending…</>
                ) : (
                  <>Send Magic Link <ArrowRight size={15} /></>
                )}
              </button>
            </form>

            {/* Divider */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              marginBottom: 16,
            }}>
              <div style={{ flex: 1, height: 1, background: 'var(--color-border-subtle)' }} />
              <span style={{ fontSize: 11, color: 'var(--color-text-dim)', fontWeight: 600, letterSpacing: '0.08em' }}>OR</span>
              <div style={{ flex: 1, height: 1, background: 'var(--color-border-subtle)' }} />
            </div>

            {/* Request invite */}
            <Link
              to="/signup"
              onClick={onClose}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                width: '100%',
                border: '1px solid var(--color-border-default)',
                borderRadius: 12,
                padding: '12px 20px',
                fontSize: 13,
                fontWeight: 600,
                color: 'var(--color-text-heading)',
                textDecoration: 'none',
                letterSpacing: '0.04em',
                transition: 'border-color 150ms, background 150ms',
                boxSizing: 'border-box',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-border-hover)';
                e.currentTarget.style.background = 'var(--color-bg-elevated)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--color-border-default)';
                e.currentTarget.style.background = 'transparent';
              }}
            >
              Request Invite <ArrowRight size={14} />
            </Link>

            <p style={{
              marginTop: 16,
              fontSize: 11,
              color: 'var(--color-text-dim)',
              textAlign: 'center',
              lineHeight: 1.5,
            }}>
              Founding Season · Limited to 200 labels
            </p>
          </>
        )}
      </div>
    </div>
  );
};
