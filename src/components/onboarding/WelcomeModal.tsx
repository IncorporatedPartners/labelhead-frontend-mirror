import React from 'react';
import { useTourContext } from '../../context/TourContext';

interface WelcomeModalProps {
  userId: string;
  onDismiss: () => void;
}

function markSeen(userId: string) {
  localStorage.setItem(`lh_onboarding_done_${userId}`, '1');
  // Legacy key — prevent the old modal from ever re-surfacing
  localStorage.setItem('labelhead_onboarding_complete', 'true');
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ userId, onDismiss }) => {
  const { startTour } = useTourContext();

  const handleTour = () => {
    markSeen(userId);
    onDismiss();
    // Small delay so the modal finishes closing before the spotlight appears
    setTimeout(() => startTour(), 150);
  };

  const handleSkip = () => {
    markSeen(userId);
    onDismiss();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.75)',
        padding: 24,
      }}
    >
      <div
        style={{
          background: '#111',
          border: '1px solid rgba(255,255,255,0.08)',
          borderRadius: 20,
          padding: '40px 36px 32px',
          maxWidth: 420,
          width: '100%',
          textAlign: 'center',
          position: 'relative',
        }}
      >
        {/* Accent line */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 32,
            right: 32,
            height: 2,
            borderRadius: '0 0 2px 2px',
            background: 'linear-gradient(90deg, transparent, #00E5FF, transparent)',
          }}
        />

        {/* Eyebrow */}
        <div
          style={{
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: '#00E5FF',
            marginBottom: 16,
          }}
        >
          You're in
        </div>

        {/* Headline */}
        <h2
          style={{
            fontFamily: "'Cabinet Grotesk', sans-serif",
            fontSize: 32,
            fontWeight: 800,
            color: '#F2F0EB',
            letterSpacing: '-0.03em',
            lineHeight: 1.15,
            margin: '0 0 16px',
          }}
        >
          Welcome to LabelHead.
        </h2>

        {/* Body */}
        <p
          style={{
            fontFamily: "'Cabinet Grotesk', sans-serif",
            fontSize: 15,
            color: '#777',
            lineHeight: 1.65,
            margin: '0 0 32px',
          }}
        >
          The competition that pays you for knowing who's about to blow.
          Take a 2-minute tour — or jump straight in.
        </p>

        {/* Primary CTA */}
        <button
          onClick={handleTour}
          style={{
            display: 'block',
            width: '100%',
            height: 48,
            background: '#00E5FF',
            color: '#0A0A0A',
            border: 'none',
            borderRadius: 12,
            fontFamily: "'Cabinet Grotesk', sans-serif",
            fontSize: 15,
            fontWeight: 700,
            cursor: 'pointer',
            marginBottom: 12,
            transition: 'opacity 150ms',
          }}
          onMouseEnter={e => { e.currentTarget.style.opacity = '0.9'; }}
          onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}
          className="active:scale-[0.97]"
        >
          Take the Tour →
        </button>

        {/* Skip */}
        <button
          onClick={handleSkip}
          style={{
            background: 'none',
            border: 'none',
            fontFamily: "'Cabinet Grotesk', sans-serif",
            fontSize: 13,
            color: '#444',
            cursor: 'pointer',
            transition: 'color 150ms',
          }}
          onMouseEnter={e => { e.currentTarget.style.color = '#666'; }}
          onMouseLeave={e => { e.currentTarget.style.color = '#444'; }}
        >
          I'll figure it out
        </button>
      </div>
    </div>
  );
};
