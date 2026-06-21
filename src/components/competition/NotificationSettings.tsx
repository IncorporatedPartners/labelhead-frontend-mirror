import React, { useState } from 'react';
import { Radio, Gavel, Clock } from 'lucide-react';

/**
 * T6 — Notification taxonomy (LOCKED). Exactly three types exist — Signal, Verdict,
 * Window — and this is their settings surface. Nothing else is permitted: no streaks,
 * no re-engagement, no rival-activity nudges. If an instinct says "add a nudge," the
 * instinct is wrong by canon.
 *
 *   Signal  — a held/watchlist artist crossed a threshold.
 *   Verdict — the Cycle settled (one notification).
 *   Window  — amendment window opening/closing (opt-in).
 */

type NotifKey = 'signal' | 'verdict' | 'window';

interface NotifType {
  key: NotifKey;
  label: string;
  icon: React.ReactNode;
  description: string;
  example: string;
  defaultOn: boolean;
}

const TYPES: NotifType[] = [
  {
    key: 'signal',
    label: 'Signal',
    icon: <Radio size={16} />,
    description: 'A held or watchlist artist crossed a Momentum threshold.',
    example: 'Doechii crossed Momentum 10.0 — held on your roster.',
    defaultOn: true,
  },
  {
    key: 'verdict',
    label: 'Verdict',
    icon: <Gavel size={16} />,
    description: 'The Cycle settled. One notification, with your result.',
    example: 'Cycle 7 settled. Your label finished #4 (+2).',
    defaultOn: true,
  },
  {
    key: 'window',
    label: 'Window',
    icon: <Clock size={16} />,
    description: 'The amendment window is opening or closing. Opt-in.',
    example: 'Amendment window closes in 1 hour.',
    defaultOn: false,
  },
];

const Toggle: React.FC<{ on: boolean; onClick: () => void; label: string }> = ({ on, onClick, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    onClick={onClick}
    className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-card focus-visible:ring-brand-accent ${
      on ? 'bg-brand-accent' : 'bg-border-default'
    }`}
  >
    <span
      className={`absolute top-0.5 h-5 w-5 rounded-full bg-bg-base transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        on ? 'translate-x-[22px]' : 'translate-x-0.5'
      }`}
    />
  </button>
);

export const NotificationSettings: React.FC = () => {
  const [state, setState] = useState<Record<NotifKey, boolean>>({
    signal: true,
    verdict: true,
    window: false,
  });

  return (
    <div>
      <div className="mb-4">
        <h2 className="text-[16px] font-[700] text-text-heading">Notifications</h2>
        <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
          Three signals, nothing else. No streaks, no re-engagement, no rival pings.
        </p>
      </div>

      <div className="divide-y divide-border-subtle overflow-hidden rounded-[18px] border border-border-default bg-bg-card">
        {TYPES.map((t) => (
          <div key={t.key} className="flex items-start gap-3 p-4">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border-default text-text-secondary">
              {t.icon}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-[700] text-text-heading">{t.label}</span>
                {t.key === 'window' && (
                  <span className="rounded-full border border-border-default px-2 py-0.5 text-[9px] font-[700] uppercase tracking-[0.08em] text-text-muted">
                    Opt-in
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[12px] leading-relaxed text-text-secondary">{t.description}</p>
              <p className="mt-1.5 text-[11px] italic leading-relaxed text-text-muted">“{t.example}”</p>
            </div>
            <Toggle
              on={state[t.key]}
              onClick={() => setState((s) => ({ ...s, [t.key]: !s[t.key] }))}
              label={`Toggle ${t.label} notifications`}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
