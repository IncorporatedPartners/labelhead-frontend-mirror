import { useState, useEffect } from 'react';
import { fetchApi } from '../lib/api';
import type { LegacyArtist } from '../types/legacy';

interface UseLegacyArtistsResult {
  artists: LegacyArtist[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useLegacyArtists(): UseLegacyArtistsResult {
  const [artists, setArtists] = useState<LegacyArtist[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    fetchApi<{ artists: LegacyArtist[] } | LegacyArtist[]>('/api/legacy/artists')
      .then((data) => {
        if (!cancelled) {
          const list = Array.isArray(data) ? data : (data as { artists: LegacyArtist[] }).artists ?? [];
          setArtists(list);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load.');
          setIsLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [tick]);

  return { artists, isLoading, error, refetch: () => setTick((t) => t + 1) };
}

export function useLegacyArtist(id: string): {
  artist: LegacyArtist | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
} {
  const [artist, setArtist] = useState<LegacyArtist | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    fetchApi<{ artist: LegacyArtist; scoreHistory?: LegacyScore[] } | LegacyArtist>(
      `/api/legacy/artists/${id}`
    )
      .then((data) => {
        if (!cancelled) {
          // API may return { artist: {...}, scoreHistory: [...] } or bare LegacyArtist
          let resolved: LegacyArtist;
          if (data && 'artist' in data && (data as { artist: LegacyArtist }).artist) {
            const wrapped = data as { artist: LegacyArtist; scoreHistory?: LegacyScore[] };
            resolved = {
              ...wrapped.artist,
              score_history: wrapped.scoreHistory ?? wrapped.artist.score_history ?? [],
            };
          } else {
            resolved = data as LegacyArtist;
          }
          setArtist(resolved);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load.');
          setIsLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [id, tick]);

  return { artist, isLoading, error, refetch: () => setTick((t) => t + 1) };
}
