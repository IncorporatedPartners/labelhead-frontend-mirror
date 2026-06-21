import React, { useEffect, useMemo, useState } from 'react';
import { MomentumMotionSequence } from '../components/scoring/MomentumMotionSequence';
import { DraftPoolScatter } from '../components/competition/DraftPoolScatter';
import { BeefTag } from '../components/competition/BeefTag';
import { fetchAllArtists } from '../lib/api';
import { getArtistScore } from '../lib/competitionApi';
import { activeBeefForName, type PoolPoint } from '../fixtures/competition';
import type { ScoreResponse } from '../types/competition';

/**
 * Draft pool — LIVE (FE-02). The scatter is fed from the live artist directory
 * (/api/artists: momentum + ownershipPct); selecting a point fetches the live §6.1
 * competition score for that artist and renders the three-line conversion card (T4).
 * Sort/filter views hang off the scatter. Beef tags remain display-only fixtures
 * (no live beef endpoint yet).
 */

type SortKey = 'momentum' | 'ownership' | 'alpha';

export const DraftPoolPage: React.FC = () => {
  const [points, setPoints] = useState<PoolPoint[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [onlyGame, setOnlyGame] = useState(false);
  const [sort, setSort] = useState<SortKey>('momentum');
  const [selected, setSelected] = useState<PoolPoint | null>(null);
  const [score, setScore] = useState<ScoreResponse | null>(null);
  const [scoreLoading, setScoreLoading] = useState(false);

  // Load the live pool from the artist directory.
  useEffect(() => {
    let cancelled = false;
    fetchAllArtists()
      .then((res) => {
        if (cancelled) return;
        const mapped: PoolPoint[] = res.artists
          .filter((a) => a.signable)
          .map((a) => ({
            id: a.id,
            name: a.name,
            momentum: a.momentumScore ?? a.momentum ?? 0,
            ownership: Math.min(1, Math.max(0, (a.ownershipPct ?? 0) / 100)),
          }));
        setPoints(mapped);
        setSelected(mapped[0] ?? null);
      })
      .catch((e) => !cancelled && setLoadError(e instanceof Error ? e.message : 'Failed to load pool'));
    return () => { cancelled = true; };
  }, []);

  // Fetch the live competition score for the selected artist (forward A&R Alpha).
  useEffect(() => {
    if (!selected) { setScore(null); return; }
    let cancelled = false;
    setScoreLoading(true);
    setScore(null);
    getArtistScore(selected.id, 'competition')
      .then((s) => !cancelled && setScore(s))
      .catch(() => !cancelled && setScore(null))
      .finally(() => !cancelled && setScoreLoading(false));
    return () => { cancelled = true; };
  }, [selected]);

  const visible = useMemo(() => {
    if (!points) return [];
    let list = [...points];
    if (onlyGame) list = list.filter((a) => a.momentum >= 9 && a.ownership <= 0.12);
    list.sort((a, b) => {
      if (sort === 'momentum') return b.momentum - a.momentum;
      if (sort === 'ownership') return a.ownership - b.ownership;
      return (b.arAlpha ?? 0) - (a.arAlpha ?? 0);
    });
    return list;
  }, [points, onlyGame, sort]);

  const beef = selected ? activeBeefForName(selected.name) : null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <h1 className="text-[26px] font-[700] leading-tight text-text-heading sm:text-[32px]">Draft pool</h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-text-secondary">
          Momentum against ownership, live. The upper-left — cultural heat the field hasn&apos;t crowded into
          yet — is where Calls are won.
        </p>
      </header>

      {loadError && (
        <div className="mb-4 rounded-[14px] border border-border-default bg-bg-section/60 p-3 text-[13px] text-text-secondary">
          Couldn&apos;t load the pool: {loadError}
        </div>
      )}

      {/* Controls */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOnlyGame((v) => !v)}
          aria-pressed={onlyGame}
          className={`rounded-full border px-3 py-1.5 text-[12px] font-[600] transition-[transform,border-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent ${
            onlyGame ? 'border-brand-accent text-brand-accent' : 'border-border-default text-text-secondary hover:border-border-hover'
          }`}
        >
          Upper-left only
        </button>
        <div className="ml-auto flex items-center gap-1.5 text-[12px]">
          <span className="text-text-muted">Sort</span>
          {(['momentum', 'ownership', 'alpha'] as SortKey[]).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setSort(k)}
              aria-pressed={sort === k}
              className={`rounded-full px-2.5 py-1 font-[600] capitalize transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent ${
                sort === k ? 'bg-bg-elevated text-text-heading' : 'text-text-muted hover:text-text-secondary'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <section className="rounded-[22px] border border-border-default bg-bg-card p-4 sm:p-5">
          {points == null && !loadError ? (
            <div className="flex h-[360px] items-center justify-center text-[13px] text-text-muted">Loading live pool…</div>
          ) : (
            <DraftPoolScatter points={visible} onSelect={setSelected} selectedId={selected?.id} />
          )}
        </section>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          {selected ? (
            <div className="rounded-[22px] border border-border-default bg-bg-card p-5">
              <h2 className="text-[20px] font-[700] leading-tight text-text-heading">{selected.name}</h2>
              {beef && (
                <div className="mt-3">
                  <BeefTag opponentName={beef.opponentName} since={beef.since} sources={beef.sources} />
                </div>
              )}
              <div className="mt-4 border-t border-border-subtle pt-4">
                {scoreLoading || !score ? (
                  <div className="text-[13px] text-text-muted">{scoreLoading ? 'Loading score…' : 'Score unavailable'}</div>
                ) : (
                  <MomentumMotionSequence
                    momentumScore={score.momentumScore}
                    arAlpha={score.arAlpha}
                    motionScore={score.motionScore}
                    basis="forward"
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-[22px] border border-border-default bg-bg-card p-5 text-[13px] text-text-muted">
              Select a point to read its conversion sequence.
            </div>
          )}
        </aside>
      </div>
    </main>
  );
};
