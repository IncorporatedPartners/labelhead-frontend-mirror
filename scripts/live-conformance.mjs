// FE-02 LIVE conformance — runs the §6 field-for-field checks against the PRODUCTION
// API (public endpoints only; authed surfaces are founder-coordinated). Emits PASS or
// routable FINDINGS (live response vs the §6 contract / our client types). Read-only.
//   node scripts/live-conformance.mjs
const API = process.env.API || 'https://labelhead-api-production.up.railway.app';

const findings = [];
const finding = (ep, msg) => findings.push(`[${ep}] ${msg}`);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isStr = (v) => typeof v === 'string' && v.length > 0;
const numOrNull = (v) => v === null || isNum(v);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let unavailable = 0;

// Retry on 429/5xx with backoff so the prod rate-limiter / transient blips don't
// masquerade as contract drift. Returns {code, json, ok}. ok=false after retries
// is reported as a WARN (availability), never as a drift finding.
const get = async (p) => {
  let res, text;
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt > 0) await sleep(800 * 2 ** (attempt - 1)); // 0.8s, 1.6s, 3.2s
    res = await fetch(API + p);
    text = await res.text();
    if (res.status !== 429 && res.status < 500) break;
  }
  await sleep(350); // space requests to stay under the rate limit
  let json = null;
  try { json = JSON.parse(text); } catch { /* non-json */ }
  const ok = res.status === 200;
  if (!ok) { unavailable++; console.warn(`  ! ${p} → HTTP ${res.status} (availability, not drift)`); }
  return { code: res.status, json, ok };
};

const main = async () => {
  // ── pick a real artist id from the public directory ──
  const arts = await get('/api/artists');
  const artistId = arts.json?.artists?.[0]?.id;
  console.log(`artists: HTTP ${arts.code}, ${arts.json?.artists?.length ?? 0} artists, sample id ${artistId}`);

  // ── §6.1 score (plain) — LIVE canonical shape (v1.1 / F1) ──
  const sp = await get(`/api/artists/${artistId}/score`);
  console.log(`\n§6.1 score plain: HTTP ${sp.code}`);
  if (sp.ok) {
    const s = sp.json || {};
    if (!isNum(s.momentumScore)) finding('§6.1', 'momentumScore not a number');
    if (s.arAlpha !== null) finding('§6.1 plain', `arAlpha should be null in artist-facing context, got ${s.arAlpha}`);
    if (s.motionScore !== null) finding('§6.1 plain', `motionScore should be null in artist-facing context, got ${s.motionScore}`);
    // F1 canonical: flat triple under momentumComponents, detailed {raw,weighted} under components.
    const flatOk = s.momentumComponents && ['acceleration', 'culturalGravity', 'longevity'].every((k) => isNum(s.momentumComponents[k]));
    if (!flatOk) finding('§6.1', `momentumComponents (flat triple) malformed: ${JSON.stringify(s.momentumComponents)}`);
    const detailedOk = s.components && ['acceleration', 'culturalGravity', 'longevity'].every((k) => isNum(s.components[k]?.raw) && isNum(s.components[k]?.weighted));
    if (!detailedOk) finding('§6.1', `components (detailed {raw,weighted}) malformed: ${JSON.stringify(s.components?.acceleration)}`);
  }

  // ── §6.1 score (competition) ──
  const sc = await get(`/api/artists/${artistId}/score?context=competition`);
  console.log(`§6.1 score competition: HTTP ${sc.code}`);
  if (sc.ok) {
    const c = sc.json || {};
    if (!isNum(c.arAlpha)) finding('§6.1 competition', `arAlpha should be a number, got ${c.arAlpha}`);
    if (!isNum(c.motionScore)) finding('§6.1 competition', `motionScore should be a number, got ${c.motionScore}`);
  }

  // ── §6.4 settlement (firstCycle empty state via an unknown roster) ──
  const st = await get('/api/rosters/00000000-0000-0000-0000-000000000000/settlement/2026-W23');
  console.log(`§6.4 settlement (empty/firstCycle): HTTP ${st.code}`);
  if (st.ok) {
    const t = st.json || {};
    if (!isStr(t.cycleId)) finding('§6.4', 'cycleId not a string');
    if (typeof t.firstCycle !== 'boolean') finding('§6.4', 'firstCycle not a boolean');
    if (!Array.isArray(t.rows)) finding('§6.4', 'rows not an array');
    // F2 canonical: rank is number|null; null in the firstCycle/empty state is correct.
    if (!numOrNull(t.rank)) finding('§6.4', `rank neither number nor null: ${t.rank}`);
    if (!numOrNull(t.rankDelta)) finding('§6.4', `rankDelta neither number nor null: ${t.rankDelta}`);
  }

  // ── §6.6 daily result ──
  const d = await get('/api/daily/2026-06-10/result');
  console.log(`§6.6 daily: HTTP ${d.code}`);
  if (d.ok) {
    const w = d.json?.winner || {};
    const dailyOk = isStr(d.json?.date) && isNum(d.json?.prize) &&
      isStr(w.imprintName) && isStr(w.artistName) && isNum(w.dailyMomentum) &&
      isNum(w.alphaCaptured) && isNum(w.ownershipAtPick) && isNum(w.ownershipCurrent);
    if (!dailyOk) finding('§6.6', `daily winner shape mismatch: ${JSON.stringify(d.json)}`);
  }

  // ── standings source (NOT a §6 endpoint; used by /standings) ──
  const lb = await get('/api/leaderboard');
  console.log(`leaderboard (standings source): HTTP ${lb.code}, ${lb.json?.leaderboard?.length ?? 0} entries`);
  if (lb.ok) {
    // Per FE-02-R1 rulings these are consume-when-present, not drift:
    //   F3 founding mark renders unconditionally (BE-03 adds `foundingSeason` later);
    //   F4 `status` consumed when present, absence = active (BE-03 adds it);
    //   F5 divisions deferred (no data model) — flag off in production.
    const e0 = lb.json?.leaderboard?.[0] || {};
    const note = (k) => console.log(`  · leaderboard ${('' + k).padEnd(14)} present=${k in e0} (consume-when-present per FE-02-R1)`);
    ['division', 'foundingSeason', 'foundingYear', 'status'].forEach(note);
  }

  // ── Part 1: founder-RELAYED authed payloads (no credentials move; raw JSON only) ──
  // Run: RELAY_CURRENT=current.json RELAY_CALL=call.json RELAY_SETTLEMENT=settle.json \
  //      node scripts/live-conformance.mjs
  const fs = await import('node:fs');
  const readRelay = (envKey) => {
    const p = process.env[envKey];
    if (!p) return null;
    try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { finding(envKey, `unreadable relay file: ${e.message}`); return null; }
  };

  const cur = readRelay('RELAY_CURRENT');
  if (cur) {
    console.log('\nRELAY §6.2 /api/rosters/current');
    if (!isStr(cur.rosterId)) finding('relay /current', 'rosterId not a string');
    if (!(cur.weekId === null || isStr(cur.weekId))) finding('relay /current', 'weekId not string|null');
    if (typeof cur.isLocked !== 'boolean') finding('relay /current', 'isLocked not boolean');
    if (!Array.isArray(cur.slots)) finding('relay /current', 'slots not an array');
    (cur.slots || []).forEach((s, i) => {
      if (!isNum(s.slotIndex)) finding('relay /current', `slots[${i}].slotIndex not a number`);
      if (s.pickType !== 'core' && s.pickType !== 'flex') finding('relay /current', `slots[${i}].pickType invalid: ${s.pickType}`);
      if (!isStr(s.artistId)) finding('relay /current', `slots[${i}].artistId not a string`);
      if (!isStr(s.ledgerEntryId)) finding('relay /current', `slots[${i}].ledgerEntryId not a string`);
    });
  }

  const call = readRelay('RELAY_CALL');
  if (call) {
    console.log('RELAY §6.5 /api/picks/:pickId/call');
    ['artistId', 'artistName', 'imprintName', 'pickedAt'].forEach((k) => { if (!isStr(call[k])) finding('relay /call', `${k} not a string`); });
    ['cycleAtPick', 'ownershipAtPick', 'alphaCaptured', 'ownershipCurrent', 'momentumAtPick', 'momentumCurrent'].forEach((k) => { if (!isNum(call[k])) finding('relay /call', `${k} not a number`); });
    if (!Array.isArray(call.trajectory)) finding('relay /call', 'trajectory not an array');
    (call.trajectory || []).forEach((t, i) => {
      if (!isStr(t.cycleId)) finding('relay /call', `trajectory[${i}].cycleId not a string`);
      if (!numOrNull(t.ownership)) finding('relay /call', `trajectory[${i}].ownership not number|null`);
      if (!isNum(t.momentum)) finding('relay /call', `trajectory[${i}].momentum not a number`);
    });
    const sc = call.shareCard || {};
    if (!isStr(sc.headline)) finding('relay /call', 'shareCard.headline not a string');
    if (sc.accent !== 'standard' && sc.accent !== 'sovereign') finding('relay /call', `shareCard.accent invalid: ${sc.accent}`);
  }

  const settle = readRelay('RELAY_SETTLEMENT');
  if (settle) {
    console.log('RELAY §6.4 /api/rosters/:rosterId/settlement/:cycleId (populated)');
    if (!isStr(settle.cycleId)) finding('relay /settlement', 'cycleId not a string');
    if (!isNum(settle.cycleScore)) finding('relay /settlement', 'cycleScore not a number');
    if (!numOrNull(settle.rank)) finding('relay /settlement', 'rank not number|null');
    if (!numOrNull(settle.rankDelta)) finding('relay /settlement', 'rankDelta not number|null');
    if (typeof settle.firstCycle !== 'boolean') finding('relay /settlement', 'firstCycle not a boolean');
    (settle.rows || []).forEach((r, i) => {
      ['artistId', 'artistName'].forEach((k) => { if (!isStr(r[k])) finding('relay /settlement', `rows[${i}].${k} not a string`); });
      if (r.pickType !== 'core' && r.pickType !== 'flex') finding('relay /settlement', `rows[${i}].pickType invalid`);
      ['momentumAtSettlement', 'alphaCaptured', 'ownershipAtPick', 'ownershipCurrent', 'motionContribution', 'fieldMedianAlphaForArtist', 'deltaVsFieldMedian'].forEach((k) => { if (!isNum(r[k])) finding('relay /settlement', `rows[${i}].${k} not a number`); });
      if (!(r.componentDeltas === null || (r.componentDeltas && ['acceleration', 'culturalGravity', 'longevity'].every((k) => isNum(r.componentDeltas[k]))))) finding('relay /settlement', `rows[${i}].componentDeltas not triple|null`);
    });
  }

  console.log('\n──────── RESULT ────────');
  if (unavailable > 0) console.log(`(${unavailable} endpoint(s) returned non-200 after retries — availability, not drift; not counted as findings.)`);
  if (findings.length === 0) {
    console.log('✓ Live conformance: all reachable public endpoints match §6 field-for-field.');
    process.exit(0);
  }
  console.log(`⚠ ${findings.length} live-vs-contract finding(s) to ROUTE:`);
  findings.forEach((f) => console.log('  • ' + f));
  process.exit(1); // alert-on-drift
};

main().catch((e) => { console.error('live-conformance error:', e.message); process.exit(2); });
