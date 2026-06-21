import { useMemo, useEffect, useState } from 'react';
import { DIRECTORY_ARTISTS, type DirectoryArtist } from '../data/artistConstants';
import { supabase } from '../lib/supabase';

export interface SearchResult {
  id: string;
  slug: string;
  name: string;
  image: string;
  genre: string;
  region: string;
  momentum: number;
  ownershipPct: number;
  source: 'directory' | 'database';
}

const slugify = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').trim();

const directoryToResult = (a: DirectoryArtist): SearchResult => ({
  id: a.id,
  slug: a.slug,
  name: a.name,
  image: a.image,
  genre: a.genre,
  region: a.region,
  momentum: a.momentum,
  ownershipPct: a.ownershipPct,
  source: 'directory',
});

/**
 * Search artists across local directory + Supabase.
 * Local results appear instantly; Supabase results fill gaps for artists
 * not in the curated directory.
 */
export const useArtistSearch = (query: string, limit = 8) => {
  const [dbResults, setDbResults] = useState<SearchResult[]>([]);

  // Instant local directory search
  const localResults = useMemo(() => {
    if (!query || query.length < 2) return [];
    const q = query.toLowerCase();
    return DIRECTORY_ARTISTS
      .filter(a => a.name.toLowerCase().includes(q))
      .slice(0, limit)
      .map(directoryToResult);
  }, [query, limit]);

  // Async Supabase search for artists not in directory
  useEffect(() => {
    if (!query || query.length < 2) {
      setDbResults([]);
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const { data } = await supabase
          .from('artists')
          .select('id, name, spotify_image_url, image_url')
          .ilike('name', `%${query}%`)
          .limit(limit);

        if (cancelled || !data) return;

        // Filter out artists already in local results
        const localNames = new Set(
          DIRECTORY_ARTISTS
            .filter(a => a.name.toLowerCase().includes(query.toLowerCase()))
            .map(a => a.name.toLowerCase())
        );

        const extra: SearchResult[] = data
          .filter(row => !localNames.has(row.name.toLowerCase()))
          .map(row => ({
            id: row.id,
            slug: slugify(row.name),
            name: row.name,
            image: row.spotify_image_url || row.image_url || '',
            genre: 'Hip-Hop',
            region: '',
            momentum: 0,
            ownershipPct: 0,
            source: 'database' as const,
          }));

        setDbResults(extra);
      } catch {
        // Silent fail — local results still show
      }
    }, 200); // 200ms debounce for DB query

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, limit]);

  // Merge: local first, then DB extras, capped at limit
  const results = useMemo(() => {
    const merged = [...localResults];
    for (const db of dbResults) {
      if (merged.length >= limit) break;
      if (!merged.some(r => r.name.toLowerCase() === db.name.toLowerCase())) {
        merged.push(db);
      }
    }
    return merged;
  }, [localResults, dbResults, limit]);

  return results;
};
