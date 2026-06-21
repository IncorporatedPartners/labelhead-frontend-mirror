import React, { useState } from 'react';
import { Download, Share2, Check } from 'lucide-react';
import type { CallRecordResponse, TrajectoryPoint } from '../../types/competition';
import { downloadCallRecord, shareCallRecord } from '../../lib/callRecordImage';

/**
 * T1 — The Call Record. The atomic, shareable object: the designed card for a single
 * signed-artist pick. Renders from the §6.5 payload (shareCard + trajectory) and
 * exports a clean social image (src/lib/callRecordImage.ts). The portfolio of Calls
 * IS the label page; this card also appears in settlement results.
 *
 * Brand at full strength — gold (sovereign) accent for marquee low-ownership calls,
 * cyan otherwise. Artist names never truncate (canon).
 */

const pct = (n: number) => `${Math.round(n * 100)}%`;
/** Null-safe 1-decimal: renders "—" for null (redraft picks carry null momentum, §2.4) — never 0. */
const fixed1 = (n: number | null | undefined) => (n == null ? '—' : n.toFixed(1));

/**
 * Dual-line trajectory: ownership (accent, solid) over momentum (graphite, dashed).
 * Null-tolerant: trajectory[].ownership is permanently null for pre-capture cycles
 * (§2.4). The ownership line draws only across its non-null points (so a null-then-
 * values series reads as a clean partial line); momentum always renders. No NaN, no
 * broken line, no gap artifact.
 */
const TrajectorySpark: React.FC<{ points: TrajectoryPoint[]; accent: string }> = ({ points, accent }) => {
  if (points.length < 2) return null;
  const w = 100;
  const h = 36;
  const n = points.length;
  const xAt = (i: number) => (i / (n - 1)) * w;

  /** Build a path from [index, value] pairs, scaled over the given value domain. */
  const pathFrom = (pairs: Array<[number, number]>) => {
    if (pairs.length < 2) return '';
    const vals = pairs.map(([, v]) => v);
    const min = Math.min(...vals);
    const span = Math.max(...vals) - min || 1;
    return pairs
      .map(([i, v], k) => `${k === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${(h - ((v - min) / span) * h).toFixed(1)}`)
      .join(' ');
  };

  const momentumPath = pathFrom(points.map((p, i) => [i, p.momentum]));
  const ownershipPairs = points
    .map((p, i) => [i, p.ownership] as [number, number | null])
    .filter((pair): pair is [number, number] => pair[1] !== null);
  const ownershipPath = pathFrom(ownershipPairs);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-9 w-full" aria-hidden="true">
      <path d={momentumPath} fill="none" stroke="var(--color-brand-graphite)" strokeWidth={1.25} strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
      {ownershipPath && (
        <path d={ownershipPath} fill="none" stroke={accent} strokeWidth={1.75} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      )}
    </svg>
  );
};

interface CallRecordProps {
  record: CallRecordResponse;
  /** Compact omits the trajectory chart (e.g. settlement-row context). */
  compact?: boolean;
  className?: string;
}

export const CallRecord: React.FC<CallRecordProps> = ({ record, compact = false, className }) => {
  const [busy, setBusy] = useState<null | 'export' | 'share'>(null);
  const [shared, setShared] = useState(false);
  const sovereign = record.shareCard.accent === 'sovereign';
  const accentVar = sovereign ? 'var(--color-sovereign-gold)' : 'var(--color-brand-accent)';

  const handleExport = async () => {
    setBusy('export');
    try {
      await downloadCallRecord(record.shareCard, record.trajectory);
    } finally {
      setBusy(null);
    }
  };

  const handleShare = async () => {
    setBusy('share');
    try {
      const ok = await shareCallRecord(record.shareCard, record.trajectory);
      if (!ok) await downloadCallRecord(record.shareCard, record.trajectory);
      setShared(true);
      setTimeout(() => setShared(false), 1800);
    } finally {
      setBusy(null);
    }
  };

  return (
    <figure
      className={`relative overflow-hidden rounded-[22px] border border-border-default bg-bg-card ${className ?? ''}`}
      style={sovereign ? { borderColor: 'color-mix(in srgb, var(--color-sovereign-gold) 35%, var(--color-border-default))' } : undefined}
    >
      {/* Accent edge */}
      <span className="absolute inset-x-0 top-0 h-[3px]" style={{ background: accentVar }} aria-hidden="true" />

      <div className="p-5 sm:p-6">
        {/* Meta row */}
        <div className="flex items-start justify-between gap-3">
          <span className="text-[11px] font-[600] uppercase tracking-[0.14em] text-text-metadata">
            {record.imprintName}
          </span>
          <span className="shrink-0 text-[10px] font-[600] uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-graphite)' }}>
            Est. Founding Season 2026
          </span>
        </div>

        {/* Eyebrow + artist (never truncated) */}
        <p className="mt-4 text-[11px] font-[700] uppercase tracking-[0.16em]" style={{ color: accentVar }}>
          The Call
        </p>
        <h3 className="mt-1 text-[28px] font-[700] leading-[1.05] text-text-heading sm:text-[32px]">
          {record.artistName}
        </h3>
        <p className="mt-2 text-[13px] font-[500] leading-snug text-text-metadata">
          {record.shareCard.headline}
        </p>

        {/* Trajectory */}
        {!compact && (
          <div className="mt-5 rounded-[14px] border border-border-subtle bg-bg-section/60 p-3">
            <div className="mb-1.5 flex items-center justify-between text-[10px] font-[600] uppercase tracking-[0.1em]">
              <span className="flex items-center gap-3">
                <span style={{ color: accentVar }}>Ownership</span>
                <span style={{ color: 'var(--color-brand-graphite)' }}>Momentum</span>
              </span>
              <span className="text-text-muted">Cycle {record.cycleAtPick} → Now</span>
            </div>
            <TrajectorySpark points={record.trajectory} accent={accentVar} />
          </div>
        )}

        {/* Stat grid */}
        <dl className="mt-5 grid grid-cols-3 gap-3">
          <div>
            <dt className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata">Ownership</dt>
            <dd className="mt-1 text-[15px] font-[700] tabular-nums text-text-heading">
              {pct(record.ownershipAtPick)} <span className="text-text-muted">→</span> {pct(record.ownershipCurrent)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata">A&amp;R Alpha</dt>
            <dd className="mt-1 text-[15px] font-[700] tabular-nums" style={{ color: accentVar }}>
              {record.alphaCaptured.toFixed(2)}×
            </dd>
          </div>
          <div>
            <dt className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata">Momentum</dt>
            <dd className="mt-1 text-[15px] font-[700] tabular-nums text-text-heading">
              {fixed1(record.momentumAtPick)} <span className="text-text-muted">→</span> {fixed1(record.momentumCurrent)}
            </dd>
          </div>
        </dl>

        {/* Actions */}
        <div className="mt-5 flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={busy !== null}
            aria-label={`Export Call Record for ${record.artistName} as an image`}
            className="inline-flex items-center gap-1.5 rounded-full border border-border-default bg-bg-elevated px-3.5 py-2 text-[12px] font-[600] text-text-secondary transition-[transform,background-color,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-border-hover hover:text-text-heading active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent disabled:opacity-60"
          >
            <Download size={14} strokeWidth={2} />
            {busy === 'export' ? 'Rendering…' : 'Export image'}
          </button>
          <button
            type="button"
            onClick={handleShare}
            disabled={busy !== null}
            aria-label={`Share Call Record for ${record.artistName}`}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12px] font-[700] text-bg-base transition-[transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-card focus-visible:ring-brand-accent disabled:opacity-60"
            style={{ background: accentVar }}
          >
            {shared ? <Check size={14} strokeWidth={2.5} /> : <Share2 size={14} strokeWidth={2} />}
            {busy === 'share' ? 'Preparing…' : shared ? 'Shared' : 'Share'}
          </button>
        </div>
      </div>
      <figcaption className="sr-only">
        Call Record: {record.imprintName} drafted {record.artistName} at {pct(record.ownershipAtPick)} ownership in
        Cycle {record.cycleAtPick}; now {pct(record.ownershipCurrent)} ownership.
      </figcaption>
    </figure>
  );
};
