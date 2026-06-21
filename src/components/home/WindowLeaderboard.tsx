import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, ChevronRight } from 'lucide-react';
import { useCurrentWindow, useWindowLeaderboard, useCycleLeaderboard } from '../../hooks/useWindowScoring';
import { useLeaderboard } from '../../hooks/useLeaderboard';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { prizeFigure } from '../../lib/prizing';
import type { LeaderboardEntry } from '../../lib/api';
import type { WindowLeaderboardEntry } from '../../types/window';

type LeaderboardTab = 'window' | 'cycle' | 'season';

type DisplayEntry = {
  rank: number;
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  displayRank: number;
  activePoints: number;
  windowPoints: number;
  cycleBasePoints: number;
  cyclePoints: number;
  seasonPoints: number;
};

const TAB_STORAGE_KEY = 'labelhead_lb_tab';
const RANK_COLORS = ['#00E5FF', '#00C48C', '#F59E0B'];
const LIVE_WINDOW_STATUSES = new Set(['open', 'settling', 'error']);

function getInitialTab(): LeaderboardTab {
  try {
    const stored = sessionStorage.getItem(TAB_STORAGE_KEY);
    if (stored === 'window' || stored === 'cycle' || stored === 'season') return stored;
  } catch {
    // no sessionStorage
  }

  return 'cycle';
}

const roundScore = (value: number) => Math.round(value * 10) / 10;
const compareText = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' });
const formatSigned = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(1)}`;

const toWindowEntry = (entry: LeaderboardEntry): WindowLeaderboardEntry => ({
  rank: entry.rank,
  userId: entry.userId,
  handle: entry.handle,
  displayName: entry.displayName,
  avatarUrl: entry.avatarUrl,
  points: roundScore(entry.totalPoints),
  delta: 0,
});

const WindowLeaderboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<LeaderboardTab>(getInitialTab);
  const { data: currentWindow, error: currentWindowError } = useCurrentWindow();
  const { profile } = useAuth();
  const { theme } = useTheme();
  const { leaderboard: primaryLeaderboard } = useLeaderboard();
  const isLight = theme === 'light';

  const hasLiveWindow = currentWindow ? LIVE_WINDOW_STATUSES.has(currentWindow.status) : false;
  const fallbackWindowId = currentWindow?.last_scored_window_id ?? currentWindow?.id;
  const windowLeaderboardId = activeTab === 'window'
    ? (hasLiveWindow ? currentWindow?.id : fallbackWindowId)
    : hasLiveWindow
      ? currentWindow?.id
      : undefined;

  const { data: windowEntries, error: windowEntriesError } = useWindowLeaderboard(windowLeaderboardId);
  const { data: cycleEntries, error: cycleEntriesError } = useCycleLeaderboard(currentWindow?.cycle_id);

  const seasonEntries = useMemo<WindowLeaderboardEntry[]>(
    () => primaryLeaderboard.map(toWindowEntry),
    [primaryLeaderboard],
  );

  const rawWindowEntries = Array.isArray(windowEntries) ? windowEntries : [];
  const rawCycleEntries = Array.isArray(cycleEntries) ? cycleEntries : [];

  const baseEntries = useMemo<WindowLeaderboardEntry[]>(() => {
    const merged = new Map<string, WindowLeaderboardEntry>();

    for (const entry of seasonEntries) merged.set(entry.userId, entry);
    for (const entry of rawCycleEntries) merged.set(entry.userId, entry);
    for (const entry of rawWindowEntries) merged.set(entry.userId, entry);

    return [...merged.values()];
  }, [seasonEntries, rawCycleEntries, rawWindowEntries]);

  const windowPointsByUser = useMemo(
    () => new Map(rawWindowEntries.map((entry) => [entry.userId, roundScore(entry.points)])),
    [rawWindowEntries],
  );
  const windowRanksByUser = useMemo(
    () => new Map(rawWindowEntries.map((entry) => [entry.userId, entry.rank])),
    [rawWindowEntries],
  );
  const cyclePointsByUser = useMemo(
    () => new Map(rawCycleEntries.map((entry) => [entry.userId, roundScore(entry.points)])),
    [rawCycleEntries],
  );
  const cycleRanksByUser = useMemo(
    () => new Map(rawCycleEntries.map((entry) => [entry.userId, entry.rank])),
    [rawCycleEntries],
  );
  const seasonPointsByUser = useMemo(
    () => new Map(primaryLeaderboard.map((entry) => [entry.userId, roundScore(entry.seasonTotal)])),
    [primaryLeaderboard],
  );
  const seasonRanksByUser = useMemo(
    () => new Map(primaryLeaderboard.map((entry) => [entry.userId, entry.rank])),
    [primaryLeaderboard],
  );

  useEffect(() => {
    try {
      sessionStorage.setItem(TAB_STORAGE_KEY, activeTab);
    } catch {
      // noop
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'window' && rawWindowEntries.length === 0) {
      if (rawCycleEntries.length > 0) {
        setActiveTab('cycle');
        return;
      }

      if (seasonEntries.length > 0) {
        setActiveTab('season');
      }
    }
  }, [activeTab, rawWindowEntries.length, rawCycleEntries.length, seasonEntries.length]);

  const dailyPrize = prizeFigure('daily');
  const cyclePrize = prizeFigure('cycle');
  const seasonPrize = prizeFigure('season');

  const tabs: { key: LeaderboardTab; label: string; prize: string }[] = [
    { key: 'window', label: 'The Daily', prize: dailyPrize ?? '24 HOURS' },
    { key: 'cycle', label: 'Cycle', prize: cyclePrize ?? 'MOTION' },
    { key: 'season', label: 'Season', prize: seasonPrize ?? 'RECORD' },
  ];

  const projectedEntries = useMemo<DisplayEntry[]>(() => {
    const enriched = baseEntries.map((entry) => {
      const windowPoints = windowPointsByUser.get(entry.userId) ?? 0;
      const cycleBasePoints = cyclePointsByUser.get(entry.userId) ?? 0;
      const cyclePoints = roundScore(cycleBasePoints + (hasLiveWindow ? windowPoints : 0));
      const seasonPoints = seasonPointsByUser.get(entry.userId) ?? cyclePoints;
      const rank = activeTab === 'window'
        ? (windowRanksByUser.get(entry.userId) ?? cycleRanksByUser.get(entry.userId) ?? seasonRanksByUser.get(entry.userId) ?? entry.rank)
        : activeTab === 'cycle'
          ? (cycleRanksByUser.get(entry.userId) ?? seasonRanksByUser.get(entry.userId) ?? windowRanksByUser.get(entry.userId) ?? entry.rank)
          : (seasonRanksByUser.get(entry.userId) ?? cycleRanksByUser.get(entry.userId) ?? windowRanksByUser.get(entry.userId) ?? entry.rank);
      const activePoints = activeTab === 'window'
        ? windowPoints
        : activeTab === 'cycle'
          ? cyclePoints
          : seasonPoints;

      return {
        rank,
        userId: entry.userId,
        handle: entry.handle,
        displayName: entry.displayName,
        avatarUrl: entry.avatarUrl,
        displayRank: rank,
        activePoints,
        windowPoints,
        cycleBasePoints,
        cyclePoints,
        seasonPoints,
      };
    });

    const sorted = [...enriched].sort((a, b) => {
      const activeDelta = b.activePoints - a.activePoints;
      if (activeDelta !== 0) return activeDelta;

      if (activeTab === 'cycle') {
        const windowDelta = b.windowPoints - a.windowPoints;
        if (windowDelta !== 0) return windowDelta;
      }

      if (activeTab === 'window') {
        const cycleDelta = b.cyclePoints - a.cyclePoints;
        if (cycleDelta !== 0) return cycleDelta;
      }

      const rankDelta = a.rank - b.rank;
      if (rankDelta !== 0) return rankDelta;

      return compareText(a.displayName || a.handle, b.displayName || b.handle);
    });

    return sorted.map((entry, index) => ({
      ...entry,
      displayRank: index + 1,
    }));
  }, [
    activeTab,
    baseEntries,
    cyclePointsByUser,
    cycleRanksByUser,
    hasLiveWindow,
    primaryLeaderboard,
    seasonPointsByUser,
    seasonRanksByUser,
    windowPointsByUser,
    windowRanksByUser,
  ]);

  const maxPoints = projectedEntries.length > 0
    ? Math.max(...projectedEntries.map((entry) => Math.abs(entry.activePoints)))
    : 1;

  const noWindowData = rawWindowEntries.length === 0;
  const noCycleData = rawCycleEntries.length === 0 && (!hasLiveWindow || rawWindowEntries.length === 0);
  const noSeasonData = primaryLeaderboard.length === 0;

  const scoresUnavailable =
    (activeTab === 'window' && noWindowData && (currentWindow?.status === 'error' || !!currentWindowError || !!windowEntriesError))
    || (activeTab === 'cycle' && noCycleData && (currentWindow?.status === 'error' || !!currentWindowError || !!cycleEntriesError || !!windowEntriesError))
    || (activeTab === 'season' && noSeasonData && !!currentWindowError);

  return (
    <div className="flex flex-col flex-1">
      <div className="mt-2 flex gap-0 border-b border-border-subtle">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`relative flex-1 px-2 pb-2.5 pt-2 text-[13px] uppercase tracking-[0.08em] transition-colors active:scale-[0.97] ${
              activeTab === tab.key
                ? 'font-[600] text-text-heading'
                : 'font-[400] text-text-muted hover:text-text-heading'
            }`}
          >
            <span className="block leading-tight">{tab.label}</span>
            <span
              className="block text-[9px] font-[700] tabular-nums leading-tight mt-0.5"
              style={{ color: activeTab === tab.key ? 'var(--color-brand-accent)' : 'var(--color-text-dim)' }}
            >
              {tab.prize}
            </span>
            {activeTab === tab.key && (
              <span
                className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full"
                style={{ background: '#00E5FF' }}
              />
            )}
          </button>
        ))}
      </div>

      {activeTab !== 'season' && (
        <div className="mt-2 text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
          Live projections from current rosters
        </div>
      )}

      <div className="mt-3 flex-1 space-y-0.5">
        {activeTab === 'season' && primaryLeaderboard.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Trophy className="h-8 w-8 text-text-dim mb-2" />
            <div className="text-[11px] font-[500] uppercase tracking-[0.1em] text-text-metadata">
              Season standings update at cycle close
            </div>
          </div>
        ) : scoresUnavailable ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Trophy className="h-8 w-8 text-text-dim mb-2" />
            <div className="text-[11px] font-[600] uppercase tracking-[0.1em] text-text-heading">
              Scores temporarily unavailable
            </div>
            <div className="mt-1 max-w-[220px] text-[11px] leading-[1.5] text-text-metadata">
              The scored leaderboard is unavailable right now. Projections will resume after the API recovers.
            </div>
          </div>
        ) : projectedEntries.length > 0 ? (
          <>
            {(() => {
              const top3 = projectedEntries.slice(0, 3);
              const currentUserEntry = projectedEntries.find((entry) => entry.userId === profile?.id);
              const currentUserInTop3 = top3.some((entry) => entry.userId === profile?.id);
              const displayEntries = currentUserEntry && !currentUserInTop3
                ? [...top3, currentUserEntry]
                : top3;

              return displayEntries.map((entry, index) => {
                const isCurrentUser = entry.userId === profile?.id;
                const barWidth = maxPoints > 0
                  ? Math.max(8, (Math.abs(entry.activePoints) / maxPoints) * 100)
                  : 0;
                const rankColor = entry.displayRank <= 3 ? RANK_COLORS[entry.displayRank - 1] : undefined;
                const showDivider = !currentUserInTop3 && currentUserEntry && index === 3;

                return (
                  <React.Fragment key={entry.userId}>
                    {showDivider && (
                      <div className="my-1 h-px bg-border-default" />
                    )}
                    <div
                      className={`group flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition-colors ${
                        isCurrentUser
                          ? isLight
                            ? 'bg-[rgba(0,229,255,0.08)] border border-[rgba(0,229,255,0.2)]'
                            : 'bg-[rgba(0,229,255,0.06)] border border-[rgba(0,229,255,0.15)]'
                          : 'border border-transparent hover:bg-bg-elevated/50'
                      }`}
                    >
                      <div
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[12px] font-[800] tabular-nums"
                        style={{
                          background: rankColor ? `${rankColor}15` : 'transparent',
                          color: rankColor || 'var(--color-text-muted)',
                          border: rankColor ? `1px solid ${rankColor}30` : '1px solid transparent',
                        }}
                      >
                        {entry.displayRank}
                      </div>

                      <div className="h-8 w-8 shrink-0 rounded-full overflow-hidden bg-bg-elevated border border-border-default flex items-center justify-center text-[11px] font-[700] text-text-muted">
                        {entry.avatarUrl ? (
                          <img
                            src={entry.avatarUrl}
                            alt=""
                            className="h-full w-full object-cover"
                            referrerPolicy="no-referrer"
                            onError={(event) => {
                              (event.target as HTMLImageElement).style.display = 'none';
                              (event.target as HTMLImageElement).parentElement!.textContent = (entry.displayName || '?').slice(0, 2).toUpperCase();
                            }}
                          />
                        ) : (
                          <span>{(entry.displayName || '?').slice(0, 2).toUpperCase()}</span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[14px] font-[500] text-text-heading">
                            {entry.displayName}
                          </span>
                          {isCurrentUser && (
                            <span className="shrink-0 rounded px-1 py-px text-[10px] font-[700] uppercase tracking-[0.1em] bg-brand-accent/15 text-brand-accent border border-brand-accent/25">
                              You
                            </span>
                          )}
                        </div>
                        <div className="mt-1 h-1 w-full rounded-full bg-bg-elevated overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700 ease-out"
                            style={{
                              width: `${barWidth}%`,
                              background: rankColor || 'var(--color-brand-accent)',
                            }}
                          />
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <div className="text-[14px] font-[600] tabular-nums text-brand-accent">
                          {formatSigned(entry.activePoints)}
                        </div>
                        <div className="mt-0.5 flex items-center justify-end gap-2 text-[9px] font-[600] uppercase tracking-[0.08em]">
                          <span className="tabular-nums text-brand-accent/70">D {formatSigned(entry.windowPoints)}</span>
                          <span className="tabular-nums text-text-metadata">C {formatSigned(entry.cyclePoints)}</span>
                        </div>
                      </div>
                    </div>
                  </React.Fragment>
                );
              });
            })()}

            <Link
              to="/leaderboard"
              className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-border-default bg-bg-elevated/50 px-3 py-2.5 text-[13px] font-[600] uppercase tracking-[0.08em] text-text-metadata hover:text-brand-accent hover:border-border-hover transition-colors active:scale-[0.97]"
            >
              Full Leaderboard →
            </Link>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Trophy className="h-8 w-8 text-text-dim mb-2" />
            <div className="text-[11px] font-[500] uppercase tracking-[0.1em] text-text-metadata">
              No data yet
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default WindowLeaderboard;
