/**
 * Convert raw listener delta to momentum-scale score (~1-35 range).
 *
 * The API returns lfm_listeners_delta as "momentum" — the raw listener
 * count change (e.g. 143,500 for Drake). This needs to be converted to
 * the same scale as the curated directory values and the Momentum Score
 * formula (accel*0.40 + culturalGravity*0.35 + longevity/10*0.25).
 *
 * Uses log scale so massive deltas don't produce absurd numbers:
 *   1,000 delta  → ~2.5
 *   10,000 delta → ~5.0
 *   50,000 delta → ~6.7
 *  100,000 delta → ~7.5
 *  500,000 delta → ~9.2
 */
export const deltaToMomentum = (delta: number): number => {
  if (delta <= 0) return Math.max(Math.round(delta / 50000 * 10) / 10, -20);
  const raw = Math.log10(Math.max(delta, 1)) * 2.5 - 5;
  return Math.round(Math.max(raw, 0.1) * 10) / 10;
};
