import React, { useState } from 'react';
import { isValidSpotifyId } from '../../utils/spotify';

interface SpotifyEmbedProps {
  artistName: string;
  spotifyId?: string;
  featuredTrackId?: string;
}

export const SpotifyEmbed: React.FC<SpotifyEmbedProps> = ({
  artistName,
  spotifyId,
  featuredTrackId,
}) => {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  // P0-3: only build an embed URL from a VALID Spotify ID (22-char base62). A leaked
  // internal UUID would otherwise render Spotify's 404 inside the iframe. Track id wins
  // when valid; else a valid artist id; else hide the section entirely (no empty frame).
  const trackId = isValidSpotifyId(featuredTrackId) ? featuredTrackId : null;
  const artistId = isValidSpotifyId(spotifyId) ? spotifyId : null;
  if (errored || (!trackId && !artistId)) return null;

  const embedUrl = trackId
    ? `https://open.spotify.com/embed/track/${trackId}?utm_source=generator&theme=0`
    : `https://open.spotify.com/embed/artist/${artistId}?utm_source=generator&theme=0`;

  return (
    <div style={{ position: 'relative', width: '100%', height: 152 }}>
      {!loaded && (
        <div
          aria-label="Loading Spotify player"
          className="animate-pulse"
          style={{
            position: 'absolute',
            inset: 0,
            background: '#0A0A0A',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            style={{
              fontFamily: "'Cabinet Grotesk', system-ui, sans-serif",
              fontSize: '11px',
              fontVariant: 'small-caps',
              letterSpacing: '0.12em',
              color: '#00E5FF',
              fontWeight: 500,
            }}
          >
            LOADING AUDIO
          </span>
        </div>
      )}
      <iframe
        title={`${artistName} on Spotify`}
        src={embedUrl}
        width="100%"
        height="152"
        style={{
          border: 'none',
          borderRadius: 0,
          display: 'block',
          opacity: loaded ? 1 : 0,
          transition: 'opacity 0.3s ease',
        }}
        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
        loading="lazy"
        onLoad={() => setLoaded(true)}
        onError={() => setErrored(true)}
      />
    </div>
  );
};
