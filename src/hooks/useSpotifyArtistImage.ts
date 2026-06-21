import { useState, useEffect } from 'react';
import { isValidSpotifyId } from '../utils/spotify';

/**
 * Fetches the artist's profile image URL from Spotify via their public oEmbed API.
 * Returns null while loading or if no valid spotify_artist_id is provided.
 */
export function useSpotifyArtistImage(spotifyArtistId: string | null | undefined): {
  imageUrl: string | null;
  isLoading: boolean;
} {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // P0-3 class fix: don't hit oEmbed with a non-Spotify id (UUID leak → 404). Stay null.
    if (!isValidSpotifyId(spotifyArtistId)) return;
    let cancelled = false;
    setIsLoading(true);

    fetch(
      `https://open.spotify.com/oembed?url=https%3A%2F%2Fopen.spotify.com%2Fartist%2F${encodeURIComponent(spotifyArtistId)}`
    )
      .then((r) => r.json())
      .then((data: { thumbnail_url?: string }) => {
        if (!cancelled) {
          setImageUrl(data.thumbnail_url ?? null);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [spotifyArtistId]);

  return { imageUrl, isLoading };
}
