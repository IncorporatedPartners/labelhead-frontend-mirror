// SWR hook for BE-12 Endpoint A: GET /api/artists/:id/metric-history
// Returns historical series for monthly_listeners, followers, and popularity (diagnostic).
// coverage.status drives render state: ok/thin → sparklines; unverified → honest empty.

import useSWR from 'swr';
import { fetchPublicApi } from '../lib/api';

export interface MetricPoint {
  date: string;
  value: number;
}

export interface ArtistMetricHistoryResponse {
  coverage: {
    status: 'ok' | 'thin' | 'unverified';
  };
  series: {
    monthly_listeners: { points: MetricPoint[] };
    followers: { points: MetricPoint[] };
    popularity: { diagnostic: true; points: MetricPoint[] };
  };
}

export function useArtistMetricHistory(artistId: string | null | undefined) {
  return useSWR<ArtistMetricHistoryResponse>(
    artistId ? `/api/artists/${artistId}/metric-history` : null,
    (url: string) => fetchPublicApi<ArtistMetricHistoryResponse>(url),
    { refreshInterval: 300_000 },
  );
}
