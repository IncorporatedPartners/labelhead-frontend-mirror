import React, { useEffect, useRef, useState } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import type { RivalrySnapshot, RivalrySnapshotArtist } from '../../lib/api';

/* ── Shared utilities ── */

const compactNumberFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const hashString = (value: string) => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const createSeededRandom = (seedValue: string) => {
  let seed = hashString(seedValue) || 1;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
};

const easeInOutCubic = (value: number) =>
  value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;

const formatSignedDecimal = (value: number) => {
  const rounded = Math.round(value * 10) / 10;
  const display = Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1);
  return `${rounded > 0 ? '+' : ''}${display}`;
};

const formatSignedCompact = (value: number) => {
  const absolute = Math.abs(value);
  const formatted =
    absolute >= 1000
      ? compactNumberFormatter.format(absolute)
      : `${Math.round(absolute)}`;

  if (value === 0) return '0';
  return `${value > 0 ? '+' : '-'}${formatted}`;
};

/* ── Chart sentiment colors ── */

const GAIN_COLOR = 'var(--color-brand-accent, #00E5FF)';
const GAIN_HEX = '#00E5FF';
const LOSS_COLOR = 'var(--color-brand-negative, #FF4D4D)';
const LOSS_HEX = '#FF4D4D';
const WARNING_COLOR = 'var(--color-brand-warning, #FFA800)';
const WARNING_HEX = '#FFA800';
const CHALLENGER_COLOR = 'rgba(255,255,255,0.55)';

const getLeaderSentiment = (points: SyntheticPoint[]) => {
  if (points.length < 2) return 'gain' as const;
  return points[points.length - 1].leftValue >= points[0].leftValue ? 'gain' : 'loss';
};

/* ── Reduced motion check ── */

const usePrefersReducedMotion = () => {
  const [prefersReduced, setPrefersReduced] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReduced(mql.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);
  return prefersReduced;
};

/* ── Metric definitions ── */

type RivalryMetricKey = 'signal' | 'listeners' | 'narrative' | 'ownership';

type RivalryMetricDefinition = {
  key: RivalryMetricKey;
  label: string;
  getValue: (artist: RivalrySnapshotArtist) => number;
  formatValue: (value: number) => string;
  getMagnitude?: (value: number) => number;
};

const METRIC_DEFINITIONS: Record<RivalryMetricKey, RivalryMetricDefinition> = {
  signal: {
    key: 'signal',
    label: 'Signal',
    getValue: (artist) => artist.signalScore,
    formatValue: formatSignedDecimal,
    getMagnitude: (value) => Math.max(value, 0),
  },
  listeners: {
    key: 'listeners',
    label: 'Listener move',
    getValue: (artist) => artist.listenersDelta,
    formatValue: formatSignedCompact,
    getMagnitude: (value) => Math.max(value, 0),
  },
  narrative: {
    key: 'narrative',
    label: 'Narrative lift',
    getValue: (artist) => artist.narrativeDelta,
    formatValue: formatSignedDecimal,
    getMagnitude: (value) => Math.max(value, 0),
  },
  ownership: {
    key: 'ownership',
    label: 'Ownership',
    getValue: (artist) => artist.ownershipPct,
    formatValue: (value) => `${value.toFixed(1)}%`,
    getMagnitude: (value) => Math.max(value, 0),
  },
};

const getMetricWidth = (value: number, maxValue: number) => {
  if (value <= 0 || maxValue <= 0) return 0;
  return Math.max(14, Math.round((value / maxValue) * 100));
};

/* ── Synthetic trend data ── */

type SyntheticPoint = {
  index: number;
  label: string;
  leftValue: number;
  rightValue: number;
  pressure: number;
};

const buildSyntheticTrendSeries = (
  rivalry: RivalrySnapshot,
  artists: RivalrySnapshotArtist[],
  pointCount: number,
): SyntheticPoint[] => {
  const orderedArtists = [...artists].sort((left, right) => right.signalScore - left.signalScore);
  const [leftArtist, rightArtist] = orderedArtists;
  const combinedSupport =
    rivalry.support.sharedStories * 0.8 +
    rivalry.support.narrativeEvents * 1.05 +
    rivalry.support.directSignals * 1.35;
  const volatility = clamp(combinedSupport / 8, 0.28, 1.3);
  const freshnessDrag = clamp(rivalry.freshnessHours / 240, 0, 0.65);
  const statusLift =
    rivalry.status === 'live' ? 4.4 : rivalry.status === 'watch' ? 1.8 : -1.8;

  const buildArtistSeries = (artist: RivalrySnapshotArtist, slot: 'left' | 'right') => {
    const random = createSeededRandom(`${rivalry.id}:${artist.id}:${slot}`);
    const acceleration =
      (artist.listenersDelta - artist.previousListenersDelta) /
      Math.max(Math.abs(artist.previousListenersDelta), 1000);
    const accelerationScore = clamp(acceleration, -1, 1);
    const narrativeWeight = clamp(artist.narrativeContribution / 100, 0.14, 1);
    const lift =
      artist.narrativeDelta * 0.34 +
      clamp(artist.listenersDelta / 520, -8, 12) +
      accelerationScore * 10 +
      narrativeWeight * 7 +
      statusLift;
    const startValue = clamp(
      artist.signalScore - lift - freshnessDrag * 8 - (artist.position === 'leader' ? 1 : 4),
      10,
      88,
    );
    const endValue = clamp(artist.signalScore, 8, 99);

    const series: number[] = [];
    let previousPoint = startValue;

    for (let index = 0; index < pointCount; index += 1) {
      const progress = index / Math.max(pointCount - 1, 1);
      const eased = easeInOutCubic(progress);
      const drift = startValue + (endValue - startValue) * eased;
      const waveA = Math.sin(progress * Math.PI * (2.1 + random() * 1.6) + random() * 0.6);
      const waveB = Math.cos(progress * Math.PI * (1.2 + random() * 1.8) + random() * 1.1);
      const wave = (waveA * 3.6 + waveB * 2.2) * volatility;
      const eventKick =
        progress > 0.48
          ? combinedSupport * (progress - 0.48) * (artist.position === 'leader' ? 1.35 : 0.92)
          : 0;
      const endPull =
        progress > 0.76
          ? (endValue - previousPoint) * 0.42
          : 0;
      const point = clamp(
        drift + wave + eventKick + endPull - freshnessDrag * progress * 3.6,
        8,
        99,
      );
      const smoothed =
        index === 0 ? point : clamp(previousPoint * 0.46 + point * 0.54, 8, 99);
      series.push(smoothed);
      previousPoint = smoothed;
    }

    series[series.length - 1] = endValue;
    return series;
  };

  const leftSeries = buildArtistSeries(leftArtist, 'left');
  const rightSeries = buildArtistSeries(rightArtist, 'right');
  const pressureRandom = createSeededRandom(`${rivalry.id}:pressure`);

  return leftSeries.map((leftValue, index) => {
    const rightValue = rightSeries[index];
    const spread = Math.abs(leftValue - rightValue);
    const pulse =
      18 +
      spread * 0.7 +
      combinedSupport * 3.4 +
      Math.sin((index / Math.max(pointCount - 1, 1)) * Math.PI * 3) * 7 +
      (pressureRandom() - 0.5) * 9;

    return {
      index,
      label:
        index === 0
          ? '-30d'
          : index === Math.floor((pointCount - 1) * 0.33)
            ? '-20d'
            : index === Math.floor((pointCount - 1) * 0.66)
              ? '-10d'
              : index === pointCount - 1
                ? 'now'
                : '',
      leftValue,
      rightValue,
      pressure: clamp(pulse, 12, 92),
    };
  });
};

/* ── SVG path helpers ── */

const getPointsString = (
  points: SyntheticPoint[],
  valueKey: 'leftValue' | 'rightValue',
  width: number,
  height: number,
  paddingTop: number,
  paddingBottom: number,
) =>
  points
    .map((point, index) => {
      const x = (index / Math.max(points.length - 1, 1)) * width;
      const y =
        paddingTop +
        ((100 - point[valueKey]) / 100) * (height - paddingTop - paddingBottom);
      return `${x},${y}`;
    })
    .join(' ');

const getAreaPath = (
  points: SyntheticPoint[],
  valueKey: 'leftValue' | 'rightValue',
  width: number,
  height: number,
  paddingTop: number,
  paddingBottom: number,
) => {
  const polyline = getPointsString(points, valueKey, width, height, paddingTop, paddingBottom);
  const startX = 0;
  const endX = width;
  const baselineY = height - paddingBottom;
  return `M ${startX} ${baselineY} L ${polyline
    .split(' ')
    .join(' L ')} L ${endX} ${baselineY} Z`;
};

/** Build a closed path between the two lines (the divergence ribbon) */
const getDivergenceRibbonPath = (
  points: SyntheticPoint[],
  width: number,
  height: number,
  paddingTop: number,
  paddingBottom: number,
) => {
  const toY = (value: number) =>
    paddingTop + ((100 - value) / 100) * (height - paddingTop - paddingBottom);

  // Forward along leader line, backward along challenger line
  const forward = points
    .map((p, i) => {
      const x = (i / Math.max(points.length - 1, 1)) * width;
      return `${x},${toY(p.leftValue)}`;
    })
    .join(' L ');

  const backward = [...points]
    .reverse()
    .map((p, i) => {
      const x = ((points.length - 1 - i) / Math.max(points.length - 1, 1)) * width;
      return `${x},${toY(p.rightValue)}`;
    })
    .join(' L ');

  return `M ${forward} L ${backward} Z`;
};

const getPointXY = (
  point: SyntheticPoint,
  valueKey: 'leftValue' | 'rightValue',
  index: number,
  totalPoints: number,
  width: number,
  height: number,
  paddingTop: number,
  paddingBottom: number,
) => ({
  x: (index / Math.max(totalPoints - 1, 1)) * width,
  y: paddingTop + ((100 - point[valueKey]) / 100) * (height - paddingTop - paddingBottom),
});

/* ════════════════════════════════════════════════════════════════════
   COMPONENT 1: RivalryMomentumSurface — Robinhood-style momentum chart
   ════════════════════════════════════════════════════════════════════ */

interface RivalryMomentumSurfaceProps {
  rivalry: RivalrySnapshot;
  compact?: boolean;
}

export const RivalryMomentumSurface: React.FC<RivalryMomentumSurfaceProps> = ({
  rivalry,
  compact = false,
}) => {
  const artists = [...rivalry.artists].sort((left, right) => right.signalScore - left.signalScore);
  const prefersReduced = usePrefersReducedMotion();
  const leftLineRef = useRef<SVGPolylineElement>(null);
  const rightLineRef = useRef<SVGPolylineElement>(null);
  const [animated, setAnimated] = useState(false);

  if (artists.length < 2) return null;

  const [leftArtist, rightArtist] = artists;
  const points = buildSyntheticTrendSeries(rivalry, artists, compact ? 12 : 18);
  const width = 360;
  const height = compact ? 100 : 172;
  const paddingTop = compact ? 14 : 20;
  const paddingBottom = compact ? 18 : 28;

  const sentiment = getLeaderSentiment(points);
  const leaderHex = sentiment === 'gain' ? GAIN_HEX : LOSS_HEX;
  const gradId = `lead-grad-${rivalry.id}`;
  const challengerGradId = `chase-grad-${rivalry.id}`;
  const divergeGradId = `diverge-grad-${rivalry.id}`;

  const leftLine = getPointsString(points, 'leftValue', width, height, paddingTop, paddingBottom);
  const rightLine = getPointsString(points, 'rightValue', width, height, paddingTop, paddingBottom);
  const leftArea = getAreaPath(points, 'leftValue', width, height, paddingTop, paddingBottom);
  const divergeRibbon = getDivergenceRibbonPath(points, width, height, paddingTop, paddingBottom);

  const endLeft = getPointXY(points[points.length - 1], 'leftValue', points.length - 1, points.length, width, height, paddingTop, paddingBottom);
  const endRight = getPointXY(points[points.length - 1], 'rightValue', points.length - 1, points.length, width, height, paddingTop, paddingBottom);

  // Line draw-in animation
  useEffect(() => {
    if (prefersReduced) {
      setAnimated(true);
      return;
    }

    const animateLine = (el: SVGPolylineElement | null) => {
      if (!el) return;
      const len = el.getTotalLength();
      el.style.strokeDasharray = `${len}`;
      el.style.strokeDashoffset = `${len}`;
      // Force layout
      el.getBoundingClientRect();
      el.style.transition = `stroke-dashoffset 1200ms cubic-bezier(0.23, 1, 0.32, 1)`;
      el.style.strokeDashoffset = '0';
    };

    const timer = requestAnimationFrame(() => {
      animateLine(leftLineRef.current);
      animateLine(rightLineRef.current);
      setAnimated(true);
    });

    return () => cancelAnimationFrame(timer);
  }, [prefersReduced, rivalry.id]);

  return (
    <div
      className={`rounded-[22px] border border-white/8 bg-black/20 ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">
          Momentum arc
        </div>
        <div className="text-[10px] uppercase tracking-[0.08em] text-text-dim">
          30d trend
        </div>
      </div>

      {/* Artist legend cards */}
      <div
        className={`grid gap-3 ${compact ? 'mt-3 sm:grid-cols-2' : 'mt-4 sm:grid-cols-2'}`}
      >
        {[leftArtist, rightArtist].map((artist, index) => {
          const isLeader = index === 0;
          const trendUp = isLeader
            ? points[points.length - 1].leftValue >= points[0].leftValue
            : points[points.length - 1].rightValue >= points[0].rightValue;

          return (
            <div
              key={artist.id}
              className="rounded-[16px] border border-white/8 bg-black/15 px-3 py-2.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: isLeader ? leaderHex : 'rgba(255,255,255,0.55)' }}
                    />
                    <div
                      className="text-[12px] font-[700] leading-[1.2]"
                      style={{ color: isLeader ? leaderHex : 'var(--color-text-heading)' }}
                    >
                      {artist.name}
                    </div>
                  </div>
                  <div className="mt-1 pl-4 text-[10px] uppercase tracking-[0.08em] text-text-metadata">
                    {isLeader ? 'Current edge' : 'Pressure side'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-right">
                  <div
                    className="text-[16px] font-[700] leading-none"
                    style={{
                      color: isLeader ? leaderHex : 'var(--color-text-heading)',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formatSignedDecimal(artist.signalScore)}
                  </div>
                  {trendUp ? (
                    <TrendingUp className="h-3 w-3" style={{ color: GAIN_HEX }} />
                  ) : (
                    <TrendingDown className="h-3 w-3" style={{ color: LOSS_HEX }} />
                  )}
                </div>
              </div>
              <div className="mt-1 pl-4 text-[10px] text-text-secondary" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {formatSignedCompact(artist.listenersDelta)} listeners
              </div>
            </div>
          );
        })}
      </div>

      {/* SVG Chart */}
      <div className={compact ? 'mt-3' : 'mt-4'}>
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full overflow-visible">
          <defs>
            {/* Leader gradient fill */}
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={leaderHex} stopOpacity="0.25" />
              <stop offset="85%" stopColor={leaderHex} stopOpacity="0.02" />
              <stop offset="100%" stopColor={leaderHex} stopOpacity="0" />
            </linearGradient>
            {/* Challenger gradient fill */}
            <linearGradient id={challengerGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>
            {/* Divergence ribbon */}
            <linearGradient id={divergeGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={leaderHex} stopOpacity="0.08" />
              <stop offset="100%" stopColor={leaderHex} stopOpacity="0.02" />
            </linearGradient>
            {/* Endpoint glow filter */}
            <filter id={`glow-${rivalry.id}`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle horizontal baseline */}
          <line
            x1="0"
            y1={height - paddingBottom}
            x2={width}
            y2={height - paddingBottom}
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
          />

          {/* Divergence ribbon between the two lines */}
          <path d={divergeRibbon} fill={`url(#${divergeGradId})`} />

          {/* Leader area fill */}
          <path
            d={leftArea}
            fill={`url(#${gradId})`}
            style={{
              opacity: animated ? 1 : 0,
              transition: prefersReduced ? 'none' : 'opacity 600ms ease-out 400ms',
            }}
          />

          {/* Leader line */}
          <polyline
            ref={leftLineRef}
            points={leftLine}
            fill="none"
            stroke={leaderHex}
            strokeWidth={compact ? 2.4 : 2.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Challenger line */}
          <polyline
            ref={rightLineRef}
            points={rightLine}
            fill="none"
            stroke={CHALLENGER_COLOR}
            strokeWidth={compact ? 1.8 : 2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="6 4"
          />

          {/* Leader endpoint with glow */}
          <circle
            cx={endLeft.x}
            cy={endLeft.y}
            r={compact ? 10 : 12}
            fill={leaderHex}
            opacity={0.15}
            filter={`url(#glow-${rivalry.id})`}
          />
          <circle cx={endLeft.x} cy={endLeft.y} r={compact ? 4.5 : 5.5} fill={leaderHex} />

          {/* Leader score label */}
          {!compact && (
            <text
              x={endLeft.x - 14}
              y={endLeft.y - 12}
              fill={leaderHex}
              fontSize="10"
              fontWeight="700"
              textAnchor="end"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {formatSignedDecimal(leftArtist.signalScore)}
            </text>
          )}

          {/* Challenger endpoint */}
          <circle
            cx={endRight.x}
            cy={endRight.y}
            r={compact ? 8 : 10}
            fill="rgba(255,255,255,0.08)"
          />
          <circle
            cx={endRight.x}
            cy={endRight.y}
            r={compact ? 3.5 : 4.5}
            fill="rgba(255,255,255,0.7)"
          />

          {/* Challenger score label */}
          {!compact && (
            <text
              x={endRight.x - 14}
              y={endRight.y + (endRight.y > endLeft.y ? 18 : -12)}
              fill="rgba(255,255,255,0.6)"
              fontSize="10"
              fontWeight="600"
              textAnchor="end"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {formatSignedDecimal(rightArtist.signalScore)}
            </text>
          )}
        </svg>
      </div>

      {/* Minimal time axis */}
      <div className="mt-1 flex items-center justify-between gap-3 text-[9px] uppercase tracking-[0.1em] text-text-dim">
        <span>30d ago</span>
        <span>now</span>
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════════
   COMPONENT 2: RivalryIntensityPulse — Radial gauge for rivalry heat
   ════════════════════════════════════════════════════════════════════ */

interface RivalryIntensityPulseProps {
  score: number;
  status?: 'live' | 'watch' | 'cooling';
  compact?: boolean;
}

export const RivalryIntensityPulse: React.FC<RivalryIntensityPulseProps> = ({
  score,
  status = 'watch',
  compact = false,
}) => {
  const prefersReduced = usePrefersReducedMotion();
  const size = compact ? 52 : 76;
  const strokeWidth = compact ? 4 : 5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  // 270-degree arc
  const arcLength = (270 / 360) * circumference;
  const filledLength = (clamp(score, 0, 100) / 100) * arcLength;
  const gapLength = arcLength - filledLength;

  // Color based on intensity
  const arcColor =
    score <= 33 ? GAIN_HEX : score <= 66 ? WARNING_HEX : LOSS_HEX;

  const isLive = status === 'live';

  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      {/* Pulse glow for live */}
      {isLive && !prefersReduced && (
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: `radial-gradient(circle, ${arcColor}22 0%, transparent 70%)`,
            animation: 'rivalry-pulse-glow 2s ease-in-out infinite',
          }}
        />
      )}

      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible"
        style={{ transform: 'rotate(-225deg)' }}
      >
        {/* Track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference - arcLength}`}
          strokeLinecap="round"
        />
        {/* Fill */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={arcColor}
          strokeWidth={strokeWidth}
          strokeDasharray={`${filledLength} ${gapLength + (circumference - arcLength)}`}
          strokeLinecap="round"
          style={{
            filter: `drop-shadow(0 0 4px ${arcColor}66)`,
          }}
        />
      </svg>

      {/* Center label */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <div
          className="font-[700] leading-none"
          style={{
            fontSize: compact ? 14 : 20,
            color: arcColor,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {Math.round(score)}
        </div>
        {!compact && (
          <div className="mt-0.5 text-[8px] uppercase tracking-[0.1em] text-text-dim">
            Heat
          </div>
        )}
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════════
   COMPONENT 3: InlineTrendIndicator — Micro sparkline + arrow
   ════════════════════════════════════════════════════════════════════ */

interface InlineTrendIndicatorProps {
  /** Array of 3-7 values for the micro sparkline */
  values: number[];
  /** Override direction detection */
  direction?: 'up' | 'down' | 'flat';
  size?: 'sm' | 'md';
}

export const InlineTrendIndicator: React.FC<InlineTrendIndicatorProps> = ({
  values,
  direction,
  size = 'sm',
}) => {
  if (values.length < 2) return null;

  const w = size === 'sm' ? 36 : 44;
  const h = size === 'sm' ? 12 : 16;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;

  const polyPoints = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - 1 - ((v - min) / range) * (h - 2);
      return `${x},${y}`;
    })
    .join(' ');

  const autoDirection =
    direction ??
    (values[values.length - 1] > values[0] + range * 0.05
      ? 'up'
      : values[values.length - 1] < values[0] - range * 0.05
        ? 'down'
        : 'flat');

  const color =
    autoDirection === 'up' ? GAIN_HEX : autoDirection === 'down' ? LOSS_HEX : WARNING_HEX;

  const Icon =
    autoDirection === 'up' ? TrendingUp : autoDirection === 'down' ? TrendingDown : Minus;

  return (
    <span className="inline-flex items-center gap-1">
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        className="overflow-visible"
      >
        <polyline
          points={polyPoints}
          fill="none"
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <Icon className="h-3 w-3" style={{ color }} />
    </span>
  );
};

/* ════════════════════════════════════════════════════════════════════
   COMPONENT 4: RivalryHeadToHeadChart (unchanged)
   ════════════════════════════════════════════════════════════════════ */

interface RivalryHeadToHeadChartProps {
  artists: RivalrySnapshotArtist[];
  compact?: boolean;
  metrics?: RivalryMetricKey[];
}

export const RivalryHeadToHeadChart: React.FC<RivalryHeadToHeadChartProps> = ({
  artists,
  compact = false,
  metrics = ['signal', 'listeners', 'narrative', 'ownership'],
}) => {
  if (artists.length < 2) return null;

  const [leftArtist, rightArtist] = [...artists].sort(
    (left, right) => right.signalScore - left.signalScore,
  );

  const metricDefinitions = metrics.map((key) => METRIC_DEFINITIONS[key]);
  const labelClass = compact
    ? 'text-[10px] uppercase tracking-[0.08em] text-text-metadata'
    : 'text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata';

  return (
    <div
      className={`rounded-[22px] border border-white/8 bg-black/20 ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">
          Head-to-head
        </div>
        {!compact ? (
          <div className="text-[11px] text-text-metadata">Current edge map</div>
        ) : null}
      </div>

      <div
        className={`grid grid-cols-[minmax(0,1fr)_minmax(88px,1.2fr)_minmax(0,1fr)] gap-3 ${
          compact ? 'mt-3' : 'mt-4'
        }`}
      >
        <div className="min-w-0">
          <div className="text-[13px] font-[700] leading-[1.15] text-text-heading">
            {leftArtist.name}
          </div>
          <div className="mt-1 inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.08em] text-brand-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-accent" />
            Edge
          </div>
        </div>
        <div />
        <div className="min-w-0 text-right">
          <div className="text-[13px] font-[700] leading-[1.15] text-text-heading">
            {rightArtist.name}
          </div>
          <div className="mt-1 inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.08em] text-text-secondary">
            <span className="h-1.5 w-1.5 rounded-full bg-white/35" />
            Pressure
          </div>
        </div>
      </div>

      <div className={compact ? 'mt-3 space-y-3' : 'mt-4 space-y-4'}>
        {metricDefinitions.map((metric) => {
          const leftValue = metric.getValue(leftArtist);
          const rightValue = metric.getValue(rightArtist);
          const getMagnitude = metric.getMagnitude ?? ((value: number) => value);
          const leftMagnitude = getMagnitude(leftValue);
          const rightMagnitude = getMagnitude(rightValue);
          const maxMagnitude = Math.max(leftMagnitude, rightMagnitude, 1);
          const leftWidth = getMetricWidth(leftMagnitude, maxMagnitude);
          const rightWidth = getMetricWidth(rightMagnitude, maxMagnitude);
          const winnerLabel =
            leftValue === rightValue
              ? 'Even'
              : `${leftValue > rightValue ? leftArtist.name : rightArtist.name} leads`;

          return (
            <div key={metric.key}>
              <div className="flex items-center justify-between gap-3">
                <div className={labelClass}>{metric.label}</div>
                {!compact ? (
                  <div className="text-[10px] uppercase tracking-[0.08em] text-text-dim">
                    {winnerLabel}
                  </div>
                ) : null}
              </div>

              <div className="mt-2 grid grid-cols-[64px_minmax(0,1fr)_64px] items-center gap-3">
                <div className="text-right text-[12px] font-[700] text-text-heading">
                  {metric.formatValue(leftValue)}
                </div>

                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
                  <div className="flex h-2 items-center overflow-hidden rounded-full bg-white/6">
                    <div
                      className="ml-auto h-full rounded-full bg-brand-accent"
                      style={{ width: `${leftWidth}%` }}
                    />
                  </div>
                  <div className="h-4 w-px bg-white/10" />
                  <div className="flex h-2 items-center overflow-hidden rounded-full bg-white/6">
                    <div
                      className="h-full rounded-full bg-white/30"
                      style={{ width: `${rightWidth}%` }}
                    />
                  </div>
                </div>

                <div className="text-left text-[12px] font-[700] text-text-heading">
                  {metric.formatValue(rightValue)}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════════
   COMPONENT 5: RivalrySignalMixBar — Upgraded colors and animation
   ════════════════════════════════════════════════════════════════════ */

interface RivalrySignalMixBarProps {
  support: RivalrySnapshot['support'];
  compact?: boolean;
}

export const RivalrySignalMixBar: React.FC<RivalrySignalMixBarProps> = ({
  support,
  compact = false,
}) => {
  const prefersReduced = usePrefersReducedMotion();
  const [expanded, setExpanded] = useState(prefersReduced);

  useEffect(() => {
    if (prefersReduced) {
      setExpanded(true);
      return;
    }
    const timer = requestAnimationFrame(() => setExpanded(true));
    return () => cancelAnimationFrame(timer);
  }, [prefersReduced]);

  const segments = [
    {
      key: 'sharedStories',
      label: 'Stories',
      value: support.sharedStories,
      color: 'var(--color-text-heading, #F0F0F0)',
    },
    {
      key: 'narrativeEvents',
      label: 'Narrative',
      value: support.narrativeEvents,
      color: GAIN_COLOR,
    },
    {
      key: 'directSignals',
      label: 'Direct',
      value: support.directSignals,
      color: WARNING_COLOR,
    },
  ] as const;

  const totalSignals = segments.reduce((sum, segment) => sum + segment.value, 0);

  return (
    <div
      className={`rounded-[22px] border border-white/8 bg-black/20 ${
        compact ? 'p-3' : 'p-4'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">
          Signal mix
        </div>
        <div className="text-[11px] text-text-metadata" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {totalSignals} drivers
        </div>
      </div>

      {/* Segmented bar with gaps */}
      <div className="mt-3 flex h-2.5 gap-[2px]">
        {totalSignals > 0 ? (
          segments.map((segment) => {
            const pct = (segment.value / totalSignals) * 100;
            return (
              <div
                key={segment.key}
                className="h-full overflow-hidden rounded-full"
                style={{
                  width: expanded ? `${pct}%` : '0%',
                  background: `linear-gradient(90deg, ${segment.color}, ${segment.color}B3)`,
                  opacity: segment.value > 0 ? 1 : 0.15,
                  transition: prefersReduced
                    ? 'none'
                    : 'width 800ms cubic-bezier(0.23, 1, 0.32, 1)',
                  transformOrigin: 'left',
                }}
              />
            );
          })
        ) : (
          <div className="h-full w-full rounded-full bg-white/10" />
        )}
      </div>

      {/* Legend — simplified dot + label + count row */}
      <div className={`flex flex-wrap gap-x-4 gap-y-1 ${compact ? 'mt-2' : 'mt-3'}`}>
        {segments.map((segment) => (
          <div key={segment.key} className="flex items-center gap-1.5">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: segment.color }}
            />
            <span className="text-[10px] text-text-metadata">{segment.label}</span>
            <span className="text-[10px] font-[700] text-text-heading" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {segment.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
