import React from 'react';
import { ArrowRight } from 'lucide-react';
import InfoTooltip from '../ui/InfoTooltip';
import { formatOwnership, ownershipColor } from '../../utils/format';
import { useArtistImage } from '../../context/ArtistImageContext';
import type { Artist } from '../../data/mockData';

// Ownership is only shown when a real value is present
const hasOwnership = (pct: number | undefined | null): pct is number =>
  pct != null && pct > 0;

export type HeroCategory =
  | 'breakout'
  | 'unsigned hype'
  | 'trending'
  | 'hidden-value'
  | 'biggest-mover'
  | 'losing-ground';

const CATEGORY_CONFIG: Record<HeroCategory, { label: string; color: string; tooltip: string }> = {
  breakout: {
    label: 'Breakout Signal',
    color: '#00E5FF',
    tooltip: 'Highest momentum artist in the artist pool this cycle.',
  },
  'unsigned hype': {
    label: 'Unsigned Hype',
    color: '#F59E0B',
    tooltip: 'High momentum but low roster ownership. Maximum A&R Alpha potential.',
  },
  trending: {
    label: 'Trending',
    color: '#00C48C',
    tooltip: 'Sustained upward movement across multiple cycles.',
  },
  'biggest-mover': {
    label: 'Biggest Mover',
    color: '#00E5FF',
    tooltip: 'One of the strongest directional movers on the board right now.',
  },
  'losing-ground': {
    label: 'Losing Ground',
    color: '#FF4D4D',
    tooltip: 'Big-market artist cooling off despite heavy listener scale.',
  },
  'hidden-value': {
    label: 'Hidden Value',
    color: '#A78BFA',
    tooltip: 'Strong underlying signals that most labels are missing.',
  },
};

interface BreakoutArtistSlideProps {
  artist: Artist;
  heroImage: string;
  category?: HeroCategory;
  onViewAnalysis: (artist: Artist) => void;
  onAddToRoster?: (artist: Artist) => void;
  glowClass?: string;
}

export const BreakoutArtistSlide: React.FC<BreakoutArtistSlideProps> = ({
  artist,
  heroImage,
  category = 'breakout',
  onViewAnalysis,
  onAddToRoster,
  glowClass = '',
}) => {
  const config = CATEGORY_CONFIG[category];
  // Use multi-source image resolution: Supabase cache → API → DiceBear fallback
  const resolvedImage = useArtistImage(artist.name, 'lg', heroImage || undefined);
  const finalImage = resolvedImage || heroImage;

  return (
    <div className={`relative h-full min-h-[280px] overflow-hidden rounded-[28px] border border-border-default bg-bg-card ${glowClass}`}>
      <img
        src={finalImage}
        alt={artist.name}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out"
        style={{ objectPosition: (artist as any).heroImagePosition || 'center 20%' }}
      />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(13,13,13,0.95)_0%,rgba(13,13,13,0.88)_28%,rgba(13,13,13,0.42)_60%,rgba(13,13,13,0.7)_100%)]" />
      <div className="relative z-10 flex h-full items-center px-5 py-6 md:px-[60px] md:py-9">
        <div className="max-w-full md:max-w-[560px]">
          {/* Category badge */}
          <div className="mb-5 inline-flex items-center gap-2">
            <span
              className="px-3 py-1 rounded-full text-[10px] font-[700] uppercase tracking-[0.1em]"
              style={{
                background: `${config.color}18`,
                color: config.color,
                border: `1px solid ${config.color}33`,
              }}
            >
              {config.label}
            </span>
            <InfoTooltip content={config.tooltip} />
          </div>

          {/* Artist name */}
          <h1 className="mb-4 text-[28px] font-[700] leading-[0.94] tracking-[-0.04em] md:text-[40px] lg:text-[56px] text-text-heading">
            {artist.name}
          </h1>

          {/* Momentum — primary metric, large and prominent */}
          <div className="mb-6 flex items-end gap-3">
            <span
              className="text-[38px] md:text-[47px] font-[800] tabular-nums leading-none"
              style={{ color: config.color }}
            >
              {artist.momentum_score > 0 ? '+' : ''}{Number(artist.momentum_score).toFixed(1)}
            </span>
            <span className="text-[14px] font-[600] text-text-metadata pb-1">
              Momentum{' '}
              <InfoTooltip content="The artist's real cultural momentum: Acceleration (40%) + Cultural Gravity (35%) + Longevity (25%)." />
            </span>
          </div>

          {/* Secondary stat: ownership — only when live data is present */}
          {hasOwnership(artist.ownership_percentage) && (
            <div className="mb-6 flex flex-wrap gap-6 text-[13px] text-text-metadata">
              <span>
                Ownership{' '}
                <InfoTooltip content="% of active rosters containing this artist. Lower ownership at pick time earns a stronger A&R Alpha." />{' '}
                <span
                  className="font-[600] tabular-nums"
                  style={{ color: ownershipColor(artist.ownership_percentage) }}
                >
                  {formatOwnership(artist.ownership_percentage)}
                </span>
              </span>
            </div>
          )}

          {/* CTA row */}
          <div className={`flex items-center gap-3 ${hasOwnership(artist.ownership_percentage) ? '' : 'mt-8'}`}>
            <button
              type="button"
              onClick={() => onViewAnalysis(artist)}
              className="inline-flex items-center gap-2 rounded-lg px-6 py-3 text-[12px] font-[700] uppercase tracking-[0.1em] text-[#0D0D0D] transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.97]"
              style={{ background: config.color }}
            >
              View Analysis
              <ArrowRight className="h-4 w-4" />
            </button>

            {onAddToRoster && (
              <button
                type="button"
                onClick={() => onAddToRoster(artist)}
                className="inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-[11px] font-[700] uppercase tracking-[0.08em] transition-[opacity,transform,background] duration-150 hover:bg-brand-accent/10 active:scale-[0.97]"
                style={{ borderColor: '#00E5FF', color: '#00E5FF', background: 'transparent' }}
              >
                Add to Roster →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
