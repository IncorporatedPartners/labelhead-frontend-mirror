import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trophy, ChevronRight, Compass } from 'lucide-react';
import { useCurrentWindow } from '../../hooks/useWindowScoring';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useRoster } from '../../context/RosterContext';
import { useLeaderboard } from '../../hooks/useLeaderboard';
import { useTourContext } from '../../context/TourContext';
import { prizeFigure } from '../../lib/prizing';
import { ArtistCollageHero } from './ArtistCollageHero';

// Founding Season config
const SEASON_TOTAL_DAYS = 90;
const SEASON_END = new Date('2026-08-23');

interface CountdownParts { hours: number; minutes: number; seconds: number }

function computeCountdown(target: string): CountdownParts | null {
  const diff = new Date(target).getTime() - Date.now();
  if (diff <= 0) return null;
  return {
    hours: Math.floor(diff / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1_000),
  };
}

function pad(n: number) { return String(n).padStart(2, '0'); }

function computeSeasonDaysRemaining(): number {
  return Math.max(0, Math.ceil((SEASON_END.getTime() - Date.now()) / 86_400_000));
}

function computeSeasonProgress(): number {
  const elapsed = SEASON_TOTAL_DAYS - computeSeasonDaysRemaining();
  return Math.min(100, Math.max(0, (elapsed / SEASON_TOTAL_DAYS) * 100));
}

const CYAN = '#00E5FF';

const PrizePoolBanner: React.FC = () => {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { rosterArtists } = useRoster();
  const { data: currentWindow } = useCurrentWindow();
  const { leaderboard } = useLeaderboard();

  const [countdown, setCountdown] = useState<CountdownParts | null>(null);
  const [seasonDaysRemaining, setSeasonDaysRemaining] = useState(computeSeasonDaysRemaining);
  const [seasonProgress, setSeasonProgress] = useState(computeSeasonProgress);

  const isPending = currentWindow?.status === 'pending';
  const isOpen = currentWindow?.status === 'open';
  const isSettling = currentWindow?.status === 'settling';
  const isClosed = currentWindow?.status === 'closed';
  const countdownTarget = isPending ? currentWindow?.opens_at : isOpen ? currentWindow?.closes_at : null;

  useEffect(() => {
    if (!countdownTarget) { setCountdown(null); return; }
    const tick = () => setCountdown(computeCountdown(countdownTarget));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [countdownTarget]);

  useEffect(() => {
    const id = setInterval(() => {
      setSeasonDaysRemaining(computeSeasonDaysRemaining());
      setSeasonProgress(computeSeasonProgress());
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  const windowsLeft = currentWindow?.window_number != null ? Math.max(0, 14 - currentWindow.window_number) : null;
  const cycleDaysLeft = windowsLeft != null ? Math.round(windowsLeft * 0.5) : null;
  const participantCount = leaderboard.length > 0 ? leaderboard.length : null;

  const countdownStr = countdown
    ? `${pad(countdown.hours)}:${pad(countdown.minutes)}:${pad(countdown.seconds)}`
    : isSettling ? 'Settling' : isClosed ? 'Closed' : null;

  // Entry state
  const isEntered = Boolean(user && rosterArtists.length > 0);
  const userLabelName = profile?.display_name || profile?.handle || 'Your Label';
  const cycleName = currentWindow?.window_number
    ? `Cycle ${Math.ceil(currentWindow.window_number / 14)}`
    : 'Current Cycle';
  const dailyPrize = prizeFigure('daily');
  const cyclePrize = prizeFigure('cycle');
  const seasonPrize = prizeFigure('season');
  const activePrizeTotal = prizeFigure('seasonActiveTotal');
  const prizeFiguresVisible = Boolean(dailyPrize && cyclePrize && seasonPrize && activePrizeTotal);

  // Theme-adaptive colors
  const MUTED = isLight ? 'rgba(0,0,0,0.5)' : 'rgba(242,240,235,0.5)';
  const DIVIDER = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(242,240,235,0.12)';
  const STRIP_BG = isLight ? 'rgba(0,0,0,0.02)' : 'rgba(242,240,235,0.03)';
  const STRIP_BORDER = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(242,240,235,0.1)';
  const LEGAL_COLOR = isLight ? 'rgba(0,0,0,0.3)' : 'rgba(242,240,235,0.3)';

  const { startTour } = useTourContext();
  const handleEnter = () => navigate(user ? '/roster' : '/login');

  return (
    <section className="mb-6 overflow-hidden rounded-[28px] border border-border-default" data-tour="prize-pool-banner">
      {/* Accent top bar */}
      <div
        className="h-[2px] w-full"
        style={{ background: `linear-gradient(90deg, ${CYAN} 0%, rgba(0,229,255,0.4) 50%, transparent 100%)` }}
      />

      {/* Headline zone */}
      <div className="px-6 pt-5 pb-0 md:px-8 md:pt-6">
        <div className="lg:flex lg:items-center lg:gap-6">
          {/* Left: text content */}
          <div className="flex-1 min-w-0">
            {/* Badge row */}
            <div className="mb-3 flex items-center gap-2">
              <Trophy className="h-3.5 w-3.5" style={{ color: CYAN }} />
              <span
                className="text-[10px] font-[600] uppercase tracking-[0.1em]"
                style={{ color: CYAN }}
              >
                Live Competition
              </span>
              {isOpen && (
                <span
                  className="flex items-center gap-1 rounded-full px-2 py-0.5"
                  style={{ border: `1px solid rgba(0,229,255,0.3)`, background: 'rgba(0,229,255,0.12)' }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ background: CYAN, animation: 'pulse 2s cubic-bezier(0.4,0,0.6,1) infinite' }}
                  />
                  <span className="text-[8px] font-[700] uppercase tracking-[0.1em]" style={{ color: CYAN }}>
                    Live
                  </span>
                </span>
              )}
            </div>

            {/* Headline + tour chip */}
            <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
              <h2
                className="text-[32px] font-[800] tracking-[-0.03em] text-text-heading leading-tight"
                style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
              >
                Sign the artists you believe in.
              </h2>
              <button
                onClick={startTour}
                className="mb-[3px] flex shrink-0 items-center gap-1.5 rounded-full transition-colors duration-150 active:scale-[0.97]"
                style={{
                  border: '1px solid rgba(0,229,255,0.25)',
                  background: 'rgba(0,229,255,0.06)',
                  padding: '4px 10px 4px 8px',
                  cursor: 'pointer',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,229,255,0.12)'; e.currentTarget.style.borderColor = 'rgba(0,229,255,0.4)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(0,229,255,0.06)'; e.currentTarget.style.borderColor = 'rgba(0,229,255,0.25)'; }}
                aria-label="Start the product tour"
              >
                <Compass size={11} style={{ color: 'rgba(0,229,255,0.8)' }} />
                <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(0,229,255,0.8)' }}>
                  Tour
                </span>
              </button>
            </div>

            {/* Supporting copy */}
            <p className="mt-1.5 text-[13px] font-[400] text-text-metadata">
              Build your label before the world catches up. Free to play.
            </p>
          </div>

          {/* Right: artist collage — desktop panel + mobile strip both live here */}
          <ArtistCollageHero />
        </div>
      </div>

      {/* Prize strip */}
      <div
        className="mt-5"
        style={{ background: STRIP_BG, borderBottom: `1px solid ${STRIP_BORDER}` }}
      >
        {/* Total pool header line */}
        <div className="px-6 pb-3 pt-4 text-center md:px-8">
          <span
            className="text-[11px] font-[600] tracking-[0.1em]"
            style={{ color: CYAN }}
          >
            Every call is recorded. Every pick is public. Every win is earned.
          </span>
        </div>

        {/* Three columns */}
        <div className="flex flex-col md:flex-row">

          {/* Col 1: The Daily */}
          <div className="flex flex-1 flex-col px-6 py-4 md:px-8 md:py-5">
            <span
              className="text-[10px] font-[600] uppercase tracking-[0.1em]"
              style={{ color: CYAN }}
            >
              The Daily
            </span>

            <div
              className="mt-2 text-[38px] font-[800] tabular-nums leading-none text-text-heading"
              style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
            >
              {dailyPrize ?? 'Win the Daily'}
            </div>

            <p className="mt-2 text-[12px] font-[400] leading-[1.5]" style={{ color: MUTED }}>
              Every day, someone calls it first. Make it you.
            </p>

            {/* Prominent countdown */}
            <div className="mt-3">
              <div className="text-[9px] font-[600] uppercase tracking-[0.12em]" style={{ color: MUTED }}>
                {isPending ? 'Opens in' : isOpen ? 'Closes in' : 'Daily status'}
              </div>
              <div
                className="mt-0.5 text-[26px] font-[700] tabular-nums leading-none"
                style={{ color: CYAN, fontVariantNumeric: 'tabular-nums' }}
              >
                {countdownStr ?? (currentWindow?.window_number ? `D${Math.ceil(currentWindow.window_number / 2)}` : '—')}
              </div>
              {participantCount && (
                <div className="mt-1.5 text-[11px]" style={{ color: MUTED }}>
                  {participantCount} label{participantCount !== 1 ? 's' : ''} competing
                </div>
              )}
            </div>

            <button
              onClick={handleEnter}
              className="mt-4 self-start text-[11px] font-[700] uppercase tracking-[0.08em] transition-opacity hover:opacity-70 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-brand-accent"
              style={{ color: CYAN }}
            >
              Enter Free →
            </button>
          </div>

          {/* Vertical divider */}
          <div className="h-px w-full md:h-auto md:w-px" style={{ background: DIVIDER }} />

          {/* Col 2: Cycle */}
          <div className="flex flex-1 flex-col px-6 py-4 md:px-8 md:py-5">
            <span
              className="text-[10px] font-[600] uppercase tracking-[0.1em]"
              style={{ color: CYAN }}
            >
              Cycle
            </span>

            <div
              className="mt-2 text-[38px] font-[800] tabular-nums leading-none text-text-heading"
              style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
            >
              {cyclePrize ?? 'Win the Cycle'}
            </div>

            <p className="mt-2 text-[12px] font-[400] leading-[1.5]" style={{ color: MUTED }}>
              Your whole roster against the field. Most Motion wins the Cycle.
            </p>

            {/* Prominent cycle countdown */}
            <div className="mt-3">
              <div className="text-[9px] font-[600] uppercase tracking-[0.12em]" style={{ color: MUTED }}>
                Cycle ends in
              </div>
              <div
                className="mt-0.5 text-[26px] font-[700] tabular-nums leading-none"
                style={{ color: CYAN, fontVariantNumeric: 'tabular-nums' }}
              >
                {cycleDaysLeft !== null
                  ? cycleDaysLeft > 0
                    ? `${cycleDaysLeft}d`
                    : 'Today'
                  : '—'}
              </div>
              {windowsLeft !== null && (
                <div className="mt-1 text-[11px]" style={{ color: MUTED }}>
                  {Math.ceil(windowsLeft / 2)} Daily period{Math.ceil(windowsLeft / 2) !== 1 ? 's' : ''} remaining
                </div>
              )}
              {participantCount && (
                <div className="mt-0.5 text-[11px]" style={{ color: MUTED }}>
                  {participantCount} label{participantCount !== 1 ? 's' : ''} competing
                </div>
              )}
            </div>

            <button
              onClick={handleEnter}
              className="mt-4 self-start text-[11px] font-[700] uppercase tracking-[0.08em] transition-opacity hover:opacity-70 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-brand-accent"
              style={{ color: CYAN }}
            >
              Enter Free →
            </button>
          </div>

          {/* Vertical divider */}
          <div className="h-px w-full md:h-auto md:w-px" style={{ background: DIVIDER }} />

          {/* Col 3: Season / Founding */}
          <div className="flex flex-1 flex-col px-6 py-4 md:px-8 md:py-5">
            <span
              className="text-[10px] font-[600] uppercase tracking-[0.1em]"
              style={{ color: CYAN }}
            >
              Season Title · Founding Season
            </span>

            <div
              className="mt-2 text-[38px] font-[800] tabular-nums leading-none text-text-heading"
              style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
            >
              {seasonPrize ?? 'Win the Season'}
            </div>

            <p className="mt-2 text-[12px] font-[400] leading-[1.5]" style={{ color: MUTED }}>
              A full season on the record. One champion, for good.
            </p>

            {/* Prominent season countdown */}
            <div className="mt-3">
              <div className="text-[9px] font-[600] uppercase tracking-[0.12em]" style={{ color: MUTED }}>
                Season ends in
              </div>
              <div
                className="mt-0.5 text-[26px] font-[700] tabular-nums leading-none"
                style={{ color: CYAN, fontVariantNumeric: 'tabular-nums' }}
              >
                {seasonDaysRemaining > 0 ? `${seasonDaysRemaining}d` : 'Final day'}
              </div>
              {/* Progress bar */}
              <div
                className="mt-2 h-[2px] w-full rounded-full"
                style={{ background: isLight ? 'rgba(0,0,0,0.08)' : 'rgba(242,240,235,0.1)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-1000"
                  style={{ width: `${seasonProgress}%`, background: CYAN }}
                />
              </div>
              {participantCount && (
                <div className="mt-1.5 text-[11px]" style={{ color: MUTED }}>
                  {participantCount} label{participantCount !== 1 ? 's' : ''} competing
                </div>
              )}
            </div>

            <button
              onClick={handleEnter}
              className="mt-4 self-start text-[11px] font-[700] uppercase tracking-[0.08em] transition-opacity hover:opacity-70 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-brand-accent"
              style={{ color: CYAN }}
            >
              Enter Free →
            </button>
          </div>
        </div>
      </div>

      {/* Entry state row */}
      <div className="border-b border-border-subtle px-6 py-3 md:px-8" style={{ borderColor: DIVIDER }}>
        {!user ? (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[13px] font-[500] text-text-metadata">
              You are not entered in the current Cycle.
            </span>
            <Link
              to="/login"
              className="shrink-0 rounded-full bg-brand-accent px-4 py-1.5 text-[11px] font-[700] uppercase tracking-[0.08em] text-black transition-[transform,box-shadow] duration-200 hover:-translate-y-[1px] hover:shadow-[0_6px_20px_rgba(0,229,255,0.3)] active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-brand-accent"
            >
              Enter Free →
            </Link>
          </div>
        ) : isEntered ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-[600] text-text-heading">{userLabelName}</span>
            <span
              className="rounded-full border px-2 py-0.5 text-[10px] font-[600] uppercase tracking-[0.08em]"
              style={{ color: CYAN, borderColor: 'rgba(0,229,255,0.25)', background: 'rgba(0,229,255,0.1)' }}
            >
              Entered
            </span>
            <span className="text-[13px] text-text-metadata">{cycleName}</span>
            {windowsLeft !== null && (
              <span className="text-[13px] tabular-nums text-text-metadata">
                · Roster locks in {windowsLeft > 0 ? `${Math.ceil(windowsLeft / 2)} Daily period${Math.ceil(windowsLeft / 2) !== 1 ? 's' : ''}` : 'now'}
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[13px] font-[500] text-text-metadata">
              You are not entered in the current Cycle.
            </span>
            <Link
              to="/roster"
              className="shrink-0 rounded-full bg-brand-accent px-4 py-1.5 text-[11px] font-[700] uppercase tracking-[0.08em] text-black transition-[transform,box-shadow] duration-200 hover:-translate-y-[1px] hover:shadow-[0_6px_20px_rgba(0,229,255,0.3)] active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-brand-accent"
            >
              Build Roster →
            </Link>
          </div>
        )}
      </div>

      {/* CTA row */}
      <div className="flex flex-wrap items-center gap-3 px-6 py-4 md:px-8">
        <Link
          to="/leaderboard"
          className="inline-flex items-center gap-1.5 rounded-full border border-border-default px-4 py-2 text-[11px] font-[600] uppercase tracking-[0.08em] text-text-heading transition-[border-color,color] duration-200 hover:border-border-hover hover:text-brand-accent active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-brand-accent"
        >
          View All Competitions
          <ChevronRight className="h-3 w-3" />
        </Link>
        <Link
          to="/methodology"
          className="inline-flex items-center gap-1.5 rounded-full border border-border-default px-4 py-2 text-[11px] font-[600] uppercase tracking-[0.08em] text-text-metadata transition-[border-color,color] duration-200 hover:border-border-hover hover:text-text-heading active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-brand-accent"
        >
          Methodology
          <ChevronRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="px-6 pb-3 text-[13px] font-[500] text-text-metadata md:px-8">
        The culture decides. The scoreboard remembers.
      </div>

      {/* Legal / competition disclosure */}
      <div className="px-6 pb-4 md:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-[10px] font-[400]" style={{ color: LEGAL_COLOR }}>No purchase necessary</span>
          <span className="text-[10px]" style={{ color: isLight ? 'rgba(0,0,0,0.15)' : 'rgba(242,240,235,0.15)' }}>·</span>
          <span className="text-[10px] font-[400]" style={{ color: LEGAL_COLOR }}>Skill-based competition</span>
          <span className="text-[10px]" style={{ color: isLight ? 'rgba(0,0,0,0.15)' : 'rgba(242,240,235,0.15)' }}>·</span>
          <span className="text-[10px] font-[400]" style={{ color: LEGAL_COLOR }}>Fixed prize pools</span>
          <span className="text-[10px]" style={{ color: isLight ? 'rgba(0,0,0,0.15)' : 'rgba(242,240,235,0.15)' }}>·</span>
          <Link
            to="/rules"
            className="text-[10px] font-[400] underline-offset-2 transition-colors hover:underline"
            style={{ color: LEGAL_COLOR }}
          >
            Official Rules
          </Link>
        </div>
        {!prizeFiguresVisible && (
          <div className="mt-1.5 text-[10px] font-[400]" style={{ color: LEGAL_COLOR }}>
            Prize figures publish once the Founding Season sponsor is confirmed.
          </div>
        )}
      </div>
    </section>
  );
};

export default PrizePoolBanner;
