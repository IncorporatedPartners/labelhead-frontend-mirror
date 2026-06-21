/**
 * FE-01 contract-conformance suite — asserts every §6 fixture matches the frozen
 * contract shapes FIELD-FOR-FIELD (presence, primitive type, AND no extra/invented
 * fields), plus the null-handling invariants the work order calls out (batchPending,
 * firstCycle). Drift in either direction fails here — in CI, not on integration day.
 *
 * Dependency-free; runs under the repo's existing `tsx`. Exits non-zero on any failure.
 *   npm run test:contracts
 *
 * When live integration lands, point these same assertions at the live responses
 * (via src/lib/competitionApi.ts) and the contract is conformance-tested end to end.
 */

import {
  scoreFixture,
  pickChangeFixture,
  pickChangeBatchPendingFixture,
  confirmFixture,
  settlementFixture,
  callRecordFixture,
  callRecordMixedTrajectoryFixture,
  callRecordHistoricalFixture,
  callRecordRedraftFixture,
  dailyResultFixture,
  beefEventsFixture,
  standingsFixture,
  divisionStandingsFixture,
  DIVISIONS,
} from '../src/fixtures/competition';
import { buildRosterChangeBody, derivePickType } from '../src/lib/rosterChangeContract';
import { runSwap, runSign } from '../src/lib/rosterFlow';

// ── Tiny assertion harness ───────────────────────────────────────────────────
const failures: string[] = [];
const fail = (msg: string) => failures.push(msg);

type Check = (v: unknown) => boolean;
const isNum: Check = (v) => typeof v === 'number' && Number.isFinite(v);
const isStr: Check = (v) => typeof v === 'string' && v.length > 0;
const isBool: Check = (v) => typeof v === 'boolean';
const numOrNull: Check = (v) => v === null || isNum(v);
const oneOf = (...vals: unknown[]): Check => (v) => vals.includes(v);

/** Assert an object's keys EXACTLY equal `spec` keys (no missing, no extra) and each value passes its check. */
function exactShape(label: string, obj: any, spec: Record<string, Check>) {
  if (obj == null || typeof obj !== 'object') {
    fail(`${label}: not an object`);
    return;
  }
  const actual = Object.keys(obj).sort();
  const expected = Object.keys(spec).sort();
  const missing = expected.filter((k) => !actual.includes(k));
  const extra = actual.filter((k) => !expected.includes(k));
  if (missing.length) fail(`${label}: MISSING fields [${missing.join(', ')}]`);
  if (extra.length) fail(`${label}: EXTRA/invented fields [${extra.join(', ')}] (contract drift)`);
  for (const [k, check] of Object.entries(spec)) {
    if (k in obj && !check(obj[k])) fail(`${label}.${k}: wrong type/value (got ${JSON.stringify(obj[k])})`);
  }
}

// ── §6.1 score ───────────────────────────────────────────────────────────────
const tripleSpec = { acceleration: isNum, culturalGravity: isNum, longevity: isNum };
const breakdownSpec = { raw: isNum, weighted: isNum };
const detailedComponents: Check = (v: any) =>
  v && ['acceleration', 'culturalGravity', 'longevity'].every((k) => {
    exactShape(`components.${k}`, v[k], breakdownSpec);
    return true;
  });
const pctSpec: Check = (v: any) => v == null || (exactShape('momentumPercentiles', v, { accelerationPct: isNum, culturalGravityPct: isNum, longevityPct: isNum }), true);

// §6.1 LIVE shape (F1): flat triple under momentumComponents, detailed {raw,weighted}
// under components, plus momentumPercentiles. Verified against live in scripts/live-conformance.mjs.
const scoreCommon = {
  artistId: (v: unknown) => v === undefined || isStr(v),
  artistName: (v: unknown) => v === undefined || v === null || isStr(v),
  momentumScore: isNum,
  momentumComponents: (v: any) => (exactShape('momentumComponents', v, tripleSpec), true),
  components: detailedComponents,
  momentumPercentiles: pctSpec,
  scoredAt: (v: unknown) => v === undefined || isStr(v),
  cycleId: (v: unknown) => v === undefined || v === null || isStr(v),
};

const scorePlain = scoreFixture('a1');
exactShape('§6.1 score(plain)', scorePlain, { ...scoreCommon, arAlpha: (v) => v === null, motionScore: (v) => v === null });

const scoreComp = scoreFixture('a1', 'competition');
exactShape('§6.1 score(competition)', scoreComp, { ...scoreCommon, arAlpha: isNum, motionScore: isNum });

// ── §6.2 pick capture ────────────────────────────────────────────────────────
const pickSpec = {
  pickId: isStr,
  ownershipSaturationAtPick: numOrNull,
  arAlphaCaptured: numOrNull,
  capturedAt: isStr,
  batchPending: isBool,
};
const pick = pickChangeFixture('a1');
exactShape('§6.2 pickChange(normal)', pick, pickSpec);
if (pick.batchPending !== false) fail('§6.2 normal: batchPending must be false');
if (pick.arAlphaCaptured === null) fail('§6.2 normal: arAlphaCaptured must be populated post-batch');

const pickBatch = pickChangeBatchPendingFixture('a1');
exactShape('§6.2 pickChange(batchPending)', pickBatch, pickSpec);
if (pickBatch.batchPending !== true) fail('§6.2 batch: batchPending must be true');
if (pickBatch.ownershipSaturationAtPick !== null || pickBatch.arAlphaCaptured !== null)
  fail('§6.2 batch: saturation/alpha MUST be null until batch settles (no fabricated values)');

// ── §6.3 confirm ─────────────────────────────────────────────────────────────
exactShape('§6.3 confirm', confirmFixture(), { confirmedAt: isStr, fieldStatus: oneOf('active') });

// ── §6.4 settlement ──────────────────────────────────────────────────────────
const rowSpec = {
  artistId: isStr,
  artistName: isStr,
  pickType: oneOf('core', 'flex'),
  momentumAtSettlement: isNum,
  componentDeltas: (v: unknown) => v === null || (exactShape('§6.4 row.componentDeltas', v, tripleSpec), true),
  alphaCaptured: isNum,
  ownershipAtPick: isNum,
  ownershipCurrent: isNum,
  motionContribution: isNum,
  fieldMedianAlphaForArtist: numOrNull, // FE-02-R2: null on firstCycle
  deltaVsFieldMedian: numOrNull, // FE-02-R2: null on firstCycle (firstCycle honesty)
};
const settle = settlementFixture('2026-W07');
exactShape('§6.4 settlement(normal)', settle, {
  cycleId: isStr,
  cycleScore: isNum,
  rank: numOrNull, // F2: null in firstCycle/empty state
  rankDelta: numOrNull,
  firstCycle: isBool,
  rows: (v) => Array.isArray(v),
});
if (settle.firstCycle !== false) fail('§6.4 normal: firstCycle must be false');
if (settle.rankDelta === null) fail('§6.4 normal: rankDelta should be populated when not firstCycle');
settle.rows.forEach((r, i) => {
  exactShape(`§6.4 settlement(normal).rows[${i}]`, r, rowSpec);
  if (r.componentDeltas === null) fail(`§6.4 normal row[${i}]: componentDeltas must be populated when not firstCycle`);
});

const settleFirst = settlementFixture('2026-W01', { firstCycle: true });
if (settleFirst.firstCycle !== true) fail('§6.4 firstCycle: flag must be true');
if (settleFirst.rank !== null) fail('§6.4 firstCycle: rank MUST be null (F2 — no fabricated rank)');
if (settleFirst.rankDelta !== null) fail('§6.4 firstCycle: rankDelta MUST be null (no prior baseline)');
settleFirst.rows.forEach((r, i) => {
  if (r.componentDeltas !== null) fail(`§6.4 firstCycle row[${i}]: componentDeltas MUST be null (no fabricated zeros)`);
  // FE-02-R2: firstCycle has no field-median baseline → median + delta null, never 0.
  if (r.fieldMedianAlphaForArtist !== null) fail(`§6.4 firstCycle row[${i}]: fieldMedianAlphaForArtist MUST be null`);
  if (r.deltaVsFieldMedian !== null) fail(`§6.4 firstCycle row[${i}]: deltaVsFieldMedian MUST be null (firstCycle honesty)`);
});

// ── §6.5 Call Record ─────────────────────────────────────────────────────────
const call = callRecordFixture('pick-a2-c2');
exactShape('§6.5 callRecord', call, {
  artistId: isStr,
  artistName: isStr,
  imprintName: isStr,
  pickedAt: isStr,
  cycleAtPick: isNum,
  ownershipAtPick: isNum,
  alphaCaptured: isNum,
  ownershipCurrent: isNum,
  momentumAtPick: numOrNull, // FE-02-R2: null on source=redraft picks
  momentumCurrent: numOrNull,
  trajectory: (v) => Array.isArray(v) && (v as unknown[]).length > 0,
  shareCard: (v) => (exactShape('§6.5 callRecord.shareCard', v, {
    headline: isStr,
    artistName: isStr,
    imprintName: isStr,
    cycleAtPick: isNum,
    ownershipAtPick: isNum,
    ownershipCurrent: isNum,
    momentumAtPick: numOrNull,
    momentumCurrent: numOrNull,
    alphaCaptured: isNum,
    accent: oneOf('standard', 'sovereign'),
  }), true),
});
// trajectory[].ownership is null-tolerant by contract (§2.4 — pre-capture cycles);
// momentum is always present.
call.trajectory.forEach((p, i) =>
  exactShape(`§6.5 callRecord.trajectory[${i}]`, p, { cycleId: isStr, ownership: numOrNull, momentum: isNum }),
);

// Null-ownership variants must hold the same shape and the null-handling invariants.
const mixed = callRecordMixedTrajectoryFixture('pick-a2-c2');
mixed.trajectory.forEach((p, i) =>
  exactShape(`§6.5 mixed.trajectory[${i}]`, p, { cycleId: isStr, ownership: numOrNull, momentum: isNum }),
);
if (!mixed.trajectory.some((p) => p.ownership === null))
  fail('§6.5 mixed: expected at least one null ownership (pre-capture cycle)');
if (!mixed.trajectory.some((p) => p.ownership !== null))
  fail('§6.5 mixed: expected at least one populated ownership (null-then-values series)');
if (mixed.trajectory.some((p) => !isNum(p.momentum)))
  fail('§6.5 mixed: momentum must be present on every cycle even when ownership is null');

const historical = callRecordHistoricalFixture('pick-a2-c2');
if (!historical.trajectory.every((p) => p.ownership === null))
  fail('§6.5 historical: launch state must have ownership null on EVERY cycle');
if (historical.trajectory.some((p) => !isNum(p.momentum)))
  fail('§6.5 historical: momentum must still be present on every cycle');

// FE-02-R2: source=redraft Call Record — momentumAtPick/Current null (§2.4), render "—".
const redraft = callRecordRedraftFixture('pick-a2-c2');
if (redraft.momentumAtPick !== null) fail('§6.5 redraft: momentumAtPick MUST be null (no reconstructed pick-time state)');
if (redraft.momentumCurrent !== null) fail('§6.5 redraft: momentumCurrent MUST be null');
if (redraft.shareCard.momentumAtPick !== null || redraft.shareCard.momentumCurrent !== null)
  fail('§6.5 redraft: shareCard momentum MUST be null (export must render "—", never 0)');

// ── §6.6 daily result ────────────────────────────────────────────────────────
const daily = dailyResultFixture('2026-06-08');
exactShape('§6.6 dailyResult', daily, {
  date: isStr,
  winner: (v) => (exactShape('§6.6 dailyResult.winner', v, {
    imprintName: isStr,
    artistName: isStr,
    dailyMomentum: isNum,
    alphaCaptured: isNum,
    ownershipAtPick: isNum,
    ownershipCurrent: isNum,
  }), true),
  prize: isNum,
});

// ── §4 beef events (display only) ────────────────────────────────────────────
beefEventsFixture.forEach((b, i) => {
  exactShape(`§4 beef[${i}]`, b, {
    id: isStr,
    artist_id_a: isStr,
    artist_id_b: isStr,
    started_at: isStr,
    ended_at: (v) => v === null || isStr(v),
    status: oneOf('active', 'resolved'),
    sources: (v) => Array.isArray(v),
    created_at: isStr,
    updated_at: isStr,
  });
  b.sources.forEach((s, j) =>
    exactShape(`§4 beef[${i}].sources[${j}]`, s, { url: isStr, publication: isStr, observed_at: isStr }),
  );
});

// ── Standings + divisions (T7/T9) ────────────────────────────────────────────
const standings = standingsFixture();
standings.forEach((e, i) =>
  exactShape(`standings[${i}]`, e, {
    rank: isNum,
    userId: isStr,
    imprintName: isStr,
    handle: isStr,
    avatarUrl: (v) => v === null || isStr(v),
    cycleScore: isNum,
    rankDelta: numOrNull,
    status: oneOf('active', 'inactive'),
    foundingYear: (v) => v === null || isNum(v),
    division: isStr,
  }),
);
if (!standings.some((e) => e.status === 'inactive'))
  fail('standings: expected at least one inactive (aged-out) roster for §3.3 coverage');
standings.forEach((e, i) => { if (e.rank !== i + 1) fail(`standings[${i}]: rank not sequential`); });

const div = divisionStandingsFixture();
for (const d of Object.keys(div)) {
  if (!(DIVISIONS as readonly string[]).includes(d)) fail(`divisions: unknown division "${d}"`);
  div[d].forEach((e, i) => { if (e.rank !== i + 1) fail(`division ${d}[${i}]: rank not sequential within division`); });
}

// ── §6.2 WRITE contract — the runtime request body equals the camelCase shape ──
// buildRosterChangeBody produces the EXACT object submitRosterChange JSON.stringifies
// and POSTs (verbatim), so asserting it here asserts the runtime request body. This
// is the gap that let the snake_case regression ship: the old suite checked only
// display/read shapes, never the write body.
const noSnakeCase = (label: string, obj: object) => {
  const offenders = Object.keys(obj).filter((k) => /_/.test(k));
  if (offenders.length) fail(`${label}: snake_case key(s) in write body [${offenders.join(', ')}] — must be camelCase §6.2`);
};

// add → { artistId, action:'add', pickType } exactly
const addBody = buildRosterChangeBody({ action: 'add', artistId: 'a1', pickType: 'core' });
exactShape('§6.2 write add', addBody, { artistId: isStr, action: oneOf('add'), pickType: oneOf('core', 'flex') });
noSnakeCase('§6.2 write add', addBody);

// drop → { artistId, action:'drop' } exactly (no pickType, no replacedArtistId)
const dropBody = buildRosterChangeBody({ action: 'drop', artistId: 'a1' });
exactShape('§6.2 write drop', dropBody, { artistId: isStr, action: oneOf('drop') });
noSnakeCase('§6.2 write drop', dropBody);

// replace → { artistId, action:'replace', pickType, replacedArtistId } exactly
const replaceBody = buildRosterChangeBody({ action: 'replace', artistId: 'a9', pickType: 'flex', replacedArtistId: 'a4' });
exactShape('§6.2 write replace', replaceBody, {
  artistId: isStr, action: oneOf('replace'), pickType: oneOf('core', 'flex'), replacedArtistId: isStr,
});
noSnakeCase('§6.2 write replace', replaceBody);

// Validation parity with the server (must throw, not emit a malformed body):
const mustThrow = (label: string, fn: () => unknown) => {
  try { fn(); fail(`${label}: expected a thrown validation error, none was thrown`); }
  catch { /* expected */ }
};
mustThrow('§6.2 add without pickType', () => buildRosterChangeBody({ action: 'add', artistId: 'a1' }));
mustThrow('§6.2 replace without replacedArtistId', () => buildRosterChangeBody({ action: 'replace', artistId: 'a1', pickType: 'core' }));
mustThrow('§6.2 missing artistId', () => buildRosterChangeBody({ action: 'add', artistId: '', pickType: 'core' }));
mustThrow('§6.2 bad action', () => buildRosterChangeBody({ action: 'queue' as never, artistId: 'a1' }));

// pickType derivation (Founding 1–3 core, 4–5 flex), fill core then flex:
const dp = (slots: Array<string | null>) => derivePickType(slots);
if (dp([null, null, null, null, null]) !== 'core') fail('derivePickType: empty roster → core');
if (dp(['a', 'b', 'c', null, null]) !== 'flex') fail('derivePickType: core full → flex');
if (dp(['a', null, 'c', 'd', 'e']) !== 'core') fail('derivePickType: a free core slot → core');
if (dp(['a', 'b', 'c', 'd', 'e']) !== null) fail('derivePickType: full roster → null');

// ── FE-02-R4 FLOW lock — orchestration, not just shapes ──────────────────────
// The contract fixtures lock response SHAPES; these lock how flows COMPOSE the
// contract's atomic actions, so a swap can't regress back to a drop+add that
// half-commits, and a rejected mutation surfaces instead of silently stranding UI.
await (async () => {
  // A swap is EXACTLY ONE /changes POST with action:'replace'.
  const swapCalls: Array<{ rosterId: string; body: { action: string; replacedArtistId?: string } }> = [];
  const swapSpy = async (rosterId: string, body: any) => { swapCalls.push({ rosterId, body }); return { pickId: 'p1', batchPending: false }; };
  const swapRes = await runSwap(swapSpy, { rosterId: 'r1', replacedArtistId: 'old', artistId: 'new', pickType: 'flex' });
  if (swapCalls.length !== 1) fail(`flow swap: expected EXACTLY 1 /changes call, got ${swapCalls.length} (no drop+add composition)`);
  if (swapCalls[0]?.body.action !== 'replace') fail(`flow swap: must use action:'replace', got '${swapCalls[0]?.body.action}'`);
  if (swapCalls[0]?.body.replacedArtistId !== 'old') fail('flow swap: replacedArtistId must thread into the body');
  if (!swapRes.success) fail('flow swap: success expected on 2xx');

  // add-when-full: a 400 surfaces as a user-visible error — ONE call, no retry/partial.
  const addCalls: unknown[] = [];
  const rejectSpy = async (_rosterId: string, body: any) => { addCalls.push(body); throw new Error('Roster is full. Remove an artist first.'); };
  const addRes = await runSign(rejectSpy, { rosterId: 'r1', artistId: 'x', pickType: 'core' });
  if (addCalls.length !== 1) fail(`flow add-when-full: expected 1 call, got ${addCalls.length}`);
  if (addRes.success) fail('flow add-when-full: must NOT report success on a 400');
  if (!/full/i.test(addRes.error || '')) fail(`flow add-when-full: server error must surface to the user, got '${addRes.error}'`);
})();

// ── Report ───────────────────────────────────────────────────────────────────
if (failures.length) {
  console.error(`\n✗ Contract conformance FAILED — ${failures.length} issue(s):\n`);
  failures.forEach((f) => console.error('  • ' + f));
  console.error('');
  process.exit(1);
}
console.log('✓ Contract conformance passed — all §6 fixtures match the frozen contract field-for-field.');
