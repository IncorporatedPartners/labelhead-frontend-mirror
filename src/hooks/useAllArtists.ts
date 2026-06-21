import { useEffect, useRef, useState } from 'react';
import {
  fetchAllArtists,
  fetchArtistsWithMetrics,
  type ApiArtist,
  type ArtistWithMetrics,
} from '../lib/api';
import { seedArtistImageCache } from '../context/ArtistImageContext';
import type { DirectoryArtist } from '../data/artistConstants';
import { computeStatusTags } from '../data/artistConstants';
import { DIRECTORY_ARTISTS } from '../data/artistsDirectory';

const ARTIST_CATALOG_REFRESH_INTERVAL_MS = 60_000;

interface LiveArtistOverlay {
  dbId: string;
  image: string | null;
  monthlyListeners: number;
  ownershipPct: number;
  listenersDelta: number;
  momentum: number;
  scoreSource?: string | null;
}

const normalizeArtistName = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]/g, '');

const getArtistKeys = (artist: { name: string; aliases?: string[] }) => {
  const keys = new Set<string>([normalizeArtistName(artist.name)]);
  for (const alias of artist.aliases ?? []) {
    keys.add(normalizeArtistName(alias));
  }
  return [...keys];
};

const computeDossierMomentum = (
  artist: Pick<DirectoryArtist, 'acceleration' | 'culturalGravity' | 'longevity'>
) => {
  return Math.round(
    (artist.acceleration * 0.40 + artist.culturalGravity * 0.35 + (artist.longevity / 10) * 0.25) * 10
  ) / 10;
};

function toDirectoryArtist(artist: ApiArtist, curated?: DirectoryArtist): DirectoryArtist {
  const scoringSource = {
    acceleration: artist.momentumComponents?.acceleration ?? artist.acceleration ?? curated?.acceleration ?? 0,
    culturalGravity: artist.momentumComponents?.culturalGravity ?? artist.culturalGravity ?? curated?.culturalGravity ?? 0,
    longevity: artist.momentumComponents?.longevity ?? artist.longevity ?? curated?.longevity ?? 50,
  };

  const base = {
    id: curated?.id ?? artist.slug,
    slug: curated?.slug ?? artist.slug,
    name: curated?.name ?? artist.name,
    image: artist.image || curated?.image || '',
    genre: artist.genre || curated?.genre || 'Hip-Hop',
    genres: artist.genres?.length ? artist.genres : (curated?.genres ?? [artist.genre || 'Hip-Hop']),
    region: artist.region || curated?.region || '',
    monthlyListeners: artist.monthlyListeners || curated?.monthlyListeners || 0,
    ownershipPct: artist.ownershipPct ?? curated?.ownershipPct ?? 0,
    momentum: Number.isFinite(artist.momentumScore as number)
      ? (artist.momentumScore as number)
      : Number.isFinite(artist.momentum)
        ? artist.momentum
        : computeDossierMomentum(scoringSource),
    acceleration: scoringSource.acceleration,
    culturalGravity: scoringSource.culturalGravity,
    longevity: scoringSource.longevity,
    signable: artist.signable ?? curated?.signable ?? true,
    portalAvailable: artist.portalAvailable ?? curated?.portalAvailable ?? false,
    rivalryActive: artist.rivalryActive ?? curated?.rivalryActive ?? false,
    // Prefer API sparklineData (real window scores) over the curated static placeholder.
    // Falls back to curated only when the API didn't return data.
    sparklineData: (artist.sparklineData?.length ? artist.sparklineData : curated?.sparklineData) ?? [],
    aliases: Array.from(new Set([...(curated?.aliases ?? []), ...(artist.aliases ?? [])])),
    dbId: artist.id,
    daysSinceRelease: artist.daysSinceRelease ?? curated?.daysSinceRelease ?? null,
    inReleaseWindow: artist.inReleaseWindow ?? curated?.inReleaseWindow ?? false,
  };

  return { ...base, statusTags: computeStatusTags(base) };
}

function buildCuratedArtistMap(artists: DirectoryArtist[]): Map<string, DirectoryArtist> {
  const map = new Map<string, DirectoryArtist>();

  for (const artist of artists) {
    for (const key of getArtistKeys(artist)) {
      if (!map.has(key)) {
        map.set(key, artist);
      }
    }
  }

  return map;
}

function mergeApiArtists(apiArtists: ApiArtist[]): DirectoryArtist[] {
  const curatedByKey = buildCuratedArtistMap(DIRECTORY_ARTISTS);
  const apiByKey = new Map<string, ApiArtist>();
  const matchedApiIds = new Set<string>();

  for (const artist of apiArtists) {
    for (const key of getArtistKeys(artist)) {
      if (!apiByKey.has(key)) {
        apiByKey.set(key, artist);
      }
    }
  }

  const mergedPool = DIRECTORY_ARTISTS.map((curatedArtist) => {
    const apiArtist = getArtistKeys(curatedArtist)
      .map((key) => apiByKey.get(key))
      .find((match): match is ApiArtist => Boolean(match));

    if (!apiArtist) {
      return curatedArtist;
    }

    matchedApiIds.add(apiArtist.id);
    return toDirectoryArtist(apiArtist, curatedArtist);
  });

  const apiOnlyArtists = apiArtists
    .filter((artist) => !matchedApiIds.has(artist.id))
    .filter((artist) => !curatedByKey.has(normalizeArtistName(artist.name)))
    .map((artist) => toDirectoryArtist(artist));

  return [...mergedPool, ...apiOnlyArtists];
}

function buildLiveOverlayMap(liveArtists: ArtistWithMetrics[]): Map<string, LiveArtistOverlay> {
  const liveMap = new Map<string, LiveArtistOverlay>();

  for (const artist of liveArtists) {
    liveMap.set(normalizeArtistName(artist.name), {
      dbId: artist.id,
      image: artist.imageUrl,
      monthlyListeners: artist.listeners,
      ownershipPct: artist.ownership ?? 0,
      listenersDelta: artist.listenersDelta ?? 0,
      momentum: artist.momentumScore ?? artist.momentum ?? 0,
      scoreSource: artist.scoreSource ?? null,
    });
  }

  return liveMap;
}

function applyLiveMetrics(
  artists: DirectoryArtist[],
  liveData: Map<string, LiveArtistOverlay>
): DirectoryArtist[] {
  return artists.map((artist) => {
    const live = liveData.get(normalizeArtistName(artist.name));
    if (!live) return artist;

    const updated = {
      ...artist,
      image: live.image || artist.image,
      monthlyListeners: live.monthlyListeners || artist.monthlyListeners,
      ownershipPct: live.ownershipPct,
      momentum: Number.isFinite(live.momentum) ? live.momentum : artist.momentum,
      dbId: artist.dbId || live.dbId,
    };

    return { ...updated, statusTags: computeStatusTags(updated) };
  });
}

function createSafeFallbackArtists(): DirectoryArtist[] {
  return DIRECTORY_ARTISTS.map((artist) => ({
    ...artist,
    ownershipPct: 0,
    momentum: 0,
    acceleration: 0,
    culturalGravity: 0,
    longevity: 0,
  }));
}

export function useAllArtists() {
  const [artists, setArtists] = useState<DirectoryArtist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const lastCanonicalArtistsRef = useRef<DirectoryArtist[] | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load(showLoader: boolean) {
      try {
        if (showLoader) {
          setLoading(true);
        }

        const [allArtistsResult, liveArtistsResult] = await Promise.allSettled([
          fetchAllArtists(),
          fetchArtistsWithMetrics(),
        ]);

        const liveMap = liveArtistsResult.status === 'fulfilled'
          ? buildLiveOverlayMap(liveArtistsResult.value.artists)
          : new Map<string, LiveArtistOverlay>();

        if (allArtistsResult.status === 'fulfilled') {
          const baseArtists = mergeApiArtists(allArtistsResult.value.artists);
          // Pre-populate image cache before cards render so no per-card
          // Supabase queries or API queue waterfall is needed.
          seedArtistImageCache(baseArtists);
          const mergedArtists = applyLiveMetrics(baseArtists, liveMap);
          lastCanonicalArtistsRef.current = mergedArtists;

          if (!cancelled) {
            setArtists(mergedArtists);
            setError(null);
          }
          return;
        }

        if (liveArtistsResult.status === 'fulfilled') {
          const safeFallback = lastCanonicalArtistsRef.current ?? createSafeFallbackArtists();
          const mergedArtists = applyLiveMetrics(safeFallback, liveMap);

          if (!cancelled) {
            console.warn(
              '[useAllArtists] Canonical /api/artists unavailable; preserving last good catalog and overlaying live metrics only'
            );
            setArtists(mergedArtists);
            setError('Canonical artist catalog unavailable; showing live scores where available.');
          }
          return;
        }

        if (!cancelled) {
          if (lastCanonicalArtistsRef.current) {
            console.warn('[useAllArtists] Artist APIs unavailable; preserving last successful catalog snapshot');
            setArtists(lastCanonicalArtistsRef.current);
            setError('Artist data refresh failed; showing the last successful catalog snapshot.');
          } else {
            console.warn('[useAllArtists] All artist APIs failed; using safe metadata fallback without stale scores');
            setArtists(createSafeFallbackArtists());
            setError('Artist data temporarily unavailable.');
          }
        }
      } catch (loadError) {
        console.error('[useAllArtists] Unexpected catalog merge failure:', loadError);

        if (!cancelled) {
          if (lastCanonicalArtistsRef.current) {
            setArtists(lastCanonicalArtistsRef.current);
            setError('Artist data refresh failed; showing the last successful catalog snapshot.');
          } else {
            setArtists(createSafeFallbackArtists());
            setError('Artist data temporarily unavailable.');
          }
        }
      } finally {
        if (!cancelled && showLoader) setLoading(false);
      }
    }

    void load(true);

    const interval = window.setInterval(() => {
      void load(false);
    }, ARTIST_CATALOG_REFRESH_INTERVAL_MS);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  return { artists, loading, error };
}
