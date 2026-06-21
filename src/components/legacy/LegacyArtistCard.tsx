import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { LegacyArtist } from '../../types/legacy';
import { RARITY_COLORS } from '../../types/legacy';
import { RarityLabel } from './RarityLabel';
import { useSpotifyArtistImage } from '../../hooks/useSpotifyArtistImage';

interface LegacyArtistCardProps {
  artist: LegacyArtist;
}

export const LegacyArtistCard: React.FC<LegacyArtistCardProps> = ({ artist }) => {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState(false);
  const { imageUrl } = useSpotifyArtistImage(artist.spotify_artist_id);

  const rarityColor = RARITY_COLORS[artist.rarity_tier];
  const score =
    artist.current_score != null && artist.current_score !== undefined
      ? artist.current_score.toFixed(2)
      : null;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/legacy/pool/${artist.id}`)}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/legacy/pool/${artist.id}`)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative flex h-[220px] cursor-pointer flex-col justify-end overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent active:scale-[0.98]"
      style={{
        transform: hovered ? 'scale(1.02)' : 'scale(1)',
        transition: 'transform 0.25s cubic-bezier(0.23, 1, 0.32, 1)',
      }}
      aria-label={`${artist.artist_name} ${artist.era_year} — ${artist.display_label}`}
    >
      {/* Artist image or rarity-gradient fallback */}
      {imageUrl ? (
        <img
          src={imageUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          style={{
            transform: hovered ? 'scale(1.06)' : 'scale(1)',
            transition: 'transform 0.4s cubic-bezier(0.23, 1, 0.32, 1)',
          }}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(145deg, ${rarityColor}35 0%, #0d0d0d 100%)`,
          }}
        />
      )}

      {/* Persistent gradient overlay for text readability */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />

      {/* Rarity color top accent — brightens on hover */}
      <div
        className="absolute inset-x-0 top-0 h-[2px]"
        style={{
          background: rarityColor,
          opacity: hovered ? 1 : 0.5,
          transition: 'opacity 0.2s',
        }}
      />

      {/* Bottom content */}
      <div className="relative z-10 p-4">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="font-sans text-[16px] font-[700] leading-snug text-white">
              {artist.artist_name}
            </p>
            <p className="mt-0.5 text-[11px] leading-none text-white/55">
              {artist.era_year} · {artist.display_label}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <RarityLabel tier={artist.rarity_tier} colored />
            {score !== null && (
              <span
                className="text-[14px] font-[700] text-white"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {score}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
