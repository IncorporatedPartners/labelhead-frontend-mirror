import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Music, MapPin, Users, Zap, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { GENRES, REGIONS, OWNERSHIP_FILTERS, STATUS_TAGS } from '../../data/artistConstants';

interface BrowseRailsProps {
  selectedGenre: string | null;
  selectedRegion: string | null;
  selectedOwnership: string | null;
  selectedStatus: string | null;
  onGenreSelect: (genre: string | null) => void;
  onRegionSelect: (region: string | null) => void;
  onOwnershipSelect: (ownership: string | null) => void;
  onStatusSelect: (status: string | null) => void;
}

interface RailGroupProps {
  label: string;
  icon: React.ReactNode;
  items: { key: string; label: string; description?: string }[];
  selected: string | null;
  onSelect: (key: string | null) => void;
  accentColor: string;
  isLight: boolean;
}

const RailGroup: React.FC<RailGroupProps> = ({
  label,
  icon,
  items,
  selected,
  onSelect,
  accentColor,
  isLight,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -200 : 200;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <div
      className="relative group rounded-xl p-4"
      style={{
        background: isLight ? 'rgba(240, 240, 245, 0.6)' : 'rgba(24, 24, 27, 0.4)',
        border: isLight ? '1px solid rgba(0,0,0,0.06)' : '1px solid rgba(255,255,255,0.04)',
      }}
    >
      {/* Group Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div
            className="flex h-6 w-6 items-center justify-center rounded-md"
            style={{
              background: `${accentColor}12`,
              border: `1px solid ${accentColor}25`,
            }}
          >
            <span style={{ color: accentColor }}>{icon}</span>
          </div>
          <span
            className="text-[10px] font-bold uppercase tracking-[0.14em]"
            style={{ color: accentColor }}
          >
            {label}
          </span>
        </div>
        {selected && (
          <button
            onClick={() => onSelect(null)}
            className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-semibold text-text-metadata hover:text-text-primary transition-colors"
            style={{
              background: `${accentColor}15`,
              border: `1px solid ${accentColor}30`,
            }}
          >
            <span style={{ color: accentColor }}>{selected}</span>
            <X className="h-2.5 w-2.5" style={{ color: accentColor }} />
          </button>
        )}
      </div>

      {/* Scroll Navigation */}
      <button
        onClick={() => scroll('left')}
        className="absolute left-2 top-1/2 translate-y-1 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-bg-card/90 border border-white/5 text-text-metadata opacity-0 group-hover:opacity-100 transition-all duration-200 hover:text-text-primary hover:border-white/10 hover:bg-bg-elevated"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>
      <button
        onClick={() => scroll('right')}
        className="absolute right-2 top-1/2 translate-y-1 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-bg-card/90 border border-white/5 text-text-metadata opacity-0 group-hover:opacity-100 transition-all duration-200 hover:text-text-primary hover:border-white/10 hover:bg-bg-elevated"
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </button>

      {/* Chips */}
      <div
        ref={scrollRef}
        className="flex items-center gap-2 overflow-x-auto scrollbar-hide scroll-smooth"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {items.map((item) => {
          const isSelected = selected === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onSelect(isSelected ? null : item.key)}
              className="shrink-0 transition-all duration-200"
              title={item.description}
              style={{
                padding: '8px 14px',
                borderRadius: '9999px',
                fontSize: '11px',
                fontWeight: 600,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap',
                background: isSelected ? `${accentColor}18` : isLight ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.03)',
                border: isSelected
                  ? `1px solid ${accentColor}50`
                  : isLight ? '1px solid rgba(0,0,0,0.08)' : '1px solid rgba(255,255,255,0.06)',
                color: isSelected ? accentColor : isLight ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.5)',
                boxShadow: isSelected ? `0 0 16px ${accentColor}20` : 'none',
              }}
              onMouseEnter={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.background = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)';
                  e.currentTarget.style.borderColor = isLight ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.12)';
                  e.currentTarget.style.color = isLight ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.8)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isSelected) {
                  e.currentTarget.style.background = isLight ? 'rgba(0,0,0,0.04)' : 'rgba(255,255,255,0.03)';
                  e.currentTarget.style.borderColor = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)';
                  e.currentTarget.style.color = isLight ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.5)';
                }
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const BrowseRails: React.FC<BrowseRailsProps> = ({
  selectedGenre,
  selectedRegion,
  selectedOwnership,
  selectedStatus,
  onGenreSelect,
  onRegionSelect,
  onOwnershipSelect,
  onStatusSelect,
}) => {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';
  const genreItems = GENRES.map((g) => ({ key: g, label: g }));
  const regionItems = REGIONS.map((r) => ({ key: r, label: r }));
  const ownershipItems = Object.entries(OWNERSHIP_FILTERS).map(([key, { label, description }]) => ({
    key,
    label,
    description,
  }));
  const statusItems = Object.entries(STATUS_TAGS).map(([key, { label }]) => ({
    key,
    label,
  }));

  const hasActiveFilters =
    selectedGenre || selectedRegion || selectedOwnership || selectedStatus;

  return (
    <div className="space-y-3">
      {/* Section Header */}
      <div className="flex items-center justify-between px-1">
        <div>
          <h3 className="text-[12px] font-semibold text-text-primary">Browse Filters</h3>
          <p className="text-[10px] text-text-metadata mt-0.5">
            Filter by genre, region, ownership strategy, and market signals
          </p>
        </div>
        {hasActiveFilters && (
          <button
            onClick={() => {
              onGenreSelect(null);
              onRegionSelect(null);
              onOwnershipSelect(null);
              onStatusSelect(null);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-semibold text-text-metadata hover:text-brand-ui bg-white/5 border border-white/10 hover:border-brand-ui/30 transition-all"
          >
            <X className="h-3 w-3" />
            Clear All
          </button>
        )}
      </div>

      {/* Two-Column Grid for Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Genre Group */}
        <RailGroup
          label="Genre"
          icon={<Music className="h-3 w-3" />}
          items={genreItems}
          selected={selectedGenre}
          onSelect={onGenreSelect}
          accentColor="#27A6FF"
          isLight={isLight}
        />

        {/* Region Group */}
        <RailGroup
          label="Region"
          icon={<MapPin className="h-3 w-3" />}
          items={regionItems}
          selected={selectedRegion}
          onSelect={onRegionSelect}
          accentColor="#00C48C"
          isLight={isLight}
        />

        {/* Ownership Group */}
        <RailGroup
          label="Ownership"
          icon={<Users className="h-3 w-3" />}
          items={ownershipItems}
          selected={selectedOwnership}
          onSelect={onOwnershipSelect}
          accentColor="#FFA800"
          isLight={isLight}
        />

        {/* Signal/Status Group */}
        <RailGroup
          label="Signal"
          icon={<Zap className="h-3 w-3" />}
          items={statusItems}
          selected={selectedStatus}
          onSelect={onStatusSelect}
          accentColor="#A855F7"
          isLight={isLight}
        />
      </div>
    </div>
  );
};
