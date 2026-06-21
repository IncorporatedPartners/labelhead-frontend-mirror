import React, { useState } from 'react';
import { Flame, ExternalLink } from 'lucide-react';
import type { BeefSource } from '../../types/competition';

/**
 * T8 — Beef event tag (DISPLAY ONLY). Surfaces an artist's active beef from the §4
 * beef_events object: "Active Beef: vs. [artist], since [date]" plus a source-citation
 * affordance. This is a pure display layer — §4: zero pathway to any score. It never
 * touches, implies, or modifies Momentum/Motion/Alpha.
 */

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

interface BeefTagProps {
  opponentName: string;
  since: string;
  sources: BeefSource[];
}

export const BeefTag: React.FC<BeefTagProps> = ({ opponentName, since, sources }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Active beef versus ${opponentName} since ${fmtDate(since)}. View ${sources.length} sources.`}
        className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-[700] uppercase tracking-[0.08em] transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
        style={{
          borderColor: 'color-mix(in srgb, var(--color-brand-warning) 40%, transparent)',
          color: 'var(--color-brand-warning)',
          background: 'color-mix(in srgb, var(--color-brand-warning) 8%, transparent)',
        }}
      >
        <Flame size={11} strokeWidth={2.5} />
        Active Beef: vs. {opponentName}
        <span className="font-[500] normal-case tracking-normal text-text-muted">· since {fmtDate(since)}</span>
      </button>

      {open && sources.length > 0 && (
        <div
          role="dialog"
          aria-label="Beef sources"
          className="absolute left-0 top-full z-20 mt-2 w-64 rounded-[12px] border border-border-default bg-bg-elevated p-3 shadow-xl"
        >
          <p className="mb-2 text-[10px] font-[700] uppercase tracking-[0.1em] text-text-metadata">
            Sources · display only, no score impact
          </p>
          <ul className="space-y-1.5">
            {sources.map((s) => (
              <li key={s.url}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[12px] font-[500] text-text-secondary hover:text-brand-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                >
                  <ExternalLink size={11} strokeWidth={2} />
                  {s.publication}
                  <span className="text-text-muted">· {fmtDate(s.observed_at)}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
