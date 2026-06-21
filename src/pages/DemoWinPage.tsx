import React, { useState } from 'react';
import { WinCelebrationModal } from '../components/prizes/WinCelebrationModal';
import type { PrizeClaim } from '../lib/api';

const DEMO_CLAIMS: Record<string, PrizeClaim> = {
  window: {
    id: 'demo-window-001',
    user_id: 'demo',
    competition_type: 'window',
    competition_id: 'W21-14',
    competition_label: 'Window 14',
    prize_amount: 500,
    rank_at_close: 1,
    score_at_close: 18.4,
    status: 'pending_claim',
    payment_method: null,
    payment_handle: null,
    legal_name: null,
    mailing_address: null,
    tax_id_last4: null,
    claim_reference: 'LH-FS-0041',
    won_at: new Date().toISOString(),
    claimed_at: null,
    paid_at: null,
  },
  cycle: {
    id: 'demo-cycle-001',
    user_id: 'demo',
    competition_type: 'cycle',
    competition_id: '2026-W21',
    competition_label: 'Cycle 21',
    prize_amount: 2500,
    rank_at_close: 1,
    score_at_close: 42.3,
    status: 'pending_claim',
    payment_method: null,
    payment_handle: null,
    legal_name: null,
    mailing_address: null,
    tax_id_last4: null,
    claim_reference: 'LH-FS-0042',
    won_at: new Date().toISOString(),
    claimed_at: null,
    paid_at: null,
  },
  season: {
    id: 'demo-season-001',
    user_id: 'demo',
    competition_type: 'season',
    competition_id: 'founding-season',
    competition_label: 'Founding Season',
    prize_amount: 25000,
    rank_at_close: 1,
    score_at_close: 412.7,
    status: 'pending_claim',
    payment_method: null,
    payment_handle: null,
    legal_name: null,
    mailing_address: null,
    tax_id_last4: null,
    claim_reference: 'LH-FS-0001',
    won_at: new Date().toISOString(),
    claimed_at: null,
    paid_at: null,
  },
};

export const DemoWinPage: React.FC = () => {
  const [active, setActive] = useState<'window' | 'cycle' | 'season' | null>(null);

  return (
    <div style={{ background: '#0A0A0A', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
      <div style={{ fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 11, color: '#555', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 8 }}>
        Win Modal Demo
      </div>
      {(['window', 'cycle', 'season'] as const).map(type => (
        <button
          key={type}
          onClick={() => setActive(type)}
          style={{
            background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.3)',
            borderRadius: 10, padding: '14px 32px', color: '#00E5FF',
            fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 14, fontWeight: 700,
            cursor: 'pointer', textTransform: 'uppercase', letterSpacing: '0.06em',
          }}
        >
          {type} · ${DEMO_CLAIMS[type].prize_amount.toLocaleString()}
        </button>
      ))}

      {active && (
        <WinCelebrationModal
          claim={DEMO_CLAIMS[active]}
          onSubmit={async () => { await new Promise(r => setTimeout(r, 1200)); return true; }}
          onDismiss={() => setActive(null)}
        />
      )}
    </div>
  );
};
