import React, { useEffect, useState } from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { FoundingSeasonMark } from '../components/competition/FoundingSeasonMark';
import { fetchLeaderboard, type LeaderboardEntry } from '../lib/api';
import { divisionStandingsFixture, DIVISIONS, FIXTURE_IMPRINT } from '../fixtures/competition';
import type { StandingsEntry } from '../types/competition';

/**
 * The standings (never "leaderboard" in user-facing copy). LIVE (FE-02) from
 * /api/leaderboard. Per FE-02-R1:
 *   F3 — Est. Founding Season mark renders UNCONDITIONALLY (every current imprint is
 *        founding); consume `foundingSeason` when BE-03 ships it, default 2026.
 *   F4 — aging `status` is consumed when present; absence = active (correct today).
 *   F5 — divisions are DEFERRED (no assignment data model) → tab behind a flag, OFF in
 *        production; fixtures intact for the demo path.
 */

// F5 flag — off in production (no VITE_DIVISIONS_ENABLED there); demo path sets it true.
const DIVISIONS_ENABLED = import.meta.env.VITE_DIVISIONS_ENABLED === 'true';

const deltaColor = (n: number) =>
  n > 0 ? 'var(--color-brand-positive)' : n < 0 ? 'var(--color-brand-negative)' : 'var(--color-text-muted)';

const RankDelta: React.FC<{ delta: number | null | undefined }> = ({ delta }) => {
  if (delta == null) return <span className="text-[11px] text-text-muted">—</span>;
  return (
    <span className="inline-flex items-center gap-0.5 text-[12px] font-[700] tabular-nums" style={{ color: deltaColor(delta) }}>
      {delta > 0 ? <ArrowUpRight size={13} /> : delta < 0 ? <ArrowDownRight size={13} /> : <Minus size={13} />}
      {delta !== 0 && Math.abs(delta)}
    </span>
  );
};

interface RowData {
  rank: number;
  userId: string;
  imprintName: string;
  cycleScore: number;
  rankDelta: number | null | undefined;
  status: 'active' | 'inactive';
  foundingYear: number;
}

const Row: React.FC<{ entry: RowData; isSelf: boolean }> = ({ entry, isSelf }) => {
  const inactive = entry.status === 'inactive';
  return (
    <div
      className={`flex items-center gap-3 border-b border-border-subtle px-4 py-3 last:border-b-0 ${
        isSelf ? 'bg-bg-elevated/60' : ''
      } ${inactive ? 'opacity-55' : ''}`}
    >
      <div className="w-7 shrink-0 text-[14px] font-[700] tabular-nums text-text-metadata">{entry.rank}</div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-[15px] font-[700] text-text-heading">{entry.imprintName}</span>
          {/* F3: unconditional founding mark */}
          <FoundingSeasonMark year={entry.foundingYear} compact />
          {inactive && (
            <span className="rounded-full border border-border-default px-2 py-0.5 text-[9px] font-[700] uppercase tracking-[0.08em] text-text-muted">
              Inactive
            </span>
          )}
        </div>
      </div>
      <RankDelta delta={entry.rankDelta} />
      <div className="w-16 shrink-0 text-right text-[16px] font-[800] tabular-nums text-text-heading">
        {entry.cycleScore.toFixed(1)}
      </div>
    </div>
  );
};

const mapLive = (e: LeaderboardEntry): RowData => ({
  rank: e.rank,
  userId: e.userId,
  imprintName: e.displayName || e.handle,
  cycleScore: e.totalPoints,
  rankDelta: e.rankDelta ?? null,
  status: e.status ?? 'active', // F4: absence = active
  foundingYear: e.foundingSeason ?? 2026, // F3: default 2026
});

const mapFixture = (e: StandingsEntry): RowData => ({
  rank: e.rank,
  userId: e.userId,
  imprintName: e.imprintName,
  cycleScore: e.cycleScore,
  rankDelta: e.rankDelta,
  status: e.status,
  foundingYear: e.foundingYear ?? 2026,
});

export const StandingsPage: React.FC = () => {
  const [view, setView] = useState<'overall' | 'divisions'>('overall');
  const [live, setLive] = useState<LeaderboardEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const byDivision = divisionStandingsFixture(); // demo-only (F5)

  useEffect(() => {
    let cancelled = false;
    fetchLeaderboard()
      .then((res) => !cancelled && setLive(res.leaderboard))
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Failed to load standings'));
    return () => { cancelled = true; };
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <header className="mb-5">
        <h1 className="text-[26px] font-[700] leading-tight text-text-heading sm:text-[32px]">The standings</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
          Ranked on Cycle score, live. Founding imprints carry their establishment mark — the date is the flex.
        </p>
      </header>

      {DIVISIONS_ENABLED && (
        <div className="mb-4 inline-flex rounded-full border border-border-default p-0.5">
          {(['overall', 'divisions'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              aria-pressed={view === v}
              className={`rounded-full px-4 py-1.5 text-[12px] font-[600] capitalize transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent ${
                view === v ? 'bg-bg-elevated text-text-heading' : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-[14px] border border-border-default bg-bg-section/60 p-3 text-[13px] text-text-secondary">
          Couldn&apos;t load the standings: {error}
        </div>
      )}

      {DIVISIONS_ENABLED && view === 'divisions' ? (
        <div className="space-y-6">
          {DIVISIONS.filter((d) => (byDivision[d]?.length ?? 0) > 0).map((division) => (
            <section key={division}>
              <h2 className="mb-2 text-[12px] font-[700] uppercase tracking-[0.14em] text-text-metadata">{division} division</h2>
              <div className="overflow-hidden rounded-[18px] border border-border-default bg-bg-card">
                {byDivision[division].map((e) => (
                  <Row key={e.userId} entry={mapFixture(e)} isSelf={e.imprintName === FIXTURE_IMPRINT} />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <section className="overflow-hidden rounded-[18px] border border-border-default bg-bg-card">
          {live == null && !error ? (
            <div className="px-4 py-8 text-center text-[13px] text-text-muted">Loading live standings…</div>
          ) : (
            (live ?? []).map((e) => <Row key={e.userId} entry={mapLive(e)} isSelf={false} />)
          )}
        </section>
      )}
    </main>
  );
};
