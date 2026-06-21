import React from 'react';
import { Bookmark } from 'lucide-react';
import { type ArtistSignal } from '../../data/staffBriefing';
import { formatOwnership, ownershipColor } from '../../utils/format';
import {
  marketGlowTier1Class,
  marketMetaClass,
  CARD_DIMENSIONS,
  heroGradientOverlay,
  heroBottomGradient,
  frostedBadgeStyle,
  STATUS_BADGE_STYLES,
} from './designSystem';

interface HeroArtistCardProps {
  artist: ArtistSignal;
  onDraft: (artist: ArtistSignal) => void;
  onWatchlist: (artist: ArtistSignal) => void;
}

const TAG_LABELS: Record<string, string> = {
  EMERGING: 'EMERGING',
  EARLY_DISCOVERY: 'EARLY DISC.',
  CROWDED: 'CROWDED',
  ANALYST_SIGNAL: 'ANALYST SIGNAL',
};


export const HeroArtistCard: React.FC<HeroArtistCardProps> = ({
  artist,
  onDraft,
  onWatchlist,
}) => {
  const isSigned = artist.signStatus === 'signed';
  const isInQueue = artist.signStatus === 'in_queue';
  const hasConflict = artist.hasStaffConflict;

  // Determine border color based on state
  const getBorderColor = () => {
    if (isSigned) return 'rgba(0,229,255,0.18)';
    if (hasConflict) return 'rgba(250,199,117,0.25)';
    return 'rgba(0,229,255,0.18)';
  };

  return (
    <div
      className={`group relative overflow-hidden rounded-[24px] bg-[#141414] ${marketGlowTier1Class}`}
      style={{
        height: `${CARD_DIMENSIONS.hero.height}px`,
        boxShadow: `inset 0 0 0 0.5px ${getBorderColor()}`,
      }}
    >
      {/* Background image with zoom on hover */}
      <div
        className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        style={{
          backgroundImage: `url(${artist.imageUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center 25%',
        }}
      />

      {/* Left-to-right gradient (dark left for text, visible photo right) */}
      <div className={`absolute inset-0 ${heroGradientOverlay}`} />

      {/* Bottom gradient for grounding */}
      <div className={`absolute inset-0 ${heroBottomGradient}`} />

      {/* Content */}
      <div className="relative flex h-full flex-col justify-between px-7 py-6">
        {/* Top row: Tags + Momentum */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2">
            {/* Tag badge with frosted glass */}
            <span
              className="rounded-md px-2.5 py-1 text-[10px] font-[600] uppercase tracking-[0.08em] text-[#F0F0F0] backdrop-blur-md"
              style={{
                ...frostedBadgeStyle,
                boxShadow: 'inset 0 0 0 0.5px #2A2A2A',
              }}
            >
              {TAG_LABELS[artist.tag]}
            </span>

            {/* Staff Conflict badge */}
            {hasConflict && (
              <span
                className="rounded-md px-2.5 py-1 text-[10px] font-[700] uppercase tracking-[0.08em] backdrop-blur-md"
                style={{
                  background: STATUS_BADGE_STYLES.conflict.background,
                  boxShadow: `inset 0 0 0 0.5px ${STATUS_BADGE_STYLES.conflict.border}`,
                  color: STATUS_BADGE_STYLES.conflict.color,
                }}
              >
                Staff Conflict
              </span>
            )}
          </div>

          {/* Momentum score - 44px per spec */}
          <div className="text-right">
            <div
              className="font-[700] leading-none tabular-nums text-[#00E5FF]"
              style={{
                fontSize: `${CARD_DIMENSIONS.hero.momentumFontSize}px`,
                textShadow: '0 0 24px rgba(0,229,255,0.18)',
              }}
            >
              +{(artist.momentumScore ?? 0).toFixed(1)}
            </div>
            <div className={`${marketMetaClass} mt-1`}>Momentum</div>
          </div>
        </div>

        {/* Bottom content */}
        <div className="max-w-[520px]">
          {/* Artist name */}
          <h2 className="text-[32px] font-[700] leading-[0.95] tracking-[-0.03em] text-[#F0F0F0]">
            {artist.name}
          </h2>

          {/* Ownership + Signal */}
          <div className="mt-3 flex items-center gap-3">
            <span
              className="text-[13px] font-[600] tabular-nums"
              style={{ color: ownershipColor(artist.ownership) }}
            >
              {formatOwnership(artist.ownership)} owned
            </span>
            {artist.signalSource && (
              <>
                <span className="text-[11px] text-[#555555]">•</span>
                <span className="text-[13px] text-[#A3A3A3]">{artist.signalSource}</span>
              </>
            )}
          </div>

          {/* Action buttons */}
          <div className="mt-4 flex items-center gap-2">
            {isSigned ? (
              <span className="text-[11px] font-[700] uppercase tracking-[0.08em] text-[#555555]">
                ✓ Drafted
              </span>
            ) : isInQueue ? (
              <span className="text-[11px] font-[700] uppercase tracking-[0.08em] text-[#FFA800]">
                In Queue
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onDraft(artist)}
                className="cursor-pointer border-none text-[12px] font-[700] uppercase tracking-[0.08em] transition-all duration-150 hover:brightness-110"
                style={{
                  fontFamily: "'Cabinet Grotesk', sans-serif",
                  background: '#00E5C8',
                  color: '#0B0B0F',
                  borderRadius: 20,
                  padding: '9px 24px',
                }}
              >
                SIGN
              </button>
            )}

            <button
              type="button"
              onClick={() => onWatchlist(artist)}
              className="cursor-pointer text-[12px] font-[500] transition-all duration-200 hover:border-[rgba(255,255,255,0.18)]"
              style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                background: 'rgba(255,255,255,0.07)',
                color: 'rgba(234,234,234,0.45)',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: 20,
                padding: '9px 16px',
              }}
            >
              WATCHLIST
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
