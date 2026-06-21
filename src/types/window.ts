// Window Scoring System — shared type definitions
// These match the API contract from Track A (backend)

export interface ScoringWindow {
  id: string;
  cycle_id: string;
  window_number: number; // 1–14
  opens_at: string; // ISO UTC
  closes_at: string; // ISO UTC
  status: 'open' | 'closed' | 'settling' | 'pending' | 'error';
  is_friday_window: boolean;
  last_scored_window_id?: string | null; // ID of most recently scored (closed) window
  last_scored_window_number?: number | null;
}

// Per-pick Momentum→Motion breakdown for a single Daily (API contract §4.5).
export interface ArtistDailyScore {
  artist_id: string;
  daily_id: string;
  momentum_score: number;
  momentum_acceleration: number;
  momentum_cultural_gravity: number;
  momentum_longevity: number;
  /** REALIZED A&R Alpha for THIS pick (not the forward-looking artist-card estimate). */
  ar_alpha_at_scoring: number;
  /** momentum_score × ar_alpha_at_scoring. */
  motion_score: number;
  narrative?: { contribution: number; weight: number };
  release_adjusted?: boolean;
  data_sources?: string[];
  computed_at?: string;
  // Deprecated aliases (still emitted by the API during transition):
  window_id?: string;
  /** @deprecated === momentum_score (Surprise removed). */
  composite_score?: number;
}

export interface RosterDailyScore {
  roster_id: string;
  daily_id: string;
  /** Leaderboard currency: Σ momentum × A&R Alpha. */
  motion_total: number;
  /** Competition-agnostic sum of Momentum. */
  momentum_total: number;
  /** Mean A&R Alpha across the roster's picks. */
  ar_alpha_avg: number;
  /** === motion_total (back-compat). */
  total_points: number;
  daily_rank: number | null;
  cycle_rank: number | null;
  artist_scores: ArtistDailyScore[];
  scored_at?: string;
  // Deprecated window aliases (still emitted by the API during transition):
  window_id?: string;
  window_rank?: number | null;
}

export interface WindowLeaderboardEntry {
  rank: number;
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  points: number;
  delta: number; // change from previous window
}

export interface PendingRosterChange {
  id: string;
  roster_id: string;
  drop_artist_id: string;
  drop_artist_name: string;
  add_artist_id: string;
  add_artist_name: string;
  queued_at: string;
  applies_at_window: ScoringWindow;
}

export interface ArtistMomentumPoint {
  window_id: string;
  window_number: number;
  /** Latest Momentum Score for the Daily (Surprise removed; === momentum_score). */
  composite_score: number;
  release_adjusted: boolean;
  computed_at: string;
}

// ── Deprecated type aliases — prefer the Daily names above. ──
/** @deprecated Use ArtistDailyScore. */
export type ArtistWindowScore = ArtistDailyScore;
/** @deprecated Use RosterDailyScore. */
export type RosterWindowScore = RosterDailyScore;
