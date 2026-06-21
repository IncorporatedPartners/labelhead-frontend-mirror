import React, { useEffect, useState, useRef } from 'react';
import { useCurrentWindow, useRosterWindows, invalidateWindowData } from '../../hooks/useWindowScoring';
import { useRoster } from '../../context/RosterContext';
import { useArtistsWithMetrics } from '../../hooks/useArtistsWithMetrics';
import { deltaToMomentum } from '../../utils/momentum';
import { DIRECTORY_ARTISTS } from '../../data/artistsDirectory';
import { StatValue } from '../ui/StatValue';

interface CountdownParts {
  hours: number;
  minutes: number;
  seconds: number;
}

function computeCountdown(closesAt: string): CountdownParts | null {
  const diff = new Date(closesAt).getTime() - Date.now();
  if (diff <= 0) return null;
  return {
    hours: Math.floor(diff / (1000 * 60 * 60)),
    minutes: Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)),
    seconds: Math.floor((diff % (1000 * 60)) / 1000),
  };
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

const WindowStatusBar: React.FC = () => {
  const { data: currentWindow, error: currentWindowError } = useCurrentWindow();
  const { roster, rosterArtists, loading: rosterLoading } = useRoster();
  const { data: rosterWindows, error: rosterWindowsError } = useRosterWindows(roster?.id);
  const [countdown, setCountdown] = useState<CountdownParts | null>(null);
  const prevStatus = useRef<string | undefined>();
  const { artists: liveArtists } = useArtistsWithMetrics();

  // Live countdown timer — counts to opens_at for pending windows, closes_at for open
  const countdownTarget = currentWindow?.status === 'pending'
    ? currentWindow?.opens_at
    : currentWindow?.status === 'error'
      ? null
      : currentWindow?.closes_at;
  useEffect(() => {
    if (!countdownTarget) {
      setCountdown(null);
      return;
    }
    const tick = () => setCountdown(computeCountdown(countdownTarget));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [countdownTarget]);

  // Auto-refresh when window status changes
  useEffect(() => {
    if (!currentWindow) return;
    if (prevStatus.current && prevStatus.current !== currentWindow.status) {
      invalidateWindowData();
    }
    prevStatus.current = currentWindow.status;
  }, [currentWindow?.status]);

  if (currentWindowError || rosterWindowsError || currentWindow?.status === 'error') {
    return (
      <div
        className="flex items-center justify-between px-4 py-2.5 md:px-6 md:py-3"
        style={{
          background: 'var(--color-bg-section)',
          borderBottom: '1px solid var(--color-border-subtle)',
        }}
      >
        <div className="text-[13px] font-[700] text-text-heading leading-tight">
          Scores temporarily unavailable
        </div>
        <div className="text-[10px] uppercase tracking-[0.12em] text-text-metadata">
          Daily scoring retry required
        </div>
      </div>
    );
  }

  if (!currentWindow) return null;

  const currentWindowScore = rosterWindows?.find(
    (rw) => rw.window_id === currentWindow.id,
  );
  const realWindowPoints = currentWindowScore?.total_points ?? 0;
  const isError = currentWindow.status === 'error';

  // Projected momentum when real score is 0
  const projectedPts = rosterArtists.reduce((sum, a) => {
    const nm = a.name.toLowerCase().replace(/[^a-z0-9]/g, '');
    const live = liveArtists.find(la => la.name.toLowerCase().replace(/[^a-z0-9]/g, '') === nm);
    const dir = DIRECTORY_ARTISTS.find(da => da.name.toLowerCase().replace(/[^a-z0-9]/g, '') === nm);
    const m = live?.listenersDelta && live.listenersDelta > 500
      ? deltaToMomentum(live.listenersDelta)
      : dir?.momentum ?? 0;
    return sum + m;
  }, 0);

  const windowPoints = isError
    ? realWindowPoints
    : realWindowPoints > 0
      ? realWindowPoints
      : Math.round(projectedPts * 10) / 10;
  const isProjected = !isError && realWindowPoints === 0 && projectedPts > 0;
  // P0-2: while the roster context is still resolving there is no projection basis yet,
  // so the points would read a placeholder "+0.0". Skeleton it — but only when there is
  // no real scored value to show (a real score must never be hidden behind a skeleton).
  const pointsLoading = rosterLoading && !isError && realWindowPoints === 0;
  const windowRank = currentWindowScore?.window_rank;
  const isSettling = currentWindow.status === 'settling';
  const isPending = currentWindow.status === 'pending';
  const isClosed = currentWindow.status === 'closed';
  const isFriday = currentWindow.is_friday_window;
  // One Daily = two 12-hour collection windows. A Cycle is 7 Dailies (14 windows).
  const dailyNumber = currentWindow.window_number
    ? Math.ceil(currentWindow.window_number / 2)
    : 0;
  const dailiesPerCycle = 7;

  // For pending windows, count down to opens_at instead of closes_at
  const targetTime = isPending ? currentWindow.opens_at : currentWindow.closes_at;

  const countdownStr = isSettling
    ? 'Settling'
    : isError
      ? 'Error'
    : isClosed
      ? 'Closed'
      : countdown
        ? `${pad(countdown.hours)}:${pad(countdown.minutes)}:${pad(countdown.seconds)}`
        : '--:--:--';

  const pointsColor = isError
    ? 'text-text-muted'
    : windowPoints > 0
    ? 'text-brand-accent'
    : windowPoints < 0
      ? 'text-brand-negative'
      : 'text-text-muted';

  return (
    <div
      className="grid grid-cols-3 items-center px-4 py-2.5 md:px-6 md:py-3"
      style={{
        background: 'var(--color-bg-section)',
        borderBottom: '1px solid var(--color-border-subtle)',
        borderLeft: isFriday ? '2px solid rgba(0,229,255,0.4)' : undefined,
      }}
    >
      {/* Left: The Daily + Season */}
      <div className="flex flex-col">
        <span className="text-[13px] font-[700] text-text-heading leading-tight">
          Daily {dailyNumber}
          <span className="text-text-metadata font-[400]"> / {dailiesPerCycle}</span>
        </span>
        <span className="text-[10px] text-text-metadata leading-tight">
          Founding Season
          {isFriday && (
            <span className="ml-1.5 inline-flex items-center rounded-full bg-brand-accent/12 px-1.5 py-px text-[8px] font-[600] uppercase tracking-wider text-brand-accent border border-brand-accent/25">
              Fri
            </span>
          )}
        </span>
      </div>

      {/* Center: Dual Countdown */}
      <div className="flex items-center justify-center gap-6">
        {/* Daily countdown */}
        <div className="text-center">
          <div className="text-[8px] font-[600] uppercase tracking-[0.12em] text-text-metadata leading-tight">
            {isError ? 'Scoring issue' : isPending ? 'Daily opens' : isClosed ? 'The Daily' : 'Daily locks'}
          </div>
          <div className="text-[20px] font-[700] tabular-nums text-text-heading leading-tight mt-0.5">
            {countdownStr}
          </div>
        </div>
        {/* Separator */}
        <div className="h-6 w-px bg-border-subtle" />
        {/* Cycle countdown — cycles are 14 windows, ~7 days */}
        <div className="text-center">
          <div className="text-[8px] font-[600] uppercase tracking-[0.12em] text-text-metadata leading-tight">
            Cycle ends
          </div>
          <div className="text-[13px] font-[600] tabular-nums text-text-muted leading-tight mt-1">
            {dailyNumber
              ? `${dailiesPerCycle - dailyNumber} Dailies left`
              : '—'}
          </div>
        </div>
      </div>

      {/* Right: Points + Rank */}
      <div className="text-right flex flex-col">
        <span className={`text-[15px] font-[700] tabular-nums leading-tight ${pointsColor}`}>
          <StatValue
            loading={pointsLoading}
            value={windowPoints}
            format={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`}
            skeletonWidth="3rem"
          />
          {/* FE-03 currency ruling: projection is a Momentum sum, not Motion "pts". */}
          <span className="text-[10px] font-[500] text-text-metadata ml-0.5">{isProjected ? 'proj. momentum' : 'pts'}</span>
        </span>
        {windowRank != null && (
          <span className="text-[10px] text-text-metadata leading-tight">
            #{windowRank} in The Daily
          </span>
        )}
      </div>
    </div>
  );
};

export default WindowStatusBar;
