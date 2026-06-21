// ─────────────────────────────────────────────────────────────────────────────
// Founding-Season fixtures — mirror SCORING_SPEC.md §6 contract shapes EXACTLY.
//
// Every value here is shaped to the frozen contract so that, when live integration
// arrives, these fixtures double as contract-conformance tests: swap the fixture
// call for the live fetch and the consumer must not change. Deterministic (no
// Date.now / Math.random) so renders are stable across reloads and snapshots.
//
// Coverage includes the awkward states the work order calls out explicitly:
//   • batchPending: true   (Week 1 pick capture — saturation/alpha held null)
//   • firstCycle: true     (settlement with null componentDeltas / rankDelta)
//   • status: 'inactive'   (aged-out roster on standings)
// ─────────────────────────────────────────────────────────────────────────────

import type {
  ScoreResponse,
  PickChangeResponse,
  ConfirmResponse,
  SettlementResponse,
  SettlementRow,
  CallRecordResponse,
  DailyResultResponse,
  BeefEvent,
  StandingsEntry,
  TrajectoryPoint,
} from '../types/competition';

// ── Deterministic helpers ────────────────────────────────────────────────────

/** Stable pseudo-random in [0,1) from a string seed (no Math.random). */
function seeded(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
  return ((h >>> 0) % 100000) / 100000;
}
const round1 = (n: number) => Math.round(n * 10) / 10;
const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Sovereign (gold) accent gate for Call Records — reserved for marquee calls.
 * Provisionally ratified (FE-01-R1). One named rule so a founder adjustment is one line.
 */
export const SOVEREIGN_GATE = { maxOwnershipAtPick: 0.04, minMomentumCurrent: 11 } as const;
export const isSovereignCall = (ownershipAtPick: number, momentumCurrent: number): boolean =>
  ownershipAtPick < SOVEREIGN_GATE.maxOwnershipAtPick && momentumCurrent >= SOVEREIGN_GATE.minMomentumCurrent;

/** Fixed reference instant so timestamps are deterministic. Founding Season, mid-cycle. */
const T0 = Date.parse('2026-06-08T17:00:00.000Z');
const DAY = 86_400_000;
const iso = (offsetDays: number) => new Date(T0 + offsetDays * DAY).toISOString();

// ── Artist roster used across fixtures ───────────────────────────────────────

export interface FixtureArtist {
  id: string;
  name: string;
  pickType: 'core' | 'flex';
}

export const FIXTURE_ARTISTS: FixtureArtist[] = [
  { id: 'a1', name: 'Kendrick Lamar', pickType: 'core' },
  { id: 'a2', name: 'Doechii', pickType: 'core' },
  { id: 'a3', name: 'JID', pickType: 'core' },
  { id: 'a4', name: 'GloRilla', pickType: 'flex' },
  { id: 'a5', name: 'Tyler, The Creator', pickType: 'flex' },
];

export const FIXTURE_IMPRINT = 'Cold Pressed Records';
export const FOUNDING_YEAR = 2026;

const artistName = (id: string) => FIXTURE_ARTISTS.find((a) => a.id === id)?.name ?? 'Unknown Artist';

// ── §6.1 — Score endpoints ───────────────────────────────────────────────────

export function scoreFixture(artistId: string, context?: 'competition'): ScoreResponse {
  const momentumScore = round1(2 + seeded(artistId + 'm') * 13); // 0–15 display scale
  // Raw 0–100 components → weighted = weight · (raw/100·15), matching the live shape.
  const raw = {
    acceleration: round1(seeded(artistId + 'a') * 100),
    culturalGravity: round1(seeded(artistId + 'g') * 100),
    longevity: round1(seeded(artistId + 'l') * 100),
  };
  const weighted = (r: number, w: number) => round2(w * (r / 100) * 15);
  const components = {
    acceleration: { raw: raw.acceleration, weighted: weighted(raw.acceleration, 0.4) },
    culturalGravity: { raw: raw.culturalGravity, weighted: weighted(raw.culturalGravity, 0.35) },
    longevity: { raw: raw.longevity, weighted: weighted(raw.longevity, 0.25) },
  };
  const base: ScoreResponse = {
    artistId,
    artistName: artistName(artistId),
    momentumScore,
    momentumComponents: raw,
    components,
    momentumPercentiles: {
      accelerationPct: Math.round(seeded(artistId + 'pa') * 100),
      culturalGravityPct: Math.round(seeded(artistId + 'pg') * 100),
      longevityPct: Math.round(seeded(artistId + 'pl') * 100),
    },
    arAlpha: null,
    motionScore: null,
    scoredAt: iso(0),
    cycleId: '2026-W23',
  };
  if (context !== 'competition') return base;
  const arAlpha = round2(0.7 + seeded(artistId + 'alpha') * 0.8); // §2.1 [0.7, 1.5]
  return { ...base, arAlpha, motionScore: round1(momentumScore * arAlpha) };
}

// ── Draft pool (T3 scatter + T4 conversion cards) ────────────────────────────
// A pool POINT is the scatter's minimal input — momentum (Y) + ownership fraction (X)
// + forward Alpha. Live, the scatter is fed from /api/artists (momentum + ownershipPct);
// the fixture mirrors that shape so the scatter component is source-agnostic.

export interface PoolPoint {
  id: string;
  name: string;
  momentum: number;
  /** Ownership saturation as a FRACTION 0–1. */
  ownership: number;
  arAlpha?: number | null;
}

const POOL_NAMES: Array<[string, string]> = [
  ['p1', 'Kendrick Lamar'], ['p2', 'Doechii'], ['p3', 'JID'], ['p4', 'GloRilla'],
  ['p5', 'Tyler, The Creator'], ['p6', 'Sexyy Red'], ['p7', 'Lil Yachty'], ['p8', 'Cordae'],
  ['p9', 'Latto'], ['p10', 'Vince Staples'], ['p11', 'Denzel Curry'], ['p12', 'Saba'],
  ['p13', 'Rapsody'], ['p14', 'Smino'], ['p15', 'EARTHGANG'], ['p16', 'Mavi'],
  ['p17', 'Redveil'], ['p18', 'Wiki'], ['p19', 'MIKE'], ['p20', 'billy woods'],
  ['p21', 'Navy Blue'], ['p22', 'Maxo'], ['p23', 'Pink Siifu'], ['p24', 'Liv.e'],
];

export function poolFixture(): PoolPoint[] {
  return POOL_NAMES.map(([id, name]) => {
    const s = scoreFixture(id, 'competition');
    return { id, name, momentum: s.momentumScore, ownership: round2(seeded(id + 'own') * 0.6), arAlpha: s.arAlpha };
  });
}

// ── §6.2 — Pick capture ──────────────────────────────────────────────────────

/** Normal (post-batch) capture: saturation + alpha resolved immediately. */
export function pickChangeFixture(artistId: string): PickChangeResponse {
  return {
    pickId: `pick-${artistId}-c3`,
    ownershipSaturationAtPick: round2(seeded(artistId + 'sat')),
    arAlphaCaptured: round2(0.7 + seeded(artistId + 'alpha') * 0.8),
    capturedAt: iso(0),
    batchPending: false,
  };
}

/** Week 1 opening-batch capture: held state — saturation/alpha null until settlement. */
export function pickChangeBatchPendingFixture(artistId: string): PickChangeResponse {
  return {
    pickId: `pick-${artistId}-batch`,
    ownershipSaturationAtPick: null,
    arAlphaCaptured: null,
    capturedAt: iso(0),
    batchPending: true,
  };
}

// ── §6.3 — Roster confirmation ───────────────────────────────────────────────

export function confirmFixture(): ConfirmResponse {
  return { confirmedAt: iso(0), fieldStatus: 'active' };
}

// ── §6.4 — Settlement P&L ledger ─────────────────────────────────────────────

function settlementRow(a: FixtureArtist, firstCycle: boolean): SettlementRow {
  const momentumAtSettlement = round1(2 + seeded(a.id + 'sm') * 13);
  const alphaCaptured = round2(0.7 + seeded(a.id + 'alpha') * 0.8);
  const ownershipAtPick = round2(seeded(a.id + 'oap') * 0.4); // foresight lives at low ownership
  const ownershipCurrent = round2(ownershipAtPick + seeded(a.id + 'oc') * 0.5);
  const fieldMedianAlphaForArtist = round2(0.7 + seeded(a.id + 'fm') * 0.8);
  return {
    artistId: a.id,
    artistName: a.name,
    pickType: a.pickType,
    momentumAtSettlement,
    componentDeltas: firstCycle
      ? null
      : {
          acceleration: round1(seeded(a.id + 'da') * 24 - 12),
          culturalGravity: round1(seeded(a.id + 'dg') * 24 - 12),
          longevity: round1(seeded(a.id + 'dl') * 16 - 8),
        },
    alphaCaptured,
    ownershipAtPick,
    ownershipCurrent,
    motionContribution: round1(momentumAtSettlement * alphaCaptured),
    // firstCycle: no field-median baseline yet → median + delta are null (honesty, never 0).
    fieldMedianAlphaForArtist: firstCycle ? null : fieldMedianAlphaForArtist,
    deltaVsFieldMedian: firstCycle ? null : round2(alphaCaptured - fieldMedianAlphaForArtist),
  };
}

export function settlementFixture(cycleId: string, opts?: { firstCycle?: boolean }): SettlementResponse {
  const firstCycle = opts?.firstCycle ?? false;
  const rows = FIXTURE_ARTISTS.map((a) => settlementRow(a, firstCycle));
  // §3.2 — CycleScore = 0.80·Σcore + 0.20·Σflex motion contribution.
  const coreSum = rows.filter((r) => r.pickType === 'core').reduce((s, r) => s + r.motionContribution, 0);
  const flexSum = rows.filter((r) => r.pickType === 'flex').reduce((s, r) => s + r.motionContribution, 0);
  return {
    cycleId,
    cycleScore: round1(0.8 * coreSum + 0.2 * flexSum),
    // F2: firstCycle returns null rank (no fabricated value), matching live.
    rank: firstCycle ? null : 4,
    rankDelta: firstCycle ? null : 2,
    firstCycle,
    rows,
  };
}

// ── §6.5 — Call Record ───────────────────────────────────────────────────────

/**
 * Build the per-cycle trajectory. Momentum is always present; ownership is null for
 * cycles before `ownershipFromCycle` — modelling §2.4 (past saturation can't be
 * reconstructed). At launch ALL cycles are pre-capture (ownership null everywhere);
 * the post-launch capture enhancement populates ownership from its start cycle on,
 * producing a null-then-values series.
 */
function buildTrajectory(
  artistId: string,
  fromCycle: number,
  toCycle: number,
  oAtPick: number,
  oCurrent: number,
  ownershipFromCycle: number,
): TrajectoryPoint[] {
  const points: TrajectoryPoint[] = [];
  for (let c = fromCycle; c <= toCycle; c++) {
    const t = (c - fromCycle) / Math.max(1, toCycle - fromCycle);
    let ownership: number | null = null;
    if (c >= ownershipFromCycle) {
      // Ramp from oAtPick (at ownershipFromCycle) to oCurrent (at toCycle), with noise.
      const ot = (c - ownershipFromCycle) / Math.max(1, toCycle - ownershipFromCycle);
      ownership = round2(oAtPick + (oCurrent - oAtPick) * ot + seeded(`${artistId}o${c}`) * 0.03);
    }
    points.push({
      cycleId: `2026-W${String(c).padStart(2, '0')}`,
      ownership,
      momentum: round1(6 + t * 5 + seeded(`${artistId}m${c}`) * 2),
    });
  }
  return points;
}

const pctLabel = (n: number) => `${Math.round(n * 100)}%`;

/**
 * @param opts.ownershipFromCycle Cycle from which trajectory ownership is populated;
 *   earlier cycles carry null (pre-capture). Defaults to cycleAtPick (fully populated).
 *   Pass a later cycle for a null-then-values series, or `> nowCycle` for the all-null
 *   launch state. Note: `ownershipAtPick`/`ownershipCurrent` are captured SCALARS and
 *   remain numbers regardless — only the per-cycle trajectory series can be null.
 */
export function callRecordFixture(pickId: string, opts?: { ownershipFromCycle?: number }): CallRecordResponse {
  // Map pickId → artist deterministically; default to the flagship low-ownership call.
  const artist = FIXTURE_ARTISTS.find((a) => pickId.includes(a.id)) ?? FIXTURE_ARTISTS[1];
  const cycleAtPick = 2;
  const nowCycle = 7;
  const ownershipAtPick = round2(0.03 + seeded(artist.id + 'oap') * 0.04);
  const ownershipCurrent = round2(0.38 + seeded(artist.id + 'oc') * 0.08);
  const momentumAtPick = round1(6 + seeded(artist.id + 'mp') * 2);
  const momentumCurrent = round1(11 + seeded(artist.id + 'mc') * 2);
  const alphaCaptured = round2(0.7 + seeded(artist.id + 'alpha') * 0.8);
  const ownershipFromCycle = opts?.ownershipFromCycle ?? cycleAtPick;
  const traj = buildTrajectory(artist.id, cycleAtPick, nowCycle, ownershipAtPick, ownershipCurrent, ownershipFromCycle);
  return {
    artistId: artist.id,
    artistName: artist.name,
    imprintName: FIXTURE_IMPRINT,
    pickedAt: iso(-35),
    cycleAtPick,
    ownershipAtPick,
    alphaCaptured,
    ownershipCurrent,
    momentumAtPick,
    momentumCurrent,
    trajectory: traj,
    // headline + accent are SERVER-composed/computed in production (FE-01-R2). The
    // fixture stands in for the server here; consumers render the field, never re-derive.
    shareCard: {
      headline: `Drafted ${artist.name} · ${pctLabel(ownershipAtPick)} ownership · Cycle ${cycleAtPick} · Now ${pctLabel(ownershipCurrent)}`,
      artistName: artist.name,
      imprintName: FIXTURE_IMPRINT,
      cycleAtPick,
      ownershipAtPick,
      ownershipCurrent,
      momentumAtPick,
      momentumCurrent,
      alphaCaptured,
      accent: isSovereignCall(ownershipAtPick, momentumCurrent) ? 'sovereign' : 'standard',
    },
  };
}

/** Null-then-values trajectory: ownership null for early cycles, populated from cycle 5. */
export function callRecordMixedTrajectoryFixture(pickId: string): CallRecordResponse {
  return callRecordFixture(pickId, { ownershipFromCycle: 5 });
}

/** Launch reality: trajectory ownership null for EVERY cycle (no pre-capture history). */
export function callRecordHistoricalFixture(pickId: string): CallRecordResponse {
  return callRecordFixture(pickId, { ownershipFromCycle: 999 });
}

/**
 * source=redraft pick (§2.4): pick-time state was NOT reconstructed for the replayed
 * field, so momentumAtPick/Current are null (only live captures carry them). Renderers
 * must show "—", never 0. Regression-locks the FE-02-R2 null-momentum class.
 */
export function callRecordRedraftFixture(pickId: string): CallRecordResponse {
  const base = callRecordFixture(pickId, { ownershipFromCycle: 999 });
  return {
    ...base,
    momentumAtPick: null,
    momentumCurrent: null,
    shareCard: { ...base.shareCard, momentumAtPick: null, momentumCurrent: null },
  };
}

/** The label page is the portfolio of Calls — one Call Record per signed artist. */
export function labelCallRecordsFixture(): CallRecordResponse[] {
  return FIXTURE_ARTISTS.map((a) => callRecordFixture(`pick-${a.id}-c2`));
}

// ── §6.6 — Daily result ──────────────────────────────────────────────────────

export function dailyResultFixture(date: string): DailyResultResponse {
  return {
    date,
    winner: {
      imprintName: 'Fourth Rope Records',
      artistName: 'GloRilla',
      dailyMomentum: 11.2,
      alphaCaptured: 1.34,
      ownershipAtPick: 0.06,
      ownershipCurrent: 0.41,
    },
    prize: 500,
  };
}

// ── §4 — Beef events (display only) ──────────────────────────────────────────

export const beefEventsFixture: BeefEvent[] = [
  {
    id: 'beef-1',
    artist_id_a: 'a2',
    artist_id_b: 'a4',
    started_at: iso(-21),
    ended_at: null,
    status: 'active',
    sources: [
      { url: 'https://www.complex.com/music/example', publication: 'Complex', observed_at: iso(-20) },
      { url: 'https://www.xxlmag.com/example', publication: 'XXL', observed_at: iso(-18) },
    ],
    created_at: iso(-21),
    updated_at: iso(-2),
  },
];

/** Resolve the active beef (if any) touching an artist, with the opponent name. */
export function activeBeefForArtist(
  artistId: string,
): { opponentName: string; since: string; sources: BeefEvent['sources'] } | null {
  const beef = beefEventsFixture.find(
    (b) => b.status === 'active' && (b.artist_id_a === artistId || b.artist_id_b === artistId),
  );
  if (!beef) return null;
  const opponentId = beef.artist_id_a === artistId ? beef.artist_id_b : beef.artist_id_a;
  return { opponentName: artistName(opponentId), since: beef.started_at, sources: beef.sources };
}

/** Name-based beef lookup for surfaces keyed by artist name (e.g. the draft pool). */
export function activeBeefForName(
  name: string,
): { opponentName: string; since: string; sources: BeefEvent['sources'] } | null {
  const id = FIXTURE_ARTISTS.find((a) => a.name === name)?.id;
  return id ? activeBeefForArtist(id) : null;
}

// ── Standings + Divisions (T7 / T9) ──────────────────────────────────────────

export const DIVISIONS = ['East', 'South', 'West', 'Midwest'] as const;

const STANDINGS_SEED: Array<Omit<StandingsEntry, 'rank'>> = [
  { userId: 'u-self', imprintName: FIXTURE_IMPRINT, handle: 'cold-pressed', avatarUrl: null, cycleScore: 71.4, rankDelta: 2, status: 'active', foundingYear: FOUNDING_YEAR, division: 'East' },
  { userId: 'bot-1', imprintName: 'Deaf Jam Collective', handle: 'deaf-jam', avatarUrl: null, cycleScore: 82.1, rankDelta: 0, status: 'active', foundingYear: FOUNDING_YEAR, division: 'East' },
  { userId: 'bot-2', imprintName: 'Roc Steady Group', handle: 'roc-steady', avatarUrl: null, cycleScore: 78.9, rankDelta: 1, status: 'active', foundingYear: FOUNDING_YEAR, division: 'South' },
  { userId: 'bot-3', imprintName: 'No Ceiling Ent.', handle: 'no-ceiling', avatarUrl: null, cycleScore: 64.2, rankDelta: -2, status: 'active', foundingYear: FOUNDING_YEAR, division: 'West' },
  { userId: 'bot-4', imprintName: 'Fourth Rope Records', handle: 'fourth-rope', avatarUrl: null, cycleScore: 59.6, rankDelta: 3, status: 'active', foundingYear: FOUNDING_YEAR, division: 'Midwest' },
  { userId: 'bot-5', imprintName: 'Paper Route Music', handle: 'paper-route', avatarUrl: null, cycleScore: 41.0, rankDelta: null, status: 'inactive', foundingYear: FOUNDING_YEAR, division: 'South' },
];

export function standingsFixture(): StandingsEntry[] {
  return [...STANDINGS_SEED]
    .sort((a, b) => b.cycleScore - a.cycleScore)
    .map((e, i) => ({ ...e, rank: i + 1 }));
}

/** Pure display grouping (T9): standings partitioned by division, ranked within. */
export function divisionStandingsFixture(): Record<string, StandingsEntry[]> {
  const grouped: Record<string, StandingsEntry[]> = {};
  for (const div of DIVISIONS) {
    grouped[div] = standingsFixture()
      .filter((e) => e.division === div)
      .map((e, i) => ({ ...e, rank: i + 1 }));
  }
  return grouped;
}
