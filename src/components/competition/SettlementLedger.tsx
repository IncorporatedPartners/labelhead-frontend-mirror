import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import type { SettlementResponse, SettlementRow, MomentumComponentTriple } from '../../types/competition';

/**
 * T2 — Settlement P&L Ledger (§6.4). Per-pick P&L for a settled Cycle. The page
 * answers "why did I lose, and what do I change Monday" in one read. The killer
 * column is delta-vs-field-median (did I time this better than the median holder?) —
 * it gets the most visual weight.
 *
 * First-Cycle honesty: when firstCycle=true the backend returns null componentDeltas
 * and null rankDelta (no stored prior). We render "first Cycle — no prior baseline",
 * never fabricated zeros.
 */

// Null-safe formatters — nullable contract fields (deltaVsFieldMedian, fieldMedian,
// component deltas) render "—" for null, never a fabricated 0 (firstCycle honesty / §2.4).
const fixed1 = (n: number | null | undefined) => (n == null ? '—' : n.toFixed(1));
const fixed2 = (n: number | null | undefined) => (n == null ? '—' : n.toFixed(2));
const signed1 = (n: number | null | undefined) => (n == null ? '—' : `${n >= 0 ? '+' : ''}${n.toFixed(1)}`);
const signed2 = (n: number | null | undefined) => (n == null ? '—' : `${n >= 0 ? '+' : ''}${n.toFixed(2)}`);
const pct = (n: number) => `${Math.round(n * 100)}%`;

const deltaColor = (n: number | null | undefined) =>
  n != null && n > 0 ? 'var(--color-brand-positive)' : n != null && n < 0 ? 'var(--color-brand-negative)' : 'var(--color-text-muted)';

const ComponentDeltas: React.FC<{ deltas: MomentumComponentTriple | null }> = ({ deltas }) => {
  if (!deltas) {
    return <span className="text-[11px] italic text-text-muted">first Cycle — no prior baseline</span>;
  }
  const items: Array<[string, number]> = [
    ['Accel', deltas.acceleration],
    ['Gravity', deltas.culturalGravity],
    ['Longev', deltas.longevity],
  ];
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1">
      {items.map(([label, v]) => (
        <span key={label} className="inline-flex items-baseline gap-1 text-[11px]">
          <span className="text-text-muted">{label}</span>
          <span className="font-[600] tabular-nums" style={{ color: deltaColor(v) }}>
            {signed1(v)}
          </span>
        </span>
      ))}
    </div>
  );
};

const PickTypeTag: React.FC<{ type: 'core' | 'flex' }> = ({ type }) => (
  <span
    className={`rounded-full border px-2 py-0.5 text-[9px] font-[700] uppercase tracking-[0.1em] ${
      type === 'core'
        ? 'border-brand-accent/40 text-brand-accent'
        : 'border-border-default text-text-metadata'
    }`}
  >
    {type}
  </span>
);

const Row: React.FC<{ row: SettlementRow }> = ({ row }) => {
  const beat = row.deltaVsFieldMedian;
  return (
    <div className="border-b border-border-subtle py-4 last:border-b-0">
      {/* Top line: artist + type + motion contributed */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-[16px] font-[700] leading-tight text-text-heading">{row.artistName}</h3>
            <PickTypeTag type={row.pickType} />
          </div>
          <p className="mt-0.5 text-[11px] uppercase tracking-[0.08em] text-text-muted">
            Momentum at settlement <span className="font-[600] tabular-nums text-text-secondary">{fixed1(row.momentumAtSettlement)}</span>
          </p>
        </div>
        <div className="shrink-0 text-right">
          <div className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata">Motion</div>
          <div className="text-[20px] font-[800] tabular-nums text-text-heading">{fixed1(row.motionContribution)}</div>
        </div>
      </div>

      {/* Detail grid */}
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
        <div>
          <div className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata">Alpha captured</div>
          <div className="mt-0.5 text-[14px] font-[700] tabular-nums text-text-secondary">{fixed2(row.alphaCaptured)}×</div>
        </div>
        <div>
          <div className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata">Ownership pick → now</div>
          <div className="mt-0.5 text-[14px] font-[700] tabular-nums text-text-secondary">
            {pct(row.ownershipAtPick)} <span className="text-text-muted">→</span> {pct(row.ownershipCurrent)}
          </div>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <div className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata">Component deltas</div>
          <div className="mt-0.5">
            <ComponentDeltas deltas={row.componentDeltas} />
          </div>
        </div>
        {/* Killer column — delta vs field-median holder */}
        <div className="col-span-2 rounded-[12px] border px-3 py-2 sm:col-span-1"
          style={{
            borderColor: `color-mix(in srgb, ${deltaColor(beat)} 35%, var(--color-border-default))`,
            background: `color-mix(in srgb, ${deltaColor(beat)} 8%, transparent)`,
          }}
        >
          <div className="text-[10px] font-[700] uppercase tracking-[0.1em]" style={{ color: deltaColor(beat) }}>
            vs field median
          </div>
          <div className="mt-0.5 flex items-center gap-1">
            {beat > 0 ? <ArrowUpRight size={16} style={{ color: deltaColor(beat) }} /> : beat < 0 ? <ArrowDownRight size={16} style={{ color: deltaColor(beat) }} /> : <Minus size={16} className="text-text-muted" />}
            <span className="text-[18px] font-[800] tabular-nums" style={{ color: deltaColor(beat) }}>{beat == null ? '—' : `${signed2(beat)}×`}</span>
          </div>
          <div className="text-[10px] text-text-muted">median holder {fixed2(row.fieldMedianAlphaForArtist)}{row.fieldMedianAlphaForArtist == null ? '' : '×'}</div>
        </div>
      </div>
    </div>
  );
};

export const SettlementLedger: React.FC<{ data: SettlementResponse }> = ({ data }) => {
  const rankDeltaNode = data.firstCycle || data.rankDelta == null ? (
    <span className="text-[12px] italic text-text-muted">no prior rank</span>
  ) : (
    <span className="inline-flex items-center gap-1 text-[13px] font-[700] tabular-nums" style={{ color: deltaColor(data.rankDelta) }}>
      {data.rankDelta > 0 ? <ArrowUpRight size={14} /> : data.rankDelta < 0 ? <ArrowDownRight size={14} /> : <Minus size={14} />}
      {Math.abs(data.rankDelta)}
    </span>
  );

  return (
    <div className="rounded-[22px] border border-border-default bg-bg-card">
      {/* Summary header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-default p-5 sm:p-6">
        <div>
          <div className="text-[11px] font-[600] uppercase tracking-[0.12em] text-text-metadata">Cycle score</div>
          <div className="mt-1 text-[36px] font-[800] leading-none tabular-nums text-text-heading">{fixed1(data.cycleScore)}</div>
        </div>
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[11px] font-[600] uppercase tracking-[0.12em] text-text-metadata">Rank</div>
            <div className="mt-1 text-[22px] font-[700] tabular-nums text-text-heading">
              {data.rank == null ? <span className="text-text-muted">—</span> : `#${data.rank}`}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-[600] uppercase tracking-[0.12em] text-text-metadata">Rank Δ</div>
            <div className="mt-1">{rankDeltaNode}</div>
          </div>
        </div>
      </div>

      {data.firstCycle && (
        <div className="border-b border-border-default bg-bg-section/50 px-5 py-2.5 sm:px-6">
          <p className="text-[12px] text-text-secondary">
            First settled Cycle — no prior baseline yet. Component deltas and rank movement appear next Cycle.
          </p>
        </div>
      )}

      <div className="px-5 sm:px-6">
        {data.rows.map((row) => (
          <Row key={row.artistId} row={row} />
        ))}
      </div>
    </div>
  );
};
