// ─────────────────────────────────────────────────────────────────────────────
// Roster mutation flows — the orchestration layer over §6.2.
//
// The contract's atomic actions (add / drop / REPLACE) exist precisely so a flow
// can't half-commit. A swap is ONE `replace` call — never a drop+add composition
// (which strands the roster if the second call fails). These helpers take an
// injectable `submit` so the orchestration (exactly-one-call, action shape, error
// surfacing) is unit-lockable in scripts/contract-conformance.ts without React/supabase.
// ─────────────────────────────────────────────────────────────────────────────

import { buildRosterChangeBody, type RosterChangeBody, type PickType } from './rosterChangeContract';

export interface SubmitResult {
  pickId: string | null;
  batchPending: boolean;
}
export type SubmitFn = (rosterId: string, body: RosterChangeBody) => Promise<SubmitResult>;

export interface FlowResult {
  success: boolean;
  error?: string;
  batchPending?: boolean;
}

const toError = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

/**
 * Atomic swap — ONE §6.2 `replace` call. The backend drops the replaced slot and
 * writes the new pick + ledger in a single transaction; nothing can be left stranded.
 */
export async function runSwap(
  submit: SubmitFn,
  p: { rosterId: string; replacedArtistId: string; artistId: string; pickType: PickType },
): Promise<FlowResult> {
  try {
    const body = buildRosterChangeBody({
      action: 'replace',
      artistId: p.artistId,
      pickType: p.pickType,
      replacedArtistId: p.replacedArtistId,
    });
    const res = await submit(p.rosterId, body);
    return { success: true, batchPending: res.batchPending };
  } catch (e) {
    // A 4xx (e.g. "Roster is full", "replacedArtistId not on roster") surfaces verbatim;
    // the server didn't mutate, so caller re-reads to stay consistent. No partial state.
    return { success: false, error: toError(e, 'Swap failed') };
  }
}

/** Single `add` call. A rejection (e.g. the "Roster is full" 400) surfaces as an error. */
export async function runSign(
  submit: SubmitFn,
  p: { rosterId: string; artistId: string; pickType: PickType },
): Promise<FlowResult> {
  try {
    const body = buildRosterChangeBody({ action: 'add', artistId: p.artistId, pickType: p.pickType });
    const res = await submit(p.rosterId, body);
    return { success: true, batchPending: res.batchPending };
  } catch (e) {
    return { success: false, error: toError(e, 'Failed to sign artist') };
  }
}

/** Single `drop` call. */
export async function runDrop(
  submit: SubmitFn,
  p: { rosterId: string; artistId: string },
): Promise<FlowResult> {
  try {
    await submit(p.rosterId, buildRosterChangeBody({ action: 'drop', artistId: p.artistId }));
    return { success: true };
  } catch (e) {
    return { success: false, error: toError(e, 'Failed to remove artist') };
  }
}
