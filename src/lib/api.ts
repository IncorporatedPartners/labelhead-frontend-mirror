import { supabase } from './supabase';
import type { RosterChangeBody } from './rosterChangeContract';

// Backend API client
export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export interface ApiError {
  error: string;
}

async function getAccessToken(): Promise<string | null> {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error) {
    console.error('[api] Failed to read Supabase session:', error);
    return null;
  }

  return session?.access_token ?? null;
}

function buildHeaders(options: RequestInit, accessToken: string | null): Headers {
  const headers = new Headers(options.headers);

  if (options.body && !headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  return headers;
}

async function performApiFetch(
  endpoint: string,
  options: RequestInit = {},
  accessToken: string | null = null,
): Promise<Response> {
  return fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    cache: options.cache ?? 'no-store',
    headers: buildHeaders(options, accessToken),
  });
}

export async function fetchApiResponse(
  endpoint: string,
  options: RequestInit = {},
): Promise<Response> {
  let accessToken = await getAccessToken();
  let res = await performApiFetch(endpoint, options, accessToken);

  if (res.status === 401 && accessToken) {
    const {
      data: { session },
      error,
    } = await supabase.auth.refreshSession();

    if (error) {
      console.error('[api] Failed to refresh Supabase session:', error);
      return res;
    }

    accessToken = session?.access_token ?? null;
    res = await performApiFetch(endpoint, options, accessToken);
  }

  return res;
}

export async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const res = await fetchApiResponse(endpoint, options);

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${res.status}`);
  }

  return res.json();
}

/**
 * Fetch a public (unauthenticated) API endpoint WITHOUT calling supabase.auth.getSession().
 *
 * Background: supabase.auth.getSession() acquires a Web Lock ("sb-*-auth-token") which is
 * held by AuthContext during startup token refresh (~3-5s). Any call to fetchApiResponse()
 * blocks on that lock. Public endpoints like /api/artists don't need auth headers — using
 * this variant lets them fire immediately on page mount instead of waiting for auth to settle.
 */
export async function fetchPublicApi<T>(endpoint: string): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    cache: 'no-store',
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `HTTP ${res.status}`);
  }

  return res.json();
}

// ─────────────────────────────────────────────────────────────
// Leaderboard
// ─────────────────────────────────────────────────────────────

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  totalPoints: number;
  seasonTotal: number;
  weekId: string;
  /** BE-03 (consume-when-present): aging status; absence = active. */
  status?: 'active' | 'inactive';
  /** BE-03 (consume-when-present): founding season year; absence defaults to 2026. */
  foundingSeason?: number;
  /** Optional rank movement; absent on the current live leaderboard. */
  rankDelta?: number | null;
}

export interface LeaderboardResponse {
  leaderboard: LeaderboardEntry[];
}

export const fetchLeaderboard = () =>
  fetchApi<LeaderboardResponse>('/api/leaderboard');

// ─────────────────────────────────────────────────────────────
// Artist Metrics
// ─────────────────────────────────────────────────────────────

/** Three-component Momentum breakdown (external data only, no ownership saturation). */
export interface MomentumComponents {
  acceleration: number;
  culturalGravity: number;
  longevity: number;
}

/** Raw + weighted pair for a single Momentum component (from v3 score endpoint). */
export interface ComponentBreakdown {
  /** Raw score before weighting (acceleration/culturalGravity: 0–15; longevity: 0–100). */
  raw: number;
  /** Pre-computed weighted contribution in pts (raw × formula_weight). */
  weighted: number;
}

/**
 * Full per-component scoring breakdown returned by GET /api/artists/:id/score (v3 6d2049c).
 * Do NOT derive these on the frontend — use the pre-computed values directly.
 */
export interface ScoringComponents {
  acceleration: ComponentBreakdown;
  culturalGravity: ComponentBreakdown;
  /** longevity.raw is on the 0–100 scale (not 0–15). */
  longevity: ComponentBreakdown;
  /** Direct Beef bonus pts (commit 61c41cf). Row only renders when > 0. */
  directBeefBonus: number;
}

export interface MomentumPercentiles {
  accelerationPct: number;
  culturalGravityPct: number;
  longevityPct: number;
}

export interface ArtistWithMetrics {
  id: string;
  name: string;
  imageUrl: string | null;
  listeners: number;
  playcount: number;
  listenersDelta: number;
  playcountDelta: number;
  momentum: number;
  /** 0–15 display-scale Momentum Score (three-component). */
  momentumScore?: number | null;
  momentumComponents?: MomentumComponents | null;
  scoreSource?: string | null;
  ownership?: number;
}

export interface ArtistsWithMetricsResponse {
  weekStart: string;
  artists: ArtistWithMetrics[];
}

export const fetchArtistsWithMetrics = () =>
  fetchPublicApi<ArtistsWithMetricsResponse>('/api/artists-with-metrics');

// ─────────────────────────────────────────────────────────────
// All Artists (single source of truth for Artists page)
// ─────────────────────────────────────────────────────────────

export interface ApiArtist {
  id: string;
  slug: string;
  name: string;
  image: string;
  genre: string;
  genres: string[];
  region: string;
  monthlyListeners: number;
  ownershipPct: number;
  momentum: number;
  /** 0–15 display-scale Momentum Score (three-component). */
  momentumScore?: number | null;
  momentumComponents?: MomentumComponents | null;
  scoreSource?: string | null;
  acceleration: number;
  culturalGravity: number;
  longevity: number;
  signable: boolean;
  portalAvailable: boolean;
  rivalryActive: boolean;
  sparklineData: number[];
  statusTags: string[];
  aliases?: string[];
  daysSinceRelease?: number | null;
  inReleaseWindow?: boolean;
}

export interface AllArtistsResponse {
  artists: ApiArtist[];
  weekStart: string;
  weekId: string;
}

export const fetchAllArtists = () =>
  fetchPublicApi<AllArtistsResponse>('/api/artists');

// ─────────────────────────────────────────────────────────────
// Canonical artist score — GET /api/artists/:id/score
// "Momentum measures the artist. Motion measures the label."
// ─────────────────────────────────────────────────────────────

/**
 * Basis flag for the forward-looking A&R Alpha returned in competition context.
 * - current_saturation_estimate: A&R Alpha a pick made right now would earn.
 * - neutral_no_data: saturation couldn't be computed → arAlpha falls back to 1.0.
 */
export type ArAlphaBasis = 'current_saturation_estimate' | 'neutral_no_data';

export interface ArtistScoreResponse {
  artistId: string;
  artistName: string | null;
  /** 0–15 display-scale Momentum Score. */
  momentumScore: number;
  momentumComponents: MomentumComponents;
  /** Detailed per-component breakdown with raw + weighted values (v3 6d2049c). */
  components?: ScoringComponents | null;
  /** Per-component percentile ranks (hold display for follow-up). */
  momentumPercentiles?: MomentumPercentiles | null;
  /**
   * Competition context only. In competition context this is a FORWARD-LOOKING
   * estimate (what a pick made now would earn), NOT the realized A&R Alpha of an
   * existing pick. Always null in artist-facing context.
   */
  arAlpha: number | null;
  arAlphaBasis?: ArAlphaBasis;
  /** Momentum × A&R Alpha. Always null in artist-facing context. */
  motionScore: number | null;
  scoredAt: string;
  cycleId: string | null;
}

/**
 * Fetch the canonical three-layer score for an artist.
 * - Default (artist-facing): arAlpha and motionScore are always null.
 * - context='competition': arAlpha (forward-looking) and motionScore populated.
 */
export const fetchArtistScore = (
  artistId: string,
  context?: 'competition',
) => {
  const query = context === 'competition' ? '?context=competition' : '';
  return fetchPublicApi<ArtistScoreResponse>(`/api/artists/${artistId}/score${query}`);
};

// ─────────────────────────────────────────────────────────────
// Roster resolution + authoritative pick capture (§6.2 / D-CORE writer cutover)
//
// The server OWNS the roster store: POST /changes writes roster_slots + the
// roster_picks ledger together (§2.4). The SPA NEVER writes the rosters table —
// not slots, not the header, not carry-forward. It resolves its single persistent
// roster id, then issues blocking, awaited pick changes and re-reads state.
// ─────────────────────────────────────────────────────────────

export interface CurrentRosterSlot {
  slotIndex: number; // 1..5
  pickType: 'core' | 'flex';
  artistId: string;
  /**
   * The roster_picks ledger row id. CANONICAL (FE-02 orchestrator ruling, §2.4):
   * `pickId === ledgerEntryId` — the pick IS the ledger row. Route the Call Record
   * (GET /api/picks/:pickId/call) from this value; this is documented contract, not
   * an observed accident.
   */
  ledgerEntryId: string;
}

/**
 * GET /api/rosters/current — the authenticated user's single persistent roster.
 * Auth required; idempotent get-or-create — NEVER 404s for an authed user. The SPA
 * does not create rosters. Contract is verbatim from be-01 @ 85bb79f.
 *
 * Errors: 401 unauth; 500 { error: string } on failure. No 404.
 *
 * We resolve rosterId (+ isLocked/weekId) from this; slot CONTENTS are read from the
 * flat-column projection (post-migration-024). `slots` here is an authoritative
 * cross-check if needed, but display relies on the projection.
 */
export interface CurrentRosterResponse {
  rosterId: string;
  /** e.g. "2026-W23"; null only if the header has no week_id. */
  weekId: string | null;
  isLocked: boolean;
  /** [] for a fresh/new-user roster or pre-replay — render an empty roster. */
  slots: CurrentRosterSlot[];
}

export const fetchCurrentRoster = () =>
  fetchApi<CurrentRosterResponse>('/api/rosters/current');

export interface RosterChangeResult {
  pickId: string | null;
  ownershipSaturationAtPick?: number | null;
  arAlphaCaptured?: number | null;
  capturedAt?: string | null;
  /** true during the Week-1 batch window (§2.5): held, settles at batch close. */
  batchPending: boolean;
  /** present on a drop. */
  dropped?: string;
}

/**
 * Authoritative, BLOCKING roster write (§6.2). Sends the camelCase RosterChangeBody
 * VERBATIM (built by rosterChangeContract.buildRosterChangeBody); the server writes
 * roster_slots + the ledger. On a non-2xx it throws Error(server `error`) so the
 * caller can surface the exact validation message. NEVER fire-and-forget.
 */
export async function submitRosterChange(
  rosterId: string,
  body: RosterChangeBody,
): Promise<RosterChangeResult> {
  const res = await fetchApiResponse(`/api/rosters/${encodeURIComponent(rosterId)}/changes`, {
    method: 'POST',
    body: JSON.stringify(body), // §6.2 camelCase, sent unmodified
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((json as ApiError).error || `Roster change failed (HTTP ${res.status})`);
  }
  return json as RosterChangeResult;
}

export type RivalryClassification = 'conflict' | 'competition' | 'narrative';
export type RivalryStatus = 'live' | 'watch' | 'cooling';
export type RivalryConfidence = 'high' | 'medium' | 'low';
export type RivalryMarketStance = 'add' | 'watch' | 'fade';

export interface RivalrySnapshotArtist {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  ownershipPct: number;
  listeners: number;
  listenersDelta: number;
  previousListenersDelta: number;
  narrativeContribution: number;
  narrativeDelta: number;
  signalScore: number;
  position?: 'leader' | 'challenger';
}

export interface RivalryEvidenceItem {
  id: string;
  kind: 'story' | 'signal';
  headline: string;
  summary: string;
  source: string;
  url: string | null;
  publishedAt: string;
  freshnessHours: number;
  typeLabel: string;
  tier: number | null;
}

export interface RivalrySnapshot {
  id: string;
  slug: string;
  classification: RivalryClassification;
  status: RivalryStatus;
  confidence: RivalryConfidence;
  intensityScore: number;
  freshnessHours: number;
  freshnessLabel: string;
  latestSignalAt: string;
  whyNow: string;
  momentumTakeaway: string;
  leader: {
    artistId: string;
    artistName: string;
    reason: string;
  };
  marketCall: {
    stance: RivalryMarketStance;
    label: string;
    focusedArtistId: string | null;
    reason: string;
  };
  support: {
    sharedStories: number;
    narrativeEvents: number;
    directSignals: number;
    corroboratingSources: number;
  };
  artists: RivalrySnapshotArtist[];
  evidence: RivalryEvidenceItem[];
}

export interface RivalryIntelligenceResponse {
  generatedAt: string;
  source: string;
  summary: {
    totalRivalries: number;
    liveCount: number;
    watchCount: number;
    coolingCount: number;
    narrativeWeekId?: string;
    metricsWeekStart?: string;
    methodology: string;
  };
  homeFeaturedIds: string[];
  rivalries: RivalrySnapshot[];
}

export const fetchRivalryIntelligence = () =>
  fetchApi<RivalryIntelligenceResponse>('/api/rivalries/intelligence');

export interface MetricsEntry {
  artistId: string;
  artistName: string;
  imageUrl: string | null;
  weekStart: string;
  listeners: number;
  playcount: number;
  listenersDelta: number | null;
  playcountDelta: number | null;
}

export interface MetricsResponse {
  weekStart: string;
  metrics: MetricsEntry[];
}

export const fetchMetrics = (weekId?: string) => {
  const query = weekId ? `?weekId=${encodeURIComponent(weekId)}` : '';
  return fetchApi<MetricsResponse>(`/api/metrics${query}`);
};

// ─────────────────────────────────────────────────────────────
// User Scores
// ─────────────────────────────────────────────────────────────

export interface UserScoresResponse {
  userId: string;
  weekStart: string | null;
  totalScore: number;
  breakdown: Record<string, number>;
  rank: number | null;
  seasonTotal: number;
}

export const fetchUserScores = (userId: string, weekId?: string) => {
  const query = weekId ? `?weekId=${encodeURIComponent(weekId)}` : '';
  return fetchApi<UserScoresResponse>(`/api/user-scores/${userId}${query}`);
};

// ─────────────────────────────────────────────────────────────
// Prize Claims
// ─────────────────────────────────────────────────────────────

export type PrizeClaimStatus = 'pending_claim' | 'claimed' | 'processing' | 'paid' | 'failed';
export type PrizeCompetitionType = 'window' | 'cycle' | 'season';
export type PrizePaymentMethod = 'venmo' | 'cashapp' | 'zelle' | 'check' | 'wire';

export interface PrizeClaim {
  id: string;
  user_id: string;
  competition_type: PrizeCompetitionType;
  competition_id: string;
  competition_label: string | null;
  prize_amount: number;
  rank_at_close: number;
  score_at_close: number | null;
  status: PrizeClaimStatus;
  payment_method: PrizePaymentMethod | null;
  payment_handle: string | null;
  legal_name: string | null;
  mailing_address: string | null;
  tax_id_last4: string | null;
  claim_reference: string | null;
  won_at: string;
  claimed_at: string | null;
  paid_at: string | null;
}

export interface PrizeClaimSubmission {
  payment_method: PrizePaymentMethod;
  payment_handle: string;
  legal_name: string;
  mailing_address: string;
  tax_id_last4?: string;
}

export const fetchMyPrizeClaims = () =>
  fetchApi<{ claims: PrizeClaim[] }>('/api/prize-claims/my');

export const submitPrizeClaim = (claimId: string, data: PrizeClaimSubmission) =>
  fetchApi<{ claim: PrizeClaim }>(`/api/prize-claims/${claimId}/claim`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
