/**
 * OnboardingTour v3 — box-shadow spotlight approach
 *
 * Instead of a full-screen overlay + liftElement (which broke stacking contexts),
 * this uses a single positioned div over the target with box-shadow: 0 0 0 9999px
 * to create the dimming. The target is naturally visible through the "hole".
 */

import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useIsMobile } from '../hooks/useIsMobile';
import type { TourStep } from '../hooks/useTour';

// Routes where tour visitors cannot skip — they must navigate forward or back.
// These match the soft-gated routes in App.tsx (SoftGatedRoute).
const GATED_ROUTE_PREFIXES = ['/market', '/rivalries'];

interface OnboardingTourProps {
  active: boolean;
  step: number;
  currentStep: TourStep | null;
  totalSteps: number;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
}

// ─── Celebration Screen ───
const TourCelebration: React.FC<{ onDone: () => void }> = ({ onDone }) => {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 50);
    const t2 = setTimeout(() => setPhase(2), 3500);
    const t3 = setTimeout(onDone, 4000);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onDone]);

  return (
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 10010,
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        background: '#0A0A0A',
        opacity: phase === 0 ? 0 : phase === 2 ? 0 : 1,
        transition: 'opacity 500ms ease',
      }}
    >
      <div
        style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(ellipse at 50% 40%, rgba(0,229,255,0.12) 0%, transparent 60%)',
          animation: 'celebGlow 3s ease-in-out infinite',
        }}
      />
      {Array.from({ length: 24 }, (_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            width: i % 3 === 0 ? 6 : 4,
            height: i % 3 === 0 ? 6 : 4,
            borderRadius: '50%',
            background: ['#00E5FF', '#00E5C8', '#27A6FF', '#A78BFA', '#FFA800'][i % 5],
            left: `${10 + (i * 37) % 80}%`,
            top: `${5 + (i * 23) % 80}%`,
            opacity: phase === 1 ? 0.7 : 0,
            transform: phase === 1 ? 'translateY(0) scale(1)' : 'translateY(30px) scale(0)',
            transition: `opacity ${600 + i * 50}ms ease, transform ${600 + i * 50}ms cubic-bezier(0.23,1,0.32,1)`,
            transitionDelay: `${i * 40}ms`,
          }}
        />
      ))}
      <div
        style={{
          position: 'relative', zIndex: 1, textAlign: 'center',
          opacity: phase === 1 ? 1 : 0,
          transform: phase === 1 ? 'scale(1) translateY(0)' : 'scale(0.9) translateY(20px)',
          transition: 'all 700ms cubic-bezier(0.23,1,0.32,1)',
        }}
      >
        <div style={{ fontSize: 64, lineHeight: 1, marginBottom: 16, filter: phase === 1 ? 'none' : 'blur(8px)', transition: 'filter 600ms ease' }}>
          🏁
        </div>
        <h1 style={{ fontSize: 36, fontWeight: 800, letterSpacing: '-0.03em', color: '#F0F0F0', marginBottom: 12 }}>
          You're in.
        </h1>
        <p style={{ fontSize: 16, color: '#888', lineHeight: 1.6, maxWidth: 360 }}>
          Your label is live. The standings are public.<br />
          Every call you make is on record.
        </p>
        <div
          style={{
            marginTop: 28, fontSize: 13, fontWeight: 700,
            textTransform: 'uppercase', letterSpacing: '0.12em', color: '#00E5FF',
            opacity: phase === 1 ? 1 : 0, transition: 'opacity 800ms ease', transitionDelay: '600ms',
          }}
        >
          Make it count.
        </div>
      </div>
      <style>{`
        @keyframes celebGlow {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.05); }
        }
      `}</style>
    </div>
  );
};

// ─── Types & Constants ───
interface TargetRect { top: number; left: number; width: number; height: number; bottom: number; right: number; }

const PAD = 8;
const TOOLTIP_MAX_W = 340;
const TOOLTIP_GAP = 14;
const RETRY_INTERVAL = 400;
const MAX_RETRIES = 6;

function getTargetRect(selector: string): TargetRect | null {
  const el = document.querySelector(selector);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { top: r.top, left: r.left, width: r.width, height: r.height, bottom: r.bottom, right: r.right };
}

// ─── Main Component ───
export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  active, step, currentStep, totalSteps, onNext, onPrev, onSkip,
}) => {
  const isMobile = useIsMobile();
  const location = useLocation();
  const isOnGatedPage = GATED_ROUTE_PREFIXES.some(prefix => location.pathname.startsWith(prefix));
  // Ref keeps the Escape-key handler's dep array the same size as before — avoids
  // a React dev-mode warning when HMR hot-swaps the effect during development.
  const isOnGatedPageRef = useRef(isOnGatedPage);
  isOnGatedPageRef.current = isOnGatedPage;
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [ready, setReady] = useState(false);
  const [overlayVisible, setOverlayVisible] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Find, scroll to, and measure the target element with retry
  const acquireTarget = useCallback(() => {
    if (!currentStep) return;
    let attempts = 0;

    const tryFind = () => {
      const el = document.querySelector(currentStep.targetSelector) as HTMLElement | null;
      const rect = el ? el.getBoundingClientRect() : null;
      if (!el || !rect || (rect.width === 0 && rect.height === 0)) {
        attempts++;
        if (attempts < MAX_RETRIES) {
          retryRef.current = setTimeout(tryFind, RETRY_INTERVAL);
        } else {
          setTargetRect(null);
          setReady(true);
        }
        return;
      }

      el.scrollIntoView({ behavior: 'smooth', block: 'center' });

      setTimeout(() => {
        const r = getTargetRect(currentStep.targetSelector);
        setTargetRect(r);
        setReady(true);
      }, 350);
    };

    tryFind();
  }, [currentStep]);

  // On step change
  useEffect(() => {
    if (!active || !currentStep) {
      setReady(false);
      setOverlayVisible(false);
      setTargetRect(null);
      return;
    }
    setReady(false);
    setTargetRect(null);
    setOverlayVisible(true);
    const timer = setTimeout(acquireTarget, 100);
    return () => {
      clearTimeout(timer);
      if (retryRef.current) clearTimeout(retryRef.current);
    };
  }, [active, step, currentStep, acquireTarget]);

  // Re-measure on resize/scroll
  useEffect(() => {
    if (!active || !currentStep || !ready) return;
    const handler = () => setTargetRect(getTargetRect(currentStep.targetSelector));
    window.addEventListener('resize', handler);
    window.addEventListener('scroll', handler, true);
    return () => {
      window.removeEventListener('resize', handler);
      window.removeEventListener('scroll', handler, true);
    };
  }, [active, currentStep, ready]);

  // Escape to skip — disabled on gated pages so users can't bail out mid-tour.
  // Reads isOnGatedPage via ref so the dep array stays the same size as before this change,
  // avoiding a React dev-mode warning on HMR hot-swaps.
  useEffect(() => {
    if (!active) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isOnGatedPageRef.current) onSkip();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [active, onSkip]);

  if (celebrating) {
    return <TourCelebration onDone={() => { setCelebrating(false); onSkip(); }} />;
  }
  if (!active || !currentStep || !overlayVisible) return null;

  const nextLabel = currentStep.nextLabel || 'Next';
  const showBack = step > 0;
  const handleNext = () => {
    if (currentStep.isFinal) setCelebrating(true);
    else onNext();
  };

  // ─── Progress Dots ───
  const dots = (
    <div style={{ display: 'flex', gap: 5, justifyContent: 'center', marginBottom: 16 }}>
      {Array.from({ length: totalSteps }, (_, i) => (
        <div
          key={i}
          style={{
            width: 6, height: 6, borderRadius: '50%',
            background: i === step ? '#00E5FF' : i < step ? '#444' : '#222',
            transition: 'background 200ms',
          }}
        />
      ))}
    </div>
  );

  // ─── Content ───
  const content = (headingSize: number, bodySize: number) => (
    <>
      {dots}
      <h3 style={{ fontSize: headingSize, fontWeight: 700, letterSpacing: '-0.02em', color: '#F0F0F0', marginBottom: 8, lineHeight: 1.25 }}>
        {currentStep.heading}
      </h3>
      <p style={{ fontSize: bodySize, color: '#888', lineHeight: 1.65, marginBottom: 20 }}>
        {currentStep.body}
      </p>
    </>
  );

  // ─── Buttons ───
  // On gated pages: "Skip Tour" is suppressed — users must navigate forward or back.
  const canSkip = !isOnGatedPage;
  const buttons = (nextSize: number, nextPad: number) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      {(showBack || canSkip) && (
        <button
          onClick={showBack ? onPrev : onSkip}
          className="active:scale-[0.97]"
          style={{
            background: 'none', border: 'none', fontSize: 12, color: '#555',
            cursor: 'pointer', padding: '6px 0', whiteSpace: 'nowrap', transition: 'color 150ms',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.color = '#888'; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = '#555'; }}
        >
          {showBack ? 'Back' : 'Skip Tour'}
        </button>
      )}
      <button
        onClick={handleNext}
        className="active:scale-[0.97]"
        style={{
          flex: 1, background: '#00E5FF', color: '#0A0A0A', border: 'none',
          borderRadius: 12, padding: `${nextPad}px 0`, fontSize: nextSize,
          fontWeight: 700, cursor: 'pointer', transition: 'filter 150ms, transform 100ms',
        }}
        onMouseEnter={(e) => { e.currentTarget.style.filter = 'brightness(1.1)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.filter = 'none'; }}
      >
        {nextLabel}
      </button>
    </div>
  );

  // ─── DESKTOP MODE — box-shadow spotlight ───
  if (!isMobile) {
    const tooltipPos = computeTooltipPosition(targetRect, TOOLTIP_MAX_W, TOOLTIP_GAP);

    // The spotlight div sits exactly over the target. Its massive box-shadow
    // creates the dimming overlay around it — no separate backdrop needed.
    // This avoids all stacking context / z-index / liftElement issues.
    const spotlightStyle: React.CSSProperties = targetRect ? {
      position: 'fixed',
      top: targetRect.top - PAD,
      left: targetRect.left - PAD,
      width: targetRect.width + PAD * 2,
      height: targetRect.height + PAD * 2,
      borderRadius: 12,
      border: '2px solid rgba(0,229,255,0.4)',
      boxShadow: '0 0 0 9999px rgba(10,10,10,0.82), 0 0 20px rgba(0,229,255,0.15), 0 0 40px rgba(0,229,255,0.08)',
      zIndex: 9999,
      pointerEvents: 'none',
      transition: 'top 300ms ease, left 300ms ease, width 300ms ease, height 300ms ease',
      animation: 'tourGlow 2s ease-in-out infinite',
    } : {
      // No target found — full screen dim with no cutout
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(10,10,10,0.82)',
    };

    return (
      <>
        {/* Click-catcher behind spotlight — disabled on gated pages to prevent accidental skip */}
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 9998, cursor: isOnGatedPage ? 'default' : 'pointer' }}
          onClick={isOnGatedPage ? undefined : onSkip}
        />

        {/* Spotlight: target cutout + box-shadow dimming */}
        <div style={spotlightStyle} />

        {/* Tooltip */}
        <div
          style={{
            position: 'fixed', ...tooltipPos,
            background: '#141414', border: '1px solid #222', borderRadius: 16,
            padding: 24, maxWidth: TOOLTIP_MAX_W, width: TOOLTIP_MAX_W,
            zIndex: 10002,
            boxShadow: '0 24px 80px rgba(0,0,0,0.85)',
            opacity: ready ? 1 : 0,
            transform: ready ? 'scale(1)' : 'scale(0.96)',
            transition: 'opacity 250ms cubic-bezier(0.23,1,0.32,1), transform 250ms cubic-bezier(0.23,1,0.32,1)',
            pointerEvents: ready ? 'auto' : 'none',
          }}
        >
          {content(18, 14)}
          {buttons(14, 12)}
        </div>

        <style>{`
          @keyframes tourGlow {
            0% { border-color: rgba(0,229,255,0.3); }
            50% { border-color: rgba(0,229,255,0.6); }
            100% { border-color: rgba(0,229,255,0.3); }
          }
        `}</style>
      </>
    );
  }

  // ─── MOBILE MODE ───
  return (
    <>
      {targetRect && (
        <div
          style={{
            position: 'fixed',
            top: targetRect.top - PAD, left: targetRect.left - PAD,
            width: targetRect.width + PAD * 2, height: targetRect.height + PAD * 2,
            borderRadius: 12, pointerEvents: 'none', zIndex: 9998,
            animation: 'tourPulseRing 1.8s ease-in-out infinite',
            transition: 'top 300ms ease, left 300ms ease, width 300ms ease, height 300ms ease',
          }}
        />
      )}

      <div
        style={{
          position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 10000,
          background: '#141414', borderTop: '1px solid rgba(0,229,255,0.15)',
          borderRadius: '16px 16px 0 0', padding: '12px 24px 32px',
          maxHeight: '42vh', overflowY: 'auto',
          boxShadow: '0 -12px 60px rgba(0,0,0,0.6)',
          transform: ready ? 'translateY(0)' : 'translateY(100%)',
          transition: 'transform 300ms cubic-bezier(0.32,0.72,0,1)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
          <div style={{ width: 40, height: 4, borderRadius: 2, background: '#333' }} />
        </div>
        {content(20, 15)}
        {buttons(16, 14)}
      </div>

      <style>{`
        @keyframes tourPulseRing {
          0% { box-shadow: 0 0 0 0 rgba(0,229,255,0.35); transform: scale(1); }
          50% { box-shadow: 0 0 0 10px transparent; transform: scale(1.03); }
          100% { box-shadow: 0 0 0 0 rgba(0,229,255,0.35); transform: scale(1); }
        }
      `}</style>
    </>
  );
};

/** Position tooltip adjacent to target, clamped within viewport */
function computeTooltipPosition(
  rect: TargetRect | null, maxW: number, gap: number,
): React.CSSProperties {
  if (!rect) return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };

  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const safeLeft = Math.max(16, Math.min(rect.left + rect.width / 2 - maxW / 2, vw - maxW - 16));

  if (rect.height > vh * 0.5) {
    return { top: Math.max(80, Math.min(rect.top + 60, vh / 2 - 100)), left: safeLeft };
  }

  const midY = rect.top + rect.height / 2;
  const adjLeft = Math.max(16, Math.min(rect.left, vw - maxW - 16));

  if (midY < vh * 0.55) {
    return { top: Math.min(rect.bottom + gap, vh - 260), left: adjLeft };
  }
  return { top: Math.max(16, rect.top - gap - 220), left: adjLeft };
}
