// ─────────────────────────────────────────────────────────────────────────────
// Competition contracts — now aligned to the LIVE platform (SCORING_SPEC v1.1).
//
// FE-02 integration verified these against production (scripts/live-conformance.mjs).
// Per the FE-02-R1 rulings: §6.1 carries the flat triple under `momentumComponents`
// and the detailed {raw,weighted} per component under `components` (F1); §6.4 `rank`
// is `number | null` in the firstCycle/empty state (F2). The §6.5 `shareCard` shape
// was ratified as the contract (FE-01-R2). Fixtures mirror these shapes and serve as
// the contract-conformance corpus — tests, not data.
// ─────────────────────────────────────────────────────────────────────────────

/** Shared three-component Momentum breakdown (raw 0–100 / display sub-scores). */
export interface MomentumComponentTriple {
  acceleration: number;
  culturalGravity: number;
  longevity: number;
}

// ── §6.1 — Score endpoints (LIVE shape, canonical per SCORING_SPEC v1.1 / FE-02-R1 F1)
// GET /artists/:id/score                       → arAlpha/motionScore null
// GET /artists/:id/score?context=competition   → arAlpha/motionScore populated
//
// F1 ruling: live ships the richer shape — the flat triple under `momentumComponents`
// and the detailed {raw,weighted} per component under `components`. Types match live;
// the spec amends to live (renaming a live field serving real users is churn).

/** Raw + pre-weighted contribution for one Momentum component. */
export interface ComponentBreakdown {
  /** Raw score (acceleration/culturalGravity 0–15-ish; longevity 0–100). */
  raw: number;
  /** Pre-computed weighted pts (raw × formula weight). */
  weighted: number;
}
export interface ScoringComponents {
  acceleration: ComponentBreakdown;
  culturalGravity: ComponentBreakdown;
  longevity: ComponentBreakdown;
}
export interface MomentumPercentiles {
  accelerationPct: number;
  culturalGravityPct: number;
  longevityPct: number;
}

export interface ScoreResponse {
  artistId?: string;
  artistName?: string | null;
  momentumScore: number;
  /** Flat raw triple. */
  momentumComponents: MomentumComponentTriple;
  /** Detailed per-component raw + weighted (live canonical). */
  components: ScoringComponents;
  momentumPercentiles?: MomentumPercentiles | null;
  /** null in artist-facing context; populated only with ?context=competition. */
  arAlpha: number | null;
  /** Momentum × A&R Alpha; null in artist-facing context. */
  motionScore: number | null;
  scoredAt?: string;
  cycleId?: string | null;
}

// ── §6.2 — Pick capture ──────────────────────────────────────────────────────
// POST /api/rosters/:rosterId/changes
//   body: { artistId, pickType, action, replacedArtistId? }
//   → { pickId, ownershipSaturationAtPick, arAlphaCaptured, capturedAt, batchPending }

export type PickType = 'core' | 'flex';
export type PickAction = 'add' | 'drop' | 'replace';

export interface PickChangeRequest {
  artistId: string;
  pickType: PickType;
  action: PickAction;
  replacedArtistId?: string;
}

export interface PickChangeResponse {
  pickId: string;
  /** null until the Week 1 batch settles (batchPending=true). */
  ownershipSaturationAtPick: number | null;
  /** null until the Week 1 batch settles (batchPending=true). */
  arAlphaCaptured: number | null;
  capturedAt: string;
  /** true during the Week 1 window — saturation/alpha held until batch settles. */
  batchPending: boolean;
}

// ── §6.3 — Roster confirmation (new) ─────────────────────────────────────────
// POST /api/rosters/:rosterId/confirm → { confirmedAt, fieldStatus: 'active' }

export interface ConfirmResponse {
  confirmedAt: string;
  fieldStatus: 'active';
}

// ── §6.4 — Settlement P&L ledger (new) ───────────────────────────────────────
// GET /api/rosters/:rosterId/settlement/:cycleId

export interface SettlementRow {
  artistId: string;
  artistName: string;
  pickType: PickType;
  momentumAtSettlement: number;
  /**
   * Per-component movement vs. the stored prior baseline.
   * null on the first Cycle (no prior to diff against) — render honestly,
   * never as fabricated zeros. See `firstCycle`.
   */
  componentDeltas: MomentumComponentTriple | null;
  alphaCaptured: number;
  ownershipAtPick: number;
  ownershipCurrent: number;
  motionContribution: number;
  /** null on the first Cycle (no field-median baseline yet — firstCycle honesty). */
  fieldMedianAlphaForArtist: number | null;
  /** Captured A&R Alpha minus field-median holder's — the "did I time it better" column.
   *  null on the first Cycle (firstCycle honesty; never a fabricated 0). */
  deltaVsFieldMedian: number | null;
}

export interface SettlementResponse {
  cycleId: string;
  cycleScore: number;
  /** null in the firstCycle/empty state (F2: live returns null, never a fabricated rank). */
  rank: number | null;
  /** null on the first Cycle (no prior rank to diff). */
  rankDelta: number | null;
  /**
   * True for the first settled Cycle: no stored prior baseline exists, so
   * componentDeltas and rankDelta come back null. Render "first Cycle — no
   * prior baseline", never zeros. (§6.4 returns nulls; T2 names this flag.)
   */
  firstCycle: boolean;
  rows: SettlementRow[];
}

// ── §6.5 — Call Record (new) ─────────────────────────────────────────────────
// GET /api/picks/:pickId/call

export interface TrajectoryPoint {
  cycleId: string;
  /**
   * Ownership saturation for this cycle, as a FRACTION (0–1), or null.
   * Permanently null for pre-capture/historical cycles: §2.4 forbids reconstructing
   * past saturation, so ownership cannot be back-filled. Renderers MUST tolerate null
   * (momentum line renders alone; no broken line, NaN, or gap artifact). Forward-going
   * per-cycle ownership capture (post-launch enhancement) populates this from that date
   * on — series may legitimately be null-then-values.
   */
  ownership: number | null;
  momentum: number;
}

/**
 * §6.5 shareCard — render-ready payload, SERVER-composed (contract closed FE-01-R2).
 * - `headline` is composed server-side: render verbatim, never recompose client-side.
 * - `accent` is computed server-side (the sovereign/gold rule lives in backend config):
 *   consume this field, never re-derive it on the client.
 * - ownership fields are FRACTIONS (0–1); percent formatting lives only inside the
 *   server's `headline` string.
 */
export interface ShareCardPayload {
  /** "Drafted [artist] · 3% ownership · Cycle 2 · Now 41%" — server-composed, render verbatim. */
  headline: string;
  artistName: string;
  imprintName: string;
  cycleAtPick: number;
  ownershipAtPick: number;
  ownershipCurrent: number;
  /** null on source=redraft picks (§2.4 — pick-time state not reconstructed for the replayed field). */
  momentumAtPick: number | null;
  momentumCurrent: number | null;
  alphaCaptured: number;
  /** Accent treatment hint — 'standard' or 'sovereign' (gold) for marquee calls. */
  accent: 'standard' | 'sovereign';
}

export interface CallRecordResponse {
  artistId: string;
  artistName: string;
  imprintName: string;
  pickedAt: string;
  cycleAtPick: number;
  ownershipAtPick: number;
  alphaCaptured: number;
  ownershipCurrent: number;
  /** null on source=redraft picks (§2.4); only live captures carry pick-time momentum. */
  momentumAtPick: number | null;
  momentumCurrent: number | null;
  trajectory: TrajectoryPoint[];
  shareCard: ShareCardPayload;
}

// ── §6.6 — Daily result (new) ────────────────────────────────────────────────
// GET /api/daily/:date/result

export interface DailyResultResponse {
  date: string;
  winner: {
    imprintName: string;
    artistName: string;
    dailyMomentum: number;
    alphaCaptured: number;
    ownershipAtPick: number;
    ownershipCurrent: number;
  };
  prize: number;
}

// ── §4 — Beef event object (DISPLAY LAYER ONLY — zero pathway to any score) ───
// Raw shape per §4. Names are resolved client-side for the artist-card tag (T8).

export interface BeefSource {
  url: string;
  publication: string;
  observed_at: string;
}

export interface BeefEvent {
  id: string;
  artist_id_a: string;
  artist_id_b: string;
  started_at: string;
  ended_at: string | null;
  status: 'active' | 'resolved';
  sources: BeefSource[];
  created_at: string;
  updated_at: string;
}

// ── Standings + Divisions (T7/T9) ────────────────────────────────────────────
// No new §6 endpoint. Divisions are a pure display grouping over standings data;
// the Founding Season mark is a permanent per-imprint attribute. Both derive from
// the standings rows the leaderboard already serves — no new scoring concept.

export interface StandingsEntry {
  rank: number;
  userId: string;
  imprintName: string;
  handle: string;
  avatarUrl: string | null;
  cycleScore: number;
  rankDelta: number | null;
  /** Aging rule (§3.3): rosters exit the field after 3 unconfirmed Cycles. */
  status: 'active' | 'inactive';
  /** Founding imprints carry an unremovable establishment year (T7). */
  foundingYear: number | null;
  /** Regional division label for the T9 grouping (e.g. "East"). */
  division: string;
}
