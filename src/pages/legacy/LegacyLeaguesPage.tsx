import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/Header';
import { LegacyLeagueCard } from '../../components/legacy/LegacyLeagueCard';
import { useLegacyLeagues } from '../../hooks/useLegacyLeagues';
import type { LeagueFormat, LeagueStatus } from '../../types/legacy';

type StatusFilter = 'all' | LeagueStatus;
type FormatFilter = 'all' | LeagueFormat;

const STATUS_FILTERS: { label: string; value: StatusFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Open', value: 'OPEN' },
  { label: 'Active', value: 'ACTIVE' },
];

const FORMAT_FILTERS: { label: string; value: FormatFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Hybrid', value: 'HYBRID' },
  { label: 'Full Legacy', value: 'FULL_LEGACY' },
];

const PillButton: React.FC<{
  label: string;
  active: boolean;
  onClick: () => void;
}> = ({ label, active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`rounded-full border px-3.5 py-1.5 text-[11px] font-[600] uppercase tracking-[0.08em] transition-[border-color,color,background] active:scale-[0.97] ${
      active
        ? 'border-border-hover bg-bg-input text-text-heading'
        : 'border-border-default text-text-metadata hover:border-border-hover hover:text-text-heading'
    }`}
  >
    {label}
  </button>
);

const SkeletonCard: React.FC = () => (
  <div className="rounded-xl bg-bg-card p-4 space-y-3">
    <div className="h-5 w-2/3 rounded-lg bg-bg-elevated" />
    <div className="h-3 w-1/3 rounded-lg bg-bg-elevated" />
    <div className="h-3 w-1/4 rounded-lg bg-bg-elevated" />
  </div>
);

export const LegacyLeaguesPage: React.FC = () => {
  const { leagues, isLoading, error, refetch } = useLegacyLeagues();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');

  const filtered = useMemo(() => {
    return leagues.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (formatFilter !== 'all' && l.format !== formatFilter) return false;
      return true;
    });
  }, [leagues, statusFilter, formatFilter]);

  return (
    <div className="min-h-screen bg-bg-base font-sans text-text-secondary">
      <Header />

      <main className="mx-auto max-w-[1200px] px-5 py-10 md:px-8 lg:px-10">
        <div className="mb-8 flex items-start justify-between">
          <div>
            <Link
              to="/legacy"
              className="mb-4 inline-block text-[11px] font-[500] uppercase tracking-[0.1em] text-text-metadata transition-colors hover:text-text-heading"
            >
              ← Legacy
            </Link>
            <h1 className="font-sans text-[28px] font-[700] text-text-heading md:text-[36px]">
              Active Leagues
            </h1>
          </div>
          <Link
            to="/legacy/create"
            className="mt-8 rounded-full border border-brand-accent px-5 py-2 text-[12px] font-[600] uppercase tracking-[0.1em] text-brand-accent transition-colors hover:bg-brand-accent/10 active:scale-[0.97] hidden sm:block"
          >
            Create a League
          </Link>
        </div>

        {/* Filters */}
        <div className="mb-6 flex flex-wrap gap-2">
          {STATUS_FILTERS.map((f) => (
            <PillButton
              key={f.value}
              label={f.label}
              active={statusFilter === f.value}
              onClick={() => setStatusFilter(f.value)}
            />
          ))}
          <div className="w-px bg-border-default mx-1 self-stretch" />
          {FORMAT_FILTERS.map((f) => (
            <PillButton
              key={f.value}
              label={f.label}
              active={formatFilter === f.value}
              onClick={() => setFormatFilter(f.value)}
            />
          ))}
        </div>

        {/* Mobile CTA */}
        <div className="mb-6 sm:hidden">
          <Link
            to="/legacy/create"
            className="rounded-full border border-brand-accent px-5 py-2 text-[12px] font-[600] uppercase tracking-[0.1em] text-brand-accent transition-colors hover:bg-brand-accent/10 active:scale-[0.97]"
          >
            Create a League
          </Link>
        </div>

        {/* Content */}
        {error ? (
          <div className="py-12 text-center">
            <p className="text-[13px] text-text-muted">Unable to load. Try again.</p>
            <button
              onClick={refetch}
              className="mt-3 text-[12px] font-[500] text-text-metadata underline underline-offset-2 hover:text-text-heading active:scale-[0.97]"
            >
              Retry
            </button>
          </div>
        ) : isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-[13px] text-text-muted">
              No leagues active.{' '}
              <Link
                to="/legacy/create"
                className="text-text-metadata underline underline-offset-2 hover:text-text-heading"
              >
                Be the first.
              </Link>
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((league) => (
              <LegacyLeagueCard key={league.id} league={league} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
