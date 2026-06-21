// ─────────────────────────────────────────────────────────────────────────────
// Competition API — the SINGLE fixture→live swap point for the §6 surfaces.
//
// Every FE-01 surface reads its §6 data through this module. Today every function
// returns a fixture; at integration (after the founder's maintenance window) flip
// COMPETITION_USE_FIXTURES to false and the bodies fall through to live fetches —
// no consumer changes. The contract-conformance suite (scripts/contract-conformance.ts)
// can then be pointed at these same functions to verify live responses field-for-field.
//
// Path-prefix tolerance (FE-01-R1 #4): §6 is internally inconsistent about the `/api`
// prefix on score endpoints. SCORE_PATH_PREFIX is the ONE place that answer lives —
// set it once when the backend records the real mount path; do not hardcode elsewhere.
// ─────────────────────────────────────────────────────────────────────────────

import { fetchPublicApi, fetchApi, API_BASE_URL } from './api';
import type {
  ScoreResponse,
  PickChangeRequest,
  PickChangeResponse,
  ConfirmResponse,
  SettlementResponse,
  CallRecordResponse,
  DailyResultResponse,
} from '../types/competition';
import {
  scoreFixture,
  pickChangeFixture,
  pickChangeBatchPendingFixture,
  confirmFixture,
  settlementFixture,
  callRecordFixture,
  dailyResultFixture,
} from '../fixtures/competition';

/** FE-02: LIVE. The §6 surface now reads from production. Fixtures remain the
 *  contract-conformance corpus (scripts/contract-conformance.ts) — tests, not data. */
export const COMPETITION_USE_FIXTURES = false;

/**
 * The `/api` prefix on §6 score endpoints (6.1) vs roster endpoints (6.2–6.5).
 * §6 is inconsistent; the backend is recording the real mount path. Set here once.
 * Roster/pick/settlement/call/daily endpoints use '/api' per the spec's own examples.
 */
export const SCORE_PATH_PREFIX = '/api'; // ← update if backend mounts score under '' (bare /artists/:id/score)
const API = '/api';

void API_BASE_URL; // base URL is owned by ./api; referenced for integration-time clarity

// ── §6.1 ─────────────────────────────────────────────────────────────────────
export async function getArtistScore(artistId: string, context?: 'competition'): Promise<ScoreResponse> {
  if (COMPETITION_USE_FIXTURES) return scoreFixture(artistId, context);
  const q = context === 'competition' ? '?context=competition' : '';
  return fetchPublicApi<ScoreResponse>(`${SCORE_PATH_PREFIX}/artists/${artistId}/score${q}`);
}

// ── §6.2 ─────────────────────────────────────────────────────────────────────
export async function postPickChange(
  rosterId: string,
  body: PickChangeRequest,
  opts?: { batchWindow?: boolean },
): Promise<PickChangeResponse> {
  if (COMPETITION_USE_FIXTURES) {
    return opts?.batchWindow ? pickChangeBatchPendingFixture(body.artistId) : pickChangeFixture(body.artistId);
  }
  // Live: send the §6.2 camelCase contract verbatim (be-01 serves it). No snake_case shim.
  return fetchApi<PickChangeResponse>(`${API}/rosters/${rosterId}/changes`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

// ── §6.3 ─────────────────────────────────────────────────────────────────────
export async function postRosterConfirm(rosterId: string): Promise<ConfirmResponse> {
  if (COMPETITION_USE_FIXTURES) return confirmFixture();
  return fetchApi<ConfirmResponse>(`${API}/rosters/${rosterId}/confirm`, { method: 'POST' });
}

// ── §6.4 ─────────────────────────────────────────────────────────────────────
export async function getSettlement(rosterId: string, cycleId: string): Promise<SettlementResponse> {
  if (COMPETITION_USE_FIXTURES) return settlementFixture(cycleId);
  return fetchApi<SettlementResponse>(`${API}/rosters/${rosterId}/settlement/${cycleId}`);
}

// ── §6.5 ─────────────────────────────────────────────────────────────────────
export async function getCallRecord(pickId: string): Promise<CallRecordResponse> {
  if (COMPETITION_USE_FIXTURES) return callRecordFixture(pickId);
  return fetchPublicApi<CallRecordResponse>(`${API}/picks/${pickId}/call`);
}

// ── §6.6 ─────────────────────────────────────────────────────────────────────
export async function getDailyResult(date: string): Promise<DailyResultResponse> {
  if (COMPETITION_USE_FIXTURES) return dailyResultFixture(date);
  return fetchPublicApi<DailyResultResponse>(`${API}/daily/${date}/result`);
}
