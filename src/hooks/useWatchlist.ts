import { useState, useCallback, useEffect } from 'react';

const STORAGE_KEY = 'labelhead_watchlist';

/**
 * Persisted watchlist using localStorage.
 * Stores artist names (the universal key across directory / DB / API data).
 */
export function useWatchlist() {
  const [watchlist, setWatchlist] = useState<string[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Persist whenever watchlist changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(watchlist));
  }, [watchlist]);

  const toggle = useCallback((artistName: string) => {
    setWatchlist((prev) => {
      const normalized = artistName.toLowerCase();
      const exists = prev.some((n) => n.toLowerCase() === normalized);
      if (exists) {
        return prev.filter((n) => n.toLowerCase() !== normalized);
      }
      return [...prev, artistName];
    });
  }, []);

  const isWatchlisted = useCallback(
    (artistName: string) => watchlist.some((n) => n.toLowerCase() === artistName.toLowerCase()),
    [watchlist]
  );

  const count = watchlist.length;

  return { watchlist, toggle, isWatchlisted, count };
}
