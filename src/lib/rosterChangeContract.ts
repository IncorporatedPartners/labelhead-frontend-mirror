// ─────────────────────────────────────────────────────────────────────────────
// §6.2 roster-change request contract — PURE, no I/O, no supabase, no env.
//
// This module builds (and validates) the exact camelCase request body the SPA sends
// to POST /api/rosters/:rosterId/changes. `submitRosterChange` (src/lib/api.ts)
// JSON.stringifies this object VERBATIM, so the body produced here IS the runtime
// request body. Kept dependency-free so the write-contract conformance test
// (scripts/contract-conformance.ts) can import and assert it under plain `tsx`.
//
// Authority: labelhead-api src/rosters/changeHandler.js (the canonical contract) +
// src/rosters/format.js (Founding = slots 1–3 core, 4–5 flex).
// ─────────────────────────────────────────────────────────────────────────────

export type RosterChangeAction = 'add' | 'drop' | 'replace';
export type PickType = 'core' | 'flex';

export interface RosterChangeIntent {
  action: RosterChangeAction;
  artistId: string;
  /** Required for add/replace; ignored for drop. */
  pickType?: PickType;
  /** Required for replace. */
  replacedArtistId?: string | null;
}

/** The exact §6.2 camelCase body. Optional keys are OMITTED (not null) when N/A. */
export interface RosterChangeBody {
  artistId: string;
  action: RosterChangeAction;
  pickType?: PickType;
  replacedArtistId?: string;
}

/**
 * Build the §6.2 request body from UI intent, validating client-side with the SAME
 * rules the server enforces (so the user gets a fast, matching error and the body is
 * always contract-true). Throws on invalid intent. Emits ONLY camelCase keys.
 */
export function buildRosterChangeBody(intent: RosterChangeIntent): RosterChangeBody {
  const { action, artistId } = intent;
  if (!artistId) throw new Error('artistId is required');
  if (action !== 'add' && action !== 'drop' && action !== 'replace') {
    throw new Error("action must be 'add', 'drop', or 'replace'");
  }

  // drop: artistId + action only — no pickType, no replacedArtistId.
  if (action === 'drop') return { artistId, action };

  // add / replace require a valid pickType.
  if (intent.pickType !== 'core' && intent.pickType !== 'flex') {
    throw new Error("pickType must be 'core' or 'flex' for add/replace");
  }
  const body: RosterChangeBody = { artistId, action, pickType: intent.pickType };

  if (action === 'replace') {
    if (!intent.replacedArtistId) throw new Error('replacedArtistId is required for action=replace');
    body.replacedArtistId = intent.replacedArtistId;
  }
  return body;
}

/** Founding format slot→type map (slots 1..CORE are core; the rest flex). */
export const FOUNDING_CORE_SLOTS = 3;
export const FOUNDING_TOTAL_SLOTS = 5;

/**
 * The pickType an `add` should target, derived from the current flat slot occupancy
 * (1..3 core, 4..5 flex) — matching the backend's lowestFreeSlotIndex resolution.
 * Fills core first, then flex. Returns null when the roster is full.
 */
export function derivePickType(
  slotArtistIds: Array<string | null | undefined>,
  coreSlots: number = FOUNDING_CORE_SLOTS,
  totalSlots: number = FOUNDING_TOTAL_SLOTS,
): PickType | null {
  const core = slotArtistIds.slice(0, coreSlots);
  const flex = slotArtistIds.slice(coreSlots, totalSlots);
  if (core.some((s) => !s)) return 'core';
  if (flex.some((s) => !s)) return 'flex';
  return null;
}
