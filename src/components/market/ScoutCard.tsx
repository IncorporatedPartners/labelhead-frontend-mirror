import React from 'react';
import { Zap } from 'lucide-react';
import { type ArtistSignal } from '../../data/staffBriefing';
import { ownershipColor, formatOwnership } from '../../utils/format';

interface ScoutCardProps {
  artist: ArtistSignal;
  onDraft: (artist: ArtistSignal) => void;
  onClick?: (artist: ArtistSignal) => void;
}


export const ScoutCard: React.FC<ScoutCardProps> = ({ artist, onDraft, onClick }) => {
  const isSigned = artist.signStatus === 'signed';
  const isInQueue = artist.signStatus === 'in_queue';
  const isCrowded = artist.tag === 'CROWDED';
  const hasConflict = artist.hasStaffConflict;

  const handleCardClick = () => {
    if (onClick) {
      onClick(artist);
    }
  };

  const handleSignClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDraft(artist);
  };

  return (
    <div
      className="group relative cursor-pointer overflow-hidden rounded-lg transition-all duration-200"
      style={{
        height: '200px',
        border: '1px solid rgba(255,255,255,0.07)',
      }}
      onClick={handleCardClick}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)';
      }}
    >
      {/* Layer 1: Background image */}
      <div
        className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        style={{
          backgroundImage: `url(${artist.imageUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: artist.imageFocus,
          filter: isCrowded ? 'saturate(0.35)' : 'none',
        }}
      />

      {/* Layer 2: Bottom gradient */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(to bottom, rgba(11,11,15,0) 30%, rgba(11,11,15,0.45) 62%, rgba(11,11,15,0.97) 100%)',
        }}
      />

      {/* Layer 3: Top badges */}
      <div className="absolute left-2 right-2 top-2 z-10 flex items-start justify-between gap-1">
        {/* Ownership pill — only show when real ownership data exists */}
        {artist.ownership > 0 && (
          <div
            className="rounded-full px-1.5 py-0.5 text-[9px] font-[600] uppercase tracking-[0.06em] backdrop-blur-md"
            style={{
              background: 'rgba(11,11,15,0.7)',
              border: '1px solid rgba(255,255,255,0.07)',
              color: ownershipColor(artist.ownership),
            }}
          >
            {formatOwnership(artist.ownership)} owned
          </div>
        )}
      </div>

      {/* Layer 4: Conflict badge (centered) */}
      {hasConflict && (
        <div className="absolute left-1/2 top-2 z-10 -translate-x-1/2">
          <div
            className="flex items-center gap-1 rounded-full px-2 py-0.5 backdrop-blur-md"
            style={{
              background: 'rgba(250,199,117,0.12)',
              border: '1px solid rgba(250,199,117,0.28)',
            }}
          >
            <Zap className="h-2.5 w-2.5" style={{ color: '#FAC775' }} />
            <span
              className="text-[8px] font-[700] uppercase tracking-[0.06em]"
              style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#FAC775' }}
            >
              Conflict
            </span>
          </div>
        </div>
      )}

      {/* Layer 5: Bottom content */}
      <div className="absolute inset-x-0 bottom-0 p-3">
        {/* Artist name — never truncate */}
        <h3
          className="mb-1.5 text-[14px] font-[500] leading-tight"
          style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#EAEAEA' }}
        >
          {artist.name}
        </h3>

        {/* Footer row: momentum + action */}
        <div className="flex items-center justify-between">
          <span
            className="text-[16px] font-[600]"
            style={{
              color: artist.momentumScore > 0 ? '#00E5C8' : '#FF4757',
            }}
          >
            {(artist.momentumScore ?? 0).toFixed(1)}
          </span>

          {isSigned ? (
            <span
              className="text-[9px] font-[600] uppercase tracking-[0.06em]"
              style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.22)' }}
            >
              ✓ Drafted
            </span>
          ) : isInQueue ? (
            <span
              className="text-[9px] font-[600] uppercase tracking-[0.06em]"
              style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#FAC775' }}
            >
              In Queue
            </span>
          ) : (
            <button
              type="button"
              onClick={handleSignClick}
              className="rounded px-2.5 py-1 text-[9px] font-[600] uppercase tracking-[0.06em] transition-all duration-200"
              style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                background: isCrowded ? 'transparent' : 'rgba(0,229,200,0.08)',
                border: `1px solid ${isCrowded ? 'rgba(255,255,255,0.07)' : 'rgba(0,229,200,0.28)'}`,
                color: isCrowded ? 'rgba(234,234,234,0.22)' : '#00E5C8',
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
