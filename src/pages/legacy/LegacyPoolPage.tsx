import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/Header';
import { LegacyArtistCard } from '../../components/legacy/LegacyArtistCard';
import { useLegacyArtists } from '../../hooks/useLegacyArtists';
import type { RarityTier } from '../../types/legacy';
import { RARITY_ORDER } from '../../types/legacy';

type EraFilter = 'all' | '1990s' | '2000s' | '2010s' | '2020s';
type RarityFilter = 'all' | RarityTier;

const RARITY_FILTERS: { label: string; value: RarityFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Legendary', value: 'LEGENDARY' },
  { label: 'Iconic', value: 'ICONIC' },
  { label: 'Classic', value: 'CLASSIC' },
  { label: 'Uncommon', value: 'UNCOMMON' },
  { label: 'Common', value: 'COMMON' },
];

const ERA_FILTERS: { label: string; value: EraFilter }[] = [
  { label: 'All', value: 'all' },
  { label: '1990s', value: '1990s' },
  { label: '2000s', value: '2000s' },
  { label: '2010s', value: '2010s' },
  { label: '2020s', value: '2020s' },
];

function matchesEra(year: number, era: EraFilter): boolean {
  if (era === 'all') return true;
  if (era === '1990s') return year >= 1990 && year < 2000;
  if (era === '2000s') return year >= 2000 && year < 2010;
  if (era === '2010s') return year >= 2010 && year < 2020;
  if (era === '2020s') return year >= 2020;
  return true;
}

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
  <div className="h-[140px] rounded-xl bg-bg-card p-4">
    <div className="h-5 w-3/4 rounded-lg bg-bg-elevated" />
    <div className="mt-2 h-3 w-1/2 rounded-lg bg-bg-elevated" />
  </div>
);

export const LegacyPoolPage: React.FC = () => {
  const { artists, isLoading, error, refetch } = useLegacyArtists();
  const [rarityFilter, setRarityFilter] = useState<RarityFilter>('all');
  const [eraFilter, setEraFilter] = useState<EraFilter>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return artists
      .filter((a) => {
        if (rarityFilter !== 'all' && a.rarity_tier !== rarityFilter) return false;
        if (!matchesEra(a.era_year, eraFilter)) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          if (!a.artist_name.toLowerCase().includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rd = RARITY_ORDER[a.rarity_tier] - RARITY_ORDER[b.rarity_tier];
        if (rd !== 0) return rd;
        return a.era_year - b.era_year;
      });
  }, [artists, rarityFilter, eraFilter, search]);

  return (
    <div className="min-h-screen bg-bg-base font-sans text-text-secondary">
      <Header />

      <main className="mx-auto max-w-[1200px] px-5 py-10 md:px-8 lg:px-10">
        {/* Page header */}
        <div className="mb-8">
          <Link
            to="/legacy"
            className="mb-4 inline-block text-[11px] font-[500] uppercase tracking-[0.1em] text-text-metadata transition-colors hover:text-text-heading"
          >
            ← Legacy
          </Link>
          <h1 className="font-sans text-[28px] font-[700] text-text-heading md:text-[36px]">
            The Pool
          </h1>
          {!isLoading && !error && (
            <p className="mt-1 text-[13px] text-text-metadata">
              {artists.length} era{artists.length !== 1 ? 's' : ''} available.
            </p>
          )}
        </div>

        {/* Filters */}
        <div className="mb-6 space-y-3">
          <div className="flex flex-wrap gap-2">
            {RARITY_FILTERS.map((f) => (
              <PillButton
                key={f.value}
                label={f.label}
                active={rarityFilter === f.value}
                onClick={() => setRarityFilter(f.value)}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {ERA_FILTERS.map((f) => (
              <PillButton
                key={f.value}
                label={f.label}
                active={eraFilter === f.value}
                onClick={() => setEraFilter(f.value)}
              />
            ))}
          </div>
          <input
            type="text"
            placeholder="Search artist name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-xs rounded-lg border border-border-default bg-bg-input px-4 py-2 text-[12px] text-text-heading placeholder:text-text-dim focus:border-border-hover focus:outline-none"
          />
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
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-text-muted">
            No eras match the current filters.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((artist) => (
              <LegacyArtistCard key={artist.id} artist={artist} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
};
