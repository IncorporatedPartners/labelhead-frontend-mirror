import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Plus, Bookmark, Check } from 'lucide-react';
import { motion, AnimatePresence, animate } from 'motion/react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Header } from '../components/Header';
import { ArtistImage } from '../components/ArtistImage';
import { useArtistNarrativeEvents, type NarrativeEventRaw } from '../hooks/useNarrative';
import { OwnerAvatarStack } from '../components/artists/OwnerAvatarStack';
import { ScoutReportCard } from '../components/artists/ScoutReportCard';
import { SpecialistFace } from '../components/staff/SpecialistFace';
import { SpotifyEmbed } from '../components/artist/SpotifyEmbed';
import { getArtistBySlug, type DirectoryArtist } from '../data/artistConstants';
import { FOCAL_POINTS } from '../data/focalPoints';
import { useAllArtists } from '../hooks/useAllArtists';
import { useArtistsWithMetrics } from '../hooks/useArtistsWithMetrics';
import { useAuth } from '../context/AuthContext';
import { useRoster } from '../context/RosterContext';
import { useWatchlist } from '../hooks/useWatchlist';
import { useCurrentWindow } from '../hooks/useWindowScoring';
import { useStaffEntitlement } from '../hooks/useStaffEntitlement';
import { useMultiSource, type MultiSourceEntry, type MultiSourcePoint } from '../hooks/useMultiSource';
import { fetchApi, fetchArtistScore, type ArtistScoreResponse } from '../lib/api';
import { supabase } from '../lib/supabase';
import { ensureArtistInDB } from '../lib/ensureArtistInDB';
import { isValidSpotifyId } from '../utils/spotify';
import { ownershipColor as ownershipColorFn, formatOwnership } from '../utils/format';
import { deriveArtistSignalState, SIGNAL_STATE_LABEL, SIGNAL_STATE_COLOR } from '../utils/artistSignalState';
import { SPECIALISTS, STAFF_DISCLOSURE } from '../data/staffPass';
import InfoTooltip from '../components/ui/InfoTooltip';
import { useArtistContext, type EnrichmentTrack } from '../hooks/useStaffBriefing';

// ─── Design tokens ───────────────────────────────────────────────────────────

const V = {
  bg:     '#0A0A0A',
  elev:   '#111111',
  elev2:  '#161616',
  border: 'rgba(242,240,235,0.07)',
  borderSub: 'rgba(242,240,235,0.04)',
  tp:     '#F2F0EB',
  ts:     'rgba(242,240,235,0.50)',
  tm:     'rgba(242,240,235,0.28)',
  t0:     'rgba(242,240,235,0.12)',
  cyan:   '#00E5FF',
  green:  '#00C48C',
  red:    '#FF4D4D',
  amber:  '#F5A623',
  cab:    "'Cabinet Grotesk', sans-serif",
};

const CHART_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const REVEAL = { initial: { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { duration: 0.5, ease: CHART_EASE } };

// ─── Helpers ─────────────────────────────────────────────────────────────────

function usePrefersReducedMotion() {
  const [pref, setPref] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setPref(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return pref;
}

// Returns true once the hero element has scrolled fully above the viewport.
// Uses IntersectionObserver (no polling). -8px rootMargin adds a small buffer
// so the strip appears only after the hero is clearly gone, not at the exact edge.
function useHeroVisibility(heroRef: React.RefObject<HTMLElement | null>): boolean {
  const [isPast, setIsPast] = useState(false);
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => setIsPast(!entry.isIntersecting),
      { rootMargin: '-8px 0px 0px 0px', threshold: 0 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [heroRef]);
  return isPast;
}

// ─── Artist Strip Bar ─────────────────────────────────────────────────────────

const NAV_HEIGHT = 56; // h-14 = 56px

const ArtistStripBar: React.FC<{
  artist: { name: string; image: string };
  momentumScore: number;
  ownershipPct: number;
  visible: boolean;
  reducedMotion: boolean;
  focalPoint: string;
}> = ({ artist, momentumScore, ownershipPct, visible, reducedMotion, focalPoint }) => (
  <div
    role="banner"
    aria-label={`${artist.name} — artist strip`}
    aria-hidden={!visible}
    style={{
      position: 'fixed',
      top: NAV_HEIGHT,
      left: 0,
      right: 0,
      zIndex: 48,
      height: 48,
      background: 'rgba(10,10,10,0.90)',
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)',
      borderBottom: `1px solid rgba(242,240,235,0.07)`,
      display: 'flex',
      alignItems: 'center',
      padding: '0 clamp(16px,4vw,40px)',
      gap: 12,
      // transform-only animation — no layout properties touched
      transform: visible ? 'translateY(0)' : 'translateY(-100%)',
      opacity: visible ? 1 : 0,
      transition: reducedMotion
        ? 'opacity 180ms ease'
        : 'transform 300ms cubic-bezier(0.23,1,0.32,1), opacity 220ms ease',
      pointerEvents: visible ? 'auto' : 'none',
      willChange: 'transform, opacity',
    }}
  >
    {/* Circular avatar */}
    <div style={{
      width: 30, height: 30, borderRadius: '50%',
      overflow: 'hidden', flexShrink: 0,
      border: '1px solid rgba(242,240,235,0.12)',
    }}>
      <ArtistImage
        artistName={artist.name}
        fallbackImage={artist.image}
        size="sm"
        alt=""
        className="w-full h-full object-cover"
        style={{ objectPosition: focalPoint }}
      />
    </div>

    {/* Name — never clipped, wraps if needed */}
    <span style={{
      fontFamily: V.cab, fontSize: 14, fontWeight: 700, color: V.tp,
      flex: '1 1 0', minWidth: 0,
    }}>
      {artist.name}
    </span>

    {/* Ownership — hidden on very narrow screens */}
    {ownershipPct > 0 && (
      <div className="hidden sm:block" style={{ flexShrink: 0, textAlign: 'right' }}>
        <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: V.tm, lineHeight: 1.3 }}>
          Owned
        </div>
        <div style={{
          fontSize: 13, fontWeight: 700, color: V.amber,
          fontVariantNumeric: 'tabular-nums', lineHeight: 1,
        }}>
          {ownershipPct}%
        </div>
      </div>
    )}

    {/* Divider */}
    <div className="hidden sm:block" style={{ width: 1, height: 16, background: 'rgba(242,240,235,0.1)', flexShrink: 0 }} />

    {/* Momentum */}
    <div style={{ flexShrink: 0, textAlign: 'right' }}>
      <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', color: V.tm, lineHeight: 1.3 }}>
        Momentum
      </div>
      <div style={{
        fontFamily: V.cab, fontSize: 20, fontWeight: 800,
        color: V.cyan, fontVariantNumeric: 'tabular-nums', lineHeight: 1,
      }}>
        {momentumScore.toFixed(1)}
      </div>
    </div>
  </div>
);

function smoothPath(pts: [number, number][], tension = 0.4): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];
    const cp1x = p1[0] + (p2[0] - p0[0]) * tension;
    const cp1y = p1[1] + (p2[1] - p0[1]) * tension;
    const cp2x = p2[0] - (p3[0] - p1[0]) * tension;
    const cp2y = p2[1] - (p3[1] - p1[1]) * tension;
    d += ` C ${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d;
}

const fmtNum = (n: number | null | undefined): string => {
  if (n == null) return '—';
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `${(abs / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${Math.round(abs / 1_000)}K`;
  return n.toLocaleString();
};

const fmtDelta = (n: number | null | undefined): { text: string; pos: boolean } | null => {
  if (n == null || n === 0) return null;
  const abs = Math.abs(n);
  const s = abs >= 1_000_000_000 ? `${(abs / 1_000_000_000).toFixed(2)}B` : abs >= 1_000_000 ? `${(abs / 1_000_000).toFixed(1)}M` : abs >= 1_000 ? `${Math.round(abs / 1_000)}K` : abs.toLocaleString();
  return { text: n > 0 ? `+${s}` : `−${s}`, pos: n > 0 };
};

const fmtDate = (dateStr: string, opts?: Intl.DateTimeFormatOptions): string => {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', opts ?? { month: 'short', year: '2-digit' });
};

const seriesDelta = (pts: { value: number | null }[]): number | null => {
  const valid = pts.filter(p => p.value != null);
  if (valid.length < 2) return null;
  return valid[valid.length - 1].value! - valid[0].value!;
};

const roundScore = (v: number) => Math.round(v * 10) / 10;

// ─── Bespoke Momentum Chart ───────────────────────────────────────────────────

const MomentumChartV2: React.FC<{
  data: { week: string; score: number; releaseAdjusted: boolean }[];
  color: string;
  reduced: boolean;
}> = ({ data, color, reduced }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(640);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(e => setWidth(e[0].contentRect.width));
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const H = 180;
  const PAD = { t: 12, r: 8, b: 28, l: 4 };
  const cW = Math.max(width - PAD.l - PAD.r, 1);
  const cH = H - PAD.t - PAD.b;

  const scores = data.map(d => d.score);
  const minS = scores.length ? Math.max(0, Math.min(...scores) - 0.8) : 0;
  const maxS = scores.length ? Math.max(...scores) + 0.8 : 10;
  const range = maxS - minS || 1;

  const pts: [number, number][] = data.map((d, i) => [
    PAD.l + (data.length < 2 ? cW / 2 : (i / (data.length - 1)) * cW),
    PAD.t + cH - ((d.score - minS) / range) * cH,
  ]);

  const linePath = smoothPath(pts, 0.35);
  const areaPath = pts.length >= 2
    ? `${linePath} L ${pts[pts.length - 1][0]},${PAD.t + cH} L ${pts[0][0]},${PAD.t + cH} Z`
    : '';

  const tickEvery = Math.max(1, Math.ceil(data.length / 7));
  const xTicks = data.map((d, i) => ({ i, label: d.week })).filter((_, i) => i % tickEvery === 0 || i === data.length - 1);

  return (
    <div ref={containerRef} style={{ position: 'relative', width: '100%' }}>
      <svg
        width={width}
        height={H}
        style={{ display: 'block', cursor: data.length > 1 ? 'crosshair' : 'default' }}
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={e => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left - PAD.l;
          setHoverIdx(Math.max(0, Math.min(data.length - 1, Math.round((x / cW) * (data.length - 1)))));
        }}
      >
        <defs>
          <linearGradient id="v2chartfill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.14} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
          <clipPath id="v2chartclip">
            <rect x={PAD.l} y={PAD.t} width={cW} height={cH + 2} />
          </clipPath>
        </defs>

        {/* Baseline */}
        <line x1={PAD.l} y1={PAD.t + cH} x2={PAD.l + cW} y2={PAD.t + cH} stroke={V.border} strokeWidth={1} />

        {/* Area fill */}
        {areaPath && (
          <motion.path
            d={areaPath}
            fill="url(#v2chartfill)"
            clipPath="url(#v2chartclip)"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: reduced ? 0 : 0.45, duration: 0.55 }}
          />
        )}

        {/* Line — draws left to right */}
        {linePath && (
          <motion.path
            d={linePath}
            fill="none"
            stroke={color}
            strokeWidth={1.5}
            strokeLinecap="round"
            clipPath="url(#v2chartclip)"
            initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.9, ease: CHART_EASE, delay: 0.1 }}
          />
        )}

        {/* Release markers */}
        {data.map((d, i) =>
          d.releaseAdjusted && pts[i] ? (
            <circle key={i} cx={pts[i][0]} cy={pts[i][1]} r={4} fill={V.amber} stroke={V.bg} strokeWidth={2} />
          ) : null
        )}

        {/* Hover crosshair */}
        {hoverIdx != null && pts[hoverIdx] && (
          <>
            <line x1={pts[hoverIdx][0]} y1={PAD.t} x2={pts[hoverIdx][0]} y2={PAD.t + cH} stroke={V.tm} strokeWidth={1} strokeDasharray="3 3" />
            <circle cx={pts[hoverIdx][0]} cy={pts[hoverIdx][1]} r={4} fill={color} stroke={V.bg} strokeWidth={2} />
          </>
        )}

        {/* X-axis labels */}
        {xTicks.map(({ i, label }) =>
          pts[i] ? (
            <text
              key={i}
              x={pts[i][0]}
              y={H - 6}
              textAnchor={i === 0 ? 'start' : i === data.length - 1 ? 'end' : 'middle'}
              fill={V.tm}
              fontSize={9}
              fontFamily={V.cab}
              fontWeight={500}
            >
              {label}
            </text>
          ) : null
        )}
      </svg>

      {/* Hover tooltip */}
      {hoverIdx != null && pts[hoverIdx] && data[hoverIdx] && (
        <div
          style={{
            position: 'absolute',
            left: Math.min(pts[hoverIdx][0] + 10, width - 72),
            top: Math.max(pts[hoverIdx][1] - 28, 0),
            background: V.elev,
            border: `1px solid ${V.border}`,
            borderRadius: 6,
            padding: '4px 8px',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        >
          <div style={{ fontSize: 9, color: V.tm, marginBottom: 1 }}>{data[hoverIdx].week}</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: V.tp, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab }}>
            {data[hoverIdx].score.toFixed(1)}
          </div>
        </div>
      )}

      {data.some(d => d.releaseAdjusted) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: V.amber, display: 'inline-block', flexShrink: 0 }} />
          <span style={{ fontSize: 9, color: V.tm, fontWeight: 600 }}>Release during window</span>
        </div>
      )}
    </div>
  );
};

// ─── Monochrome source icons ──────────────────────────────────────────────────

const SourceIcon: React.FC<{ source: string; size?: number }> = ({ source, size = 12 }) => {
  const s = { width: size, height: size, display: 'inline-block', flexShrink: 0 as const, opacity: 0.5 };
  if (source === 'spotify') return (
    <svg viewBox="0 0 24 24" fill="currentColor" style={s} aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.65 14.65c-.2.2-.51.27-.75.14-2.05-1.25-4.63-1.54-7.67-.84-.29.07-.59-.1-.66-.39-.07-.29.1-.59.39-.66 3.33-.76 6.19-.43 8.5 1.01.26.16.33.5.19.74zm1.24-2.75c-.25.25-.65.33-.97.16-2.34-1.44-5.91-1.86-8.68-.99-.36.11-.75-.09-.86-.46-.11-.36.09-.75.46-.86 3.16-.96 7.09-.49 9.8 1.17.3.19.4.58.25.98zm.11-2.87C15.25 9.52 11 9.28 8.25 10.1c-.43.13-.87-.11-1-.53-.13-.43.11-.87.53-1 3.16-.96 8.44-.78 11.76 1.13.4.23.53.73.3 1.13-.23.4-.73.53-1.13.3l-.01-.01z"/>
    </svg>
  );
  if (source === 'lastfm') return (
    <svg viewBox="0 0 24 24" fill="currentColor" style={s} aria-hidden="true">
      <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
    </svg>
  );
  if (source === 'instagram') return (
    <svg viewBox="0 0 24 24" fill="currentColor" style={s} aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
    </svg>
  );
  if (source === 'tiktok') return (
    <svg viewBox="0 0 24 24" fill="currentColor" style={s} aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.44a8.18 8.18 0 004.79 1.53V6.53a4.84 4.84 0 01-1.02-.16z"/>
    </svg>
  );
  if (source === 'youtube') return (
    <svg viewBox="0 0 24 24" fill="currentColor" style={s} aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
    </svg>
  );
  if (source === 'shazam') return (
    <svg viewBox="0 0 24 24" fill="currentColor" style={s} aria-hidden="true">
      <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
    </svg>
  );
  return null;
};

// ─── Signal Sources V2 ───────────────────────────────────────────────────────

type TimeRange = '30d' | '90d' | '365d';
const RANGE_LABELS: Record<TimeRange, string> = { '30d': '30D', '90d': '90D', '365d': '1Y' };

const SignalSourcesV2: React.FC<{ artistId: string | undefined }> = ({ artistId }) => {
  const [range, setRange] = useState<TimeRange>('365d');
  const [showDetails, setShowDetails] = useState(false);
  const { data, isLoading } = useMultiSource(artistId ?? null, range);

  if (isLoading) {
    return (
      <div className="animate-pulse rounded-xl" style={{ background: V.elev, border: `1px solid ${V.border}`, height: 240 }} />
    );
  }
  if (!data || (data.sources.length === 0 && !data.lastfm.available && !data.scores.available)) return null;

  const spotify = data.sources.find(s => s.source === 'spotify');
  const socialLive = data.sources.filter(s => s.source !== 'spotify' && s.status === 'live');
  const socialTracking = data.sources.filter(s => s.source !== 'spotify' && s.status !== 'live');
  const lf = data.lastfm;
  const sc = data.scores;
  const mlSeries = spotify?.series?.monthly_listeners ?? [];
  const flSeries = spotify?.series?.followers ?? [];
  const mlDelta = fmtDelta(seriesDelta(mlSeries));
  const flDelta = fmtDelta(seriesDelta(flSeries));
  const lfDelta = fmtDelta(lf.listeners_delta);
  const mlCurrent = mlSeries.length ? mlSeries[mlSeries.length - 1].value : null;
  const flCurrent = flSeries.length ? flSeries[flSeries.length - 1].value : null;
  const mlTickInterval = Math.max(1, Math.floor(mlSeries.length / 5));
  const mlValues = mlSeries.flatMap(p => p.value != null ? [p.value] : []);
  const mlDataMin = mlValues.length ? Math.min(...mlValues) : 0;
  const mlDataMax = mlValues.length ? Math.max(...mlValues) : 0;
  const mlYPad = (mlDataMax - mlDataMin) * 0.15 || Math.abs(mlDataMax) * 0.005;

  const ChartTip: React.FC<{ active?: boolean; payload?: any[] }> = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    const { date, value } = payload[0].payload;
    return (
      <div style={{ background: V.elev, border: `1px solid ${V.border}`, borderRadius: 6, padding: '5px 10px' }}>
        <div style={{ fontSize: 9, color: V.tm, marginBottom: 2 }}>{fmtDate(date, { month: 'short', day: 'numeric', year: '2-digit' })}</div>
        <div style={{ fontSize: 13, fontWeight: 700, color: V.tp, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab }}>
          {value != null ? fmtNum(value) : '—'}
        </div>
      </div>
    );
  };

  const allSources = [
    ...(spotify ? [{ id: 'spotify', name: 'Spotify', status: spotify.status, metric: mlCurrent, metricLabel: 'Monthly Listeners', delta: mlDelta }] : []),
    ...(lf.available ? [{ id: 'lastfm', name: 'Last.fm', status: 'live' as const, metric: lf.listeners, metricLabel: 'Listeners', delta: lfDelta }] : []),
    ...socialLive.map(src => {
      const ms = getSeriesForSource(src);
      const cur = ms?.series.length ? ms.series[ms.series.length - 1].value : null;
      return { id: src.source, name: src.displayName, status: src.status, metric: cur, metricLabel: ms?.label ?? '', delta: ms ? fmtDelta(seriesDelta(ms.series)) : null };
    }),
  ];
  const liveCount = allSources.filter(s => s.status === 'live').length;

  return (
    <div className="rounded-xl overflow-hidden" style={{ background: V.elev, border: `1px solid ${V.border}` }}>
      {/* Header */}
      <div style={{ padding: '20px 20px 16px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.ts, marginBottom: 3 }}>
            Signal Sources
          </div>
          <div style={{ fontSize: 11, color: V.tm }}>
            {liveCount} live source{liveCount !== 1 ? 's' : ''} · Raw inputs to scoring
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Range toggle — only shown in detail view */}
          {showDetails && (
            <div style={{ display: 'flex', border: `1px solid ${V.border}`, borderRadius: 6, overflow: 'hidden', flexShrink: 0 }}>
              {(Object.keys(RANGE_LABELS) as TimeRange[]).map(r => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  aria-pressed={range === r}
                  className="focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-accent active:scale-[0.97]"
                  style={{
                    background: range === r ? 'rgba(242,240,235,0.08)' : 'transparent',
                    color: range === r ? V.tp : V.tm,
                    border: 'none',
                    borderLeft: r !== '30d' ? `1px solid ${V.border}` : 'none',
                    padding: '4px 10px',
                    fontSize: 9,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    cursor: 'pointer',
                    fontFamily: V.cab,
                    transition: 'background 0.15s, color 0.15s',
                  }}
                >
                  {RANGE_LABELS[r]}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Summary rows — always visible */}
      {allSources.length > 0 && (
        <>
          <div style={{ borderTop: `1px solid ${V.border}` }} />
          <div style={{ padding: '4px 0' }}>
            {allSources.map((src, i) => (
              <div key={src.id} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 20px',
                borderBottom: i < allSources.length - 1 ? `1px solid ${V.borderSub}` : 'none',
              }}>
                <SourceIcon source={src.id} size={12} />
                <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: V.ts, width: 72, flexShrink: 0 }}>{src.name}</span>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 9, fontWeight: 700,
                  letterSpacing: '0.1em', textTransform: 'uppercase',
                  color: src.status === 'live' ? V.cyan : V.tm,
                  background: src.status === 'live' ? `${V.cyan}14` : `${V.tm}18`,
                  border: `1px solid ${src.status === 'live' ? V.cyan + '30' : V.tm + '30'}`,
                  borderRadius: 4, padding: '2px 6px', flexShrink: 0,
                }}>
                  {src.status === 'live' && <span style={{ width: 4, height: 4, borderRadius: '50%', background: V.cyan }} />}
                  {src.status === 'live' ? 'Live' : 'Tracking'}
                </span>
                <div style={{ flex: 1, display: 'flex', alignItems: 'baseline', gap: 6, justifyContent: 'flex-end' }}>
                  {src.metric != null ? (
                    <>
                      <span style={{ fontSize: 14, fontWeight: 800, color: V.tp, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab }}>{fmtNum(src.metric)}</span>
                      {src.delta && (
                        <span style={{ fontSize: 10, fontWeight: 600, color: src.delta.pos ? V.cyan : V.red, fontVariantNumeric: 'tabular-nums' }}>{src.delta.text}</span>
                      )}
                    </>
                  ) : (
                    <span style={{ fontSize: 10, color: V.tm }}>accruing</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Tracking sources summary (not in live list) */}
      {socialTracking.length > 0 && !showDetails && (
        <>
          <div style={{ borderTop: `1px solid ${V.border}` }} />
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.min(socialTracking.length, 2)}, 1fr)`, background: V.border, gap: 1 }}>
            {socialTracking.map(src => (
              <div key={src.source} style={{ background: '#0D0D0D', padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
                <SourceIcon source={src.source} size={11} />
                <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.tm }}>{src.displayName}</span>
                <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: V.tm, background: `${V.tm}18`, border: `1px solid ${V.tm}30`, borderRadius: 3, padding: '1px 5px', marginLeft: 'auto' }}>Coming Online</span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Detailed charts — expanded view */}
      <AnimatePresence initial={false}>
        {showDetails && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            style={{ overflow: 'hidden' }}
          >
            {/* Spotify */}
            {spotify && (
              <>
                <div style={{ borderTop: `1px solid ${V.border}` }} />
                <div style={{ padding: '12px 20px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <SourceIcon source="spotify" size={12} />
                  <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.ts }}>Spotify</span>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9, fontWeight: 700,
                    letterSpacing: '0.1em', textTransform: 'uppercase',
                    color: spotify.status === 'live' ? V.cyan : V.tm,
                    background: spotify.status === 'live' ? `${V.cyan}14` : `${V.tm}18`,
                    border: `1px solid ${spotify.status === 'live' ? V.cyan + '30' : V.tm + '30'}`,
                    borderRadius: 4, padding: '2px 6px',
                  }}>
                    {spotify.status === 'live' && <span style={{ width: 4, height: 4, borderRadius: '50%', background: V.cyan }} />}
                    {spotify.status === 'live' ? 'Live' : 'Tracking'}
                  </span>
                </div>

                {spotify.status === 'live' && mlSeries.length >= 2 ? (
                  <>
                    <ResponsiveContainer width="100%" height={100} style={{ marginTop: 8 }}>
                        <AreaChart data={mlSeries} margin={{ top: 4, right: 20, bottom: 0, left: 4 }}>
                          <defs>
                            <linearGradient id="v2ssfill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={V.tp} stopOpacity={0.10} />
                              <stop offset="100%" stopColor={V.tp} stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <YAxis
                            domain={[mlDataMin - mlYPad, mlDataMax + mlYPad]}
                            ticks={[mlDataMin, mlDataMax]}
                            tickFormatter={v => fmtNum(v)}
                            tick={{ fill: V.tm, fontSize: 8, fontFamily: V.cab, fontVariantNumeric: 'tabular-nums' }}
                            axisLine={false} tickLine={false} width={36}
                          />
                          <XAxis dataKey="date" tickFormatter={v => fmtDate(v, { month: 'short' })} interval={mlTickInterval}
                            tick={{ fill: V.tm, fontSize: 9, fontFamily: V.cab }} axisLine={false} tickLine={false} dy={4} />
                          <Tooltip content={<ChartTip />} cursor={{ stroke: V.tm, strokeWidth: 1, strokeDasharray: '3 3' }} />
                          <Area type="monotone" dataKey="value" stroke="rgba(242,240,235,0.5)" strokeWidth={1.5}
                            fill="url(#v2ssfill)" connectNulls={false} dot={false}
                            activeDot={{ r: 3, fill: V.tp, strokeWidth: 0 }} />
                        </AreaChart>
                    </ResponsiveContainer>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 0, padding: '12px 20px 16px', borderTop: `1px solid ${V.borderSub}`, marginTop: 4 }}>
                      <div>
                        <div style={{ fontSize: 9, color: V.tm, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>Monthly Listeners</div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                          <span style={{ fontSize: 24, fontWeight: 800, color: V.tp, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab }}>{fmtNum(mlCurrent)}</span>
                          {mlDelta && <span style={{ fontSize: 11, fontWeight: 600, color: mlDelta.pos ? V.cyan : V.red, fontVariantNumeric: 'tabular-nums' }}>{mlDelta.text}</span>}
                        </div>
                      </div>
                      {flCurrent != null && (
                        <div>
                          <div style={{ fontSize: 9, color: V.tm, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>Followers</div>
                          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                            <span style={{ fontSize: 24, fontWeight: 800, color: V.tp, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab }}>{fmtNum(flCurrent)}</span>
                            {flDelta && <span style={{ fontSize: 11, fontWeight: 600, color: flDelta.pos ? V.green : V.red, fontVariantNumeric: 'tabular-nums' }}>{flDelta.text}</span>}
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div style={{ padding: '10px 20px 16px' }}>
                    <p style={{ fontSize: 12, color: V.tm, margin: 0, lineHeight: 1.6 }}>
                      {spotify.trackingNote ?? `Series accruing since ${fmtDate(spotify.coverage?.from ?? '', { month: 'short', day: 'numeric', year: 'numeric' })}.`}
                    </p>
                  </div>
                )}
              </>
            )}

            {/* Last.fm */}
            {lf.available && (
              <>
                <div style={{ borderTop: `1px solid ${V.border}` }} />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, padding: '12px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <SourceIcon source="lastfm" size={12} />
                    <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.ts }}>Last.fm</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: V.cyan, background: `${V.cyan}14`, border: `1px solid ${V.cyan}30`, borderRadius: 4, padding: '2px 6px' }}>
                      <span style={{ width: 4, height: 4, borderRadius: '50%', background: V.cyan }} />Live
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontSize: 9, color: V.tm, marginBottom: 3 }}>Listeners</div>
                      <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                        <span style={{ fontSize: 16, fontWeight: 700, color: V.tp, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab }}>{fmtNum(lf.listeners)}</span>
                        {lfDelta && <span style={{ fontSize: 10, fontWeight: 600, color: lfDelta.pos ? V.green : V.red, fontVariantNumeric: 'tabular-nums' }}>{lfDelta.text}</span>}
                      </div>
                    </div>
                    {lf.playcount != null && lf.playcount > 0 && (
                      <div>
                        <div style={{ fontSize: 9, color: V.tm, marginBottom: 3 }}>Playcount</div>
                        <span style={{ fontSize: 16, fontWeight: 700, color: V.ts, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab }}>{fmtNum(lf.playcount)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {/* Live social sources */}
            {socialLive.map(src => {
              const mainSeries = getSeriesForSource(src);
              const currentVal = mainSeries?.series.length ? mainSeries.series[mainSeries.series.length - 1].value : null;
              const delta = mainSeries ? fmtDelta(seriesDelta(mainSeries.series)) : null;
              const tickInterval = Math.max(1, Math.floor((mainSeries?.series.length ?? 0) / 5));
              const srcValues = mainSeries?.series.flatMap(p => p.value != null ? [p.value] : []) ?? [];
              const srcDataMin = srcValues.length ? Math.min(...srcValues) : 0;
              const srcDataMax = srcValues.length ? Math.max(...srcValues) : 0;
              const srcYPad = (srcDataMax - srcDataMin) * 0.15 || Math.abs(srcDataMax) * 0.005;
              const gradId = `v2ss${src.source}fill`;
              return (
                <React.Fragment key={src.source}>
                  <div style={{ borderTop: `1px solid ${V.border}` }} />
                  <div style={{ padding: '12px 20px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <SourceIcon source={src.source} size={12} />
                    <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.ts }}>{src.displayName}</span>
                    <span style={{
                      display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9, fontWeight: 700,
                      letterSpacing: '0.1em', textTransform: 'uppercase',
                      color: V.cyan, background: `${V.cyan}14`, border: `1px solid ${V.cyan}30`,
                      borderRadius: 4, padding: '2px 6px',
                    }}>
                      <span style={{ width: 4, height: 4, borderRadius: '50%', background: V.cyan }} />Live
                    </span>
                  </div>
                  {mainSeries && mainSeries.series.length >= 2 ? (
                    <>
                      <ResponsiveContainer width="100%" height={100} style={{ marginTop: 8 }}>
                          <AreaChart data={mainSeries.series} margin={{ top: 4, right: 20, bottom: 0, left: 4 }}>
                            <defs>
                              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor={V.tp} stopOpacity={0.10} />
                                <stop offset="100%" stopColor={V.tp} stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <YAxis
                              domain={[srcDataMin - srcYPad, srcDataMax + srcYPad]}
                              ticks={[srcDataMin, srcDataMax]}
                              tickFormatter={v => fmtNum(v)}
                              tick={{ fill: V.tm, fontSize: 8, fontFamily: V.cab, fontVariantNumeric: 'tabular-nums' }}
                              axisLine={false} tickLine={false} width={36}
                            />
                            <XAxis dataKey="date" tickFormatter={v => fmtDate(v, { month: 'short' })} interval={tickInterval}
                              tick={{ fill: V.tm, fontSize: 9, fontFamily: V.cab }} axisLine={false} tickLine={false} dy={4} />
                            <Tooltip content={<ChartTip />} cursor={{ stroke: V.tm, strokeWidth: 1, strokeDasharray: '3 3' }} />
                            <Area type="monotone" dataKey="value" stroke="rgba(242,240,235,0.5)" strokeWidth={1.5}
                              fill={`url(#${gradId})`} connectNulls={false} dot={false}
                              activeDot={{ r: 3, fill: V.tp, strokeWidth: 0 }} />
                          </AreaChart>
                      </ResponsiveContainer>
                      <div style={{ padding: '12px 20px 16px', borderTop: `1px solid ${V.borderSub}`, marginTop: 4 }}>
                        <div style={{ fontSize: 9, color: V.tm, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>
                          {mainSeries.label}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                          <span style={{ fontSize: 24, fontWeight: 800, color: V.tp, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab }}>{fmtNum(currentVal)}</span>
                          {delta && <span style={{ fontSize: 11, fontWeight: 600, color: delta.pos ? V.cyan : V.red, fontVariantNumeric: 'tabular-nums' }}>{delta.text}</span>}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div style={{ padding: '8px 20px 16px' }}>
                      <p style={{ fontSize: 12, color: V.tm, margin: 0, lineHeight: 1.6 }}>
                        {src.coverage?.from ? `Data since ${fmtDate(src.coverage.from, { month: 'short', year: 'numeric' })}` : 'Series accruing.'}
                      </p>
                    </div>
                  )}
                </React.Fragment>
              );
            })}

            {/* Tracking sources — in detail view show full cards */}
            {socialTracking.length > 0 && (
              <>
                <div style={{ borderTop: `1px solid ${V.border}` }} />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', background: V.border, gap: 1 }}>
                  {socialTracking.map(src => (
                    <div key={src.source} style={{ background: '#0D0D0D', padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                        <SourceIcon source={src.source} size={11} />
                        <span style={{ fontSize: 9, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.tm }}>{src.displayName}</span>
                        <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: V.tm, background: `${V.tm}18`, border: `1px solid ${V.tm}30`, borderRadius: 3, padding: '1px 5px' }}>Coming Online</span>
                      </div>
                      {src.coverage?.from && (
                        <p style={{ fontSize: 10, color: V.tm, margin: 0, lineHeight: 1.5 }}>
                          Tracking since {fmtDate(src.coverage.from, { month: 'short', year: 'numeric' })}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle button */}
      <div style={{ borderTop: `1px solid ${V.border}`, padding: '12px 20px' }}>
        <button
          onClick={() => setShowDetails(v => !v)}
          aria-expanded={showDetails}
          className="inline-flex items-center gap-1.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          style={{ color: V.tm, background: V.borderSub, border: `1px solid ${V.border}`, padding: '4px 10px' }}
        >
          {showDetails ? 'Hide charts' : 'See detailed charts'}
          <motion.span animate={{ rotate: showDetails ? 180 : 0 }} transition={{ duration: 0.2 }} className="inline-flex">
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </motion.span>
        </button>
      </div>
    </div>
  );
};

// ─── Momentum Drivers V2 ─────────────────────────────────────────────────────

const MomentumDriversV2: React.FC<{ score: ArtistScoreResponse; windowHistory: ArtistMomentumWindow[] }> = ({ score, windowHistory }) => {
  const [open, setOpen] = useState(false);
  const { components } = score;
  if (!components) return null;

  const history = [...(Array.isArray(windowHistory) ? windowHistory : [])].sort((a, b) => a.window_number - b.window_number);

  const segments = [
    {
      label: 'Acceleration',
      value: components.acceleration.weighted,
      raw: components.acceleration.raw,
      weight: '0.40',
      color: V.cyan,
      maxW: 6.0,
      getHistory: (w: ArtistMomentumWindow) => w.acceleration_score,
      tip: "How fast this artist's audience is growing right now — streaming and social velocity against the live window. The momentum-of-the-moment.",
    },
    {
      label: 'Cultural Gravity',
      value: components.culturalGravity.weighted,
      raw: components.culturalGravity.raw,
      weight: '0.35',
      color: V.amber,
      maxW: 5.25,
      getHistory: null as ((w: ArtistMomentumWindow) => number) | null,
      tip: "How much cultural attention the artist is pulling — media coverage and corroborated social signal. The weight of the conversation around them.",
    },
    {
      label: 'Longevity',
      value: components.longevity.weighted,
      raw: components.longevity.raw,
      weight: '0.25',
      color: V.ts,
      maxW: 2.5,
      getHistory: (w: ArtistMomentumWindow) => w.longevity_score,
      tip: "Durability — sustained relevance over time, not just a spike. Whether the heat lasts.",
    },
  ];

  const primary = [...segments].sort((a, b) => b.value - a.value)[0];
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const beefBonus = score.components?.directBeefBonus ?? 0;
  const componentSum = segments.reduce((s, seg) => s + seg.value, 0) + beefBonus;
  const displayedMomentum = roundScore(score.momentumScore);

  const driverInsight = () => {
    const name = score.artistName || 'This artist';
    if (primary.label === 'Acceleration') return `Acceleration leads — ${name} is gaining audience faster than the field right now.`;
    if (primary.label === 'Cultural Gravity') return `Cultural Gravity leads — the conversation around ${name} is carrying this score.`;
    return `Longevity leads — ${name}'s sustained relevance is the foundation of this Momentum.`;
  };

  const SPKW = 160;
  const SPKH = 36;
  const getSparkPath = (vals: number[]): string => {
    if (vals.length < 2) return '';
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const range = max - min || 1;
    const pad = 2;
    const pts: [number, number][] = vals.map((v, i) => [
      (i / (vals.length - 1)) * SPKW,
      pad + (1 - (v - min) / range) * (SPKH - 2 * pad),
    ]);
    return smoothPath(pts, 0.35);
  };

  return (
    <div className="rounded-xl" style={{ background: V.elev, border: `1px solid ${V.border}`, overflow: 'hidden' }}>
      <div style={{ padding: '24px 20px' }}>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.ts, marginBottom: 20 }}>
          Momentum Drivers <InfoTooltip content="How this artist's Momentum Score is composed. Values from the scoring pipeline." />
        </div>

        {/* Component bars */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, marginBottom: 20 }}>
          {segments.map((seg, i) => {
            const pct = Math.min(100, (Math.max(0, seg.value) / seg.maxW) * 100);
            const isPrimary = seg.label === primary.label;
            return (
              <div key={seg.label} style={{ paddingBottom: i < segments.length - 1 ? 20 : 0 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginBottom: 7 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap', minWidth: 0 }}>
                    <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: seg.color }}>
                      {seg.label}
                    </span>
                    <span style={{ fontSize: 9, color: V.tm, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
                      {seg.raw.toFixed(1)} × {seg.weight}
                    </span>
                  </div>
                  <span style={{ fontSize: isPrimary ? 22 : 16, fontWeight: 800, color: seg.color, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab, lineHeight: 1, flexShrink: 0 }}>
                    +{seg.value.toFixed(2)}
                  </span>
                </div>
                <div style={{ height: 2, background: V.borderSub, borderRadius: 1 }}>
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.65, ease: CHART_EASE, delay: i * 0.08 }}
                    style={{ height: 2, background: seg.color, borderRadius: 1, opacity: 0.7 }}
                  />
                </div>
              </div>
            );
          })}
          {beefBonus > 0 && (
            <div style={{ paddingTop: 20 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, marginBottom: 7 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                  <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.red }}>
                    Direct Beef Bonus
                  </span>
                </div>
                <span style={{ fontSize: 16, fontWeight: 800, color: V.red, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab, lineHeight: 1, flexShrink: 0 }}>
                  +{beefBonus.toFixed(2)}
                </span>
              </div>
              <div style={{ height: 2, background: V.borderSub, borderRadius: 1 }}>
                <div style={{ height: 2, background: V.red, borderRadius: 1, opacity: 0.7, width: `${Math.min(100, (beefBonus / 3) * 100)}%` }} />
              </div>
            </div>
          )}
          {/* Sum row */}
          <div style={{ marginTop: 20, paddingTop: 16, borderTop: `1px solid ${V.border}`, display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.ts }}>
              {beefBonus > 0 ? 'Sum (3 components + beef)' : 'Component Sum'}
            </span>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, flexShrink: 0 }}>
              <span style={{ fontSize: 16, fontWeight: 800, color: V.tp, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab, lineHeight: 1 }}>
                {componentSum.toFixed(2)}
              </span>
              {Math.abs(componentSum - displayedMomentum) > 0.05 && (
                <span style={{ fontSize: 9, color: V.tm }}>≈ {displayedMomentum.toFixed(1)} displayed</span>
              )}
            </div>
          </div>
        </div>

        {/* Toggle */}
        <button
          onClick={() => setOpen(v => !v)}
          aria-expanded={open}
          className="inline-flex items-center gap-1.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          style={{ color: V.tm, background: V.borderSub, border: `1px solid ${V.border}`, padding: '4px 10px' }}
        >
          Analyze components
          <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }} className="inline-flex">
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </motion.span>
        </button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            transition={{ duration: 0.26, ease: CHART_EASE }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{ borderTop: `1px solid ${V.border}` }}>

              {/* ── Driver breakdown hero ── */}
              <div style={{ padding: '16px 20px 14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
                  <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.tm }}>What's driving this score</span>
                  <InfoTooltip content="Proportion each component contributes to total Momentum. Acceleration-led = a moment happening now. Longevity-led = a durable, established artist. Cultural Gravity-led = the conversation around them is loud right now." />
                </div>
                {/* Proportional stacked bar */}
                <div style={{ display: 'flex', height: 6, borderRadius: 3, overflow: 'hidden', gap: 2 }}>
                  {segments.map(seg => {
                    const pct = total > 0 ? (Math.max(0, seg.value) / total) * 100 : 33.3;
                    return (
                      <motion.div
                        key={seg.label}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.65, ease: CHART_EASE }}
                        style={{ height: '100%', background: seg.color, borderRadius: 2, opacity: 0.75, flexShrink: 0 }}
                      />
                    );
                  })}
                </div>
                {/* Segment labels */}
                <div style={{ display: 'flex', marginTop: 8, alignItems: 'flex-start' }}>
                  {segments.map(seg => {
                    const pct = total > 0 ? (Math.max(0, seg.value) / total) * 100 : 33.3;
                    return (
                      <div key={seg.label} style={{ width: `${pct}%`, flexShrink: 0, paddingRight: 4, minWidth: 0 }}>
                        <div style={{ fontSize: 7.5, fontWeight: 600, color: seg.color, opacity: 0.8, textTransform: 'uppercase', letterSpacing: '0.07em', overflow: 'hidden', whiteSpace: 'nowrap' }}>{seg.label}</div>
                        <div style={{ fontSize: 10, fontWeight: 700, color: seg.color, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab }}>+{seg.value.toFixed(2)}</div>
                      </div>
                    );
                  })}
                </div>
                {/* Driver insight */}
                <p style={{ fontSize: 11, color: V.tm, margin: '10px 0 0', lineHeight: 1.55 }}>{driverInsight()}</p>
              </div>

              <div style={{ borderTop: `1px solid ${V.border}` }} />

              {/* ── Per-component analysis ── */}
              {segments.map((seg, i) => {
                const sparkVals: number[] = seg.getHistory
                  ? history.map(w => seg.getHistory!(w))
                  : [];
                const sparkPath = getSparkPath(sparkVals);
                const sparkMin = sparkVals.length ? Math.min(...sparkVals) : null;
                const sparkMax = sparkVals.length ? Math.max(...sparkVals) : null;

                return (
                  <div
                    key={seg.label}
                    style={{ padding: '14px 20px', borderBottom: i < segments.length - 1 ? `1px solid ${V.borderSub}` : 'none' }}
                  >
                    {/* Header */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: sparkPath ? 10 : 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: seg.color }}>{seg.label}</span>
                        <span style={{ fontSize: 7.5, color: V.tm, background: `${seg.color}18`, border: `1px solid ${seg.color}28`, borderRadius: 3, padding: '1px 5px', fontVariantNumeric: 'tabular-nums' }}>× {seg.weight}</span>
                        <InfoTooltip content={seg.tip} />
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: 8, color: V.tm, marginBottom: 1, letterSpacing: '0.06em' }}>raw → weighted</div>
                        <div style={{ fontSize: 11, fontWeight: 700, color: seg.color, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab }}>
                          {seg.raw.toFixed(1)} → +{seg.value.toFixed(2)}
                        </div>
                      </div>
                    </div>
                    {/* Sparkline or degraded */}
                    {sparkPath ? (
                      <>
                        <svg
                          width="100%" height={SPKH}
                          viewBox={`0 0 ${SPKW} ${SPKH}`}
                          preserveAspectRatio="none"
                          style={{ display: 'block' }}
                          aria-hidden="true"
                        >
                          <path d={sparkPath} stroke={seg.color} strokeWidth={1.5} fill="none" opacity={0.7} />
                        </svg>
                        {sparkMin != null && sparkMax != null && sparkMin !== sparkMax && (
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 3 }}>
                            <span style={{ fontSize: 8, color: V.tm, fontVariantNumeric: 'tabular-nums' }}>min {sparkMin.toFixed(1)}</span>
                            <span style={{ fontSize: 8, color: V.tm, fontVariantNumeric: 'tabular-nums' }}>max {sparkMax.toFixed(1)}</span>
                          </div>
                        )}
                      </>
                    ) : (
                      <p style={{ fontSize: 10, color: V.tm, margin: 0, lineHeight: 1.5 }}>
                        {seg.getHistory
                          ? 'Accumulating data — trend visible after a few scoring windows.'
                          : 'Per-window trend not yet available for this component.'}
                        {' '}<span style={{ opacity: 0.55 }}>Current snapshot only.</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ─── Gauge (Market Position) ──────────────────────────────────────────────────

const GaugeV2: React.FC<{ value: number; color: string }> = ({ value, color }) => {
  const v = Math.max(0, Math.min(100, value));
  const r = 54;
  const cx = 72;
  const cy = 70;
  return (
    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
      <svg width="144" height="84" viewBox="0 0 144 84">
        <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} stroke={V.border} strokeWidth={8} strokeLinecap="round" fill="none" />
        <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} stroke={color} strokeWidth={8} strokeLinecap="round" fill="none" pathLength={100} strokeDasharray={`${v} 100`} />
        <text x={cx} y={cx - 6} textAnchor="middle" fill={color} fontSize={20} fontWeight={800} fontFamily={V.cab} style={{ fontVariantNumeric: 'tabular-nums' }}>
          {value > 0 ? `${value}%` : '—'}
        </text>
        <text x={cx} y={cx + 10} textAnchor="middle" fill={V.tm} fontSize={8} fontWeight={600} letterSpacing="0.1em" fontFamily={V.cab}>OWNERSHIP</text>
      </svg>
    </div>
  );
};

// ─── Comparable pick card (clean, no purple) ──────────────────────────────────

const ComparableCard: React.FC<{ artist: DirectoryArtist; isOnRoster: boolean }> = ({ artist, isOnRoster }) => (
  <Link
    to={`/artists/${artist.slug}/v2`}
    style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: `1px solid ${V.borderSub}`, textDecoration: 'none' }}
  >
    <div style={{ width: 48, height: 48, borderRadius: 8, overflow: 'hidden', flexShrink: 0, background: V.elev2 }}>
      <ArtistImage artistName={artist.name} fallbackImage={artist.image} size="sm" alt={artist.name} className="w-full h-full object-cover" />
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: V.tp, marginBottom: 2, fontFamily: V.cab }}>{artist.name}</div>
      <div style={{ fontSize: 10, color: V.tm, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{artist.genre} · {artist.region}</div>
    </div>
    <div style={{ textAlign: 'right', flexShrink: 0 }}>
      <div style={{ fontSize: 16, fontWeight: 800, color: V.tp, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab }}>{roundScore(artist.momentum).toFixed(1)}</div>
      <div style={{ fontSize: 9, color: V.tm, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Momentum</div>
    </div>
  </Link>
);

// ─── Social series selector ───────────────────────────────────────────────────

function getSeriesForSource(src: MultiSourceEntry): { label: string; series: MultiSourcePoint[] } | null {
  const { series, source } = src;
  if (source === 'instagram' && series.followers?.length) return { label: 'Followers', series: series.followers };
  if (source === 'tiktok') {
    if (series.likes?.length) return { label: 'Likes', series: series.likes };
    if (series.video_views?.length) return { label: 'Video Views', series: series.video_views };
  }
  if (source === 'youtube') {
    if (series.subscribers?.length) return { label: 'Subscribers', series: series.subscribers };
    if (series.views?.length) return { label: 'Views', series: series.views };
  }
  if (source === 'shazam' && series.discoveries?.length) return { label: 'Discoveries', series: series.discoveries };
  return null;
}

// ─── Narrative Feed V2 ────────────────────────────────────────────────────────

const EVENT_TYPE_LABEL_V2: Record<string, string> = {
  interview: 'Interview', major_interview: 'Major Interview', feature: 'Feature',
  review: 'Review', controversy: 'Controversy', collaboration: 'Collab',
  award: 'Award', viral: 'Viral', viral_moment: 'Viral', release_adjacent: 'Release Adjacent',
  release_event: 'Release', cultural_moment: 'Cultural Moment', tour_announcement: 'Tour',
  beef: 'Beef', legal: 'Legal', other: 'Event',
};

const NARRATIVE_DEFAULT_VISIBLE = 4;

const NarrativeFeedV2: React.FC<{ artistId: string | undefined }> = ({ artistId }) => {
  const [showAll, setShowAll] = useState(false);
  const { data, isLoading } = useArtistNarrativeEvents(artistId);
  if (!artistId) return null;
  if (isLoading) return (
    <div className="animate-pulse rounded-xl" style={{ background: V.elev, border: `1px solid ${V.border}`, height: 120 }} />
  );
  const events = data?.events ?? [];
  if (!events.length) return null;
  const total = data?.pagination?.total ?? events.length;
  const visibleEvents = showAll ? (events as NarrativeEventRaw[]) : (events as NarrativeEventRaw[]).slice(0, NARRATIVE_DEFAULT_VISIBLE);
  const hasMore = events.length > NARRATIVE_DEFAULT_VISIBLE || total > NARRATIVE_DEFAULT_VISIBLE;

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.ts }}>
          Narrative Events
        </span>
        <span style={{
          fontSize: 9, fontWeight: 700, color: V.tm, fontVariantNumeric: 'tabular-nums',
          background: `${V.tm}18`, border: `1px solid ${V.border}`, borderRadius: 99, padding: '2px 7px',
        }}>
          {total}
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {visibleEvents.map(evt => {
          const typeLabel = EVENT_TYPE_LABEL_V2[evt.eventType] ?? (evt.eventType?.replace(/_/g, ' ') ?? 'Event');
          const displayDate = evt.eventDate
            ? new Date(evt.eventDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
            : null;
          return (
            <div key={evt.eventId} style={{ background: V.elev, border: `1px solid ${V.border}`, borderRadius: 10, padding: '14px 16px' }}>
              <p style={{ fontSize: 13, fontWeight: 600, color: V.tp, margin: 0, lineHeight: 1.45 }}>
                {evt.label ?? 'Narrative event'}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                {displayDate && (
                  <span style={{ fontSize: 11, color: V.ts, fontVariantNumeric: 'tabular-nums' }}>{displayDate}</span>
                )}
                <span style={{
                  fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em',
                  color: V.tm, background: `${V.tm}18`, border: `1px solid ${V.border}`,
                  borderRadius: 3, padding: '2px 5px',
                }}>
                  {typeLabel}
                </span>
              </div>
              {evt.sourceName && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 8 }}>
                  <span style={{ fontSize: 10, color: V.tm }}>via</span>
                  {evt.sourceUrl ? (
                    <a href={evt.sourceUrl} target="_blank" rel="noopener noreferrer"
                      style={{ fontSize: 10, fontWeight: 600, color: V.cyan, textDecoration: 'none' }}>
                      {evt.sourceName}
                    </a>
                  ) : (
                    <span style={{ fontSize: 10, fontWeight: 600, color: V.ts }}>{evt.sourceName}</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {hasMore && (
        <button
          onClick={() => setShowAll(v => !v)}
          aria-expanded={showAll}
          className="inline-flex items-center gap-1.5 rounded-full text-[10px] font-semibold uppercase tracking-[0.1em] transition-colors active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          style={{ marginTop: 12, color: V.tm, background: V.borderSub, border: `1px solid ${V.border}`, padding: '4px 10px' }}
        >
          {showAll ? 'Show less' : `Show all ${total} events`}
          <motion.span animate={{ rotate: showAll ? 180 : 0 }} transition={{ duration: 0.2 }} className="inline-flex">
            <svg width="11" height="11" viewBox="0 0 12 12" fill="none"><path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </motion.span>
        </button>
      )}
    </div>
  );
};

// ─── Interfaces ───────────────────────────────────────────────────────────────

interface ArtistMomentumWindow {
  window_id: string;
  window_number: number;
  closes_at: string;
  composite_score: number;
  acceleration_score: number;
  cultural_gravity_score?: number;
  longevity_score: number;
  release_adjusted: boolean;
}

interface ArtistMomentumHistoryResponse {
  artist_id: string;
  windows: ArtistMomentumWindow[];
}

const getMarketPositionLabel = (pct: number, rising: boolean): string => {
  if (pct < 10) return rising ? 'Off the radar' : 'Slept on';
  if (pct < 25) return rising ? 'Word is spreading' : 'Buzz fading';
  if (pct < 50) return rising ? 'High demand' : 'Cooling off';
  return rising ? 'Saturated' : 'Exit signal';
};

const getArtistTier = (listeners: number) => {
  if (listeners >= 10_000_000) return { label: 'MAJOR', color: V.cyan };
  if (listeners >= 1_000_000) return { label: 'CONTENDER', color: V.green };
  if (listeners >= 100_000) return { label: 'INFLECTION', color: V.amber };
  if (listeners >= 10_000) return { label: 'SLEEPER', color: V.ts };
  return { label: 'WATCH', color: V.tm };
};

const getAlphaCaption = (alpha: number): string => {
  if (alpha === 1) return 'Neutral alpha — converts Momentum at face value.';
  if (alpha >= 1.25) return 'Early, low-ownership conviction — well ahead of the market.';
  if (alpha > 1) return 'Ahead of the market on this pick.';
  if (alpha >= 0.75) return 'Near market consensus.';
  return 'Widely owned — earning a discount on this pick.';
};

// ─── Main Page ────────────────────────────────────────────────────────────────

export const ArtistProfileV2Page: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { signArtist, rosterArtists, isLocked, removeArtistById, weekId } = useRoster();
  const { toggle: toggleWatchlist, isWatchlisted } = useWatchlist();
  const { data: currentWindow } = useCurrentWindow();
  const { artists: liveArtists } = useArtistsWithMetrics();
  const { artists: allLiveArtists } = useAllArtists();
  const { hasStaffPass } = useStaffEntitlement();
  const JORDAN = SPECIALISTS.find(s => s.id === 'ar')!;
  const reduced = usePrefersReducedMotion();

  const [resolvedArtistDbId, setResolvedArtistDbId] = useState<string | undefined>(undefined);
  const [resolvedSpotifyId, setResolvedSpotifyId] = useState<string | undefined>(undefined);
  const [windowMomentumHistory, setWindowMomentumHistory] = useState<ArtistMomentumWindow[]>([]);
  const [competitionScore, setCompetitionScore] = useState<ArtistScoreResponse | null>(null);
  const [owners, setOwners] = useState<Array<{ handle: string; display_name: string | null; avatar_url: string | null; tier: string }>>([]);
  const [ownersLoading, setOwnersLoading] = useState(false);
  const [realOwnershipPct, setRealOwnershipPct] = useState(0);
  const [pendingSign, setPendingSign] = useState<DirectoryArtist | null>(null);
  const [pendingDrop, setPendingDrop] = useState<DirectoryArtist | null>(null);
  const [signError, setSignError] = useState<string | null>(null);
  const [dbArtist, setDbArtist] = useState<DirectoryArtist | null>(null);
  const [dbLoading, setDbLoading] = useState(false);
  const [trajectoryView, setTrajectoryView] = useState<'cycles' | 'days'>('cycles');

  const { data: artistContext } = useArtistContext(resolvedArtistDbId ?? null);

  // Score count-up ref
  const scoreDisplayRef = useRef<HTMLSpanElement>(null);

  // ── Scroll-linked hero → strip ────────────────────────────────────────────
  const heroRef = useRef<HTMLDivElement>(null);
  const heroImageRef = useRef<HTMLDivElement>(null);
  const stripVisible = useHeroVisibility(heroRef);

  // Parallax: rAF-throttled scroll listener mutates DOM directly (no setState → no re-renders)
  useEffect(() => {
    if (reduced) return;
    const imageWrap = heroImageRef.current;
    if (!imageWrap) return;
    let heroHeight = heroRef.current?.offsetHeight ?? 600;
    let rafPending = false;

    const onScroll = () => {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        const sy = window.scrollY;
        // Only apply parallax while hero is in view
        const amount = Math.min(sy * 0.12, heroHeight * 0.12);
        imageWrap.style.transform = `translateY(${amount}px)`;
      });
    };

    // Keep heroHeight current if window resizes
    const onResize = () => { heroHeight = heroRef.current?.offsetHeight ?? 600; };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [reduced]);

  const directoryArtist = useMemo(() => slug ? getArtistBySlug(slug) : undefined, [slug]);

  // DB fallback for artists not in directory
  useEffect(() => {
    if (directoryArtist || !slug) return;
    setDbLoading(true);
    (async () => {
      try {
        const exactName = slug.replace(/-/g, ' ');
        let { data } = await supabase.from('artists').select('id, name, spotify_id, spotify_image_url, image_url, genres, popularity').ilike('name', exactName).limit(1).maybeSingle();
        if (!data) ({ data } = await supabase.from('artists').select('id, name, spotify_id, spotify_image_url, image_url, genres, popularity').ilike('name', slug).limit(1).maybeSingle());
        if (data) {
          const slugify = (n: string) => n.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').trim();
          setDbArtist({
            id: data.id, slug: slugify(data.name), name: data.name,
            image: data.spotify_image_url || data.image_url || '',
            spotifyId: data.spotify_id || undefined,
            genre: data.genres?.[0] || 'Hip-Hop', genres: data.genres || ['Hip-Hop'],
            region: '', monthlyListeners: 0, ownershipPct: 0, momentum: 0,
            acceleration: 0, culturalGravity: 0, longevity: 50,
            statusTags: [], signable: true, portalAvailable: false, rivalryActive: false,
            sparklineData: Array.from({ length: 20 }, (_, i) => 40 + i),
          });
        }
      } catch { /* silent */ } finally { setDbLoading(false); }
    })();
  }, [slug, directoryArtist]);

  const artist = directoryArtist || dbArtist;

  // Resolve DB UUID
  useEffect(() => {
    if (dbArtist) { setResolvedArtistDbId(dbArtist.id); return; }
    if (!directoryArtist) { setResolvedArtistDbId(undefined); return; }
    (async () => {
      try {
        const { data } = await supabase.from('artists').select('id, spotify_id').ilike('name', directoryArtist.name).limit(1).maybeSingle();
        setResolvedArtistDbId(data?.id);
        setResolvedSpotifyId(data?.spotify_id);
      } catch { setResolvedArtistDbId(undefined); }
    })();
  }, [directoryArtist, dbArtist]);

  // Live match for ownership
  const liveMatch = useMemo(() => {
    if (!artist || !liveArtists.length) return null;
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    return liveArtists.find(a => norm(a.name) === norm(artist.name)) || null;
  }, [artist, liveArtists]);

  useEffect(() => {
    if (liveMatch?.ownership !== undefined) setRealOwnershipPct(Math.round(liveMatch.ownership * 10) / 10);
  }, [liveMatch]);

  // Momentum history
  useEffect(() => {
    if (!resolvedArtistDbId) { setWindowMomentumHistory([]); return; }
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchApi<ArtistMomentumHistoryResponse>(`/api/artists/${resolvedArtistDbId}/momentum`);
        if (!cancelled) setWindowMomentumHistory(data.windows || []);
      } catch { if (!cancelled) setWindowMomentumHistory([]); }
    })();
    return () => { cancelled = true; };
  }, [resolvedArtistDbId]);

  // Competition score
  useEffect(() => {
    if (!resolvedArtistDbId) { setCompetitionScore(null); return; }
    let cancelled = false;
    (async () => {
      try {
        const data = await fetchArtistScore(resolvedArtistDbId, 'competition');
        if (!cancelled) setCompetitionScore(data);
      } catch { if (!cancelled) setCompetitionScore(null); }
    })();
    return () => { cancelled = true; };
  }, [resolvedArtistDbId]);

  // Owners
  useEffect(() => {
    if (!artist) return;
    setOwnersLoading(true);
    (async () => {
      try {
        const { data: dbRecord } = await supabase.from('artists').select('id').ilike('name', artist.name).limit(1).maybeSingle();
        if (!dbRecord) { setOwnersLoading(false); return; }
        const { data: rosterRows } = await supabase.from('rosters')
          .select('user_id, week_id, created_at, artist_slot_1, artist_slot_2, artist_slot_3, artist_slot_4, artist_slot_5')
          .lte('week_id', weekId).order('created_at', { ascending: false }).limit(2000);
        const latestByUser = new Map<string, typeof rosterRows[number]>();
        for (const row of rosterRows || []) if (!latestByUser.has(row.user_id)) latestByUser.set(row.user_id, row);
        const owningIds = [...latestByUser.values()]
          .filter(r => [r.artist_slot_1, r.artist_slot_2, r.artist_slot_3, r.artist_slot_4, r.artist_slot_5].includes(dbRecord.id))
          .map(r => r.user_id);
        if (!owningIds.length) { setOwners([]); setOwnersLoading(false); return; }
        const { data: usersData } = await supabase.from('users').select('handle, display_name, avatar_url, tier').in('id', owningIds).limit(50);
        setOwners((usersData || []) as typeof owners);
      } catch { /* silent */ }
      setOwnersLoading(false);
    })();
  }, [artist?.name, weekId]);

  // Derived values
  const latestStoredMomentum = windowMomentumHistory[windowMomentumHistory.length - 1]?.composite_score ?? null;
  const liveMomentumScore = liveMatch?.momentum != null && Number.isFinite(liveMatch.momentum) ? roundScore(liveMatch.momentum) : null;
  const momentumScore = useMemo(() => {
    if (latestStoredMomentum != null) return roundScore(latestStoredMomentum);
    if (liveMomentumScore != null) return liveMomentumScore;
    return roundScore(artist?.momentum ?? 0);
  }, [latestStoredMomentum, liveMomentumScore, artist?.momentum]);

  const signalState = deriveArtistSignalState(windowMomentumHistory);
  const isRisingTrend = signalState !== 'cooling';
  const ownershipColor = ownershipColorFn(realOwnershipPct);

  const windowTrajectoryData = useMemo(
    () => windowMomentumHistory.map(e => ({ week: `D${e.window_number}`, score: roundScore(e.composite_score), releaseAdjusted: e.release_adjusted ?? false })),
    [windowMomentumHistory]
  );

  const cycleTrajectoryData = useMemo(() => {
    if (!windowMomentumHistory.length) return [];
    const groups = new Map<number, ArtistMomentumWindow[]>();
    for (const w of windowMomentumHistory) {
      const cycle = Math.ceil(w.window_number / 7);
      if (!groups.has(cycle)) groups.set(cycle, []);
      groups.get(cycle)!.push(w);
    }
    return [...groups.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([cycle, ws]) => ({
        week: `C${cycle}`,
        score: roundScore(ws.reduce((s, w) => s + w.composite_score, 0) / ws.length),
        releaseAdjusted: ws.some(w => w.release_adjusted),
      }));
  }, [windowMomentumHistory]);

  // Count-up animation on momentumScore
  useEffect(() => {
    if (!scoreDisplayRef.current) return;
    if (reduced || momentumScore === 0) {
      scoreDisplayRef.current.textContent = momentumScore.toFixed(1);
      return;
    }
    const controls = animate(0, momentumScore, {
      duration: 1.2,
      ease: [0.16, 1, 0.3, 1],
      delay: 0.5,
      onUpdate(v) { if (scoreDisplayRef.current) scoreDisplayRef.current.textContent = v.toFixed(1); },
    });
    return () => controls.stop();
  }, [momentumScore, reduced]);

  const relatedArtists = useMemo(() => {
    if (!artist || !allLiveArtists.length) return [];
    return allLiveArtists
      .filter(a => a.id !== artist.id && a.slug !== artist.slug)
      .map(a => ({ artist: a, score: (a.region === artist.region ? 3 : 0) + (a.genre === artist.genre ? 2 : 0) + (Math.abs(a.momentum - artist.momentum) < 10 ? 1 : 0) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map(x => x.artist);
  }, [artist, allLiveArtists]);

  const isInRoster = rosterArtists.some(a => a.name.toLowerCase() === artist?.name.toLowerCase());
  const isRosterFull = rosterArtists.length >= 5;
  const canSign = !!user && !isInRoster && !isRosterFull && !isLocked && !!artist?.signable;

  const handleSign = () => { if (artist && canSign) setPendingSign(artist); };
  const handleWatchlist = () => { if (artist) toggleWatchlist(artist.name); };

  const handleConfirmSign = useCallback(async (target: DirectoryArtist) => {
    setPendingSign(null); setSignError(null);
    try {
      const { artist: dbA, error: err } = await ensureArtistInDB(target.name);
      if (!dbA) { setSignError(err || `Could not find "${target.name}"`); setTimeout(() => setSignError(null), 4000); return; }
      const result = await signArtist(dbA);
      if (!result.success) { setSignError(result.error || 'Sign failed'); setTimeout(() => setSignError(null), 4000); }
    } catch { setSignError('Something went wrong.'); setTimeout(() => setSignError(null), 4000); }
  }, [signArtist]);

  const handleConfirmDrop = useCallback(async (target: DirectoryArtist) => {
    setPendingDrop(null);
    const { data: dbA } = await supabase.from('artists').select('id').ilike('name', target.name).limit(1).single();
    if (dbA) await removeArtistById(dbA.id);
  }, [removeArtistById]);

  if (dbLoading) {
    return (
      <div style={{ background: V.bg, minHeight: '100vh' }} className="flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div style={{ fontSize: 12, color: V.tm }}>Loading…</div>
        </main>
      </div>
    );
  }

  if (!artist) {
    return (
      <div style={{ background: V.bg, minHeight: '100vh' }} className="flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: V.tp, marginBottom: 12, fontFamily: V.cab }}>Artist not found</div>
            <Link to="/artists" style={{ fontSize: 12, color: V.cyan, textDecoration: 'none' }}>← Back to Artists</Link>
          </div>
        </main>
      </div>
    );
  }

  const tier = getArtistTier(artist.monthlyListeners);
  const sigState = SIGNAL_STATE_COLOR[signalState];
  const embedSpotifyId = isValidSpotifyId(artist.spotifyId) ? artist.spotifyId : isValidSpotifyId(resolvedSpotifyId) ? resolvedSpotifyId : undefined;

  // Per-artist focal point from face-detection pipeline; falls back to global default
  const heroPt = FOCAL_POINTS[artist.slug] ?? 'center 30%';

  return (
    <div style={{ background: V.bg, minHeight: '100vh', color: V.tp }}>
      <Header />

      {/* ── Condensed artist strip — slides in below nav once hero scrolls away ── */}
      <ArtistStripBar
        artist={artist}
        momentumScore={momentumScore}
        ownershipPct={realOwnershipPct}
        visible={stripVisible}
        reducedMotion={reduced}
        focalPoint={heroPt}
      />

      {/* ── Cinematic Hero ─────────────────────────────────────────────────── */}
      <div ref={heroRef} style={{ position: 'relative', width: '100%', height: 'clamp(400px, 52vw, 580px)', overflow: 'hidden' }}>
        {/* Full-bleed image — wrapped so parallax transform stays contained */}
        <div ref={heroImageRef} style={{ position: 'absolute', inset: 0 }}>
          <ArtistImage
            artistName={artist.name}
            fallbackImage={artist.image}
            size="lg"
            alt={artist.name}
            fetchPriority="high"
            loading="eager"
            className="absolute inset-0 w-full h-full object-cover"
            style={{ objectPosition: heroPt }}
          />
        </div>

        {/* Gradient scrim — image emerges from Rich Black at bottom */}
        <div style={{
          position: 'absolute', inset: 0,
          background: 'linear-gradient(to bottom, rgba(10,10,10,0.08) 0%, rgba(10,10,10,0.35) 45%, rgba(10,10,10,0.88) 72%, #0A0A0A 100%)',
        }} />

        {/* Back button — top left */}
        <button
          onClick={() => navigate(-1)}
          className="absolute top-5 left-4 md:left-6 lg:left-8 flex items-center gap-2 text-[11px] font-[600] uppercase tracking-[0.12em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          style={{ color: 'rgba(242,240,235,0.55)', background: 'rgba(10,10,10,0.4)', backdropFilter: 'blur(8px)', border: '1px solid rgba(242,240,235,0.1)', borderRadius: 6, padding: '6px 12px' }}
          aria-label="Back to artists"
        >
          ← Artists
        </button>

        {/* Hero content — bottom aligned, constrained */}
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: 'clamp(16px,3vw,32px) clamp(16px,4vw,40px) clamp(24px,3.5vw,40px)' }}>
          {/* Signal state badge */}
          <motion.div
            initial={reduced ? {} : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
            style={{ marginBottom: 10 }}
          >
            <span style={{
              display: 'inline-flex', borderRadius: 99, padding: '3px 10px',
              fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em',
              color: sigState.text, background: sigState.bg, border: `1px solid ${sigState.border}`,
            }}>
              {SIGNAL_STATE_LABEL[signalState]}
            </span>
          </motion.div>

          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div style={{ minWidth: 0 }}>
              {/* Artist name — massive display type */}
              <motion.h1
                initial={reduced ? {} : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: CHART_EASE, delay: 0.1 }}
                style={{
                  fontFamily: V.cab,
                  fontSize: 'clamp(44px, 7vw, 96px)',
                  fontWeight: 800,
                  letterSpacing: '-0.025em',
                  color: V.tp,
                  lineHeight: 1.0,
                  marginBottom: 10,
                }}
              >
                {artist.name}
              </motion.h1>

              {/* Genre · Region · Tier */}
              <motion.div
                initial={reduced ? {} : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.4, delay: 0.25 }}
                style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}
              >
                <span style={{ fontSize: 11, fontWeight: 500, color: V.ts, letterSpacing: '0.06em' }}>
                  {artist.genre}{artist.region ? ` · ${artist.region}` : ''}
                </span>
                <span style={{
                  fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em',
                  border: `1px solid ${tier.color}33`, color: tier.color, background: `${tier.color}11`,
                  borderRadius: 4, padding: '2px 6px',
                }}>
                  {tier.label}
                </span>
              </motion.div>
            </div>

            {/* Momentum score — the one bold number */}
            <motion.div
              initial={reduced ? {} : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: CHART_EASE, delay: 0.2 }}
              style={{ textAlign: 'right', flexShrink: 0 }}
            >
              <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.14em', color: V.tm, marginBottom: 4 }}>
                Momentum
              </div>
              <div
                style={{
                  fontFamily: V.cab,
                  fontSize: 'clamp(52px, 8vw, 88px)',
                  fontWeight: 800,
                  fontVariantNumeric: 'tabular-nums',
                  color: V.cyan,
                  lineHeight: 1,
                  textShadow: `0 0 40px ${V.cyan}22`,
                }}
              >
                <span ref={scoreDisplayRef}>0.0</span>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* ── Content ────────────────────────────────────────────────────────── */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 clamp(16px,4vw,32px) 96px' }}>
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_288px] gap-8 pt-10">

          {/* ── Left column ── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 48 }}>

            {/* Momentum Trajectory */}
            <motion.section {...REVEAL}>
              {(() => {
                const activeData = trajectoryView === 'days' ? windowTrajectoryData : cycleTrajectoryData;
                return (
                  <>
                    <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.ts }}>
                        Momentum Trajectory <InfoTooltip content="Per-scoring-window Momentum Score (composite). Latest stored value drives the score shown above." />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {windowTrajectoryData.length >= 2 && (() => {
                          const last = windowTrajectoryData[windowTrajectoryData.length - 1];
                          const prev = windowTrajectoryData[windowTrajectoryData.length - 2];
                          const delta = last.score - prev.score;
                          return (
                            <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                              <span style={{ fontSize: 9, color: V.tm, textTransform: 'uppercase', letterSpacing: '0.1em' }}>24H</span>
                              <span style={{ fontSize: 12, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: delta >= 0 ? V.green : V.red }}>
                                {delta >= 0 ? '+' : ''}{delta.toFixed(1)}
                              </span>
                            </div>
                          );
                        })()}
                        {/* Days / Cycles toggle */}
                        <div style={{ display: 'flex', border: `1px solid ${V.border}`, borderRadius: 6, overflow: 'hidden', flexShrink: 0 }}>
                          {(['cycles', 'days'] as const).map(v => (
                            <button
                              key={v}
                              onClick={() => setTrajectoryView(v)}
                              aria-pressed={trajectoryView === v}
                              className="focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-accent active:scale-[0.97]"
                              style={{
                                background: trajectoryView === v ? 'rgba(242,240,235,0.08)' : 'transparent',
                                color: trajectoryView === v ? V.tp : V.tm,
                                border: 'none',
                                borderLeft: v === 'days' ? `1px solid ${V.border}` : 'none',
                                padding: '4px 10px',
                                fontSize: 9,
                                fontWeight: 700,
                                letterSpacing: '0.06em',
                                cursor: 'pointer',
                                textTransform: 'uppercase',
                                transition: 'background 0.15s, color 0.15s',
                              }}
                            >
                              {v === 'cycles' ? 'Cycles' : 'Days'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {activeData.length >= 2 ? (
                      <MomentumChartV2 data={activeData} color={V.cyan} reduced={reduced} />
                    ) : (
                      <div style={{
                        height: 120, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                        border: `1px solid ${V.border}`, borderRadius: 10, gap: 8
                      }}>
                        <div style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: V.cyan }}>
                          Trajectory Building
                        </div>
                        <p style={{ fontSize: 12, color: V.tm, margin: 0, textAlign: 'center', maxWidth: 260, lineHeight: 1.6 }}>
                          Momentum history builds as each Daily settles.
                        </p>
                      </div>
                    )}
                  </>
                );
              })()}
            </motion.section>

            {/* Top Tracks — above the fold, directly after trajectory so the flow is: score → trajectory → hear it */}
            {(embedSpotifyId || isValidSpotifyId(artist.featuredTrackId)) && (() => {
              const enrichedTracks = artistContext?.spotifyEnrichment?.topTracks ?? [];
              const hasEnrichedTracks = enrichedTracks.length > 0;
              return (
                <motion.section {...REVEAL}>
                  <div className="rounded-xl overflow-hidden" style={{ background: V.elev, border: `1px solid ${V.border}` }}>
                    <div style={{ padding: '16px 20px 14px', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.ts, marginBottom: 2 }}>
                          {hasEnrichedTracks ? 'Top Tracks' : 'On Spotify'}
                        </div>
                        {hasEnrichedTracks && (
                          <div style={{ fontSize: 11, color: V.tm }}>{artist.name} on Spotify</div>
                        )}
                      </div>
                      <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" style={{ marginTop: 2, flexShrink: 0 }}>
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.65 14.65c-.2.2-.51.27-.75.14-2.05-1.25-4.63-1.54-7.67-.84-.29.07-.59-.1-.66-.39-.07-.29.1-.59.39-.66 3.33-.76 6.19-.43 8.5 1.01.26.16.33.5.19.74zm1.24-2.75c-.25.25-.65.33-.97.16-2.34-1.44-5.91-1.86-8.68-.99-.36.11-.75-.09-.86-.46-.11-.36.09-.75.46-.86 3.16-.96 7.09-.49 9.8 1.17.3.19.4.58.25.98zm.11-2.87C15.25 9.52 11 9.28 8.25 10.1c-.43.13-.87-.11-1-.53-.13-.43.11-.87.53-1 3.16-.96 8.44-.78 11.76 1.13.4.23.53.73.3 1.13-.23.4-.73.53-1.13.3l-.01-.01z" fill="rgba(30,215,96,0.45)"/>
                      </svg>
                    </div>
                    {hasEnrichedTracks && (
                      <>
                        <div style={{ borderTop: `1px solid ${V.border}` }} />
                        <div style={{ padding: '12px 20px 14px', display: 'flex', flexDirection: 'column', gap: 7 }}>
                          {enrichedTracks.map((track: EnrichmentTrack, i: number) => (
                            <div key={track.spotify_id || i} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <span style={{ fontSize: 10, color: V.tm, width: 14, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{i + 1}</span>
                              <span style={{ fontSize: 12, color: V.tp, fontWeight: 500 }}>{track.name}</span>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                    <div style={{ borderTop: `1px solid ${V.border}` }} />
                    <SpotifyEmbed artistName={artist.name} spotifyId={embedSpotifyId} featuredTrackId={artist.featuredTrackId} />
                  </div>
                </motion.section>
              );
            })()}

            {/* Momentum Drivers */}
            {competitionScore && (
              <motion.section {...REVEAL}>
                <MomentumDriversV2 score={competitionScore} windowHistory={windowMomentumHistory} />
              </motion.section>
            )}

            {/* Signal Sources */}
            <motion.section {...REVEAL}>
              <SignalSourcesV2 artistId={resolvedArtistDbId} />
            </motion.section>

            {/* Narrative Feed */}
            <motion.section {...REVEAL}>
              <NarrativeFeedV2 artistId={resolvedArtistDbId} />
            </motion.section>

            {/* Comparable Picks */}
            {relatedArtists.length > 0 && (
              <motion.section {...REVEAL}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.ts }}>
                    Comparable {artist.region} Picks
                  </div>
                  <Link to={`/artists?region=${artist.region}`} style={{ fontSize: 10, color: V.ts, textDecoration: 'none', letterSpacing: '0.06em' }}>
                    View all →
                  </Link>
                </div>
                <div>
                  {relatedArtists.map(r => (
                    <ComparableCard key={r.id} artist={r} isOnRoster={rosterArtists.some(ra => ra.name.toLowerCase() === r.name.toLowerCase())} />
                  ))}
                </div>
              </motion.section>
            )}
          </div>

          {/* ── Right sidebar ── */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Sign / Watch CTAs */}
            <motion.div initial={reduced ? {} : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.45, ease: CHART_EASE, delay: 0.35 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {isRosterFull && !isInRoster ? (
                  <Link to="/roster" style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    padding: '13px 20px', borderRadius: 10, textDecoration: 'none',
                    fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em',
                    color: V.ts, border: `1px solid ${V.border}`, background: 'transparent',
                  }}>
                    Manage Roster to Make Room
                  </Link>
                ) : (
                  <button
                    onClick={handleSign}
                    disabled={!canSign}
                    className="active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                    style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                      padding: '13px 20px', borderRadius: 10, width: '100%',
                      fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em',
                      transition: 'transform 0.1s, opacity 0.1s',
                      background: isInRoster ? 'transparent' : canSign ? V.cyan : 'transparent',
                      color: isInRoster ? V.tm : canSign ? '#0A0A0A' : V.tm,
                      border: isInRoster ? `1px solid ${V.border}` : canSign ? `1px solid ${V.cyan}` : `1px solid ${V.border}`,
                      cursor: canSign && !isInRoster ? 'pointer' : 'default',
                    }}
                  >
                    {isInRoster ? <Check size={15} /> : <Plus size={15} />}
                    {isInRoster ? 'On Your Roster' : isLocked ? 'Roster Locked' : 'Sign Artist'}
                  </button>
                )}
                {isInRoster && !isLocked && (
                  <button
                    onClick={() => setPendingDrop(artist)}
                    className="active:scale-[0.97]"
                    style={{
                      padding: '10px 20px', borderRadius: 10, width: '100%',
                      fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em',
                      background: 'transparent', color: 'rgba(255,77,77,0.5)',
                      border: '1px solid rgba(255,77,77,0.12)', cursor: 'pointer',
                      transition: 'color 0.15s, border-color 0.15s',
                    }}
                    onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = V.red; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,77,77,0.3)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'rgba(255,77,77,0.5)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(255,77,77,0.12)'; }}
                  >
                    Release from Roster
                  </button>
                )}
                <button
                  onClick={handleWatchlist}
                  className="active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                    padding: '11px 20px', borderRadius: 10, width: '100%',
                    fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em',
                    background: isWatchlisted(artist.name) ? `${V.cyan}08` : 'transparent',
                    color: isWatchlisted(artist.name) ? V.cyan : V.tm,
                    border: `1px solid ${isWatchlisted(artist.name) ? V.cyan + '30' : V.border}`,
                    cursor: 'pointer', transition: 'all 0.15s',
                  }}
                >
                  <Bookmark size={13} fill={isWatchlisted(artist.name) ? 'currentColor' : 'none'} />
                  {isWatchlisted(artist.name) ? 'Watchlisted' : 'Add to Watchlist'}
                </button>
                {signError && (
                  <div style={{ background: 'rgba(255,77,77,0.1)', border: '1px solid rgba(255,77,77,0.2)', borderRadius: 8, padding: '10px 14px', fontSize: 12, color: V.red, textAlign: 'center' }}>
                    {signError}
                  </div>
                )}
              </div>
            </motion.div>

            {/* Market Position */}
            <motion.div
              initial={reduced ? {} : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, ease: CHART_EASE, delay: 0.4 }}
              style={{ background: V.elev, border: `1px solid ${V.border}`, borderRadius: 12, padding: '16px 20px' }}
            >
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.ts, marginBottom: 12 }}>
                Market Position <InfoTooltip content="% of active rosters containing this artist. Lower ownership earns stronger A&R Alpha." />
              </div>
              <GaugeV2 value={realOwnershipPct} color={ownershipColor} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <div style={{ fontSize: 9, color: V.tm, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 3 }}>Status</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: ownershipColorFn(realOwnershipPct), fontFamily: V.cab }}>{getMarketPositionLabel(realOwnershipPct, isRisingTrend)}</div>
                </div>
                <div>
                  <div style={{ fontSize: 9, color: V.tm, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 3 }}>Signing</div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: artist.signable ? V.cyan : V.tm, fontFamily: V.cab }}>{artist.signable ? 'Open' : 'Closed'}</div>
                </div>
              </div>
            </motion.div>

            {/* Pick Economics */}
            {competitionScore?.arAlpha != null && (
              <motion.div
                initial={reduced ? {} : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.45, ease: CHART_EASE, delay: 0.45 }}
                style={{ background: V.elev, border: `1px solid ${V.border}`, borderRadius: 12, padding: '16px 20px' }}
              >
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.ts, marginBottom: 14 }}>
                  Pick Economics <InfoTooltip content="A&R Alpha is your ownership-adjusted multiplier. Motion = Momentum × Alpha — what this pick earns on the leaderboard." />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4, marginBottom: 12 }}>
                  {[
                    { label: 'Momentum', value: momentumScore.toFixed(1), color: V.cyan },
                    { label: '×', value: null, color: V.tm },
                    { label: 'A&R Alpha', value: `${competitionScore.arAlpha.toFixed(2)}×`, color: V.amber },
                    { label: '=', value: null, color: V.tm },
                    { label: 'Motion', value: (competitionScore.motionScore ?? momentumScore * competitionScore.arAlpha).toFixed(1), color: V.ts },
                  ].map((item, i) => item.value === null ? (
                    <span key={i} style={{ fontSize: 14, color: V.tm, paddingBottom: 14 }}>{item.label}</span>
                  ) : (
                    <div key={i} style={{ textAlign: 'center' }}>
                      <div style={{ fontSize: 20, fontWeight: 800, color: item.color, fontVariantNumeric: 'tabular-nums', fontFamily: V.cab }}>{item.value}</div>
                      <div style={{ fontSize: 8, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: V.tm, marginTop: 3 }}>{item.label}</div>
                    </div>
                  ))}
                </div>
                <p style={{ fontSize: 11, color: V.tm, margin: 0, lineHeight: 1.55 }}>{getAlphaCaption(competitionScore.arAlpha)}</p>
              </motion.div>
            )}

            {/* Signed By */}
            <motion.div
              initial={reduced ? {} : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, ease: CHART_EASE, delay: 0.5 }}
              style={{ background: V.elev, border: `1px solid ${V.border}`, borderRadius: 12, padding: '16px 20px' }}
            >
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.ts, marginBottom: 10 }}>
                Signed By {owners.length > 0 && <span style={{ color: V.cyan }}>({owners.length})</span>}
              </div>
              {ownersLoading ? (
                <div style={{ fontSize: 11, color: V.tm, padding: '8px 0' }}>Loading…</div>
              ) : owners.length === 0 ? (
                <div style={{ fontSize: 11, color: V.tm, padding: '8px 0' }}>No labels signed this artist yet</div>
              ) : (
                <OwnerAvatarStack owners={owners} maxVisible={8} size={30} />
              )}
            </motion.div>

            {/* Scout Report */}
            <motion.div
              initial={reduced ? {} : { opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.45, ease: CHART_EASE, delay: 0.55 }}
            >
              {hasStaffPass && STAFF_DISCLOSURE ? (
                <ScoutReportCard artistId={artist.id} artistName={artist.name} userId={user?.id} />
              ) : (
                <div style={{ background: V.elev, border: `1px solid ${V.border}`, borderRadius: 12, padding: '14px 16px' }}>
                  <div style={{ fontSize: 9, fontWeight: 600, color: V.tm, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Scout Report</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <SpecialistFace specialist={JORDAN} entitled={hasStaffPass} size={38} showIdentity={false} />
                    <div>
                      {!hasStaffPass ? (
                        <>
                          <div style={{ fontSize: 12, fontWeight: 600, color: V.tp, marginBottom: 3, lineHeight: 1.4 }}>Jordan's read on {artist.name}</div>
                          <div style={{ fontSize: 11, color: V.tm }}>Unlocked with Staff Pass</div>
                        </>
                      ) : (
                        <>
                          <div style={{ fontSize: 12, fontWeight: 600, color: V.tp, marginBottom: 3 }}>Analysis being readied</div>
                          <div style={{ fontSize: 11, color: V.tm }}>Available soon.</div>
                        </>
                      )}
                    </div>
                  </div>
                  {!hasStaffPass && (
                    <Link to="/staff" style={{ display: 'block', marginTop: 12, fontSize: 9, fontWeight: 700, color: JORDAN.color, textTransform: 'uppercase', letterSpacing: '0.1em', textDecoration: 'none', textAlign: 'center' }}>
                      Get Staff Pass →
                    </Link>
                  )}
                </div>
              )}
            </motion.div>
          </aside>
        </div>
      </div>

      {/* ── Sign modal ─────────────────────────────────────────────────────── */}
      {pendingSign && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.88)', backdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
          onClick={() => setPendingSign(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.22, ease: CHART_EASE }}
            style={{ background: '#111', border: `1px solid ${V.border}`, borderRadius: 18, padding: '36px 40px', maxWidth: 400, width: '100%', textAlign: 'center' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ marginBottom: 18 }}>
              <ArtistImage artistName={pendingSign.name} size="md" alt={pendingSign.name} className="w-[64px] h-[64px] rounded-full border border-[#222] mx-auto block" />
            </div>
            <div style={{ fontSize: 9, color: V.tm, textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 8 }}>{profile?.display_name || 'Your Label'}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: V.tp, marginBottom: 6, lineHeight: 1.2, fontFamily: V.cab }}>Sign {pendingSign.name}?</div>
            <div style={{ fontSize: 13, color: V.tm, lineHeight: 1.65, marginBottom: 28 }}>
              This takes one of your 5 roster slots for the cycle. Rosters lock <span style={{ color: V.tp }}>Thursday at 9 PM EST</span>.
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 24, marginBottom: 28, padding: '14px 0', borderTop: `1px solid ${V.border}`, borderBottom: `1px solid ${V.border}` }}>
              {[
                { label: 'Momentum', value: momentumScore.toFixed(1) },
                { label: 'Ownership', value: formatOwnership(realOwnershipPct), color: ownershipColorFn(realOwnershipPct) },
              ].map(({ label, value, color }) => (
                <div key={label}>
                  <div style={{ fontSize: 9, color: V.tm, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>{label}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: color || V.tp, fontFamily: V.cab }}>{value}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button onClick={() => handleConfirmSign(pendingSign)} className="active:scale-[0.97]" style={{ background: V.cyan, color: '#0A0A0A', border: 'none', borderRadius: 10, padding: '14px', fontSize: 14, fontWeight: 800, cursor: 'pointer', fontFamily: V.cab }}>
                Sign {pendingSign.name}
              </button>
              <button onClick={() => setPendingSign(null)} style={{ background: 'transparent', color: V.tm, border: `1px solid ${V.border}`, borderRadius: 10, padding: '12px', fontSize: 13, cursor: 'pointer' }}>
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* ── Drop modal ─────────────────────────────────────────────────────── */}
      {pendingDrop && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.88)', backdropFilter: 'blur(12px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}
          onClick={() => setPendingDrop(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.22, ease: CHART_EASE }}
            style={{ background: '#111', border: `1px solid ${V.border}`, borderRadius: 18, padding: '36px 40px', maxWidth: 380, width: '100%', textAlign: 'center' }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ fontSize: 9, color: V.red, textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 12 }}>Release Artist</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: V.tp, marginBottom: 12, fontFamily: V.cab }}>Drop {pendingDrop.name}?</div>
            <div style={{ fontSize: 13, color: V.tm, lineHeight: 1.65, marginBottom: 28 }}>
              Frees a roster slot but removes your position on <span style={{ color: V.tp }}>{pendingDrop.name}</span> for the cycle.
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button onClick={() => handleConfirmDrop(pendingDrop)} className="active:scale-[0.97]" style={{ background: 'transparent', color: V.red, border: '1px solid rgba(255,77,77,0.25)', borderRadius: 10, padding: '13px', fontSize: 14, fontWeight: 700, cursor: 'pointer' }}>
                Release {pendingDrop.name}
              </button>
              <button onClick={() => setPendingDrop(null)} style={{ background: V.cyan, color: '#0A0A0A', border: 'none', borderRadius: 10, padding: '12px', fontSize: 13, fontWeight: 800, cursor: 'pointer' }}>
                Keep on Roster
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};
