import React, { useState } from 'react';
import type { SpecialistId } from '../../data/staffPass';
import { SPECIALISTS, PRESS_ROOM, STAFF_DISCLOSURE, STAFF_DISCLOSURE_EXPANDED } from '../../data/staffPass';
import { SpecialistFace } from './SpecialistFace';
import { StatValue } from '../ui/StatValue';
import type { RosterWindowHistoryResponse, WindowHistoryEntry } from '../../hooks/useRosterWindowHistory';
import { useStaffBrief } from '../../hooks/useStaffBrief';
import InfoTooltip from '../ui/InfoTooltip';

/**
 * Staff page — HQ state (FE-05-R1 §4, subscribed / hasStaffPass = true).
 *
 * Two distinct feeds (never conflated):
 *   (a) Label performance — SETTLEMENT data from BE-12 Endpoint B. Nulls render "—".
 *       Open-window absent by design (no projected value here). Never a fake zero.
 *   (b) Staff-reads brief — CONTENT from BE-17 (not landed). Until it does,
 *       render an honest resolved awaiting state, NEVER a perpetual spinner.
 *
 * Specialist click behaviour (BE-17-R1):
 *   live (ar/an)         → onSpecialistClick → StaffDetailModal
 *   coming_soon (mi/tf)  → inline "coming soon" card, NOT an empty paid surface
 */
interface StaffHQProps {
  /** From BE-12 Endpoint B. undefined = still loading; null = error. */
  windowHistory: RosterWindowHistoryResponse | null | undefined;
  windowHistoryLoading: boolean;
  windowHistoryError: Error | undefined;
  onSpecialistClick: (id: SpecialistId) => void;
}

export const StaffHQ: React.FC<StaffHQProps> = ({
  windowHistory,
  windowHistoryLoading,
  windowHistoryError,
  onSpecialistClick,
}) => {
  const rank = windowHistory?.currentRank ?? null;
  const seasonPoints = windowHistory?.seasonTotal ?? null;
  const avgMultiplier = windowHistory?.avgMultiplier ?? null;
  const errorMsg = windowHistoryError ? 'Failed to load' : null;

  const [activeComingSoon, setActiveComingSoon] = useState<SpecialistId | null>(null);

  const handleSpecialistClick = (id: SpecialistId) => {
    const s = SPECIALISTS.find((sp) => sp.id === id);
    if (!s) return;
    if (s.launchStatus === 'coming_soon') {
      setActiveComingSoon((prev) => (prev === id ? null : id));
    } else {
      setActiveComingSoon(null);
      onSpecialistClick(id);
    }
  };

  const comingSoonSpecialist = activeComingSoon
    ? SPECIALISTS.find((s) => s.id === activeComingSoon) ?? null
    : null;

  return (
    <div className="mx-auto w-full max-w-[920px] px-6 py-10 md:py-14">

      {/* ── Specialist row ── */}
      <section>
        <div className="mb-1 text-[10px] font-[700] uppercase tracking-[0.14em] text-text-metadata">
          Your Front Office
        </div>
        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
          {SPECIALISTS.map((s) => (
            <SpecialistFace
              key={s.id}
              specialist={s}
              entitled={true}
              size={64}
              showIdentity
              onClick={() => handleSpecialistClick(s.id)}
            />
          ))}
        </div>

        {/* Inline coming-soon card — appears when a roadmap specialist is tapped */}
        {comingSoonSpecialist && (
          <div
            className="mt-6 border border-border-subtle px-5 py-4"
            style={{ background: 'rgba(255,255,255,0.02)' }}
          >
            <div className="text-[10px] font-[700] uppercase tracking-[0.12em]" style={{ color: 'rgba(234,234,234,0.35)' }}>
              Coming soon · included in your pass
            </div>
            <div className="mt-1.5 text-[14px] font-[700] text-text-heading" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>
              {comingSoonSpecialist.name}
            </div>
            <p className="mt-1 max-w-[520px] text-[12px] leading-[1.55] text-text-muted">
              {comingSoonSpecialist.teaser} This specialist ships as part of your Staff Pass — no additional cost when it launches.
            </p>
          </div>
        )}
      </section>

      {/* ── Feed A: Label performance ── */}
      <section className="mt-12">
        <div className="mb-4 text-[10px] font-[700] uppercase tracking-[0.14em] text-text-metadata">
          Label Performance
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          <StatCard
            label="Label Rank"
            loading={windowHistoryLoading}
            error={errorMsg}
            value={rank}
            format={(v) => `#${v}`}
          />
          <StatCard
            label="Season Points"
            loading={windowHistoryLoading}
            error={errorMsg}
            value={seasonPoints}
            format={(v) => v.toLocaleString()}
          />
          <StatCard
            label="Avg A&R Alpha"
            loading={windowHistoryLoading}
            error={errorMsg}
            value={avgMultiplier}
            format={(v) => `${v.toFixed(2)}×`}
          />
        </div>
        <p className="mt-3 text-[11px] leading-[1.5] text-text-metadata">
          Settlement data. Open-window scores finalize at cycle close.
        </p>
      </section>

      {/* ── Label Summary: per-window settled history ── */}
      <LabelSummary
        windows={windowHistory?.windows ?? null}
        loading={windowHistoryLoading}
        error={windowHistoryError ? 'Failed to load' : null}
      />

      {/* ── Feed B: Staff-reads brief ── */}
      <StaffReads />

      {/* ── Press Room upsell ── */}
      <section className="mt-10">
        <div
          className="flex flex-col items-start justify-between gap-4 border border-border-subtle px-6 py-5 sm:flex-row sm:items-center"
          style={{ background: 'rgba(255,255,255,0.01)' }}
        >
          <div>
            <div className="text-[13px] font-[700] text-text-heading" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>
              {PRESS_ROOM.name}
              <span className="ml-2 text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                Separate product
              </span>
            </div>
            <p className="mt-1 max-w-[440px] text-[12px] leading-[1.5] text-text-muted">{PRESS_ROOM.teaser}</p>
          </div>
          <span className="shrink-0 text-[12px] font-[600] text-text-metadata">{PRESS_ROOM.price}</span>
        </div>
      </section>

    </div>
  );
};

// ── Staff Reads (Feed B) ───────────────────────────────────────────────────

const StaffReads: React.FC = () => {
  const { data, error, isLoading } = useStaffBrief();

  // Filter out placeholder slots — show only real reads (§ diagnostic order rule)
  const realReads = (data?.reads ?? []).filter((r) => r.status !== 'no_reads_yet');

  return (
    <section className="mt-12">
      <div className="mb-4 flex items-center gap-2">
        <span className="text-[10px] font-[700] uppercase tracking-[0.14em] text-text-metadata">
          Staff Reads
        </span>
        {realReads.length > 0 && (
          <span
            className="rounded-full px-1.5 py-0.5 text-[9px] font-[700] tabular-nums"
            style={{
              color: 'var(--color-text-metadata)',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.07)',
            }}
          >
            {realReads.length}
          </span>
        )}
        {STAFF_DISCLOSURE && realReads.length > 0 && (
          <InfoTooltip content={STAFF_DISCLOSURE_EXPANDED} maxWidth={300} />
        )}
      </div>

      {isLoading && (
        <div className="border border-border-subtle px-5 py-5" style={{ background: 'rgba(255,255,255,0.015)' }}>
          <p className="text-[12px] text-text-muted">Loading staff reads…</p>
        </div>
      )}

      {!isLoading && error && (
        <div className="border border-border-subtle px-5 py-5" style={{ background: 'rgba(255,255,255,0.015)' }}>
          <p className="text-[12px] text-text-muted">Staff reads temporarily unavailable.</p>
        </div>
      )}

      {!isLoading && !error && realReads.length === 0 && (
        <div
          className="flex min-h-[120px] flex-col items-center justify-center border border-border-subtle px-6 py-8 text-center"
          style={{ background: 'rgba(255,255,255,0.015)' }}
        >
          <p className="text-[13px] font-[500] text-text-muted">No staff reads this cycle.</p>
          <p className="mt-1.5 max-w-[360px] text-[11px] leading-[1.55] text-text-metadata">
            Your team's reads on your roster artists appear here after each scoring cycle.
          </p>
        </div>
      )}

      {!isLoading && !error && realReads.length > 0 && (
        <div className="space-y-2">
          {realReads.map((read) => {
            const content = read.read;
            const hasContent = !!(content?.headline || content?.summary);
            return (
              <div
                key={read.artistId}
                className="border border-border-subtle px-5 py-4"
                style={{ background: 'rgba(255,255,255,0.02)' }}
              >
                <div className="mb-1.5 text-[11px] font-[700] uppercase tracking-[0.08em] text-text-metadata">
                  {read.artistName}
                </div>
                {content?.headline && (
                  <p className="mb-1 text-[13px] font-[600] leading-snug text-text-heading">
                    {content.headline}
                  </p>
                )}
                {content?.summary && (
                  <p className="text-[12px] leading-[1.6] text-text-muted">
                    {content.summary}
                  </p>
                )}
                {!hasContent && (
                  <p className="text-[12px] text-text-muted">No read yet.</p>
                )}
                {read.generatedAt && (
                  <p className="mt-2 text-[9px] tabular-nums text-text-metadata" style={{ opacity: 0.5 }}>
                    {new Date(read.generatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

// ── Label Summary ──────────────────────────────────────────────────────────

interface LabelSummaryProps {
  windows: WindowHistoryEntry[] | null;
  loading: boolean;
  error: string | null;
}

const LabelSummary: React.FC<LabelSummaryProps> = ({ windows, loading, error }) => {
  const settled = (windows ?? []).filter((w) => w.settled !== null).slice(0, 5);

  return (
    <section className="mt-8">
      <div className="mb-3 text-[10px] font-[700] uppercase tracking-[0.14em] text-text-metadata">
        Label Summary
      </div>

      {loading && (
        <div className="border border-border-subtle px-5 py-4" style={{ background: 'rgba(255,255,255,0.015)' }}>
          <p className="text-[12px] text-text-muted">Loading…</p>
        </div>
      )}

      {!loading && error && (
        <div className="border border-border-subtle px-5 py-4" style={{ background: 'rgba(255,255,255,0.015)' }}>
          <p className="text-[12px] text-text-muted">{error}</p>
        </div>
      )}

      {!loading && !error && settled.length === 0 && (
        <div className="border border-border-subtle px-5 py-4" style={{ background: 'rgba(255,255,255,0.015)' }}>
          <p className="text-[12px] leading-[1.5] text-text-muted">
            No settled windows yet — settlement data appears at cycle close.
          </p>
        </div>
      )}

      {!loading && !error && settled.length > 0 && (
        <div className="space-y-1">
          {/* Header row */}
          <div className="grid grid-cols-4 gap-3 px-4 py-2">
            {['Window', 'Rank', 'Points', 'Alpha'].map((h) => (
              <div key={h} className="text-[9px] font-[700] uppercase tracking-[0.1em] text-text-metadata">{h}</div>
            ))}
          </div>
          {settled.map((w) => (
            <div
              key={w.windowId}
              className="grid grid-cols-4 gap-3 border border-border-subtle px-4 py-3"
              style={{ background: 'rgba(255,255,255,0.02)' }}
            >
              <div className="text-[12px] font-[600] tabular-nums text-text-secondary">
                #{w.windowNumber}
              </div>
              <div className="text-[12px] font-[700] tabular-nums" style={{ color: 'var(--color-brand-accent)' }}>
                {w.settled?.rank != null ? `#${w.settled.rank}` : '—'}
              </div>
              <div className="text-[12px] font-[700] tabular-nums text-text-heading">
                {w.settled?.totalPoints != null ? w.settled.totalPoints.toLocaleString() : '—'}
              </div>
              <div className="text-[12px] tabular-nums text-text-secondary">
                {w.settled?.avgMultiplier != null ? `${w.settled.avgMultiplier.toFixed(2)}×` : '—'}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

// ── Internal stat card ─────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  loading: boolean;
  error: string | null;
  value: number | null;
  format: (v: number) => string;
}

const StatCard: React.FC<StatCardProps> = ({ label, loading, error, value, format }) => (
  <div
    className="flex flex-col gap-1.5 border border-border-default px-5 py-4"
    style={{ background: 'rgba(255,255,255,0.02)' }}
  >
    <div className="text-[9px] font-[700] uppercase tracking-[0.12em] text-text-metadata">{label}</div>
    <div className="text-[22px] font-[800] tabular-nums text-text-heading" style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}>
      <StatValue
        loading={loading}
        error={error}
        value={value}
        format={format}
        skeletonWidth="3rem"
      />
    </div>
  </div>
);
