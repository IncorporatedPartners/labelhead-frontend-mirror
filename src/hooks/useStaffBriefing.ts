import { useState, useEffect } from 'react';
import { useAuthenticatedFetch } from './useAuthenticatedFetch';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

// ─────────────────────────────────────────────────────────────
// Type Definitions
// ─────────────────────────────────────────────────────────────

export interface TopMover {
  id: string;
  name: string;
  genre: string;
  tier: string;
  listenerDelta: number;
  totalListeners: number;
  ownershipRate: string;
  onTour: boolean;
  upcomingShows: number;
  trackers: number;
  geniusFootprint: number;
  signalScore: number;
}

export interface JordanDisagreement {
  artistName: string;
  jordanStance: string;
  marcusStance: string;
  jordanNote: string;
  marcusNote: string;
}

export interface JordanBriefing {
  weekStart: string;
  generatedAt: string;
  primarySignal: TopMover | null;
  topMovers: TopMover[];
  briefingText: string;
  disagreement: JordanDisagreement | null;
  totalLabelsTracked: number;
  fromCache?: boolean;
  error?: string;
}

export interface RosterArtist {
  id: string;
  name: string;
  ownershipRate: string;
  surpriseMultiplier: string;
  contribution: number;
  listenerDelta: number;
  youtubeSubscribers: number;
  youtubeVideos: number;
  onTour: boolean;
  flag: 'CROWDED' | 'WATCH' | null;
}

export interface MarcusBriefing {
  weekStart: string;
  generatedAt: string;
  performance: {
    weeklyScore: number;
    rank: number | null;
    totalLabels: number;
    outperformPct: string | null;
    seasonTotal: number;
    seasonRank: number | null;
  };
  rosterAnalysis: {
    artists: RosterArtist[];
    avgSurpriseMultiplier: string | null;
    crowdedPicks: RosterArtist[];
  };
  narrativeBrief: string[];
  flags: Array<{
    type: string;
    artistName: string;
    ownershipRate: string;
    message: string;
  }>;
}

export interface OwnershipEntry {
  artistId: string;
  name: string;
  tier: string;
  ownershipCount: number;
  ownershipRate: string;
  listenerDelta: number;
  onTour: boolean;
  upcomingShows: number;
}

export interface MarketIntelBriefing {
  weekStart: string;
  generatedAt: string;
  fieldOverview: { totalLabels: number };
  ownershipLeaderboard: OwnershipEntry[];
  velocityAlerts: OwnershipEntry[];
  touringUnderown: OwnershipEntry[];
  rivalOpportunities: OwnershipEntry[];
  crowdedWarnings: OwnershipEntry[];
  message?: string;
}

export interface TrendArtist {
  id: string;
  name: string;
  genre: string;
  tier: string;
  currentDelta: number;
  youtubeSubscribers: number;
  upcomingShows: number;
  signals: string[];
  convictionScore?: number;
  acceleration?: number;
  deceleration?: number;
  priorDelta?: number;
}

export interface TrendForecasterBriefing {
  weekStart: string;
  generatedAt: string;
  weeksOfData: number;
  sustainedMomentum: TrendArtist[];
  accelerating: TrendArtist[];
  decelerating: TrendArtist[];
  reversing: TrendArtist[];
  note: string;
  fromCache?: boolean;
  message?: string;
}

export interface PressArticle {
  title: string;
  url: string;
  publication: string;
  publishedAt: string;
  summary: string;
  rosterRelevant: boolean;
}

export interface EnrichmentTrack {
  name: string;
  spotify_id?: string | null;
  rank?: number | null;
}

export interface SpotifyEnrichment {
  worldRank: number | null;
  followers: number | null;
  genres: string[];
  biography: string | null;
  imageUrl: string | null;
  topTracks: EnrichmentTrack[];
  relatedArtists: unknown[];
  externalLinks: unknown[];
  asOf: string | null;
  scrapedAt: string | null;
  confidence: number | null;
}

export interface ArtistContext {
  name: string;
  momentum: number | null;
  bio: string | null;
  thumbnail: string | null;
  touring: {
    upcomingShows: number;
    trackers: number;
  };
  youtube: {
    subscribers: number;
  };
  /** Spotify enrichment from automation-lab scraper. null when no row exists for this artist. */
  spotifyEnrichment: SpotifyEnrichment | null;
  streaming: {
    spotifyMonthlyListeners: number | null;
    lastfmListeners: number | null;
    lastfmListenersDelta: number | null;
  };
}

// ─────────────────────────────────────────────────────────────
// Hooks
// ─────────────────────────────────────────────────────────────

export function useJordanBriefing() {
  const { authenticatedFetch } = useAuthenticatedFetch();
  const [data, setData] = useState<JordanBriefing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Jordan's backend endpoint is currently public, but all briefing hooks
        // go through the same auth-aware fetch path so protected/public behavior stays consistent.
        const response = await authenticatedFetch(`${API_BASE_URL}/api/briefing/jordan`);

        if (!response.ok) {
          throw new Error('Failed to fetch briefing');
        }

        const briefingData = await response.json();
        setData(briefingData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch briefing');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [authenticatedFetch]);

  return { data, isLoading, error };
}

export function useMarcusBriefing() {
  const { authenticatedFetch } = useAuthenticatedFetch();
  const [data, setData] = useState<MarcusBriefing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await authenticatedFetch(`${API_BASE_URL}/api/briefing/marcus`);

        if (!response.ok) {
          throw new Error('Authentication required');
        }

        const briefingData = await response.json();
        setData(briefingData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch briefing');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [authenticatedFetch]);

  return { data, isLoading, error };
}

export function useMarketIntelBriefing(isSubscribed: boolean) {
  const { authenticatedFetch } = useAuthenticatedFetch();
  const [data, setData] = useState<MarketIntelBriefing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSubscribed) {
      setIsLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        const response = await authenticatedFetch(`${API_BASE_URL}/api/briefing/market-intel`);

        if (!response.ok) {
          throw new Error('Subscription required');
        }

        const briefingData = await response.json();
        setData(briefingData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch briefing');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [isSubscribed, authenticatedFetch]);

  return { data, isLoading, error };
}

export function useTrendForecasterBriefing(isSubscribed: boolean) {
  const { authenticatedFetch } = useAuthenticatedFetch();
  const [data, setData] = useState<TrendForecasterBriefing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSubscribed) {
      setIsLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        const response = await authenticatedFetch(`${API_BASE_URL}/api/briefing/trend-forecaster`);

        if (!response.ok) {
          throw new Error('Subscription required');
        }

        const briefingData = await response.json();
        setData(briefingData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch briefing');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [isSubscribed, authenticatedFetch]);

  return { data, isLoading, error };
}

export function usePressRoomBriefing(isSubscribed: boolean) {
  const { authenticatedFetch } = useAuthenticatedFetch();
  const [articles, setArticles] = useState<PressArticle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSubscribed) {
      setIsLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        const response = await authenticatedFetch(`${API_BASE_URL}/api/briefing/press-room`);

        if (!response.ok) {
          throw new Error('Subscription required');
        }

        const data = await response.json();
        setArticles(data.articles || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch articles');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [isSubscribed, authenticatedFetch]);

  return { articles, isLoading, error };
}

export function useArtistContext(artistId: string | null) {
  const [data, setData] = useState<ArtistContext | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!artistId) {
      setData(null);
      return;
    }

    setIsLoading(true);
    fetch(`${API_BASE_URL}/api/artists/${artistId}/context`)
      .then((r) => {
        if (!r.ok) throw new Error('Artist not found');
        return r.json();
      })
      .then((d) => {
        setData(d);
        setIsLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setIsLoading(false);
      });
  }, [artistId]);

  return { data, isLoading, error };
}
