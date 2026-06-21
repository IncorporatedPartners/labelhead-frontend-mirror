import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, ChevronUp, X, SlidersHorizontal, ArrowUpDown, TrendingUp, TrendingDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GENRES, REGIONS, type SortOption } from '../../data/artistConstants';
import { useArtistSearch } from '../../hooks/useArtistSearch';
import { ArtistImage } from '../ArtistImage';
import { getOwnershipColor } from '../../utils/ownership';

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  filters: {
    genre: string | null;
    region: string | null;
    signableOnly: boolean;
    watchlistedOnly: boolean;
    unsignedOnly: boolean;
    minListeners: number | null;
    maxOwnership: number | null;
  };
  onFilterChange: (key: string, value: string | boolean | number | null) => void;
  onClearFilters: () => void;
  activeFilterCount: number;
}

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'momentum', label: 'Momentum' },
  { value: 'acceleration', label: 'Acceleration' },
  { value: 'culturalGravity', label: 'Cultural Gravity' },
  { value: 'longevity', label: 'Longevity' },
  { value: 'ownership', label: 'Ownership %' },
  { value: 'listeners', label: 'Monthly Listeners' },
  { value: 'alphabetical', label: 'Alphabetical' },
];

const LISTENER_BANDS = [
  { value: null, label: 'Any' },
  { value: 1000000, label: '1M+' },
  { value: 5000000, label: '5M+' },
  { value: 10000000, label: '10M+' },
  { value: 25000000, label: '25M+' },
  { value: 50000000, label: '50M+' },
];

const OWNERSHIP_BANDS = [
  { value: null, label: 'Any' },
  { value: 10, label: '<10%' },
  { value: 20, label: '<20%' },
  { value: 30, label: '<30%' },
];

export const FilterBar: React.FC<FilterBarProps> = ({
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  filters,
  onFilterChange,
  onClearFilters,
  activeFilterCount,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Search across local directory + Supabase
  const suggestions = useArtistSearch(searchQuery, 8);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(e.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Reset selected index when suggestions change
  useEffect(() => {
    setSelectedIndex(-1);
  }, [suggestions]);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      onSearchChange(suggestions[selectedIndex].name);
      setShowSuggestions(false);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  // Handle suggestion click
  const handleSuggestionClick = (name: string) => {
    onSearchChange(name);
    setShowSuggestions(false);
    inputRef.current?.blur();
  };

  // Count advanced filters that are active
  const advancedFilterCount = [
    filters.minListeners !== null,
    filters.maxOwnership !== null,
    filters.signableOnly,
    filters.unsignedOnly,
    filters.watchlistedOnly,
  ].filter(Boolean).length;

  const selectClass = `
    appearance-none cursor-pointer rounded-lg py-2 pl-3 pr-8 text-[11px] font-[500] uppercase tracking-[0.06em]
    bg-bg-card border border-[#222222] text-text-secondary
    hover:border-[#333333] focus:border-brand-ui/40 focus:outline-none
    transition-colors
  `;

  const toggleClass = (active: boolean) => `
    px-3 py-1.5 rounded-lg text-[11px] font-[600] uppercase tracking-[0.06em]
    border transition-all duration-200
    ${active
      ? 'bg-brand-ui/12 border-brand-ui/28 text-brand-ui'
      : 'bg-transparent border-[#222222] text-text-metadata hover:border-[#333333] hover:text-text-secondary'
    }
  `;

  return (
    <div className="sticky top-14 z-40 bg-bg-section/95 backdrop-blur-md border-b border-[#1A1A1A]">
      {/* Primary Row: Search + Primary Filters + Sort */}
      <div className="py-3 flex flex-wrap items-center gap-3">
        {/* Search Group with Autocomplete */}
        <div className="flex items-center gap-2">
          <div className="relative min-w-[280px] max-w-[320px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-metadata z-10" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search artists..."
              value={searchQuery}
              onChange={(e) => {
                onSearchChange(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={handleKeyDown}
              className="w-full rounded-lg py-2 pl-10 pr-8 text-[12px] bg-bg-card border border-[#222222] text-text-primary placeholder:text-text-metadata focus:border-brand-ui/40 focus:outline-none transition-colors"
              autoComplete="off"
            />
            {searchQuery && (
              <button
                onClick={() => {
                  onSearchChange('');
                  setShowSuggestions(false);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-metadata hover:text-text-primary z-10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}

            {/* Autocomplete Dropdown */}
            <AnimatePresence>
              {showSuggestions && suggestions.length > 0 && (
                <motion.div
                  ref={suggestionsRef}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.15 }}
                  className="absolute top-full left-0 right-0 mt-1 rounded-lg border border-[#222222] bg-bg-card shadow-[0_12px_40px_rgba(0,0,0,0.5)] overflow-hidden z-50"
                >
                  <div className="py-1">
                    {suggestions.map((artist, index) => {
                      const momentumColor = artist.momentum > 0 ? '#27A6FF' : '#FF4757';
                      const ownershipColor = getOwnershipColor(artist.ownershipPct);
                      const TrendIcon = artist.momentum > 0 ? TrendingUp : TrendingDown;

                      return (
                        <button
                          key={artist.id}
                          onClick={() => handleSuggestionClick(artist.name)}
                          className={`
                            w-full px-3 py-2 flex items-center gap-3 text-left transition-colors
                            ${index === selectedIndex ? 'bg-brand-ui/10' : 'hover:bg-bg-elevated'}
                          `}
                        >
                          {/* Artist Image */}
                          <div className="h-8 w-8 shrink-0 rounded-lg overflow-hidden border border-[#222222]">
                            <ArtistImage
                              artistName={artist.name}
                              fallbackImage={artist.image}
                              size="sm"
                              alt={artist.name}
                              className="h-full w-full object-cover"
                            />
                          </div>

                          {/* Artist Info */}
                          <div className="flex-1 min-w-0">
                            <div className="text-[12px] font-semibold text-text-primary truncate">
                              {artist.name}
                            </div>
                            <div className="text-[10px] text-text-metadata">
                              {artist.genre} · {artist.region}
                            </div>
                          </div>

                          {/* Momentum */}
                          <div className="flex items-center gap-1 shrink-0">
                            <TrendIcon className="h-3 w-3" style={{ color: momentumColor }} />
                            <span
                              className="text-[11px] font-semibold tabular-nums"
                              style={{ color: momentumColor }}
                            >
                              {artist.momentum.toFixed(1)}
                            </span>
                          </div>

                          {/* Ownership */}
                          <div
                            className="text-[10px] font-semibold tabular-nums shrink-0"
                            style={{ color: ownershipColor }}
                          >
                            {artist.ownershipPct}%
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Footer hint */}
                  <div className="px-3 py-2 border-t border-[#1A1A1A] flex items-center justify-between">
                    <span className="text-[9px] text-text-metadata uppercase tracking-[0.1em]">
                      {suggestions.length} result{suggestions.length !== 1 ? 's' : ''}
                    </span>
                    <span className="text-[9px] text-text-metadata">
                      ↑↓ navigate · ↵ select · esc close
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Divider */}
        <div className="h-6 w-px bg-[#222222]" />

        {/* Primary Filters Group */}
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
            Filters
          </span>

          {/* Genre Filter */}
          <div className="relative">
            <select
              value={filters.genre || ''}
              onChange={(e) => onFilterChange('genre', e.target.value || null)}
              className={selectClass}
            >
              <option value="">All Genres</option>
              {GENRES.map((genre) => (
                <option key={genre} value={genre}>{genre}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-metadata" />
          </div>

          {/* Region Filter */}
          <div className="relative">
            <select
              value={filters.region || ''}
              onChange={(e) => onFilterChange('region', e.target.value || null)}
              className={selectClass}
            >
              <option value="">All Regions</option>
              {REGIONS.map((region) => (
                <option key={region} value={region}>{region}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-metadata" />
          </div>

          {/* Advanced Filters Toggle */}
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={`
              flex items-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-[500] uppercase tracking-[0.06em]
              border transition-all duration-200
              ${showAdvanced || advancedFilterCount > 0
                ? 'bg-brand-ui/8 border-brand-ui/25 text-brand-ui'
                : 'bg-transparent border-[#222222] text-text-metadata hover:border-[#333333] hover:text-text-secondary'
              }
            `}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Advanced</span>
            {advancedFilterCount > 0 && (
              <span className="rounded-full bg-brand-ui/20 px-1.5 py-0.5 text-[9px] font-[700]">
                {advancedFilterCount}
              </span>
            )}
            {showAdvanced ? (
              <ChevronUp className="h-3 w-3 ml-0.5" />
            ) : (
              <ChevronDown className="h-3 w-3 ml-0.5" />
            )}
          </button>
        </div>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Clear Filters */}
        {activeFilterCount > 0 && (
          <button
            onClick={onClearFilters}
            className="flex items-center gap-1.5 text-[11px] font-[500] uppercase tracking-[0.06em] text-text-metadata hover:text-text-primary transition-colors"
          >
            <X className="h-3.5 w-3.5" />
            Clear ({activeFilterCount})
          </button>
        )}

        {/* Divider */}
        <div className="h-6 w-px bg-[#222222]" />

        {/* Sort Group */}
        <div className="flex items-center gap-2">
          <ArrowUpDown className="h-3.5 w-3.5 text-text-metadata" />
          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className={selectClass}
            >
              {SORT_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-metadata" />
          </div>
        </div>
      </div>

      {/* Advanced Filters Row (Collapsible) */}
      <AnimatePresence>
        {showAdvanced && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="py-3 border-t border-[#1A1A1A] flex flex-wrap items-center gap-4">
              {/* Listeners Band */}
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                  Min Listeners
                </span>
                <div className="relative">
                  <select
                    value={filters.minListeners ?? ''}
                    onChange={(e) => onFilterChange('minListeners', e.target.value ? Number(e.target.value) : null)}
                    className={selectClass}
                  >
                    {LISTENER_BANDS.map(({ value, label }) => (
                      <option key={label} value={value ?? ''}>{label}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-metadata" />
                </div>
              </div>

              {/* Ownership Band */}
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                  Max Ownership
                </span>
                <div className="relative">
                  <select
                    value={filters.maxOwnership ?? ''}
                    onChange={(e) => onFilterChange('maxOwnership', e.target.value ? Number(e.target.value) : null)}
                    className={selectClass}
                  >
                    {OWNERSHIP_BANDS.map(({ value, label }) => (
                      <option key={label} value={value ?? ''}>{label}</option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-metadata" />
                </div>
              </div>

              {/* Divider */}
              <div className="h-6 w-px bg-[#222222]" />

              {/* Toggle Filters */}
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                  Status
                </span>
                <button
                  onClick={() => onFilterChange('signableOnly', !filters.signableOnly)}
                  className={toggleClass(filters.signableOnly)}
                >
                  Draftable
                </button>

                <button
                  onClick={() => onFilterChange('unsignedOnly', !filters.unsignedOnly)}
                  className={toggleClass(filters.unsignedOnly)}
                >
                  Unsigned
                </button>

                <button
                  onClick={() => onFilterChange('watchlistedOnly', !filters.watchlistedOnly)}
                  className={toggleClass(filters.watchlistedOnly)}
                >
                  Watchlisted
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
