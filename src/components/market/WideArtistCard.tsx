import React from 'react';
import { type ArtistSignal } from '../../data/staffBriefing';
import { formatOwnership, ownershipColor } from '../../utils/format';
import {
  marketGlowTier2Class,
  CARD_DIMENSIONS,
  STATUS_BADGE_STYLES,
} from './designSystem';

interface WideArtistCardProps {
  artist: ArtistSignal;
  onDraft: (artist: ArtistSignal) => void;
}

const TAG_LABELS: Record<string, string> = {
  EMERGING: 'EMERGING',
  EARLY_DISCOVERY: 'EARLY DISC.',
  CROWDED: 'CROWDED',
  ANALYST_SIGNAL: 'SIGNAL',
};

export const WideArtistCard: React.FC<WideArtistCardProps> = ({ artist, onDraft }) => {
  const isSigned = artist.signStatus === 'signed';
  const isInQueue = artist.signStatus === 'in_queue';
  const isCrowded = artist.tag === 'CROWDED';

  return (
    <div
      className={`grid overflow-hidden rounded-[${CARD_DIMENSIONS.wide.borderRadius}px] bg-[#141414] ${marketGlowTier2Class}`}
      style={{
        gridTemplateColumns: '220px 1fr',
        height: `${CARD_DIMENSIONS.wide.height}px`,
        boxShadow: 'inset 0 0 0 0.5px #222222',
      }}
    >
      {/* Artist image */}
      <div
        className="h-full"
        style={{
          backgroundImage: `url(${artist.imageUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: artist.imageFocus,
          filter: isCrowded ? 'saturate(0.55)' : 'none',
        }}
      />

      {/* Content area */}
      <div className="flex flex-col justify-between bg-[linear-gradient(180deg,#151515_0%,#111111_100%)] px-5 py-4">
        {/* Tags row */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span
            className="inline-flex rounded-md px-2 py-1 text-[9px] font-[700] uppercase tracking-[0.08em]"
            style={{
              background: isCrowded ? STATUS_BADGE_STYLES.crowded.background : STATUS_BADGE_STYLES.emerging.background,
              boxShadow: `inset 0 0 0 0.5px ${isCrowded ? STATUS_BADGE_STYLES.crowded.border : STATUS_BADGE_STYLES.emerging.border}`,
              color: isCrowded ? STATUS_BADGE_STYLES.crowded.color : STATUS_BADGE_STYLES.emerging.color,
            }}
          >
            {TAG_LABELS[artist.tag]}
          </span>
          {artist.ownership > 0 && (
            <span
              className="text-[11px] font-[600] uppercase tracking-[0.08em]"
              style={{ color: ownershipColor(artist.ownership) }}
            >
              {formatOwnership(artist.ownership)} owned
            </span>
          )}
          <span className="text-[11px] font-[600] uppercase tracking-[0.08em] text-[#888888]">
            {artist.windowDays}D window
          </span>
        </div>

        {/* Artist info */}
        <div>
          <h3 className="text-[19px] font-[700] tracking-[-0.02em] text-[#F0F0F0]">
            {artist.name}
          </h3>
          <p className="mt-1 text-[12px] italic text-[#888888]">{artist.signalSource}</p>
        </div>

        {/* Stats and action */}
        <div className="flex items-end justify-between gap-4">
          <div className="flex items-end gap-4">
            <span className="text-[24px] font-[700] tabular-nums text-[#00E5FF]">
              +{(artist.momentumScore ?? 0).toFixed(1)}
            </span>
            <span
              className={`text-[13px] font-[700] tabular-nums ${artist.multiplier < 1.5 ? 'text-[#FF4D4D]' : 'text-[#F0F0F0]'}`}
            >
              {(artist.multiplier ?? 1).toFixed(1)}x mult
            </span>
          </div>

          {isSigned ? (
            <span className="text-[10px] font-[700] uppercase tracking-[0.08em] text-[#555555]">
              ✓ Drafted
            </span>
          ) : isInQueue ? (
            <span className="text-[10px] font-[700] uppercase tracking-[0.08em] text-[#FFA800]">
              In Queue
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onDraft(artist)}
              className="rounded-lg bg-[rgba(0,229,255,0.1)] px-3.5 py-2 text-[10px] font-[700] uppercase tracking-[0.08em] text-[#00E5FF] transition-all duration-200"
              style={{
                boxShadow: 'inset 0 0 0 0.5px rgba(0,229,255,0.28)',
              }}
            >
              Sign
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
