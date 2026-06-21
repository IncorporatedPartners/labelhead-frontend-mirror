import React from 'react';
import { Trophy, ChevronRight } from 'lucide-react';
import type { PrizeClaim } from '../../lib/api';

interface PendingPrizeBannerProps {
  claim: PrizeClaim;
  onClaim: () => void;
}

const COMPETITION_LABELS: Record<string, string> = {
  window: 'Window',
  cycle: 'Cycle',
  season: 'Founding Season',
};

export const PendingPrizeBanner: React.FC<PendingPrizeBannerProps> = ({ claim, onClaim }) => {
  const label = claim.competition_label ?? COMPETITION_LABELS[claim.competition_type] ?? claim.competition_type;

  return (
    <div
      style={{
        background: 'linear-gradient(90deg, rgba(0,229,255,0.12) 0%, rgba(0,229,255,0.06) 100%)',
        border: '1px solid rgba(0,229,255,0.3)',
        borderRadius: 14,
        padding: '14px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 16,
        marginBottom: 16,
        cursor: 'pointer',
      }}
      onClick={onClaim}
      role="button"
      tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && onClaim()}
      aria-label={`Claim your ${label} prize: $${claim.prize_amount.toLocaleString()}`}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Trophy size={18} color="#00E5FF" style={{ flexShrink: 0 }} />
        <div>
          <div style={{
            fontFamily: "'Cabinet Grotesk', sans-serif",
            fontSize: 14, fontWeight: 700, color: '#F2F0EB',
          }}>
            You won the {label} — ${claim.prize_amount.toLocaleString()}
          </div>
          <div style={{
            fontFamily: "'Cabinet Grotesk', sans-serif",
            fontSize: 12, color: 'rgba(0,229,255,0.7)', marginTop: 2,
          }}>
            Tap to claim your prize · Payment sent today
          </div>
        </div>
      </div>
      <ChevronRight size={16} color="rgba(0,229,255,0.7)" style={{ flexShrink: 0 }} />
    </div>
  );
};
