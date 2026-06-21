import useSWR from 'swr';
import { fetchApi, type RivalryIntelligenceResponse, type RivalrySnapshot } from '../lib/api';
import { buildHnhhRivalryResponse } from '../data/hnhhBeefRivalries';

interface UseRivalryIntelligenceResult {
  data: RivalryIntelligenceResponse | null;
  rivalries: RivalrySnapshot[];
  featuredRivalries: RivalrySnapshot[];
  /** Set of artist IDs currently involved in active (non-cooling) rivalries */
  beefArtistIds: Set<string>;
  isLoading: boolean;
  error: Error | undefined;
  isEmpty: boolean;
  mutate: () => void;
}

/**
 * Merge API rivalries with HNHH curated beef data.
 * API data takes precedence for any rivalry with the same id.
 * HNHH data fills in as the baseline when the API has no rivalries.
 */
function mergeRivalryData(
  apiData: RivalryIntelligenceResponse | undefined,
): RivalryIntelligenceResponse {
  const hnhh = buildHnhhRivalryResponse();

  // If the API returned nothing usable, use HNHH as the full source
  if (!apiData || apiData.rivalries.length === 0) {
    return hnhh;
  }

  // Merge: API rivalries override HNHH by id, then append any HNHH-only rivalries
  const apiIds = new Set(apiData.rivalries.map((r) => r.id));
  const hnhhOnly = hnhh.rivalries.filter((r) => !apiIds.has(r.id));
  const merged = [...apiData.rivalries, ...hnhhOnly];

  const liveCount = merged.filter((r) => r.status === 'live').length;
  const watchCount = merged.filter((r) => r.status === 'watch').length;
  const coolingCount = merged.filter((r) => r.status === 'cooling').length;

  return {
    generatedAt: apiData.generatedAt || hnhh.generatedAt,
    source: apiData.source
      ? `${apiData.source} + HotNewHipHop Beef Feed`
      : hnhh.source,
    summary: {
      totalRivalries: merged.length,
      liveCount,
      watchCount,
      coolingCount,
      narrativeWeekId: apiData.summary.narrativeWeekId,
      metricsWeekStart: apiData.summary.metricsWeekStart,
      methodology: hnhh.summary.methodology,
    },
    homeFeaturedIds: apiData.homeFeaturedIds?.length
      ? apiData.homeFeaturedIds
      : hnhh.homeFeaturedIds,
    rivalries: merged,
  };
}

export function useRivalryIntelligence(): UseRivalryIntelligenceResult {
  const { data: apiData, error, isLoading, mutate } = useSWR(
    '/api/rivalries/intelligence',
    async (url: string) => fetchApi<RivalryIntelligenceResponse>(url),
    {
      refreshInterval: 5 * 60 * 1000,
      revalidateOnFocus: false,
    },
  );

  // Merge API data with HNHH curated beef feed
  const data = isLoading ? null : mergeRivalryData(apiData);

  const rivalries = data?.rivalries ?? [];
  const featuredRivalries = (data?.homeFeaturedIds?.length
    ? data.homeFeaturedIds
        .map((id) => rivalries.find((rivalry) => rivalry.id === id))
        .filter((rivalry): rivalry is RivalrySnapshot => Boolean(rivalry))
    : rivalries.filter((rivalry) => rivalry.status !== 'cooling').slice(0, 3));

  // Collect unique artist IDs from active (non-cooling) rivalries
  const beefArtistIds = new Set<string>();
  for (const rivalry of rivalries) {
    if (rivalry.status === 'cooling') continue;
    for (const artist of rivalry.artists) {
      if (artist.id) beefArtistIds.add(artist.id);
    }
  }

  return {
    data,
    rivalries,
    featuredRivalries,
    beefArtistIds,
    isLoading,
    error,
    isEmpty: !isLoading && rivalries.length === 0,
    mutate,
  };
}
