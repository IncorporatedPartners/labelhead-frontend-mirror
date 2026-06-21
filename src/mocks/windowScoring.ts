// Mock data layer for the Window Scoring System
// Returns realistic data until Track A backend endpoints are live

import type {
  ScoringWindow,
  ArtistDailyScore,
  RosterDailyScore,
  WindowLeaderboardEntry,
  PendingRosterChange,
  ArtistMomentumPoint,
} from '../types/window';
import type { ArtistScoreResponse } from '../lib/api';

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

const now = Date.now();
const HOUR = 60 * 60 * 1000;

/** Deterministic pseudo-random from a string seed (simple hash) */
function seededRandom(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
  }
  return ((h >>> 0) % 1000) / 1000;
}

/** Generate a composite score in the 1–15 range */
function mockComposite(seed: string): number {
  const r = seededRandom(seed);
  // Weighted toward 2–8 range, occasional highs
  return Math.round((1.0 + r * 12.0) * 10) / 10;
}

/** Mock A&R Alpha in the bounded [0.1, 2.0] range (1.0 = neutral). */
function mockArAlpha(seed: string): number {
  return Math.round((0.4 + seededRandom(seed + 'alpha') * 1.4) * 100) / 100;
}

function makeArtistDailyScore(
  artistId: string,
  dailyId: string,
  dailyNum: number,
): ArtistDailyScore {
  const seed = `${artistId}-${dailyId}`;
  const momentum = mockComposite(seed);
  const accel = Math.round(seededRandom(seed + 'a') * 15 * 10) / 10;
  const culturalGravity = Math.round(seededRandom(seed + 'g') * 15 * 10) / 10;
  const longevity = Math.round(seededRandom(seed + 'l') * 100);
  const arAlpha = mockArAlpha(seed);
  const motion = Math.round(momentum * arAlpha * 10) / 10;
  return {
    artist_id: artistId,
    daily_id: dailyId,
    momentum_score: momentum,
    momentum_acceleration: accel,
    momentum_cultural_gravity: culturalGravity,
    momentum_longevity: longevity,
    ar_alpha_at_scoring: arAlpha,
    motion_score: motion,
    narrative: { contribution: culturalGravity, weight: 0.35 },
    release_adjusted: seededRandom(seed + 'r') > 0.85,
    data_sources: seededRandom(seed + 'd') > 0.5
      ? ['youtube', 'lastfm']
      : ['spotify', 'lastfm'],
    computed_at: new Date(now - (14 - dailyNum) * 12 * HOUR).toISOString(),
    // Deprecated alias for back-compat:
    window_id: dailyId,
    composite_score: momentum,
  };
}

// ─────────────────────────────────────────────────────────────
// Bot labels
// ─────────────────────────────────────────────────────────────

const BOT_LABELS = [
  { userId: 'bot-1', handle: 'deaf-jam', displayName: 'Deaf Jam Collective', avatarUrl: null },
  { userId: 'bot-2', handle: 'roc-steady', displayName: 'Roc Steady Group', avatarUrl: null },
  { userId: 'bot-3', handle: 'no-ceiling', displayName: 'No Ceiling Ent.', avatarUrl: null },
  { userId: 'bot-4', handle: 'fourth-rope', displayName: 'Fourth Rope Records', avatarUrl: null },
  { userId: 'bot-5', handle: 'paper-route', displayName: 'Paper Route Music', avatarUrl: null },
];

// Mock artist IDs matching common roster slots
const MOCK_ARTIST_IDS = ['a1', 'a2', 'a3', 'a4', 'a5'];
const MOCK_ARTIST_NAMES: Record<string, string> = {
  a1: 'Kendrick Lamar',
  a2: 'Tyler, The Creator',
  a3: 'Doechii',
  a4: 'JID',
  a5: 'GloRilla',
};

// ─────────────────────────────────────────────────────────────
// Mock Endpoints
// ─────────────────────────────────────────────────────────────

/** GET /api/windows/current */
export function mockCurrentWindow(): ScoringWindow {
  const dayOfWeek = new Date().getDay();
  return {
    id: 'daily-mock-009',
    cycle_id: 'cycle-mock-001',
    window_number: 9,
    opens_at: new Date(now - 6 * HOUR).toISOString(),
    closes_at: new Date(now + 3 * HOUR + 12 * 60 * 1000).toISOString(),
    status: 'open',
    is_friday_window: dayOfWeek === 5,
  };
}

/** GET /api/rosters/:rosterId/dailies — all Daily scores for this cycle */
export function mockRosterWindows(rosterId: string): RosterDailyScore[] {
  const dailies: RosterDailyScore[] = [];
  for (let w = 1; w <= 9; w++) {
    const dailyId = `daily-mock-${String(w).padStart(3, '0')}`;
    const artistScores = MOCK_ARTIST_IDS.map((aid) =>
      makeArtistDailyScore(aid, dailyId, w),
    );
    const momentumTotal =
      Math.round(artistScores.reduce((sum, s) => sum + s.momentum_score, 0) * 10) / 10;
    const motionTotal =
      Math.round(artistScores.reduce((sum, s) => sum + s.motion_score, 0) * 10) / 10;
    const arAlphaAvg =
      Math.round((artistScores.reduce((sum, s) => sum + s.ar_alpha_at_scoring, 0) / artistScores.length) * 100) / 100;
    const rank = w === 9 ? 18 : Math.floor(seededRandom(`${rosterId}-${w}`) * 20) + 1;
    dailies.push({
      roster_id: rosterId,
      daily_id: dailyId,
      momentum_total: Math.round((momentumTotal / 5) * 10) / 10, // avg per artist
      motion_total: Math.round((motionTotal / 5) * 10) / 10,
      ar_alpha_avg: arAlphaAvg,
      total_points: Math.round((motionTotal / 5) * 10) / 10, // === motion_total
      daily_rank: rank,
      cycle_rank: 12,
      artist_scores: artistScores,
      scored_at: new Date(now - (9 - w) * 12 * HOUR).toISOString(),
      // Deprecated aliases for back-compat:
      window_id: dailyId,
      window_rank: rank,
    });
  }
  return dailies;
}

/** GET /api/windows/:windowId/leaderboard */
export function mockWindowLeaderboard(
  windowId: string,
  currentUserId?: string,
): WindowLeaderboardEntry[] {
  const entries: WindowLeaderboardEntry[] = BOT_LABELS.map((bot, i) => ({
    rank: i + 1,
    userId: bot.userId,
    handle: bot.handle,
    displayName: bot.displayName,
    avatarUrl: bot.avatarUrl,
    points: Math.round((8.5 - i * 1.2 + seededRandom(`${windowId}-${bot.userId}`) * 2) * 10) / 10,
    delta: Math.round((seededRandom(`${windowId}-${bot.userId}-d`) * 4 - 1.5) * 10) / 10,
  }));

  if (currentUserId) {
    entries.push({
      rank: 18,
      userId: currentUserId,
      handle: 'your-label',
      displayName: 'Your Label',
      avatarUrl: null,
      points: 4.2,
      delta: -0.3,
    });
  }

  return entries.sort((a, b) => b.points - a.points).map((e, i) => ({ ...e, rank: i + 1 }));
}

/** GET /api/cycles/:cycleId/leaderboard */
export function mockCycleLeaderboard(
  cycleId: string,
  currentUserId?: string,
): WindowLeaderboardEntry[] {
  const entries: WindowLeaderboardEntry[] = BOT_LABELS.map((bot, i) => ({
    rank: i + 1,
    userId: bot.userId,
    handle: bot.handle,
    displayName: bot.displayName,
    avatarUrl: bot.avatarUrl,
    points: Math.round((52.0 - i * 6.5 + seededRandom(`${cycleId}-${bot.userId}`) * 8) * 10) / 10,
    delta: Math.round((seededRandom(`${cycleId}-${bot.userId}-d`) * 6 - 2) * 10) / 10,
  }));

  if (currentUserId) {
    entries.push({
      rank: 12,
      userId: currentUserId,
      handle: 'your-label',
      displayName: 'Your Label',
      avatarUrl: null,
      points: 39.1,
      delta: 1.4,
    });
  }

  return entries.sort((a, b) => b.points - a.points).map((e, i) => ({ ...e, rank: i + 1 }));
}

/** GET /api/artists/:artistId/momentum — last 5 window scores */
export function mockArtistMomentum(artistId: string): ArtistMomentumPoint[] {
  const points: ArtistMomentumPoint[] = [];
  for (let w = 5; w <= 9; w++) {
    const dailyId = `daily-mock-${String(w).padStart(3, '0')}`;
    const score = makeArtistDailyScore(artistId, dailyId, w);
    points.push({
      window_id: dailyId,
      window_number: w,
      composite_score: score.momentum_score,
      release_adjusted: score.release_adjusted ?? false,
      computed_at: score.computed_at ?? new Date().toISOString(),
    });
  }
  return points;
}

/** GET /api/artists/:id/score — canonical three-layer score */
export function mockArtistScore(
  artistId: string,
  context?: 'competition',
): ArtistScoreResponse {
  const score = makeArtistDailyScore(artistId, 'daily-mock-009', 9);
  const isCompetition = context === 'competition';
  return {
    artistId,
    artistName: MOCK_ARTIST_NAMES[artistId] ?? null,
    momentumScore: score.momentum_score,
    momentumComponents: {
      acceleration: score.momentum_acceleration,
      culturalGravity: score.momentum_cultural_gravity,
      longevity: score.momentum_longevity,
    },
    arAlpha: isCompetition ? score.ar_alpha_at_scoring : null,
    arAlphaBasis: isCompetition ? 'current_saturation_estimate' : undefined,
    motionScore: isCompetition ? score.motion_score : null,
    scoredAt: score.computed_at ?? new Date().toISOString(),
    cycleId: 'cycle-mock-001',
  };
}

/** POST /api/rosters/:rosterId/changes */
export function mockSubmitRosterChange(
  rosterId: string,
  dropArtistId: string,
  addArtistId: string,
): { queued: true; change: PendingRosterChange } {
  const currentWindow = mockCurrentWindow();
  return {
    queued: true,
    change: {
      id: `change-${Date.now()}`,
      roster_id: rosterId,
      drop_artist_id: dropArtistId,
      drop_artist_name: MOCK_ARTIST_NAMES[dropArtistId] || 'Unknown Artist',
      add_artist_id: addArtistId,
      add_artist_name: MOCK_ARTIST_NAMES[addArtistId] || 'New Artist',
      queued_at: new Date().toISOString(),
      applies_at_window: currentWindow,
    },
  };
}

/** GET pending changes (no real endpoint yet — mock returns empty by default) */
export function mockPendingChanges(_rosterId: string): PendingRosterChange[] {
  return [];
}

// ─────────────────────────────────────────────────────────────
// URL-based mock router (used by SWR fetcher fallback)
// ─────────────────────────────────────────────────────────────

export function mockFallback(url: string, currentUserId?: string): unknown {
  if (url === '/api/windows/current') {
    return mockCurrentWindow();
  }
  // Canonical /api/dailies/... and deprecated /api/windows/... both resolve.
  if (url.match(/\/api\/(dailies|windows)\/[^/]+\/leaderboard/)) {
    const dailyId = url.split('/')[3];
    return mockWindowLeaderboard(dailyId, currentUserId);
  }
  if (url.match(/\/api\/cycles\/[^/]+\/leaderboard/)) {
    const cycleId = url.split('/')[3];
    return mockCycleLeaderboard(cycleId, currentUserId);
  }
  if (url.match(/\/api\/rosters\/[^/]+\/(dailies|windows)/)) {
    const rosterId = url.split('/')[3];
    return mockRosterWindows(rosterId);
  }
  if (url.match(/\/api\/artists\/[^/]+\/momentum/)) {
    const artistId = url.split('/')[3];
    return mockArtistMomentum(artistId);
  }
  if (url.match(/\/api\/artists\/[^/]+\/score/)) {
    const artistId = url.split('/')[3];
    const context = url.includes('context=competition') ? 'competition' : undefined;
    return mockArtistScore(artistId, context);
  }
  if (url.match(/\/api\/rosters\/[^/]+\/changes/)) {
    const rosterId = url.split('/')[3];
    return mockPendingChanges(rosterId);
  }
  return null;
}
