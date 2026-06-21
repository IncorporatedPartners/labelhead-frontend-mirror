import { FOUNDING_SEASON_START_WEEK_ID } from '../lib/constants';

/** Comparable global week index from an ISO week id ("2026-W12"). null if unparseable. */
const weekIndex = (weekId: string): number | null => {
  const m = weekId.match(/^(\d+)-W(\d+)$/);
  if (!m) return null;
  return parseInt(m[1], 10) * 53 + parseInt(m[2], 10);
};

/**
 * Display label for the current competition cycle.
 *
 * FE-03 P3-6: the FE only knows the ISO week, not the competition-cycle ordinal — the old
 * "Cycle 12" was just ISO week 12. Until the Founding Season opens
 * (`FOUNDING_SEASON_START_WEEK_ID`), the platform is in PRESEASON and we must not assert a
 * false ordinal, so the label reads "Preseason". Once the season-open week is set, the real
 * ordinal computes automatically (and a backend cycle field can replace this entirely).
 */
export const formatCycleLabel = (weekId: string): string => {
  const start = FOUNDING_SEASON_START_WEEK_ID;
  if (!start) return 'Preseason';

  const cur = weekIndex(weekId);
  const startIdx = weekIndex(start);
  if (cur == null || startIdx == null) return weekId;
  if (cur < startIdx) return 'Preseason';

  return `Cycle ${cur - startIdx + 1}`;
};
