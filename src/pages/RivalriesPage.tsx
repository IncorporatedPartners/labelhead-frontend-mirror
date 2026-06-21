import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Filter, Radar } from 'lucide-react';
import { Header } from '../components/Header';
import { RivalryInsightCard } from '../components/rivalries/RivalryInsightCard';
import { useRivalryIntelligence } from '../hooks/useRivalryIntelligence';
import type { RivalryClassification, RivalrySnapshot, RivalryStatus } from '../lib/api';

type RivalryFilter = 'all' | 'live' | 'watch' | 'conflict' | 'competition' | 'narrative';

const FILTER_LABELS: Record<RivalryFilter, string> = {
  all: 'All',
  live: 'Live',
  watch: 'Watch',
  conflict: 'Conflict',
  competition: 'Competition',
  narrative: 'Narrative',
};

const filterRivalries = (rivalries: RivalrySnapshot[], filter: RivalryFilter) => {
  if (filter === 'all') return rivalries;
  if (filter === 'live' || filter === 'watch') return rivalries.filter((rivalry) => rivalry.status === filter);
  return rivalries.filter((rivalry) => rivalry.classification === filter as RivalryClassification);
};

const countByStatus = (rivalries: RivalrySnapshot[], status: RivalryStatus) =>
  rivalries.filter((rivalry) => rivalry.status === status).length;

const countByClassification = (rivalries: RivalrySnapshot[], classification: RivalryClassification) =>
  rivalries.filter((rivalry) => rivalry.classification === classification).length;

const FilterButton: React.FC<{
  label: string;
  active: boolean;
  count: number;
  onClick: () => void;
}> = ({ label, active, count, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[11px] font-[700] uppercase tracking-[0.08em] transition-[border-color,color,background] ${
      active
        ? 'border-border-hover bg-bg-input text-text-heading'
        : 'border-border-default text-text-metadata hover:border-border-hover hover:text-text-heading'
    }`}
  >
    <span>{label}</span>
    <span className="text-text-metadata">{count}</span>
  </button>
);

const LoadingCard: React.FC = () => (
  <div className="rounded-[26px] border border-border-default bg-bg-card p-6">
    <div className="h-5 w-24 rounded-full bg-bg-elevated" />
    <div className="mt-4 h-8 w-2/3 rounded-xl bg-bg-elevated" />
    <div className="mt-5 h-40 rounded-[20px] bg-bg-elevated" />
    <div className="mt-5 h-32 rounded-[20px] bg-bg-elevated" />
  </div>
);

export const RivalriesPage: React.FC = () => {
  const [filter, setFilter] = useState<RivalryFilter>('all');
  const { data, rivalries, isLoading, isEmpty } = useRivalryIntelligence();

  const filteredRivalries = useMemo(
    () => filterRivalries(rivalries, filter),
    [filter, rivalries],
  );

  const counts = useMemo(() => ({
    all: rivalries.length,
    live: countByStatus(rivalries, 'live'),
    watch: countByStatus(rivalries, 'watch'),
    conflict: countByClassification(rivalries, 'conflict'),
    competition: countByClassification(rivalries, 'competition'),
    narrative: countByClassification(rivalries, 'narrative'),
  }), [rivalries]);

  const updatedAt = data?.generatedAt
    ? new Date(data.generatedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    : null;

  return (
    <div className="min-h-screen bg-[#0D0D0D]">
      <Header />

      <main className="mx-auto max-w-[1480px] px-4 pb-20 pt-6 md:px-8 md:pt-10">
        <div className="mb-6 flex items-center gap-3 text-[12px] uppercase tracking-[0.08em] text-text-metadata">
          <Link to="/home" className="inline-flex items-center gap-2 hover:text-text-heading">
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
          <span>/</span>
          <span>Rivalries</span>
        </div>

        <section className="rounded-[30px] border border-border-default bg-bg-card p-6 md:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-[780px]">
              <div className="flex items-center gap-2">
                <Radar className="h-4 w-4 text-brand-accent" />
                <div className="text-[11px] font-[700] uppercase tracking-[0.1em] text-text-metadata">Narrative Engine</div>
              </div>
              <h1 className="mt-3 text-[32px] font-[700] tracking-[-0.04em] text-text-heading md:text-[40px]">
                Rivalry Intelligence
              </h1>
              <p className="mt-3 text-[15px] leading-[1.75] text-text-secondary md:text-[16px]">
                Two artists, one story, and the momentum shift that connects them. We only publish when the signal is real — no filler matchups. Read the narrative, spot the edge, adjust your roster.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-[20px] border border-border-subtle bg-bg-input px-4 py-4">
                <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">Published</div>
                <div className="mt-2 text-[28px] font-[700] leading-none text-text-heading">{data?.summary.totalRivalries ?? 0}</div>
              </div>
              <div className="rounded-[20px] border border-border-subtle bg-bg-input px-4 py-4">
                <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">Live</div>
                <div className="mt-2 text-[28px] font-[700] leading-none text-text-heading">{data?.summary.liveCount ?? 0}</div>
              </div>
              <div className="rounded-[20px] border border-border-subtle bg-bg-input px-4 py-4">
                <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">Watching</div>
                <div className="mt-2 text-[28px] font-[700] leading-none text-text-heading">{data?.summary.watchCount ?? 0}</div>
              </div>
              <div className="rounded-[20px] border border-border-subtle bg-bg-input px-4 py-4">
                <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">Updated</div>
                <div className="mt-2 text-[14px] font-[600] leading-[1.4] text-text-heading">{updatedAt ?? 'Loading...'}</div>
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-[22px] border border-border-subtle bg-bg-input px-4 py-4 text-[13px] leading-[1.7] text-text-secondary">
            {data?.summary.methodology ?? 'Narrative engine stories are primary. Direct rivalry signals only corroborate or revive a pair.'}
          </div>
        </section>

        <section className="mt-8 rounded-[28px] border border-border-default bg-bg-card p-5 md:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2 text-[12px] font-[700] uppercase tracking-[0.08em] text-text-metadata">
              <Filter className="h-4 w-4" />
              Filter Rivalries
            </div>
            <div className="flex flex-wrap gap-2">
              {(['all', 'live', 'watch', 'conflict', 'competition', 'narrative'] as RivalryFilter[]).map((key) => (
                <FilterButton
                  key={key}
                  label={FILTER_LABELS[key]}
                  active={filter === key}
                  count={counts[key]}
                  onClick={() => setFilter(key)}
                />
              ))}
            </div>
          </div>
        </section>

        <section className="mt-8">
          {isLoading ? (
            <div className="grid gap-6 xl:grid-cols-2">
              {[0, 1, 2, 3].map((index) => <LoadingCard key={index} />)}
            </div>
          ) : isEmpty ? (
            <div className="rounded-[28px] border border-border-default bg-bg-card p-8 text-center">
              <div className="text-[11px] font-[700] uppercase tracking-[0.1em] text-text-metadata">No fresh rivalry signal</div>
              <div className="mx-auto mt-3 max-w-[720px] text-[15px] leading-[1.75] text-text-secondary">
                The narrative engine is not seeing a current rivalry with enough corroboration to publish. When a pair picks up fresh reporting or direct signal support, it will appear here automatically.
              </div>
            </div>
          ) : filteredRivalries.length === 0 ? (
            <div className="rounded-[28px] border border-border-default bg-bg-card p-8 text-center">
              <div className="text-[11px] font-[700] uppercase tracking-[0.1em] text-text-metadata">No matches for this filter</div>
              <div className="mx-auto mt-3 max-w-[680px] text-[15px] leading-[1.75] text-text-secondary">
                This filter is empty right now. The desk stays intentionally selective so the cards you do see have fresh reporting and a clearer link to momentum movement.
              </div>
            </div>
          ) : (
            <div className="grid gap-6 xl:grid-cols-2">
              {filteredRivalries.map((rivalry) => (
                <RivalryInsightCard key={rivalry.id} rivalry={rivalry} />
              ))}
            </div>
          )}
        </section>

        <section className="mt-10 rounded-[28px] border border-border-default bg-bg-card p-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="text-[11px] font-[700] uppercase tracking-[0.1em] text-text-metadata">Why This Works</div>
              <div className="mt-2 text-[20px] font-[700] tracking-[-0.03em] text-text-heading">Useful charts, not noise</div>
              <div className="mt-2 max-w-[760px] text-[14px] leading-[1.7] text-text-secondary">
                Rivalries now come from current narrative-engine coverage first, with direct signals used only as support. The page focuses on freshness,
                market edge, head-to-head movement, and signal mix so the read stays sharp on desktop and mobile.
              </div>
            </div>
            <Link to="/home" className="inline-flex items-center gap-2 text-[11px] font-[700] uppercase tracking-[0.08em] text-brand-accent">
              Back to Home
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
};
