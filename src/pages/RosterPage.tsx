import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Plus, Loader2, AlertCircle, X, ChevronLeft, ChevronRight, TrendingUp, Trophy, Users, Activity, Target, Gauge, BarChart3, Zap, Award, Clock, Radio, Flame, Music, MessageCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { AreaChart, Area, BarChart, Bar, RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, YAxis, XAxis, CartesianGrid, Tooltip, Cell, PolarRadiusAxis } from 'recharts';
import { useRoster } from '../context/RosterContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { ArtistImage } from '../components/ArtistImage';
import { StatValue } from '../components/ui/StatValue';
import { getOwnershipColor } from '../utils/ownership';
import { formatTimeUntilLock } from '../lib/constants';
import { getArtistProfileUrl } from '../utils/artistLinks';
import { formatCycleLabel } from '../utils/cycleFormat';
import type { Artist } from '../types/database';
import { TourGuideButton } from '../components/TourGuideButton';
import { DIRECTORY_ARTISTS } from '../data/artistsDirectory';
import { STAFF_MEMBERS } from '../data/staffBriefing';
import { useSubscriptions } from '../hooks/useSubscriptions';
import { useAllArtists } from '../hooks/useAllArtists';
import { useNarrativeContribution } from '../hooks/useNarrative';
import { useRosterWindows, useCurrentWindow } from '../hooks/useWindowScoring';
import type { RosterDailyScore } from '../types/window';
import type { NarrativeEvent } from '../types/narrative';

/** Realized A&R Alpha / Motion for a single roster pick (from /rosters/:id/dailies). */
interface RealizedPick {
  momentumScore: number;
  arAlpha: number;
  motionScore: number;
}

interface RealizedRoster {
  momentumTotal: number;
  arAlphaAvg: number;
  motionTotal: number;
  byArtistId: Record<string, RealizedPick>;
}

/** Build realized competition values from the most recent scored Daily. */
function buildRealizedRoster(dailies: RosterDailyScore[] | undefined): RealizedRoster | null {
  if (!dailies || dailies.length === 0) return null;
  const latest = dailies[dailies.length - 1];
  if (!latest?.artist_scores?.length) return null;

  const byArtistId: Record<string, RealizedPick> = {};
  for (const s of latest.artist_scores) {
    byArtistId[s.artist_id] = {
      momentumScore: s.momentum_score,
      arAlpha: s.ar_alpha_at_scoring,
      motionScore: s.motion_score,
    };
  }

  return {
    momentumTotal: latest.momentum_total,
    arAlphaAvg: latest.ar_alpha_avg,
    motionTotal: latest.motion_total,
    byArtistId,
  };
}

// ── Design Tokens ──

const LH = {
  bg: '#050505',
  surface: '#0A0A0A',
  text: '#FFFFFF',
  textMuted: 'rgba(255,255,255,0.50)',
  textDim: 'rgba(255,255,255,0.25)',
  cyan: '#00E5FF',
  cyanGlow: 'rgba(0,229,255,0.15)',
  cyanGlowStrong: 'rgba(0,229,255,0.25)',
  amber: '#FFC84A',
  negative: '#FF4444',
  border: 'rgba(255,255,255,0.06)',
} as const;

// Match site-wide font: Inter is the only loaded font (Cabinet Grotesk refs
// elsewhere fall back to this). Use a single constant for consistency.
const FONT = "'Inter', ui-sans-serif, system-ui, sans-serif";
const EASING_EXPO = [0.23, 1, 0.32, 1] as const;

// Site-wide heading class constants (mirrors HomePage, ArtistsPage patterns)
const sectionLabelClass = 'text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata';
const sectionHeadingClass = 'text-[22px] font-[700] tracking-[-0.02em] text-text-heading';

// ── Types ──

interface RosterArtistWithSlot extends Artist {
  slot: number;
}

interface ResolvedRosterArtistWithSlot extends RosterArtistWithSlot {
  // FE-03 P0-2: nullable — null = artist unresolved (absent from live + directory),
  // distinct from a real 0. Display via StatValue (null → "—"); math sites guard `?? 0`.
  resolvedMomentum: number | null;
  resolvedSparklineData: number[];
  resolvedAcceleration: number;
  resolvedCulturalGravity: number;
  resolvedLongevity: number;
  resolvedOwnershipPct: number | null;
}

// ── Helpers ──

function getArtistImageUrl(artist: Artist): string | null {
  return artist.image_lg || artist.image_md || artist.image_url || artist.image_sm || null;
}

function getDirectoryArtist(name: string) {
  const normalizedName = normalizeArtistName(name);
  return DIRECTORY_ARTISTS.find((artist) =>
    getArtistKeys(artist).includes(normalizedName)
  );
}

function normalizeArtistName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getArtistKeys(artist: { name: string; aliases?: string[] }) {
  const keys = new Set<string>([normalizeArtistName(artist.name)]);
  for (const alias of artist.aliases ?? []) {
    keys.add(normalizeArtistName(alias));
  }
  return [...keys];
}

function formatMomentum(n: number): string {
  return `${n >= 0 ? '+' : ''}${n.toFixed(1)}`;
}

function formatFollowers(n: number | null): string {
  if (n == null) return '\u2014';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

// ── Animated Counter ──

const AnimatedNumber: React.FC<{
  value: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  className?: string;
  style?: React.CSSProperties;
}> = ({ value, duration = 1200, decimals = 1, prefix = '', className, style }) => {
  const [display, setDisplay] = useState(0);
  const prev = useRef(0);
  const raf = useRef<number>();

  useEffect(() => {
    const from = prev.current;
    const to = value;
    prev.current = to;
    if (Math.abs(from - to) < 0.01) { setDisplay(to); return; }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 4); // easeOutQuart
      setDisplay(from + (to - from) * eased);
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [value, duration]);

  const formatted = `${prefix}${display >= 0 && prefix === '' ? '+' : ''}${display.toFixed(decimals)}`;
  return <span className={className} style={{ fontVariantNumeric: 'tabular-nums', ...style }}>{formatted}</span>;
};

// ── Performance Chart (with labeled axes) ──

const PerformanceChart: React.FC<{ data: { window: string; points: number }[] }> = ({ data }) => {
  const gradientId = 'perf-chart-grad';
  const axisStyle = {
    fontFamily: FONT,
    fontSize: 10,
    fill: 'rgba(255,255,255,0.35)',
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, ease: EASING_EXPO }}
      style={{ width: '100%', height: 180 }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -8 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={LH.cyan} stopOpacity={0.18} />
              <stop offset="100%" stopColor={LH.cyan} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
          <XAxis
            dataKey="window"
            tick={axisStyle}
            axisLine={{ stroke: 'rgba(255,255,255,0.06)' }}
            tickLine={false}
          />
          <YAxis
            tick={axisStyle}
            axisLine={false}
            tickLine={false}
            domain={[(dataMin: number) => Math.max(0, Math.floor(dataMin * 0.7)), (dataMax: number) => Math.ceil(dataMax * 1.1)]}
            tickFormatter={(v: number) => `+${v.toFixed(0)}`}
          />
          <Tooltip
            contentStyle={{
              background: '#111',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 4,
              fontFamily: FONT,
              fontSize: 12,
              color: '#fff',
            }}
            formatter={(value: number) => [`+${value.toFixed(1)}`, 'Points']}
            labelFormatter={(label: string) => `Window ${label}`}
          />
          <Area
            type="monotone"
            dataKey="points"
            stroke={LH.cyan}
            strokeWidth={2}
            fillOpacity={1}
            fill={`url(#${gradientId})`}
            dot={{ r: 3, fill: LH.cyan, stroke: LH.bg, strokeWidth: 2 }}
            activeDot={{ r: 5, fill: LH.cyan, stroke: LH.bg, strokeWidth: 2 }}
            isAnimationActive={true}
            animationDuration={1800}
            animationEasing="ease-out"
          />
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  );
};

// ── Label Identity Header ──

const LabelIdentityHeader: React.FC<{
  labelName: string;
  rank: number | null;
  cycleLabel: string;
  isLocked: boolean;
  rosterCount: number;
  totalPoints: number;
}> = ({ labelName, rank, cycleLabel, isLocked, rosterCount, totalPoints }) => {
  const [lockCountdown, setLockCountdown] = useState(formatTimeUntilLock());

  useEffect(() => {
    if (isLocked) return;
    const id = setInterval(() => setLockCountdown(formatTimeUntilLock()), 10_000);
    return () => clearInterval(id);
  }, [isLocked]);

  return (
    <motion.header
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASING_EXPO }}
      style={{ marginBottom: 0, padding: '0 0 32px' }}
    >
      {/* Label name + rank */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 className="text-[24px] md:text-[32px] font-[700] tracking-[-0.02em] text-text-primary" style={{ margin: 0, lineHeight: 1 }}>
            {labelName}
          </h1>
          <div
            style={{
              fontFamily: FONT,
              fontSize: 11,
              color: LH.textMuted,
              marginTop: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
            }}
          >
            <span>{cycleLabel}</span>
            <span style={{ color: LH.textDim }}>&middot;</span>
            <span>{rosterCount}/5 signed</span>
            <span style={{ color: LH.textDim }}>&middot;</span>
            <span style={{ color: isLocked ? LH.textMuted : LH.amber }}>
              {isLocked ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Lock size={10} /> Locked
                </span>
              ) : (
                <>Locks in {lockCountdown}</>
              )}
            </span>
          </div>
        </div>

        {/* Rank badge */}
        <div style={{ textAlign: 'right' }}>
          {rank != null && (
            <div
              style={{
                fontFamily: FONT,
                fontSize: 11,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                color: LH.textMuted,
                marginBottom: 4,
              }}
            >
              Leaderboard
            </div>
          )}
          <div
            style={{
              fontFamily: FONT,
              fontSize: rank != null ? 42 : 28,
              fontWeight: 700,
              color: rank != null ? LH.cyan : LH.textDim,
              lineHeight: 1,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {rank != null ? `#${rank}` : '\u2014'}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
        <TourGuideButton />
      </div>
    </motion.header>
  );
};

// ── Portfolio Module ──

const PortfolioModule: React.FC<{
  totalPoints: number;
  deltaPoints: number;
  windowData?: { window: string; points: number }[];
}> = ({ totalPoints, deltaPoints, windowData }) => {
  // P1-6 (R1): real datapoints only — no generated trajectory. Fewer than 2 real points
  // renders a designed awaiting-state instead of a fabricated line.
  const hasRealSeries = (windowData?.length ?? 0) >= 2;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1, ease: EASING_EXPO }}
      className="px-8 pb-6"
    >
      {/* Section heading — matches site pattern */}
      <div className={sectionLabelClass} style={{ marginBottom: 4 }}>Label Performance</div>
      <div className="flex items-start justify-between mb-5">
        <div>
          <h2 className="mt-1 text-[20px] font-[700] text-text-heading">Cycle Trajectory</h2>
          <div className="flex items-center gap-2 mt-1.5">
            <span
              className="text-[14px] font-[700] tabular-nums"
              style={{ color: deltaPoints >= 0 ? 'var(--color-brand-accent)' : 'var(--color-brand-negative)' }}
            >
              {deltaPoints >= 0 ? '+' : ''}{deltaPoints.toFixed(1)}
            </span>
            <span className="text-[11px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
              this Daily
            </span>
          </div>
        </div>
        <div className="text-right">
          <AnimatedNumber
            value={totalPoints}
            decimals={1}
            prefix=""
            className="text-[28px] font-[700] tracking-[-0.02em] text-text-heading tabular-nums"
          />
          <div className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata mt-0.5">
            {/* FE-03 currency ruling: totalPoints is Σ Momentum (a projection), not server
                Motion — "Points" is reserved for Motion-derived values. */}
            Projected Momentum
          </div>
        </div>
      </div>

      <div className="rounded-[18px] border border-border-default bg-bg-card p-4">
        {hasRealSeries ? (
          <PerformanceChart data={windowData!} />
        ) : (
          // P1-6 (R1.2): designed awaiting-state — the line is real, it just hasn't settled yet.
          <div className="flex h-[180px] flex-col items-center justify-center text-center">
            <div className="text-[10px] font-[700] uppercase tracking-[0.2em] text-brand-accent">
              Trajectory Building
            </div>
            <p className="mt-2 max-w-[280px] text-[12px] leading-relaxed text-text-muted">
              Your cycle line grows as each window settles. The first points are landing now.
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
};

// ── SVG Sparkline (lightweight, no Recharts overhead) ──

const MiniSparkline: React.FC<{ data: number[]; color: string; width?: number; height?: number }> = ({
  data, color, width = 56, height = 22,
}) => {
  if (!data || data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((v - min) / range) * (height - 2) - 1;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg width={width} height={height} style={{ overflow: 'visible', display: 'block' }}>
      <defs>
        <linearGradient id={`spark-fill-${width}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.25} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon
        points={`0,${height} ${points} ${width},${height}`}
        fill={`url(#spark-fill-${width})`}
      />
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

// ── Roster Grid Card (matches HomePage roster card pattern) ──

const RosterGridCard: React.FC<{
  artist: ResolvedRosterArtistWithSlot | null;
  rank: number;
  isLocked: boolean;
  onRemove: (slot: number) => void;
  delay: number;
}> = ({ artist, rank, isLocked, onRemove, delay }) => {
  const { theme } = useTheme();
  const isLight = theme === 'light';

  if (!artist) {
    // Empty slot — matches HomePage empty slot pattern
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay, ease: EASING_EXPO }}
      >
        <Link
          to="/artists"
          className="group block rounded-[18px] border-2 border-dashed border-border-default overflow-hidden transition-[border-color] duration-300 hover:border-border-hover active:scale-[0.97]"
        >
          <div className="flex flex-col items-center justify-center h-full min-h-[180px] gap-3 p-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-border-hover bg-bg-elevated transition-colors duration-300 group-hover:border-brand-accent group-hover:bg-brand-accent/10">
              <Plus className="h-5 w-5 text-text-metadata transition-colors duration-300 group-hover:text-brand-accent" />
            </div>
            <div className="text-center">
              <div className="text-[12px] font-[600] text-text-metadata transition-colors duration-300 group-hover:text-text-secondary">
                Sign Artist
              </div>
              <div className="mt-0.5 text-[10px] font-[500] text-text-metadata/60">
                Slot {rank}
              </div>
            </div>
          </div>
        </Link>
      </motion.div>
    );
  }

  const artistImage = getArtistImageUrl(artist);
  const momentum = artist.resolvedMomentum;
  const sparkData = artist.resolvedSparklineData;
  const ownershipPct = artist.resolvedOwnershipPct;
  const momentumColor = (momentum ?? 0) >= 0 ? 'var(--color-brand-accent)' : 'var(--color-brand-negative)';
  const ownershipColorVal = getOwnershipColor(ownershipPct ?? 0);
  const genre = artist.genres?.[0] || 'Hip-Hop';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease: EASING_EXPO }}
      className="relative"
    >
      <Link
        to={getArtistProfileUrl(artist.name)}
        className={`group block rounded-[18px] bg-bg-input border border-border-default overflow-hidden
          transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-[3px] hover:border-border-hover active:scale-[0.97]
          ${isLight ? 'hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)]' : 'hover:shadow-[0_14px_40px_rgba(0,229,255,0.08)]'}`}
      >
        <div className="p-4">
          {/* Top Section: Image + Info */}
          <div className="flex items-start gap-4">
            {/* Artist Image with slot indicator */}
            <div className="relative">
              <div className="h-14 w-14 shrink-0 rounded-lg overflow-hidden border border-border-default transition-[transform,border-color] duration-300 group-hover:scale-[1.03] group-hover:border-border-hover">
                <ArtistImage
                  artistName={artist.name}
                  fallbackImage={artistImage || undefined}
                  size="md"
                  alt={artist.name}
                  className="h-full w-full object-cover"
                  loading="eager"
                />
              </div>
              {/* Slot indicator ring */}
              <div className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full border-2 border-bg-input flex items-center justify-center text-[9px] font-[800] bg-brand-accent shadow-[0_0_8px_rgba(0,229,255,0.4)]">
                <span className="text-black">{artist.slot}</span>
              </div>
            </div>

            {/* Artist Info + Momentum inline */}
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-[14px] font-[700] text-text-heading group-hover:text-brand-accent transition-colors">
                  {artist.name}
                </h3>
                <span
                  className="shrink-0 text-[16px] font-[800] tabular-nums"
                  style={{ color: momentumColor }}
                >
                  <StatValue value={momentum} format={formatMomentum} skeletonWidth="2.5rem" />
                </span>
              </div>
              <div className="mt-0.5 flex items-center justify-between">
                <span className="text-[11px] text-text-metadata">{genre}</span>
                <span className="text-[9px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                  Momentum
                </span>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="my-3 h-px bg-bg-elevated" />

          {/* Stats Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Monthly Listeners */}
              <div>
                <div className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
                  Followers
                </div>
                <div className="text-[13px] font-[700] tabular-nums text-text-heading">
                  {formatFollowers(artist.followers)}
                </div>
              </div>

              {/* Ownership */}
              <div>
                <div className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
                  Ownership
                </div>
                <div className="text-[13px] font-[700] tabular-nums" style={{ color: ownershipColorVal }}>
                  <StatValue value={ownershipPct} format={(v) => `${v}%`} skeletonWidth="2rem" />
                </div>
              </div>

              {/* Popularity */}
              <div>
                <div className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
                  Pop
                </div>
                <div className="text-[13px] font-[700] tabular-nums text-text-heading">
                  {artist.popularity ?? '—'}
                </div>
              </div>
            </div>

            {/* Sparkline */}
            <MiniSparkline data={sparkData} color="var(--color-brand-accent)" width={48} height={16} />
          </div>
        </div>
      </Link>

      {/* Release button — below card */}
      {!isLocked && (
        <button
          onClick={(e) => { e.stopPropagation(); e.preventDefault(); onRemove(artist.slot); }}
          aria-label={`Release ${artist.name} from roster`}
          className="mt-1.5 w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[9px] font-[700] uppercase tracking-[0.12em] text-text-metadata bg-bg-elevated border border-border-default transition-colors duration-200 hover:text-brand-negative hover:border-brand-negative/30 hover:bg-brand-negative/5 active:scale-[0.97]"
        >
          <X size={9} />
          Release
        </button>
      )}
    </motion.div>
  );
};

// ── Roster Grid (matches HomePage grid layout) ──

const RosterGrid: React.FC<{
  slots: (ResolvedRosterArtistWithSlot | null)[];
  isLocked: boolean;
  onRemove: (slot: number) => void;
}> = ({ slots, isLocked, onRemove }) => {
  return (
    <motion.section
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.15, ease: EASING_EXPO }}
      className="px-8"
    >
      {/* Section heading — matches HomePage pattern */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className={sectionLabelClass}>Your Roster</div>
          <div className="mt-1 text-[20px] font-[700] text-text-heading">Active Roster</div>
        </div>
        <span className="text-[10px] font-[600] uppercase tracking-[0.1em] tabular-nums text-brand-accent bg-brand-accent/15 px-2 py-0.5 rounded">
          {slots.filter(Boolean).length}/5
        </span>
      </div>

      {/* Grid — responsive, matches HomePage */}
      <div className="rounded-[22px] bg-gradient-to-b from-[rgba(0,229,255,0.04)] to-transparent p-3">
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {slots.map((artist, i) => (
            <RosterGridCard
              key={artist ? artist.id : `empty-${i}`}
              artist={artist}
              rank={i + 1}
              isLocked={isLocked}
              onRemove={onRemove}
              delay={0.05 * i}
            />
          ))}
        </div>
      </div>
    </motion.section>
  );
};

// ── Artist Card (Full-Bleed Vertical — Featured Hero) ──

const ArtistCard: React.FC<{
  artist: ResolvedRosterArtistWithSlot;
  index: number;
  isActive: boolean;
  isLocked: boolean;
  onRemove: (slot: number) => void;
}> = ({ artist, index, isActive, isLocked, onRemove }) => {
  const imageUrl = getArtistImageUrl(artist);
  const momentum = artist.resolvedMomentum;
  const sparkData = artist.resolvedSparklineData.map(v => ({ value: v }));
  const [isHovered, setIsHovered] = useState(false);
  const sparkGradientId = `artist-spark-${artist.id}`;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{
        opacity: isActive ? 1 : 0.4,
        scale: isActive ? 1 : 0.92,
      }}
      transition={{ duration: 0.5, ease: EASING_EXPO }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 520,
        overflow: 'hidden',
        cursor: 'pointer',
        flexShrink: 0,
      }}
    >
      <Link
        to={getArtistProfileUrl(artist.name)}
        style={{ textDecoration: 'none', color: 'inherit', display: 'block', width: '100%', height: '100%' }}
      >
        {/* Full-bleed background image */}
        {imageUrl ? (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `url(${imageUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center top',
              transform: isHovered ? 'scale(1.03)' : 'scale(1)',
              transition: 'transform 800ms cubic-bezier(0.23, 1, 0.32, 1)',
              willChange: 'transform',
            }}
          />
        ) : (
          <div style={{ position: 'absolute', inset: 0, background: '#111' }}>
            <ArtistImage
              artistName={artist.name}
              fallbackImage={artist.image_md || undefined}
              size="lg"
              alt={artist.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          </div>
        )}

        {/* Gradient overlay — stronger at bottom for text legibility */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(
              to bottom,
              rgba(0,0,0,0.1) 0%,
              rgba(0,0,0,0.15) 30%,
              rgba(0,0,0,0.6) 65%,
              rgba(0,0,0,0.92) 100%
            )`,
            zIndex: 1,
          }}
        />

        {/* Cyan glow on hover at bottom */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 200,
            background: `linear-gradient(to top, ${LH.cyanGlow}, transparent)`,
            opacity: isHovered ? 1 : 0,
            transition: 'opacity 400ms ease',
            zIndex: 1,
            pointerEvents: 'none',
          }}
        />

        {/* Top-right: Slot badge */}
        <div
          style={{
            position: 'absolute',
            top: 20,
            right: 20,
            zIndex: 3,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 8,
          }}
        >
          <div
            style={{
              fontFamily: FONT,
              fontSize: 64,
              fontWeight: 900,
              color: LH.text,
              opacity: 0.12,
              lineHeight: 1,
            }}
          >
            {artist.slot}
          </div>
        </div>

        {/* Right-side sparkline */}
        <div
          style={{
            position: 'absolute',
            right: 20,
            bottom: 100,
            width: 100,
            height: 50,
            zIndex: 3,
            opacity: isHovered ? 1 : 0.5,
            transition: 'opacity 300ms ease',
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={sparkData}>
              <defs>
                <linearGradient id={sparkGradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={LH.cyan} stopOpacity={0.25} />
                  <stop offset="100%" stopColor={LH.cyan} stopOpacity={0} />
                </linearGradient>
              </defs>
              <YAxis hide domain={['dataMin - 2', 'dataMax + 2']} />
              <Area
                type="monotone"
                dataKey="value"
                stroke={LH.cyan}
                strokeWidth={1.5}
                fill={`url(#${sparkGradientId})`}
                isAnimationActive={true}
                animationDuration={1500}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Bottom-left: Artist info */}
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: '0 28px 28px',
            zIndex: 3,
          }}
        >
          {/* Genre tag */}
          {artist.genres && artist.genres.length > 0 && (
            <div
              style={{
                fontFamily: FONT,
                fontSize: 9,
                textTransform: 'uppercase',
                letterSpacing: '0.15em',
                color: LH.textMuted,
                marginBottom: 8,
              }}
            >
              {artist.genres.slice(0, 2).join(' \u00B7 ')}
            </div>
          )}

          {/* Artist name — NEVER truncated */}
          <h2
            style={{
              fontFamily: FONT,
              fontSize: 44,
              fontWeight: 700,
              color: LH.text,
              margin: 0,
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
              textTransform: 'uppercase',
              textShadow: '0 2px 20px rgba(0,0,0,0.5)',
            }}
          >
            {artist.name}
          </h2>

          {/* Stats row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              marginTop: 12,
              transform: isHovered ? 'translateY(0)' : 'translateY(4px)',
              opacity: isHovered ? 1 : 0.7,
              transition: 'transform 300ms cubic-bezier(0.23, 1, 0.32, 1), opacity 300ms ease',
            }}
          >
            {/* Momentum */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <TrendingUp size={12} style={{ color: LH.cyan, transform: 'translateY(1px)' }} />
              <span
                style={{
                  fontFamily: FONT,
                  fontSize: 20,
                  fontWeight: 700,
                  color: (momentum ?? 0) >= 0 ? LH.cyan : LH.negative,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <StatValue value={momentum} format={formatMomentum} skeletonWidth="3rem" />
              </span>
              <span
                style={{
                  fontFamily: FONT,
                  fontSize: 9,
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  color: LH.textMuted,
                }}
              >
                momentum
              </span>
            </div>

            {/* Followers */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <Users size={11} style={{ color: LH.textMuted, transform: 'translateY(1px)' }} />
              <span
                style={{
                  fontFamily: FONT,
                  fontSize: 14,
                  fontWeight: 500,
                  color: LH.text,
                  fontVariantNumeric: 'tabular-nums',
                  opacity: 0.8,
                }}
              >
                {formatFollowers(artist.followers)}
              </span>
            </div>
          </div>
        </div>
      </Link>

      {/* Remove button — top left, appears on hover */}
      {!isLocked && (
        <button
          onClick={(e) => { e.stopPropagation(); e.preventDefault(); onRemove(artist.slot); }}
          aria-label={`Remove ${artist.name} from roster`}
          style={{
            position: 'absolute',
            top: 16,
            left: 16,
            width: 32,
            height: 32,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.6)',
            backdropFilter: 'blur(8px)',
            border: `1px solid rgba(255,255,255,0.1)`,
            color: LH.text,
            cursor: 'pointer',
            zIndex: 5,
            opacity: isHovered ? 0.8 : 0,
            transition: 'opacity 200ms ease, transform 100ms ease',
          }}
          onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.97)'; }}
          onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
        >
          <X size={14} />
        </button>
      )}
    </motion.div>
  );
};

// ── Artist Wall (Horizontal Swipe) ──

const ArtistWall: React.FC<{
  artists: (ResolvedRosterArtistWithSlot | null)[];
  isLocked: boolean;
  onRemove: (slot: number) => void;
}> = ({ artists, isLocked, onRemove }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const filledArtists = artists.filter((a): a is ResolvedRosterArtistWithSlot => a !== null);

  // Count empty slots
  const emptyCount = 5 - filledArtists.length;

  const goTo = useCallback((idx: number) => {
    const max = filledArtists.length + (emptyCount > 0 ? 1 : 0) - 1;
    setActiveIndex(Math.max(0, Math.min(idx, max)));
  }, [filledArtists.length, emptyCount]);

  const totalSlides = filledArtists.length + (emptyCount > 0 ? 1 : 0);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') goTo(activeIndex + 1);
      if (e.key === 'ArrowLeft') goTo(activeIndex - 1);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, goTo]);

  // Touch swipe
  const touchStart = useRef<number | null>(null);
  const handleTouchStart = (e: React.TouchEvent) => { touchStart.current = e.touches[0].clientX; };
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart.current === null) return;
    const diff = touchStart.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) {
      goTo(activeIndex + (diff > 0 ? 1 : -1));
    }
    touchStart.current = null;
  };

  return (
    <div style={{ position: 'relative' }}>
      {/* Section label */}
      <div
        style={{
          padding: '20px 32px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span
            style={{
              fontFamily: FONT,
              fontSize: 10,
              textTransform: 'uppercase',
              letterSpacing: '0.18em',
              color: LH.textDim,
            }}
          >
            Featured
          </span>
          <span
            style={{
              fontFamily: FONT,
              fontSize: 9,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: LH.cyan,
              background: LH.cyanGlow,
              padding: '2px 8px',
            }}
          >
            {filledArtists.length}/5
          </span>
        </div>

        {/* Nav arrows */}
        {totalSlides > 1 && (
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              onClick={() => goTo(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Previous artist"
              style={{
                width: 32,
                height: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(255,255,255,0.04)',
                border: 'none',
                color: activeIndex === 0 ? LH.textDim : LH.text,
                cursor: activeIndex === 0 ? 'default' : 'pointer',
                transition: 'background-color 150ms ease, color 150ms ease',
              }}
              onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.97)'; }}
              onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={() => goTo(activeIndex + 1)}
              disabled={activeIndex >= totalSlides - 1}
              aria-label="Next artist"
              style={{
                width: 32,
                height: 32,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(255,255,255,0.04)',
                border: 'none',
                color: activeIndex >= totalSlides - 1 ? LH.textDim : LH.text,
                cursor: activeIndex >= totalSlides - 1 ? 'default' : 'pointer',
                transition: 'background-color 150ms ease, color 150ms ease',
              }}
              onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.97)'; }}
              onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {/* Swipeable card area */}
      <div
        ref={containerRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        style={{
          position: 'relative',
          overflow: 'hidden',
          minHeight: 520,
        }}
      >
        <AnimatePresence mode="wait">
          {activeIndex < filledArtists.length ? (
            <ArtistCard
              key={filledArtists[activeIndex].id}
              artist={filledArtists[activeIndex]}
              index={activeIndex}
              isActive={true}
              isLocked={isLocked}
              onRemove={onRemove}
            />
          ) : (
            <EmptySlotCard key="empty-slot" emptyCount={emptyCount} />
          )}
        </AnimatePresence>
      </div>

      {/* Dot indicators */}
      {totalSlides > 1 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 8,
            padding: '16px 0',
          }}
        >
          {Array.from({ length: totalSlides }, (_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Go to ${i < filledArtists.length ? filledArtists[i].name : 'empty slots'}`}
              style={{
                width: i === activeIndex ? 24 : 8,
                height: 8,
                background: i === activeIndex ? LH.cyan : 'rgba(255,255,255,0.12)',
                border: 'none',
                cursor: 'pointer',
                transition: 'width 300ms cubic-bezier(0.23, 1, 0.32, 1), background-color 200ms ease',
                padding: 0,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ── Empty Slot Card ──

const EmptySlotCard: React.FC<{ emptyCount: number }> = ({ emptyCount }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: EASING_EXPO }}
    >
      <Link
        to="/market"
        style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div
          style={{
            minHeight: 520,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 20,
            background: isHovered ? 'rgba(0,229,255,0.03)' : LH.surface,
            border: `1px dashed ${isHovered ? LH.cyanGlowStrong : 'rgba(0,229,255,0.12)'}`,
            transition: 'background-color 300ms ease, border-color 300ms ease',
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: `1px solid rgba(0,229,255,0.2)`,
              transition: 'border-color 200ms ease',
            }}
          >
            <Plus size={24} style={{ color: LH.cyan, opacity: 0.6 }} />
          </div>
          <div>
            <div
              style={{
                fontFamily: FONT,
                fontSize: 28,
                fontWeight: 700,
                color: LH.text,
                textAlign: 'center',
                opacity: 0.6,
                textTransform: 'uppercase',
              }}
            >
              {emptyCount} {emptyCount === 1 ? 'Slot' : 'Slots'} Open
            </div>
            <div
              style={{
                fontFamily: FONT,
                fontSize: 12,
                color: LH.textMuted,
                textAlign: 'center',
                marginTop: 8,
              }}
            >
              Sign artists to fill your roster
            </div>
          </div>
          <div
            style={{
              fontFamily: FONT,
              fontSize: 11,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: LH.cyan,
              padding: '10px 24px',
              border: `1px solid rgba(0,229,255,0.3)`,
              marginTop: 8,
              transition: 'background-color 200ms ease',
              background: isHovered ? 'rgba(0,229,255,0.08)' : 'transparent',
            }}
          >
            Browse Artists &rarr;
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

// ── Cinematic Empty State (No artists at all) ──

const CinematicEmptyState: React.FC = () => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8, ease: EASING_EXPO }}
      style={{
        minHeight: 'calc(100vh - 200px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Background atmospheric gradient */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `
            radial-gradient(ellipse 60% 50% at 50% 40%, rgba(0,229,255,0.06) 0%, transparent 70%),
            radial-gradient(ellipse 40% 30% at 30% 60%, rgba(0,229,255,0.03) 0%, transparent 60%)
          `,
          pointerEvents: 'none',
        }}
      />

      <motion.div
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.2, ease: EASING_EXPO }}
        style={{ textAlign: 'center', position: 'relative', zIndex: 1, maxWidth: 480 }}
      >
        {/* Big icon */}
        <div style={{ marginBottom: 32 }}>
          <Trophy size={48} style={{ color: LH.cyan, opacity: 0.4 }} />
        </div>

        <h2
          style={{
            fontFamily: FONT,
            fontSize: 52,
            fontWeight: 700,
            color: LH.text,
            margin: 0,
            lineHeight: 1.05,
            textTransform: 'uppercase',
            letterSpacing: '-0.02em',
          }}
        >
          Build Your Roster
        </h2>

        <p
          style={{
            fontFamily: FONT,
            fontSize: 15,
            color: LH.textMuted,
            margin: '20px 0 0',
            lineHeight: 1.6,
          }}
        >
          Sign 5 artists to compete. Your roster earns points based on real artist momentum
          — streaming growth, cultural gravity, and sustained heat.
        </p>

        <Link
          to="/market"
          style={{ textDecoration: 'none' }}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
        >
          <div
            style={{
              fontFamily: FONT,
              fontSize: 13,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: '#000',
              background: LH.cyan,
              padding: '14px 36px',
              display: 'inline-block',
              marginTop: 32,
              cursor: 'pointer',
              boxShadow: isHovered ? `0 0 30px ${LH.cyanGlow}` : 'none',
              transform: isHovered ? 'scale(1.02)' : 'scale(1)',
              transition: 'box-shadow 300ms ease, transform 200ms ease',
            }}
            onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.97)'; }}
            onMouseUp={(e) => { e.currentTarget.style.transform = isHovered ? 'scale(1.02)' : 'scale(1)'; }}
          >
            Sign Your First Artist
          </div>
        </Link>

        <div
          style={{
            fontFamily: FONT,
            fontSize: 10,
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
            color: LH.textDim,
            marginTop: 20,
          }}
        >
          5 Slots Available
        </div>
      </motion.div>
    </motion.div>
  );
};

// ── Your Staff Section ──

const StaffSection: React.FC<{ subscriptions: Record<string, boolean> }> = ({ subscriptions }) => {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.25, ease: EASING_EXPO }}
      style={{ padding: '24px 32px' }}
    >
      <div className={sectionLabelClass} style={{ marginBottom: 4 }}>Your Staff</div>
      <h2 className={sectionHeadingClass} style={{ margin: '0 0 16px' }}>Team</h2>

      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))' }}>
        {STAFF_MEMBERS.map((staff) => {
          const isHired = staff.price === null || subscriptions[staff.id] === true;
          return (
            <Link
              key={staff.id}
              to="/market"
              style={{ textDecoration: 'none', color: 'inherit' }}
            >
              <div
                className="group relative overflow-hidden rounded-lg transition-colors duration-200"
                style={{
                  background: isHired ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.015)',
                  border: `1px solid ${isHired ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.03)'}`,
                  padding: '14px 14px 12px',
                  opacity: isHired ? 1 : 0.45,
                  filter: isHired ? 'none' : 'grayscale(100%)',
                }}
              >
                <div className="flex items-center gap-3">
                  {/* Avatar */}
                  {staff.headshotUrl ? (
                    <img
                      src={staff.headshotUrl}
                      alt={staff.name}
                      className="rounded-full object-cover"
                      style={{
                        width: 36,
                        height: 36,
                        border: `2px solid ${isHired ? staff.color : 'rgba(255,255,255,0.1)'}`,
                      }}
                    />
                  ) : (
                    <div
                      className="flex items-center justify-center rounded-full text-[13px] font-[700]"
                      style={{
                        width: 36,
                        height: 36,
                        background: `${staff.color}15`,
                        color: staff.color,
                        border: `2px solid ${isHired ? staff.color : 'rgba(255,255,255,0.1)'}`,
                      }}
                    >
                      {staff.name.charAt(0)}
                    </div>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <div className="text-[13px] font-[600] text-text-heading leading-tight">
                      {staff.name}
                    </div>
                    <div className="text-[10px] font-[500] text-text-metadata leading-tight mt-0.5">
                      {staff.role}
                    </div>
                  </div>
                </div>

                {/* Hire gate for non-subscribed */}
                {!isHired && (
                  <div
                    className="mt-2 text-center text-[9px] font-[600] uppercase tracking-[0.1em] rounded py-1"
                    style={{
                      color: staff.color,
                      background: `${staff.color}10`,
                      border: `1px solid ${staff.color}20`,
                    }}
                  >
                    {staff.price}
                  </div>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </motion.section>
  );
};

// ── Deep Analytics Section ──

interface ArtistAnalytics {
  name: string;
  momentum: number;
  acceleration: number;
  culturalGravity: number;
  longevity: number;
  ownership: number;
  contribution: number; // percentage of total points
  slot: number;
}

// Compute roster-level analytics from artist data
function computeRosterAnalytics(artists: ResolvedRosterArtistWithSlot[]): {
  artistBreakdown: ArtistAnalytics[];
  totalMomentum: number;
  avgMomentum: number;
  rosterEfficiency: number;
  diversificationScore: number;
  riskScore: number;
  topContributor: string;
  weakLink: string;
} {
  const breakdown: ArtistAnalytics[] = [];
  let totalMom = 0;

  for (const a of artists) {
    const mom = a.resolvedMomentum ?? 0; // P0-2: nullable VM field — guard math against null/NaN.
    totalMom += mom;
    breakdown.push({
      name: a.name,
      momentum: mom,
      acceleration: a.resolvedAcceleration,
      culturalGravity: a.resolvedCulturalGravity,
      longevity: a.resolvedLongevity,
      ownership: a.resolvedOwnershipPct ?? 0,
      contribution: 0,
      slot: a.slot,
    });
  }

  // Calculate contribution percentages
  for (const b of breakdown) {
    b.contribution = totalMom > 0 ? Math.round((b.momentum / totalMom) * 100) : 0;
  }

  const sorted = [...breakdown].sort((a, b) => b.momentum - a.momentum);
  const avgMom = breakdown.length > 0 ? totalMom / breakdown.length : 0;

  // Efficiency: how close is the avg to the theoretical max (~12)
  const rosterEfficiency = Math.min(Math.round((avgMom / 12) * 100), 100);

  // Diversification: inverse of concentration (HHI-based)
  const hhi = breakdown.reduce((sum, b) => sum + Math.pow(b.contribution / 100, 2), 0);
  const perfectHhi = breakdown.length > 0 ? 1 / breakdown.length : 1;
  const diversificationScore = Math.round((1 - (hhi - perfectHhi) / (1 - perfectHhi)) * 100);

  // Risk: average ownership (higher = more crowded)
  const avgOwnership = breakdown.reduce((s, b) => s + b.ownership, 0) / (breakdown.length || 1);
  const riskScore = Math.min(Math.round(avgOwnership * 3), 100); // Scale 0-100

  // P1-6: removed the Math.random() "mock window history" — it was fabricated and had no
  // consumer. Real per-window history will come from a backend field (logged backlog).

  return {
    artistBreakdown: sorted,
    totalMomentum: totalMom,
    avgMomentum: Math.round(avgMom * 10) / 10,
    rosterEfficiency,
    diversificationScore: Math.max(0, Math.min(diversificationScore, 100)),
    riskScore,
    topContributor: sorted[0]?.name ?? '—',
    weakLink: sorted[sorted.length - 1]?.name ?? '—',
  };
}

// Single stat card used across analytics
const StatTile: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  accentColor?: string;
}> = ({ icon, label, value, sub, accentColor = LH.cyan }) => (
  <div
    className="rounded-lg"
    style={{
      background: 'rgba(255,255,255,0.02)',
      border: '1px solid rgba(255,255,255,0.04)',
      padding: '14px 16px',
    }}
  >
    <div className="flex items-center gap-2 mb-2">
      {icon}
      <span className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata">{label}</span>
    </div>
    <div className="text-[22px] font-[700] tracking-[-0.02em] tabular-nums" style={{ color: accentColor }}>
      {value}
    </div>
    {sub && <div className="text-[10px] text-text-metadata mt-0.5">{sub}</div>}
  </div>
);

const DeepAnalyticsSection: React.FC<{
  artists: ResolvedRosterArtistWithSlot[];
  realized?: RealizedRoster | null;
}> = ({ artists, realized }) => {
  const analytics = useMemo(() => computeRosterAnalytics(artists), [artists]);

  if (artists.length === 0) return null;

  const barColors = [LH.cyan, '#27A6FF', '#A78BFA', '#00C48C', '#FFC84A'];
  const radarData = analytics.artistBreakdown.slice(0, 5).map(a => ({
    name: a.name.split(' ')[0], // First name only for radar labels
    acceleration: a.acceleration,
    culturalGravity: a.culturalGravity,
    longevity: a.longevity / 10, // Normalize to same scale
  }));

  const contributionData = analytics.artistBreakdown.map(a => ({
    name: a.name.length > 12 ? a.name.slice(0, 11) + '…' : a.name,
    fullName: a.name,
    points: Math.round(a.momentum * 10) / 10,
    pct: a.contribution,
  }));

  const axisTickStyle = { fontSize: 10, fill: 'rgba(255,255,255,0.35)' };

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.3, ease: EASING_EXPO }}
      style={{ padding: '32px 32px 48px' }}
    >
      {/* Section heading */}
      <div className={sectionLabelClass} style={{ marginBottom: 4 }}>Deep Analytics</div>
      <h2 className={sectionHeadingClass} style={{ margin: '0 0 6px' }}>Roster Intelligence</h2>
      <p className="text-[12px] text-text-metadata leading-relaxed mb-6" style={{ maxWidth: 520 }}>
        Granular performance decomposition across your roster. Every signal, every edge, every vulnerability.
      </p>

      {/* ── Realized Competition Value (this Daily) — Momentum → A&R Alpha → Motion ── */}
      {realized && (
        <div className="mb-6 grid grid-cols-1 gap-3 lg:grid-cols-2">
          {/* Roster-level realized sequence */}
          <div
            className="rounded-lg p-4"
            style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}
          >
            <div className="mb-3 flex items-center gap-2">
              <Trophy size={13} style={{ color: LH.cyan }} />
              <span className="text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                Roster Motion — This Daily
              </span>
            </div>
            {/* P1-1: these are roster aggregates — total / average / total — NOT a single
                Momentum × A&R Alpha product. The per-pick sequence component would imply
                momentumTotal × arAlphaAvg = motionTotal, which is false (Motion is summed
                per pick). Present them as labeled aggregates; the per-pick table below keeps
                the true per-pick identity. */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                  Roster Momentum{' '}
                  <span className="normal-case tracking-normal text-text-dim">(sum of picks)</span>
                </span>
                <span className="text-[15px] font-[700] tabular-nums text-text-heading">
                  {realized.momentumTotal.toFixed(1)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                  Avg A&amp;R Alpha{' '}
                  <span className="normal-case tracking-normal text-text-dim">(roster average)</span>
                </span>
                <span className="text-[15px] font-[700] tabular-nums text-brand-accent">
                  {realized.arAlphaAvg.toFixed(2)}×
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between border-t border-border-subtle pt-2">
                <span className="text-[11px] font-[700] uppercase tracking-[0.1em] text-text-heading">
                  Roster Motion{' '}
                  <span className="normal-case tracking-normal font-[400] text-text-dim">(sum of picks)</span>
                </span>
                <span className="text-[18px] font-[800] tabular-nums text-text-heading">
                  {realized.motionTotal.toFixed(1)}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-text-muted">
                Motion is summed per pick — each pick&rsquo;s Momentum × A&amp;R Alpha — not the product
                of these roster totals. Momentum measures the artists; Motion measures the label.
              </p>
            </div>
          </div>

          {/* Per-pick realized A&R Alpha × Motion */}
          <div
            className="overflow-hidden rounded-lg"
            style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}
          >
            <div
              className="grid gap-2 px-4 py-2 text-[9px] font-[600] uppercase tracking-[0.12em] text-text-metadata"
              style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr', borderBottom: '1px solid rgba(255,255,255,0.03)' }}
            >
              <div>Artist</div>
              <div className="text-right">Momentum</div>
              <div className="text-right">A&R Alpha</div>
              <div className="text-right">Motion</div>
            </div>
            {artists.map((a, i) => {
              const r = realized.byArtistId[a.id];
              return (
                <div
                  key={a.slot}
                  className="grid items-center gap-2 px-4 py-2.5"
                  style={{
                    gridTemplateColumns: '2fr 1fr 1fr 1fr',
                    borderBottom: i < artists.length - 1 ? '1px solid rgba(255,255,255,0.02)' : 'none',
                  }}
                >
                  <span className="text-[13px] font-[600] text-text-heading">{a.name}</span>
                  <span className="text-right text-[12px] tabular-nums text-text-primary" style={{ opacity: 0.7 }}>
                    {r ? r.momentumScore.toFixed(1) : '—'}
                  </span>
                  <span className="text-right text-[12px] font-[600] tabular-nums text-brand-accent">
                    {r ? `${r.arAlpha.toFixed(2)}×` : '—'}
                  </span>
                  <span className="text-right text-[13px] font-[700] tabular-nums text-text-heading">
                    {r ? r.motionScore.toFixed(1) : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Stat Tiles Row ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-6">
        <StatTile
          icon={<Gauge size={13} style={{ color: LH.cyan }} />}
          label="Roster Efficiency"
          value={`${analytics.rosterEfficiency}%`}
          sub={`${analytics.avgMomentum} avg momentum`}
        />
        <StatTile
          icon={<BarChart3 size={13} style={{ color: '#A78BFA' }} />}
          label="Diversification"
          value={`${analytics.diversificationScore}%`}
          sub={analytics.diversificationScore > 70 ? 'Well balanced' : 'Concentrated'}
          accentColor="#A78BFA"
        />
        <StatTile
          icon={<Target size={13} style={{ color: '#FFC84A' }} />}
          label="Crowd Risk"
          value={`${analytics.riskScore}%`}
          sub={analytics.riskScore < 30 ? 'Low ownership' : 'High ownership'}
          accentColor={analytics.riskScore > 50 ? LH.negative : '#FFC84A'}
        />
        <StatTile
          icon={<Zap size={13} style={{ color: '#00C48C' }} />}
          label="Top Contributor"
          value={analytics.topContributor.split(' ')[0]}
          sub={`${analytics.artistBreakdown[0]?.contribution ?? 0}% of total points`}
          accentColor="#00C48C"
        />
      </div>

      {/* ── Two-Column Charts ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

        {/* Contribution Breakdown (Horizontal Bar) */}
        <div
          className="rounded-lg"
          style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', padding: '20px 16px 12px' }}
        >
          <div className="flex items-center gap-2 mb-4">
            <Activity size={13} style={{ color: LH.cyan }} />
            <span className="text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
              Point Contribution
            </span>
          </div>
          <div style={{ width: '100%', height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={contributionData} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" horizontal={false} />
                <XAxis type="number" tick={axisTickStyle} axisLine={false} tickLine={false} tickFormatter={(v: number) => `+${v}`} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.6)', fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  width={90}
                />
                <Tooltip
                  contentStyle={{ background: '#111', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 4, fontSize: 12, color: '#fff' }}
                  formatter={(value: number) => [`+${value}`, 'Points']}
                  labelFormatter={() => ''}
                />
                <Bar dataKey="points" radius={[0, 3, 3, 0]} barSize={16}>
                  {contributionData.map((_, i) => (
                    <Cell key={i} fill={barColors[i % barColors.length]} fillOpacity={0.7} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Composite Radar — Acceleration / Cultural Gravity / Longevity */}
        <div
          className="rounded-lg"
          style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', padding: '20px 16px 12px' }}
        >
          <div className="flex items-center gap-2 mb-4">
            <Target size={13} style={{ color: '#A78BFA' }} />
            <span className="text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
              Scoring Dimensions
            </span>
          </div>
          <div style={{ width: '100%', height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="70%">
                <PolarGrid stroke="rgba(255,255,255,0.06)" />
                <PolarAngleAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.5)' }}
                />
                <PolarRadiusAxis
                  tick={{ fontSize: 8, fill: 'rgba(255,255,255,0.25)' }}
                  domain={[0, 15]}
                  axisLine={false}
                />
                <Radar name="Acceleration" dataKey="acceleration" stroke={LH.cyan} fill={LH.cyan} fillOpacity={0.15} strokeWidth={1.5} />
                <Radar name="Cultural Gravity" dataKey="culturalGravity" stroke="#A78BFA" fill="#A78BFA" fillOpacity={0.1} strokeWidth={1.5} />
                <Radar name="Longevity" dataKey="longevity" stroke="#00C48C" fill="#00C48C" fillOpacity={0.08} strokeWidth={1.5} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          {/* Legend */}
          <div className="flex items-center justify-center gap-4 mt-1">
            {[
              { label: 'Accel', color: LH.cyan },
              { label: 'Gravity', color: '#A78BFA' },
              { label: 'Longevity', color: '#00C48C' },
            ].map(l => (
              <div key={l.label} className="flex items-center gap-1.5">
                <div className="w-2 h-2 rounded-full" style={{ background: l.color }} />
                <span className="text-[9px] font-[500] uppercase tracking-[0.08em] text-text-metadata">{l.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Per-Artist Detail Table ── */}
      <div
        className="rounded-lg overflow-hidden"
        style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}
      >
        <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
          <BarChart3 size={13} style={{ color: LH.cyan }} />
          <span className="text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
            Artist-Level Decomposition
          </span>
        </div>

        {/* Header */}
        <div
          className="grid gap-2 px-4 py-2 text-[9px] font-[600] uppercase tracking-[0.12em] text-text-metadata"
          style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 1fr 1fr', borderBottom: '1px solid rgba(255,255,255,0.03)' }}
        >
          <div>Artist</div>
          <div className="text-right">Momentum</div>
          <div className="text-right">Accel</div>
          <div className="text-right">Gravity</div>
          <div className="text-right">Longevity</div>
          <div className="text-right">Ownership</div>
          <div className="text-right">Contribution</div>
        </div>

        {/* Rows */}
        {analytics.artistBreakdown.map((a, i) => (
          <Link
            key={a.slot}
            to={getArtistProfileUrl(a.name)}
            className="grid gap-2 px-4 py-2.5 transition-colors duration-150 hover:bg-white/[0.02]"
            style={{
              gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr 1fr 1fr',
              borderBottom: i < analytics.artistBreakdown.length - 1 ? '1px solid rgba(255,255,255,0.02)' : 'none',
              textDecoration: 'none',
              color: 'inherit',
            }}
          >
            <div className="flex items-center gap-2">
              <span
                className="text-[9px] font-[700] tabular-nums"
                style={{ color: barColors[i % barColors.length], minWidth: 14 }}
              >
                #{a.slot}
              </span>
              <span className="text-[13px] font-[600] text-text-heading">{a.name}</span>
            </div>
            <div className="text-right text-[13px] font-[700] tabular-nums" style={{ color: a.momentum >= 0 ? LH.cyan : LH.negative }}>
              {formatMomentum(a.momentum)}
            </div>
            <div className="text-right text-[12px] tabular-nums text-text-primary" style={{ opacity: 0.7 }}>
              {a.acceleration.toFixed(1)}
            </div>
            <div className="text-right text-[12px] tabular-nums text-text-primary" style={{ opacity: 0.7 }}>
              {a.culturalGravity.toFixed(1)}
            </div>
            <div className="text-right text-[12px] tabular-nums text-text-primary" style={{ opacity: 0.7 }}>
              {a.longevity}
            </div>
            <div
              className="text-right text-[12px] font-[600] tabular-nums"
              style={{ color: a.ownership > 20 ? '#FFC84A' : a.ownership > 10 ? 'rgba(255,255,255,0.5)' : '#00C48C' }}
            >
              {a.ownership}%
            </div>
            <div className="text-right">
              {/* Mini contribution bar */}
              <div className="flex items-center justify-end gap-2">
                <div className="h-1.5 rounded-full" style={{ width: `${Math.max(a.contribution, 4)}%`, maxWidth: 60, background: barColors[i % barColors.length], opacity: 0.6 }} />
                <span className="text-[11px] font-[600] tabular-nums text-text-metadata">{a.contribution}%</span>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* ── Footnote ── */}
      <div className="mt-4 text-[10px] text-text-metadata leading-relaxed" style={{ opacity: 0.5 }}>
        Momentum = Acceleration × 0.40 + Cultural Gravity × 0.35 + (Longevity / 10) × 0.25.
        Roster Efficiency measures average momentum against theoretical max.
        Diversification uses inverse HHI. Crowd Risk scales with average ownership.
      </div>
    </motion.section>
  );
};

// ── Label Legacy Section ──
// P1-6 / ruling R2: the entire seededRandom legacy generator (career earnings, peak,
// avg/day, Top Earners ranking, Hall of Fame) is removed. No fabricated number survives.
// The section is a dormant launch-reveal surface — the vault opens at The Invitational.

const LabelLegacySection: React.FC<{
  /** Real, server-backed count of scored Dailies this label has competed in. */
  windowsCompeted: number;
}> = ({ windowsCompeted }) => {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.35, ease: EASING_EXPO }}
      style={{ padding: '32px 32px 48px' }}
    >
      {/* Header */}
      <div className={sectionLabelClass} style={{ marginBottom: 4 }}>Label Legacy</div>
      <h2 className={sectionHeadingClass} style={{ margin: '0 0 6px' }}>Career Archives</h2>

      {/* Dormant vault — ruling R2. Career earnings, all-time top earners, and the hall of
          fame were fabricated (seededRandom) and are removed entirely. This is now a
          launch-reveal surface: the vault opens at The Invitational. The only number shown
          is real — the server-backed count of scored Dailies. Digital Brutalist: sharp
          frame, no rounded "placeholder grey-box" energy. */}
      <div
        className="relative overflow-hidden border border-border-default"
        style={{ background: 'rgba(255,255,255,0.015)' }}
      >
        {/* Brutalist corner brackets */}
        <div className="pointer-events-none absolute left-0 top-0 h-5 w-5 border-l-2 border-t-2 border-brand-accent/60" />
        <div className="pointer-events-none absolute right-0 top-0 h-5 w-5 border-r-2 border-t-2 border-brand-accent/60" />
        <div className="pointer-events-none absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-brand-accent/60" />
        <div className="pointer-events-none absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-brand-accent/60" />

        <div className="flex flex-col items-center px-6 py-12 text-center md:px-10 md:py-16">
          <div className="flex items-center gap-2 text-[10px] font-[700] uppercase tracking-[0.26em] text-brand-accent">
            <Lock size={12} strokeWidth={2.5} />
            The Vault
          </div>
          <h3 className="mt-4 text-[22px] font-[800] tracking-[-0.02em] text-text-heading md:text-[27px]">
            Legacy begins with the Founding Season
          </h3>
          <p className="mt-3 max-w-[460px] text-[13px] leading-relaxed text-text-muted">
            Career earnings, all-time top earners, and your hall of fame stay sealed until
            The Invitational. Every Daily you compete is on the record now — the vault opens
            when the Founding Season closes.
          </p>

          {/* Real-backed fields only (P1-5 truthful scope). */}
          <div className="mt-9 flex items-stretch border border-border-default">
            <div className="border-r border-border-default px-5 py-3 text-left">
              {/* P3-6: scope the counter truthfully. With the clean-slate disposition pending at
                  season open, scored windows so far are PRESEASON — never let them read as
                  career/season data. */}
              <div className="text-[9px] font-[700] uppercase tracking-[0.16em] text-text-metadata">
                Preseason Windows Competed
              </div>
              <div className="mt-1 text-[20px] font-[800] tabular-nums text-text-heading">
                {windowsCompeted}
              </div>
            </div>
            <div className="flex flex-col justify-center px-5 py-3 text-left">
              <div className="text-[9px] font-[700] uppercase tracking-[0.16em] text-text-metadata">
                Vault Status
              </div>
              <div className="mt-1 text-[12px] font-[700] uppercase tracking-[0.1em] text-brand-accent">
                Sealed · The Invitational
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
};

// ── Removal Confirmation Overlay ──

const RemovalOverlay: React.FC<{
  artist: ResolvedRosterArtistWithSlot;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ artist, onConfirm, onCancel }) => {
  const overlayRef = useRef<HTMLDivElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const imageUrl = getArtistImageUrl(artist);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onCancel(); return; }
      if (e.key === 'Tab' && overlayRef.current) {
        const btns = overlayRef.current.querySelectorAll<HTMLElement>('button');
        if (btns.length === 0) return;
        const first = btns[0];
        const last = btns[btns.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', handleKey);
    keepRef.current?.focus();
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [onCancel]);

  return (
    <motion.div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Confirm dropping ${artist.name}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onCancel}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        background: 'rgba(0,0,0,0.92)',
        backdropFilter: 'blur(8px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
      }}
    >
      <motion.div
        initial={{ y: 20, opacity: 0, scale: 0.96 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: EASING_EXPO }}
        onClick={(e) => e.stopPropagation()}
        style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}
      >
        {/* Artist image — grayscale, cinematic */}
        {imageUrl ? (
          <div
            style={{
              width: 240,
              height: 320,
              backgroundImage: `url(${imageUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center top',
              filter: 'grayscale(100%) brightness(0.5)',
            }}
          />
        ) : (
          <div style={{ width: 240, height: 320, background: '#111' }}>
            <ArtistImage
              artistName={artist.name}
              size="lg"
              alt={artist.name}
              style={{ width: 240, height: 320, objectFit: 'cover', filter: 'grayscale(100%) brightness(0.5)' }}
            />
          </div>
        )}

        <h2
          style={{
            fontFamily: FONT,
            fontSize: 32,
            fontWeight: 700,
            textTransform: 'uppercase',
            color: LH.text,
            margin: 0,
          }}
        >
          Drop This Artist?
        </h2>

        <span
          style={{
            fontFamily: FONT,
            fontSize: 11,
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
            color: LH.cyan,
          }}
        >
          {artist.name}
        </span>

        <p
          style={{
            fontFamily: FONT,
            fontSize: 13,
            color: LH.textMuted,
            margin: 0,
          }}
        >
          Once dropped, this slot opens for signing.
        </p>

        <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
          <button
            ref={keepRef}
            onClick={onCancel}
            style={{
              fontFamily: FONT,
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              height: 44,
              padding: '0 24px',
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.12)',
              color: LH.text,
              cursor: 'pointer',
              fontWeight: 600,
            }}
            onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.97)'; }}
            onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
          >
            Keep Them
          </button>
          <button
            onClick={onConfirm}
            style={{
              fontFamily: FONT,
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              height: 44,
              padding: '0 24px',
              background: LH.cyan,
              border: 'none',
              color: '#000',
              cursor: 'pointer',
              fontWeight: 600,
            }}
            onMouseDown={(e) => { e.currentTarget.style.transform = 'scale(0.97)'; }}
            onMouseUp={(e) => { e.currentTarget.style.transform = 'scale(1)'; }}
          >
            Drop Artist
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

// ── Narrative Event Feed for Roster ──

const EVENT_TYPE_ICONS: Record<string, React.ReactNode> = {
  interview: <MessageCircle size={12} />,
  major_interview: <MessageCircle size={12} />,
  feature: <Radio size={12} />,
  review: <Radio size={12} />,
  controversy: <Flame size={12} />,
  collaboration: <Users size={12} />,
  award: <Award size={12} />,
  viral: <Zap size={12} />,
  viral_moment: <Zap size={12} />,
  release_adjacent: <Music size={12} />,
  release_event: <Music size={12} />,
  cultural_moment: <Activity size={12} />,
  tour_announcement: <Target size={12} />,
  beef: <Flame size={12} />,
  legal: <AlertCircle size={12} />,
};

const EVENT_TYPE_COLORS: Record<string, string> = {
  interview: '#00E5FF',
  major_interview: '#00E5FF',
  feature: '#a78bfa',
  review: '#a78bfa',
  controversy: '#FF4444',
  collaboration: '#00C48C',
  award: '#FFC84A',
  viral: '#00E5FF',
  viral_moment: '#00E5FF',
  release_adjacent: '#00C48C',
  release_event: '#00C48C',
  cultural_moment: '#FFC84A',
  tour_announcement: '#FFC84A',
  beef: '#FF4444',
  legal: '#FF4444',
};

const STATUS_LABEL: Record<string, string> = {
  active: 'Active',
  decaying: 'Fading',
  confirmed: 'Confirmed',
  inactive: 'Inactive',
};

// FE-03 Unit 5: a roster narrative fetch must TERMINATE. The hook is honest
// (loading → ok/unavailable/error), but a LIVE backend that stalls without resolving
// or rejecting leaves SWR's isLoading stuck true → a perpetual "Loading <artist>…"
// spinner under the LIVE badge. Bound it: after this window, surface an explicit,
// quiet failure instead of an infinite spinner (SWR keeps retrying underneath).
const NARRATIVE_LOAD_TIMEOUT_MS = 10000;

// Individual artist narrative row — must be its own component so the hook call is unconditional
const ArtistNarrativeRow: React.FC<{
  artistId: string;
  artistName: string;
  imageUrl: string | null;
}> = ({ artistId, artistName, imageUrl }) => {
  const { data, fetchState } = useNarrativeContribution(artistId);
  const [loadTimedOut, setLoadTimedOut] = useState(false);

  // Reset/arm the bound whenever the fetch state changes. Only loading is bounded;
  // any terminal state clears it. If the fetch later resolves, fetchState leaves
  // 'loading' → this clears loadTimedOut and the real data/empty render takes over.
  useEffect(() => {
    if (fetchState !== 'loading') {
      setLoadTimedOut(false);
      return;
    }
    const timer = setTimeout(() => setLoadTimedOut(true), NARRATIVE_LOAD_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [fetchState]);

  // Bounded loading — spinner only while genuinely loading AND within the timeout.
  if (fetchState === 'loading' && !loadTimedOut) {
    return (
      <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <Loader2 size={14} style={{ color: LH.textDim }} className="animate-spin" />
        <span style={{ fontFamily: FONT, fontSize: 11, color: LH.textDim }}>Loading {artistName}…</span>
      </div>
    );
  }

  // Explicit failure — a real fetch error, or loading that never terminated. Never a
  // silent disappearance, never an infinite spinner. ('unavailable'/404 is a genuine
  // no-data case and falls through to the empty render below.)
  if (fetchState === 'error' || (fetchState === 'loading' && loadTimedOut)) {
    return (
      <div style={{ padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
        <AlertCircle size={14} style={{ color: LH.textDim }} />
        <span style={{ fontFamily: FONT, fontSize: 11, color: LH.textDim }}>
          Couldn’t load {artistName} — retrying
        </span>
      </div>
    );
  }

  if (!data || data.active_events.length === 0) return null;

  return (
    <>
      {data.active_events.map((event: NarrativeEvent) => {
        const eventColor = EVENT_TYPE_COLORS[event.event_type] || LH.textMuted;
        const icon = EVENT_TYPE_ICONS[event.event_type] || <Activity size={12} />;
        const timeAgo = (() => {
          try {
            const diff = Date.now() - new Date(event.started_at).getTime();
            const hours = Math.floor(diff / (1000 * 60 * 60));
            if (hours < 1) return 'Just now';
            if (hours < 24) return `${hours}h ago`;
            const days = Math.floor(hours / 24);
            return `${days}d ago`;
          } catch { return '—'; }
        })();

        return (
          <div
            key={event.id}
            style={{
              padding: '12px 16px',
              borderBottom: `1px solid ${LH.border}`,
              display: 'flex',
              alignItems: 'flex-start',
              gap: 12,
              transition: 'background-color 150ms ease',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'transparent'; }}
          >
            {/* Artist image */}
            <div style={{ position: 'relative', flexShrink: 0 }}>
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={artistName}
                  style={{
                    width: 36,
                    height: 36,
                    objectFit: 'cover',
                    border: `1px solid rgba(255,255,255,0.08)`,
                  }}
                />
              ) : (
                <div style={{ width: 36, height: 36, background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <ArtistImage artistName={artistName} size="sm" alt={artistName} style={{ width: 36, height: 36, objectFit: 'cover' }} />
                </div>
              )}
              {/* Type icon badge */}
              <div
                style={{
                  position: 'absolute',
                  bottom: -4,
                  right: -4,
                  width: 20,
                  height: 20,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: LH.surface,
                  border: `1px solid ${LH.border}`,
                  color: eventColor,
                }}
              >
                {icon}
              </div>
            </div>

            {/* Content */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 3 }}>
                <span style={{ fontFamily: FONT, fontSize: 12, fontWeight: 700, color: LH.text }}>{artistName}</span>
                <span style={{ fontFamily: FONT, fontSize: 9, color: LH.textDim, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Clock size={9} /> {timeAgo}
                </span>
              </div>
              <p style={{ fontFamily: FONT, fontSize: 11, color: 'rgba(255,255,255,0.6)', margin: 0, lineHeight: 1.5 }}>
                {event.label}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
                <span
                  style={{
                    fontFamily: FONT,
                    fontSize: 8,
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    padding: '2px 6px',
                    background: `${eventColor}15`,
                    color: eventColor,
                    border: `1px solid ${eventColor}25`,
                  }}
                >
                  {event.event_type.replace(/_/g, ' ')}
                </span>
                <span
                  style={{
                    fontFamily: FONT,
                    fontSize: 8,
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: event.status === 'active' ? LH.cyan : event.status === 'confirmed' ? '#00C48C' : LH.textDim,
                  }}
                >
                  {STATUS_LABEL[event.status] || event.status}
                </span>
                {event.contribution > 0 && (
                  <span
                    style={{
                      fontFamily: FONT,
                      fontSize: 10,
                      fontWeight: 700,
                      color: LH.cyan,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    +{event.contribution.toFixed(1)}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
};

const RosterNarrativeFeed: React.FC<{
  artists: ResolvedRosterArtistWithSlot[];
}> = ({ artists }) => {
  if (artists.length === 0) return null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3, ease: EASING_EXPO }}
      style={{ padding: '24px 32px' }}
    >
      <div className={sectionLabelClass} style={{ marginBottom: 4 }}>Intelligence</div>
      <h2 className={sectionHeadingClass} style={{ margin: '0 0 16px' }}>Narrative Events</h2>

      <div
        style={{
          background: LH.surface,
          border: `1px solid ${LH.border}`,
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '12px 16px',
            borderBottom: `1px solid ${LH.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'rgba(255,255,255,0.015)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Radio size={14} style={{ color: LH.cyan }} />
            <span
              style={{
                fontFamily: FONT,
                fontSize: 10,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.12em',
                color: LH.text,
              }}
            >
              Roster Narrative Feed
            </span>
          </div>
          <span
            style={{
              fontFamily: FONT,
              fontSize: 9,
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
              color: LH.cyan,
              background: LH.cyanGlow,
              padding: '2px 8px',
            }}
          >
            Live
          </span>
        </div>

        {/* Event rows — one component per artist to keep hooks unconditional */}
        {artists.map((artist) => (
          <ArtistNarrativeRow
            key={artist.id}
            artistId={artist.id}
            artistName={artist.name}
            imageUrl={getArtistImageUrl(artist)}
          />
        ))}

        {/* Empty state hint */}
        <div
          style={{
            padding: '20px 16px',
            textAlign: 'center',
            fontFamily: FONT,
            fontSize: 11,
            color: LH.textDim,
          }}
        >
          Narrative events from interviews, features, viral moments, and cultural shifts affecting your roster artists appear here.
        </div>
      </div>
    </motion.section>
  );
};

// ── Released Animation Overlay ──

const ReleasedOverlay: React.FC<{
  artistName: string;
  imageUrl: string | null;
  onComplete: () => void;
}> = ({ artistName, imageUrl, onComplete }) => {
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    const timer = setTimeout(onComplete, 2200);
    return () => {
      document.body.style.overflow = '';
      clearTimeout(timer);
    };
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        background: 'rgba(0,0,0,0.95)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        gap: 24,
      }}
    >
      {/* Artist image — desaturates and shrinks away */}
      {imageUrl && (
        <motion.div
          initial={{ scale: 1, filter: 'grayscale(0%) brightness(0.8)' }}
          animate={{ scale: 0.85, filter: 'grayscale(100%) brightness(0.25)' }}
          transition={{ duration: 1.4, ease: [0.23, 1, 0.32, 1] }}
          style={{
            width: 200,
            height: 260,
            backgroundImage: `url(${imageUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center top',
          }}
        />
      )}

      {/* RELEASED stamp */}
      <motion.div
        initial={{ opacity: 0, scale: 1.3, y: -10 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [1.3, 1, 1, 0.95], y: [-10, 0, 0, 10] }}
        transition={{ duration: 2, times: [0, 0.2, 0.7, 1], ease: [0.23, 1, 0.32, 1] }}
        style={{
          fontFamily: FONT,
          fontSize: 44,
          fontWeight: 700,
          textTransform: 'uppercase',
          letterSpacing: '0.08em',
          color: LH.negative,
          textShadow: '0 0 40px rgba(255,68,68,0.4)',
        }}
      >
        Released
      </motion.div>

      {/* Artist name */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: [0, 0.6, 0.6, 0], y: [8, 0, 0, -4] }}
        transition={{ duration: 2, times: [0, 0.25, 0.65, 1], ease: [0.23, 1, 0.32, 1] }}
        style={{
          fontFamily: FONT,
          fontSize: 12,
          textTransform: 'uppercase',
          letterSpacing: '0.18em',
          color: LH.textMuted,
        }}
      >
        {artistName}
      </motion.div>

      {/* Red line sweep — cinematic punctuation */}
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: [0, 1, 1, 0] }}
        transition={{ duration: 1.8, times: [0, 0.3, 0.6, 1], ease: [0.23, 1, 0.32, 1] }}
        style={{
          position: 'absolute',
          top: '50%',
          left: '15%',
          right: '15%',
          height: 1,
          background: `linear-gradient(90deg, transparent, ${LH.negative}, transparent)`,
          opacity: 0.3,
          transformOrigin: 'center',
        }}
      />
    </motion.div>
  );
};

// ── Main RosterPage ──

export const RosterPage: React.FC = () => {
  const { user, profile } = useAuth();
  const { roster, rosterArtists, isLocked, weekId, removeArtist, loading, error } = useRoster();
  const { subscriptions } = useSubscriptions();
  const { data: rosterWindows } = useRosterWindows(roster?.id);
  const { data: currentWindow } = useCurrentWindow();
  const { artists: allArtists } = useAllArtists();

  // Realized A&R Alpha / Motion from the most recent scored Daily (contract §4.5).
  const realizedRoster = useMemo(() => buildRealizedRoster(rosterWindows), [rosterWindows]);
  const [removingSlot, setRemovingSlot] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingDrop, setPendingDrop] = useState<{ artist: ResolvedRosterArtistWithSlot; slot: number } | null>(null);
  const [releasedArtist, setReleasedArtist] = useState<{ name: string; imageUrl: string | null } | null>(null);

  const artistLookup = useMemo(() => {
    const lookup = new Map<string, (typeof allArtists)[number]>();

    for (const artist of allArtists) {
      for (const key of getArtistKeys(artist)) {
        if (!lookup.has(key)) {
          lookup.set(key, artist);
        }
      }
    }

    return lookup;
  }, [allArtists]);

  const resolvedRosterArtists = useMemo<ResolvedRosterArtistWithSlot[]>(() => {
    return rosterArtists.map((artist) => {
      const resolved = artistLookup.get(normalizeArtistName(artist.name)) ?? getDirectoryArtist(artist.name);

      return {
        ...(artist as RosterArtistWithSlot),
        // P0-2: `?? null` (not `?? 0`) — unresolved artist renders "—", never a fake "+0.0 / 0%".
        // A genuinely-resolved 0 (e.g. 0% ownership with few users) stays 0.
        resolvedMomentum: resolved?.momentum ?? null,
        resolvedSparklineData: resolved?.sparklineData ?? [50, 55, 52, 58, 60, 63, 65],
        resolvedAcceleration: resolved?.acceleration ?? 0,
        resolvedCulturalGravity: resolved?.culturalGravity ?? 0,
        resolvedLongevity: resolved?.longevity ?? 0,
        resolvedOwnershipPct: resolved?.ownershipPct ?? null,
      };
    });
  }, [artistLookup, rosterArtists]);

  const handleRemove = useCallback((slot: number) => {
    const artist = resolvedRosterArtists.find(a => a.slot === slot);
    if (artist) {
      setPendingDrop({ artist, slot });
    }
  }, [resolvedRosterArtists]);

  const handleConfirmDrop = useCallback(async () => {
    if (!pendingDrop) return;
    const { artist, slot } = pendingDrop;
    const artistImageUrl = getArtistImageUrl(artist);
    setPendingDrop(null);
    setRemovingSlot(slot);
    setActionError(null);
    const result = await removeArtist(slot);
    if (!result.success) {
      setActionError(result.error || 'Failed to remove artist');
    } else {
      // Trigger released animation
      setReleasedArtist({ name: artist.name, imageUrl: artistImageUrl });
      const addToTicker = (window as unknown as Record<string, unknown>).__addSignToTicker as
        ((label: string, artistName: string, eventType?: string) => void) | undefined;
      if (addToTicker) {
        addToTicker(profile?.display_name || 'A label', artist.name, 'dropped');
      }
    }
    setRemovingSlot(null);
  }, [pendingDrop, removeArtist, profile]);

  // Build 5-slot array
  const slots = Array.from({ length: 5 }, (_, i) => {
    const slotNum = i + 1;
    const found = resolvedRosterArtists.find(a => a.slot === slotNum);
    return found ?? null;
  });

  const labelName = profile?.display_name || profile?.handle || 'Your Label';
  const cycleLabel = formatCycleLabel(weekId);
  const activeCount = rosterArtists.length;

  // Compute total points from roster artist momentum (projected)
  const totalPoints = useMemo(() => {
    return resolvedRosterArtists.reduce((sum, artist) => {
      return sum + (artist.resolvedMomentum ?? 0); // P0-2: nullable VM field — guard sum.
    }, 0);
  }, [resolvedRosterArtists]);

  // Window delta — same as total for now (single window)
  const deltaPoints = totalPoints;

  // Build chart data from real rosterWindows (same source as HomePage Performance Timeline)
  const realWindowData = useMemo(() => {
    if (!rosterWindows || rosterWindows.length === 0) return undefined;
    const currentWinNum = Math.max(1, currentWindow?.window_number ?? (rosterWindows.length + 1));
    const historicalPoints = rosterWindows
      .map((ws) => Math.round(ws.total_points * 10) / 10);
    const startNum = Math.max(1, currentWinNum - historicalPoints.length);
    // P1-6 (R1): real scored windows only — the projection is shown as the header
    // "Projected Momentum" number, never drawn into the history line.
    const series = historicalPoints.map((points, i) => ({
      window: `W${startNum + i}`,
      points,
    }));
    return series;
  }, [rosterWindows, currentWindow?.window_number]);

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh', background: LH.bg }}>
        <Loader2 size={32} style={{ color: LH.cyan }} className="animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{ background: LH.bg, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <h2
            style={{
              fontFamily: FONT,
              fontSize: 36,
              fontWeight: 700,
              color: LH.text,
              textTransform: 'uppercase',
              margin: 0,
            }}
          >
            Sign in to compete.
          </h2>
          <Link
            to="/login"
            style={{
              fontFamily: FONT,
              fontSize: 13,
              color: LH.cyan,
              marginTop: 16,
              display: 'inline-block',
            }}
          >
            Sign in &rarr;
          </Link>
        </div>
      </div>
    );
  }

  // Empty roster — cinematic CTA
  if (activeCount === 0) {
    return (
      <div style={{ background: LH.bg, minHeight: '100vh' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 32px 0' }}>
          <LabelIdentityHeader
            labelName={labelName}
            rank={null}
            cycleLabel={cycleLabel}
            isLocked={isLocked}
            rosterCount={0}
            totalPoints={0}
          />
        </div>
        <CinematicEmptyState />
      </div>
    );
  }

  return (
    <div className="bg-bg-primary min-h-screen">
      {/* Header */}
      <div className="max-w-[1200px] mx-auto px-8 pt-8">
        <LabelIdentityHeader
          labelName={labelName}
          rank={null}
          cycleLabel={cycleLabel}
          isLocked={isLocked}
          rosterCount={activeCount}
          totalPoints={totalPoints}
        />
      </div>

      {/* Error */}
      {(error || actionError) && (
        <div className="max-w-[1200px] mx-auto px-8">
          <div className="rounded-lg bg-brand-negative/8 border border-brand-negative/20 p-3 flex items-center gap-3 mb-4">
            <AlertCircle size={18} className="text-brand-negative shrink-0" />
            <span className="text-[13px] text-brand-negative">
              {error || actionError}
            </span>
          </div>
        </div>
      )}

      {/* Portfolio Module */}
      <div className="max-w-[1200px] mx-auto">
        <PortfolioModule
          totalPoints={totalPoints}
          deltaPoints={deltaPoints}
          windowData={realWindowData}
        />
      </div>

      {/* YOUR ROSTER section */}
      <div className="max-w-[1200px] mx-auto">
        <RosterGrid
          slots={slots}
          isLocked={isLocked}
          onRemove={handleRemove}
        />
      </div>

      {/* NARRATIVE EVENTS feed */}
      <div className="max-w-[1200px] mx-auto">
        <RosterNarrativeFeed artists={resolvedRosterArtists} />
      </div>

      {/* YOUR STAFF section */}
      <div className="max-w-[1200px] mx-auto">
        <StaffSection subscriptions={subscriptions} />
      </div>

      {/* Deep Analytics — roster intelligence for power users */}
      <div className="max-w-[1200px] mx-auto">
        <DeepAnalyticsSection artists={resolvedRosterArtists} realized={realizedRoster} />
      </div>

      {/* Label Legacy — career archives and historical records */}
      <div className="max-w-[1200px] mx-auto">
        <LabelLegacySection windowsCompeted={rosterWindows?.length ?? 0} />
      </div>

      {/* Removal confirmation overlay */}
      <AnimatePresence>
        {pendingDrop && (
          <RemovalOverlay
            artist={pendingDrop.artist}
            onConfirm={handleConfirmDrop}
            onCancel={() => setPendingDrop(null)}
          />
        )}
      </AnimatePresence>

      {/* Released animation overlay */}
      <AnimatePresence>
        {releasedArtist && (
          <ReleasedOverlay
            artistName={releasedArtist.name}
            imageUrl={releasedArtist.imageUrl}
            onComplete={() => setReleasedArtist(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
