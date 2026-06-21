import React, { useState } from 'react';
import { isValidSpotifyId } from '../../utils/spotify';

interface SpotifyPlayerFacadeProps {
  artistId: string;
  artistName: string;
  imageUrl: string | null;
  eraYear: number;
  displayLabel: string;
}

/**
 * Shows a static artist card until the user clicks Play, then loads
 * the full Spotify embed iframe. This keeps the page fast and allows
 * screenshots before the heavy Spotify player is loaded.
 */
export const SpotifyPlayerFacade: React.FC<SpotifyPlayerFacadeProps> = ({
  artistId,
  artistName,
  imageUrl,
  eraYear,
  displayLabel,
}) => {
  const [active, setActive] = useState(false);

  // P0-3 class fix: never build an embed URL from a non-Spotify id (e.g. a leaked
  // internal UUID) — hide the player gracefully instead of rendering a 404 iframe.
  if (!isValidSpotifyId(artistId)) return null;

  if (active) {
    return (
      <iframe
        src={`https://open.spotify.com/embed/artist/${artistId}?utm_source=generator&theme=0`}
        width="100%"
        height="352"
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
        className="rounded-xl"
        title={`${artistName} on Spotify`}
        style={{ border: 'none' }}
      />
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => setActive(true)}
      onKeyDown={(e) => e.key === 'Enter' && setActive(true)}
      className="group relative overflow-hidden rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
      style={{ height: '120px', cursor: 'pointer' }}
      aria-label={`Play ${artistName} on Spotify`}
    >
      {/* Background: blurred artist image */}
      {imageUrl && (
        <img
          src={imageUrl}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
          style={{ filter: 'blur(20px)', transform: 'scale(1.1)', opacity: 0.45 }}
        />
      )}

      {/* Dark overlay */}
      <div className="absolute inset-0 bg-black/60" />

      {/* Content */}
      <div className="relative flex h-full items-center gap-4 px-5">
        {/* Artist thumbnail */}
        {imageUrl && (
          <img
            src={imageUrl}
            alt={artistName}
            className="h-[72px] w-[72px] shrink-0 rounded-lg object-cover shadow-lg"
          />
        )}

        {/* Text info */}
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-[600] uppercase tracking-[0.15em] text-white/50">
            Spotify
          </p>
          <p className="mt-0.5 font-sans text-[16px] font-[700] leading-tight text-white">
            {artistName}
          </p>
          <p className="mt-0.5 text-[12px] text-white/50">
            {eraYear} · {displayLabel}
          </p>
        </div>

        {/* Play button */}
        <button
          onClick={() => setActive(true)}
          className="shrink-0 rounded-full px-5 py-2 text-[12px] font-[700] transition-transform active:scale-[0.96] group-hover:scale-105"
          style={{
            background: '#1DB954',
            color: '#000',
            boxShadow: '0 4px 16px rgba(29,185,84,0.35)',
            transition: 'transform 0.2s cubic-bezier(0.23, 1, 0.32, 1)',
          }}
          tabIndex={-1}
          aria-hidden="true"
        >
          ▶ Play
        </button>
      </div>
    </div>
  );
};
