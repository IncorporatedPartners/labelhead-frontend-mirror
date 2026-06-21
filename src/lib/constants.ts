// LabelHead Timing Constants
// All times referenced in UTC

export const TIMING = {
  // Roster Lock: Thursday 9:00 PM EST = Friday 02:00 UTC
  ROSTER_LOCK_DAY: 5, // Friday in UTC (Thursday 9 PM EST = Friday 02:00 UTC)
  ROSTER_LOCK_HOUR_UTC: 2,
  ROSTER_LOCK_MINUTE_UTC: 0,

  // Cycle Start: Friday 12:00 AM EST = Friday 05:00 UTC
  CYCLE_START_DAY: 5, // Friday
  CYCLE_START_HOUR_UTC: 5,

  // Scoring runs 30 minutes after cycle start
  SCORING_DELAY_MINUTES: 30,

  // Cycle duration
  CYCLE_DURATION_DAYS: 7,
} as const;

/**
 * ISO week the Founding Season opens (e.g. "2026-W31"). `null` = the season has not opened
 * yet, so the platform is in PRESEASON and there is no real competition-cycle ordinal to show.
 *
 * The FE only knows the ISO week (`getCurrentWeekId`), so the old "Cycle 24" label was
 * literally ISO week 24 — not the 24th competition cycle. Until this anchor is set (or a
 * backend cycle-ordinal field exists), `formatCycleLabel` reads "Preseason" rather than
 * asserting a false ordinal. Setting this to the real open-week makes the ordinal compute
 * automatically. (Clean-slate disposition is pending at season open.)
 */
export const FOUNDING_SEASON_START_WEEK_ID: string | null = null;

/**
 * Get the next roster lock time
 */
export const getNextLockTime = (): Date => {
  const now = new Date();
  const lock = new Date(now);

  // Set to lock time on current day
  lock.setUTCHours(TIMING.ROSTER_LOCK_HOUR_UTC, TIMING.ROSTER_LOCK_MINUTE_UTC, 0, 0);

  // Find next Thursday
  const currentDay = lock.getUTCDay();
  let daysUntilThursday = (TIMING.ROSTER_LOCK_DAY - currentDay + 7) % 7;

  // If we're on Thursday but past lock time, go to next week
  if (daysUntilThursday === 0 && lock <= now) {
    daysUntilThursday = 7;
  }

  lock.setUTCDate(lock.getUTCDate() + daysUntilThursday);

  return lock;
};

/**
 * Check if rosters are currently locked
 */
export const isRosterLocked = (): boolean => {
  const now = new Date();
  const nextLock = getNextLockTime();
  const prevLock = new Date(nextLock);
  prevLock.setUTCDate(prevLock.getUTCDate() - 7);

  // We're locked between Thursday 9 PM EST and Friday 12 AM EST
  // That's Friday 02:00 UTC to Friday 05:00 UTC
  const hour = now.getUTCHours();
  const day = now.getUTCDay();

  // Friday between 02:00 and 05:00 UTC = locked period
  if (day === 5 && hour >= 2 && hour < 5) {
    return true;
  }

  return false;
};

/**
 * Get the current week ID (ISO format: YYYY-Www)
 * Uses standard ISO week (Monday-Sunday) aligned with the window scoring system.
 */
export const getCurrentWeekId = (): string => {
  return formatISOWeek(new Date());
};

/**
 * Format a date as ISO week (YYYY-Www)
 */
export const formatISOWeek = (date: Date): string => {
  // ISO week date calculation
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);

  return `${d.getUTCFullYear()}-W${weekNo.toString().padStart(2, '0')}`;
};

/**
 * Format time remaining until lock as human readable string
 */
export const formatTimeUntilLock = (): string => {
  const now = new Date();
  const lock = getNextLockTime();
  const diff = lock.getTime() - now.getTime();

  if (diff <= 0) {
    return 'LOCKED';
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) {
    return `${days}D ${hours}H`;
  }
  if (hours > 0) {
    return `${hours}H ${minutes}M`;
  }
  return `${minutes}M`;
};
