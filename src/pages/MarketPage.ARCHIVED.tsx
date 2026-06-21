import React, { useState } from 'react';
import { Activity, Search, SlidersHorizontal, Users, Loader2 } from 'lucide-react';
import { useArtistSearch } from '../hooks/useArtists';
import { useRoster } from '../context/RosterContext';
import { SignableArtistCard } from '../components/SignableArtistCard';
import { formatTimeUntilLock } from '../lib/constants';

export const MarketPage: React.FC = () => {
  const { query, setQuery, artists, loading, isSearching } = useArtistSearch();
  const { rosterArtists, isLocked, weekId } = useRoster();
  const [activeFilter, setActiveFilter] = useState('all');

  const filters = [
    { id: 'all', label: 'ALL ARTISTS' },
    { id: 'hiphop', label: 'HIP-HOP' },
    { id: 'rnb', label: 'R&B' },
    { id: 'pop', label: 'POP' },
  ];

  // Filter artists by genre if needed
  const filteredArtists = activeFilter === 'all'
    ? artists
    : artists.filter((artist) =>
        artist.genres?.some((g) => g.toLowerCase().includes(activeFilter))
      );

  return (
    <div className="min-h-full bg-[#0D0D0D] px-8 py-8">
      <div className="mx-auto max-w-[980px] space-y-8">
        {/* Header */}
        <header className="flex flex-col gap-7">
          <div className="flex items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <Activity className="h-6 w-6 text-[#00E5FF]" />
              <h1 className="text-[24px] font-[700] tracking-[-0.02em] text-[#F0F0F0]">
                Artist Pool
              </h1>
            </div>

            {/* Roster Status */}
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm">
                <Users className="w-4 h-4 text-[#00E5FF]" />
                <span className="text-[#888888]">Roster:</span>
                <span className="text-white">{rosterArtists.length}/5</span>
              </div>
              <div className={`px-3 py-1.5 rounded-lg text-xs ${
                isLocked
                  ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                  : 'bg-[#00E5FF]/10 text-[#00E5FF] border border-[#00E5FF]/20'
              }`}>
                {isLocked ? 'LOCKED' : `Lock in ${formatTimeUntilLock()}`}
              </div>
            </div>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#444444]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search artists..."
              className="w-full rounded-xl border border-[#222222] bg-[#111111] py-3.5 pl-12 pr-4 text-[#F0F0F0] placeholder:text-[#444444] transition-all focus:border-[#00E5FF] focus:outline-none focus:ring-1 focus:ring-[#00E5FF]/20"
            />
            {isSearching && (
              <Loader2 className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#00E5FF] animate-spin" />
            )}
          </div>

          {/* Filters */}
          <div className="flex items-center justify-between gap-6">
            <div className="flex flex-wrap items-center gap-3">
              {filters.map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => setActiveFilter(filter.id)}
                  className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[11px] font-[700] uppercase tracking-[0.1em] transition-all duration-300 ${
                    activeFilter === filter.id
                      ? 'border-[#00E5FF]/20 bg-[#00E5FF]/10 text-[#00E5FF] shadow-[0_0_18px_rgba(0,229,255,0.08)]'
                      : 'border-[#222222] bg-[#1A1A1A] text-[#888888] hover:border-[#2A2A2A] hover:text-[#F0F0F0]'
                  }`}
                >
                  {activeFilter === filter.id && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#00E5FF]" />
                  )}
                  {filter.label}
                </button>
              ))}
            </div>
            <div className="text-[11px] text-[#666666]">
              Week {weekId}
            </div>
          </div>
        </header>

        {/* Current Roster Preview */}
        {rosterArtists.length > 0 && (
          <section className="bg-[#111111] border border-[#1A1A1A] rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[11px] font-semibold text-[#888888] uppercase tracking-wider">
                Your Current Roster
              </h3>
              <a href="/roster" className="text-[11px] text-[#00E5FF] hover:underline">
                View Full Roster →
              </a>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2">
              {rosterArtists.map((artist) => (
                <div
                  key={artist.id}
                  className="flex items-center gap-2 bg-[#0D0D0D] border border-[#1A1A1A] rounded-lg px-3 py-2 shrink-0"
                >
                  {artist.image_md && (
                    <img
                      src={artist.image_md}
                      alt={artist.name}
                      className="w-8 h-8 rounded object-cover"
                    />
                  )}
                  <span className="text-sm text-white whitespace-nowrap">{artist.name}</span>
                </div>
              ))}
              {Array.from({ length: 5 - rosterArtists.length }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  className="flex items-center justify-center w-24 h-12 bg-[#0D0D0D] border border-dashed border-[#222222] rounded-lg text-[#444444] text-xs shrink-0"
                >
                  Empty
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Artist Grid */}
        <section className="space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 text-[#00E5FF] animate-spin" />
            </div>
          ) : filteredArtists.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-[#666666]">
                {query ? 'No artists found matching your search' : 'No artists in artist pool'}
              </p>
              <p className="text-[#444444] text-sm mt-2">
                {!query && 'Run the SEED_ARTISTS.sql script to populate the artist pool'}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredArtists.map((artist) => (
                <SignableArtistCard key={artist.id} artist={artist} />
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        {filteredArtists.length > 0 && (
          <footer className="mt-12 flex flex-col items-center gap-4 pb-12">
            <div className="text-[10px] uppercase tracking-[0.22em] text-[#444444]">
              {filteredArtists.length} Artists Available
            </div>
          </footer>
        )}
      </div>
    </div>
  );
};
