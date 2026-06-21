import useSWR from 'swr';
import { fetchApi } from '../lib/api';

export interface MultiSourcePoint {
  date: string;
  value: number | null;
}

export interface MultiSourceEntry {
  source: 'spotify' | 'instagram' | 'tiktok' | 'youtube' | 'shazam';
  displayName: string;
  status: 'live' | 'tracking';
  trackingNote?: string;
  coverage: {
    from: string;
    to: string;
    points: number;
    primaryPoints: number;
  };
  series: {
    monthly_listeners?: MultiSourcePoint[];
    followers?: MultiSourcePoint[];
    popularity?: { diagnostic: true; points: MultiSourcePoint[] };
    likes?: MultiSourcePoint[];
    views?: MultiSourcePoint[];
    video_views?: MultiSourcePoint[];
    subscribers?: MultiSourcePoint[];
    discoveries?: MultiSourcePoint[];
  };
}

export interface MultiSourceData {
  artistId: string;
  window: string;
  from: string;
  to: string;
  sources: MultiSourceEntry[];
  scores: {
    available: boolean;
    momentum?: number | null;
    components?: {
      acceleration: number | null;
      cultural_gravity: number | null;
      longevity: number | null;
    };
    window_id?: string | null;
    scored_at?: string | null;
  };
  lastfm: {
    available: boolean;
    listeners?: number | null;
    playcount?: number | null;
    listeners_delta?: number | null;
    playcount_delta?: number | null;
    week_start?: string | null;
  };
}

export function useMultiSource(artistId: string | null, window: '30d' | '90d' | '365d' = '365d') {
  const { data, error, isLoading } = useSWR<MultiSourceData>(
    artistId ? `/api/artists/${artistId}/multi-source?window=${window}` : null,
    fetchApi,
  );
  return { data, error, isLoading };
}
