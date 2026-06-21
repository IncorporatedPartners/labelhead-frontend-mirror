import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';

type ArtistImageVariant = {
  lg: string | null;
  md: string | null;
  sm: string | null;
};

// 'pending' = requested but not yet fetched
// ArtistImageVariant = fetched successfully (may have null URLs)
// null = fetched but no image found
type ImageCacheEntry = ArtistImageVariant | null | 'pending';

type ArtistImageContextValue = {
  getImage: (artistName: string) => ArtistImageVariant | null | undefined;
  requestImage: (artistName: string) => void;
};

const ArtistImageContext = createContext<ArtistImageContextValue>({
  getImage: () => undefined,
  requestImage: () => {},
});

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// ── Shared singleton image cache and queue ──────────────────────────────

const imageCache = new Map<string, ImageCacheEntry>();
const inflightRequests = new Map<string, Promise<ArtistImageVariant | null>>();

// Concurrency queue: max 3 concurrent API requests, 250ms between batches
// Railway limit is 60/min — at 3 concurrent we use ~12 req/5s = ~144/min max burst,
// but with delay we average ~10/s = manageable for typical page loads of 20-50 artists
const MAX_CONCURRENT = 3;
const INTER_REQUEST_DELAY_MS = 150;
let activeRequests = 0;
const requestQueue: Array<() => void> = [];

const processQueue = () => {
  while (requestQueue.length > 0 && activeRequests < MAX_CONCURRENT) {
    activeRequests++;
    const next = requestQueue.shift()!;
    next();
  }
};

const enqueueRequest = (fn: () => Promise<void>): Promise<void> => {
  return new Promise<void>((resolve) => {
    const wrapped = () => {
      fn().finally(() => {
        activeRequests--;
        // Small delay before processing next to spread requests over time
        setTimeout(processQueue, INTER_REQUEST_DELAY_MS);
        resolve();
      });
    };
    requestQueue.push(wrapped);
    processQueue();
  });
};

// ── Single-artist fetch: Supabase cache → API → null ───────────────────

const fetchFromSupabase = async (artistName: string): Promise<ArtistImageVariant | null> => {
  try {
    const { data } = await supabase
      .from('artists')
      .select('image_lg, image_md, image_sm, image_url, spotify_image_url')
      .ilike('name', artistName)
      .maybeSingle();

    if (data) {
      // spotify_image_url is populated by the backend API — use as fallback
      const fallback = data.spotify_image_url || data.image_url || null;
      const lg = data.image_lg || fallback;
      const md = data.image_md || fallback;
      const sm = data.image_sm || fallback;
      if (lg || md || sm) {
        return { lg, md, sm };
      }
    }
  } catch {
    // Best-effort
  }
  return null;
};

// Sentinel: distinguishes "rate limited" (retryable) from "not found" (permanent)
const RATE_LIMITED = Symbol('RATE_LIMITED');
type ApiResult = ArtistImageVariant | null | typeof RATE_LIMITED;

const fetchFromApi = async (artistName: string): Promise<ApiResult> => {
  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);
    const response = await fetch(
      `${API_BASE_URL}/api/artist?name=${encodeURIComponent(artistName)}`,
      { signal: controller.signal },
    );
    window.clearTimeout(timeoutId);

    if (response.status === 429) return RATE_LIMITED;
    if (!response.ok) return null;

    const artist = await response.json();
    // Backend may return imageUrl (camelCase) instead of image_lg/image_md/image_sm
    const fallbackUrl = artist.imageUrl || null;
    const images: ArtistImageVariant = {
      lg: artist.image_lg || fallbackUrl,
      md: artist.image_md || fallbackUrl,
      sm: artist.image_sm || fallbackUrl,
    };

    // Write back to Supabase (fire-and-forget) so future loads hit cache
    if (images.lg || images.md || images.sm) {
      void (async () => {
        try {
          await supabase
            .from('artists')
            .update({
              image_lg: images.lg,
              image_md: images.md,
              image_sm: images.sm,
              image_synced_at: new Date().toISOString(),
            })
            .ilike('name', artistName);
        } catch {
          // Best-effort cache write
        }
      })();
    }

    return images;
  } catch {
    return null;
  }
};

// Resolve a single artist's image: check Supabase first, then API
// Returns RATE_LIMITED sentinel if the API is throttling us
const resolveArtistImage = async (artistName: string): Promise<ArtistImageVariant | null | typeof RATE_LIMITED> => {
  // Check Supabase cache (fast, no rate limit)
  const cached = await fetchFromSupabase(artistName);
  if (cached) return cached;

  // Fall through to API (rate-limited, goes through queue)
  return new Promise<ApiResult>((resolve) => {
    enqueueRequest(async () => {
      const result = await fetchFromApi(artistName);
      resolve(result);
    });
  });
};

// ── Bulk cache seeding ───────────────────────────────────────────────────

/**
 * Pre-populate the image cache from the /api/artists response.
 * Call this once when artist data first loads to prevent per-card Supabase
 * queries and the API queue waterfall. Only sets entries that aren't already
 * cached (won't overwrite a resolved result or an in-flight request).
 */
export const seedArtistImageCache = (
  artists: Array<{ name: string; image?: string | null }>
): void => {
  for (const artist of artists) {
    if (artist.image && !imageCache.has(artist.name)) {
      imageCache.set(artist.name, {
        lg: artist.image,
        md: artist.image,
        sm: artist.image,
      });
    }
  }
};

// ── Subscribers for re-rendering ────────────────────────────────────────

const subscribers = new Set<() => void>();
const notifySubscribers = () => {
  subscribers.forEach((fn) => fn());
};

// Request an image and notify subscribers when it resolves
const requestImageLoad = (artistName: string) => {
  if (imageCache.has(artistName)) return; // Already fetched or in-flight

  // Mark as pending so we don't re-request
  imageCache.set(artistName, 'pending');

  // Deduplicate: if there's already an in-flight request, piggyback on it
  if (inflightRequests.has(artistName)) return;

  const promise = resolveArtistImage(artistName).then((result) => {
    if (result === RATE_LIMITED) {
      // Don't cache rate-limited results — remove pending so it can be retried
      imageCache.delete(artistName);
    } else {
      imageCache.set(artistName, result);
    }
    inflightRequests.delete(artistName);
    notifySubscribers();
    return result === RATE_LIMITED ? null : result;
  });

  inflightRequests.set(artistName, promise);
};

// ── Provider ────────────────────────────────────────────────────────────

export const ArtistImageProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  // Simple counter to force re-renders when images resolve
  const [, forceUpdate] = useReducer((x: number) => x + 1, 0);

  useEffect(() => {
    subscribers.add(forceUpdate);
    return () => {
      subscribers.delete(forceUpdate);
    };
  }, []);

  const getImage = useCallback((artistName: string): ArtistImageVariant | null | undefined => {
    const entry = imageCache.get(artistName);
    if (entry === 'pending') return undefined; // Still loading
    return entry; // ArtistImageVariant | null | undefined
  }, []);

  const requestImage = useCallback((artistName: string) => {
    requestImageLoad(artistName);
  }, []);

  const value = useMemo<ArtistImageContextValue>(
    () => ({ getImage, requestImage }),
    [getImage, requestImage],
  );

  return <ArtistImageContext.Provider value={value}>{children}</ArtistImageContext.Provider>;
};

// ── Hook: request an image on mount, return the resolved URL ────────────

export const useArtistImage = (
  artistName: string,
  size: 'lg' | 'md' | 'sm' = 'md',
  fallbackImage?: string,
): string | null => {
  const { getImage, requestImage } = useContext(ArtistImageContext);

  // Request the image on first render (no-op if already cached/pending)
  useEffect(() => {
    if (artistName) {
      requestImage(artistName);
    }
  }, [artistName, requestImage]);

  // If the directory has an explicitly-set image (non-empty fallback), prefer it
  // over potentially stale Supabase/Spotify data. Directory images are curated.
  if (fallbackImage) {
    return fallbackImage;
  }

  const imageSet = getImage(artistName);

  // Still loading or not found
  if (!imageSet) {
    return null;
  }

  // Pick the best available size
  return imageSet[size] || imageSet.lg || imageSet.md || imageSet.sm || null;
};
