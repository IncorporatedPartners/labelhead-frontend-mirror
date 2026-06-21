import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Artist } from '../types/database';

interface UseArtistsOptions {
  searchQuery?: string;
  limit?: number;
  inDraftPool?: boolean;
}

export const useArtists = (options: UseArtistsOptions = {}) => {
  const { searchQuery = '', limit = 50, inDraftPool = true } = options;
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchArtists = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      let query = supabase
        .from('artists')
        .select('*')
        .order('popularity', { ascending: false })
        .limit(limit);

      if (inDraftPool) {
        query = query.eq('is_in_draft_pool', true);
      }

      if (searchQuery.trim()) {
        query = query.ilike('name', `%${searchQuery.trim()}%`);
      }

      const { data, error: fetchError } = await query;

      if (fetchError) {
        console.error('Error fetching artists:', fetchError);
        setError('Failed to load artists');
        return;
      }

      setArtists((data as Artist[]) || []);
    } catch (err) {
      console.error('Error in fetchArtists:', err);
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, limit, inDraftPool]);

  useEffect(() => {
    fetchArtists();
  }, [fetchArtists]);

  return { artists, loading, error, refetch: fetchArtists };
};

// Hook for fetching a single artist by ID
export const useArtist = (artistId: string | null) => {
  const [artist, setArtist] = useState<Artist | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!artistId) {
      setArtist(null);
      return;
    }

    const fetchArtist = async () => {
      try {
        setLoading(true);
        setError(null);

        const { data, error: fetchError } = await supabase
          .from('artists')
          .select('*')
          .eq('id', artistId)
          .single();

        if (fetchError) {
          console.error('Error fetching artist:', fetchError);
          setError('Failed to load artist');
          return;
        }

        setArtist(data as Artist);
      } catch (err) {
        console.error('Error in fetchArtist:', err);
        setError('An error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchArtist();
  }, [artistId]);

  return { artist, loading, error };
};

// Hook for searching artists with debounce
export const useArtistSearch = (debounceMs = 300) => {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const { artists, loading, error } = useArtists({ searchQuery: debouncedQuery });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [query, debounceMs]);

  return {
    query,
    setQuery,
    artists,
    loading,
    error,
    isSearching: query !== debouncedQuery,
  };
};
