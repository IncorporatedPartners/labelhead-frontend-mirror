import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Bookmark, TrendingUp, TrendingDown, Check, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Header } from '../components/Header';
import InfoTooltip from '../components/ui/InfoTooltip';
import { DirectoryArtistCard } from '../components/artists/DirectoryArtistCard';
import { ArtistImage } from '../components/ArtistImage';
import { ScoutReportCard } from '../components/artists/ScoutReportCard';
import { getArtistBySlug, STATUS_TAGS, type DirectoryArtist } from '../data/artistConstants';
import { useAllArtists } from '../hooks/useAllArtists';
import { getOwnershipColor } from '../utils/ownership';
import { formatOwnership, ownershipColor as ownershipColorFn } from '../utils/format';
import { isValidSpotifyId } from '../utils/spotify';
import { OwnerAvatarStack } from '../components/artists/OwnerAvatarStack';
import { useAuth } from '../context/AuthContext';
import { useRoster } from '../context/RosterContext';
import { useArtists } from '../hooks';
import { fetchApi, fetchArtistScore, type ArtistScoreResponse, type ScoringComponents } from '../lib/api';
import { getCallRecord } from '../lib/competitionApi';
import { CallRecord } from '../components/competition/CallRecord';
import type { CallRecordResponse } from '../types/competition';
import { supabase } from '../lib/supabase';
import { ensureArtistInDB } from '../lib/ensureArtistInDB';
import { useWatchlist } from '../hooks/useWatchlist';
import { useCurrentWindow } from '../hooks/useWindowScoring';
import { useArtistsWithMetrics } from '../hooks/useArtistsWithMetrics';
import { TourGuideButton } from '../components/TourGuideButton';
import { useArtistContext } from '../hooks/useStaffBriefing';
import { SpotifyEmbed } from '../components/artist/SpotifyEmbed';
import {
  deriveArtistSignalState,
  SIGNAL_STATE_LABEL,
  SIGNAL_STATE_COLOR,
} from '../utils/artistSignalState';
import { NarrativeFeed } from '../components/narrative/NarrativeFeed';
import { useStaffEntitlement } from '../hooks/useStaffEntitlement';
import { SpecialistFace } from '../components/staff/SpecialistFace';
import { SPECIALISTS, STAFF_DISCLOSURE } from '../data/staffPass';
import { MultiSourceSection } from '../components/artists/MultiSourceSection';

// Color constants matching dossier style
const C = {
  bg: '#141414',
  app: '#0D0D0D',
  elev: '#1A1A1A',
  border: '#222222',
  subtle: '#1A1A1A',
  tp: '#F0F0F0',
  ts: '#888888',
  tm: '#444444',
  cyan: '#00E5FF',
  amber: '#FFA800',
  green: '#00C48C',
  red: '#FF4D4D',
  purple: '#A78BFA',
};

const formatListeners = (num: number): string => {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(0)}K`;
  }
  return num.toString();
};


interface ArtistMomentumWindow {
  window_id: string;
  window_number: number;
  closes_at: string;
  composite_score: number;
  acceleration_score: number;
  cultural_gravity_score?: number;
  longevity_score: number;
  release_adjusted: boolean;
  // Streaming velocity fields (from most recent window)
  monthly_listeners?: number | null;
  monthly_listeners_delta?: number | null;
  lastfm_listeners?: number | null;
  lastfm_listeners_delta?: number | null;
  youtube_subscribers?: number | null;
  youtube_sub_delta?: number | null;
  data_sources?: string[];
}

interface ArtistMomentumHistoryResponse {
  artist_id: string;
  windows: ArtistMomentumWindow[];
}

const roundScore = (value: number) => Math.round(value * 10) / 10;

const momentumColor = (n: number) => (n >= 0 ? C.cyan : C.red);
const ownColor = (n: number) => ownershipColorFn(n);

/** Four-band ownership label with direction signal. */
const getMarketPositionLabel = (pct: number, rising: boolean): string => {
  if (pct < 10) return rising ? 'Off the radar' : 'Slept on';
  if (pct < 25) return rising ? 'Word is spreading' : 'Buzz fading';
  if (pct < 50) return rising ? 'High demand' : 'Cooling off';
  return rising ? 'Saturated' : 'Exit signal';
};

// ─────────────────────────────────────────────────────────────
// Momentum Drivers — real-data-only helpers (no fabricated copy)
// ─────────────────────────────────────────────────────────────

interface PrimaryDriver {
  label: string;
  weighted: number;
  color: string;
  /** Comparative read derived from the REAL relative magnitudes of the weighted contributions — names which real number is larger, never invents a cause. */
  insight: string;
}

/**
 * Identifies the component carrying the largest real weighted share, plus a comparative
 * insight templated from which two real numbers are larger. "Narrative-led vs. stream-led"
 * maps directly to Cultural Gravity (cultural/narrative attention) vs. Acceleration
 * (audience growth rate) — the actual definitions of those components, not invented framing.
 */
const getPrimaryDriver = (
  components: ScoringComponents,
  colors: { cyan: string; amber: string; purple: string },
): PrimaryDriver => {
  const accel = components.acceleration.weighted;
  const cultural = components.culturalGravity.weighted;
  const longevity = components.longevity.weighted;

  if (longevity >= accel && longevity >= cultural) {
    return {
      label: 'Longevity',
      weighted: longevity,
      color: colors.purple,
      insight: 'This is a sustained move, not a spike.',
    };
  }
  if (cultural >= accel) {
    return {
      label: 'Cultural Gravity',
      weighted: cultural,
      color: colors.amber,
      insight: 'This is a narrative-led move, not a streaming breakout.',
    };
  }
  return {
    label: 'Acceleration',
    weighted: accel,
    color: colors.cyan,
    insight: 'This is a streaming-led move, not a narrative spike.',
  };
};

type DriverTrend = 'Heating up' | 'Cooling off' | 'Stable' | 'Holding';

/**
 * Buckets a component's recent trend from real `windowMomentumHistory` values.
 * Thresholds are scaled per component's native range — display heuristics only,
 * not scoring math (per-component guidance, not backend-derived).
 */
const getComponentTrend = (
  history: ArtistMomentumWindow[],
  key: 'acceleration_score' | 'cultural_gravity_score' | 'longevity_score',
  threshold: number,
): DriverTrend => {
  if (history.length < 2) return 'Holding';
  const latest = history[history.length - 1]?.[key];
  const prior = history[Math.max(0, history.length - 4)]?.[key];
  if (latest == null || prior == null) return 'Holding';
  const delta = latest - prior;
  if (delta > threshold) return 'Heating up';
  if (delta < -threshold) return 'Cooling off';
  if (delta > 0) return 'Stable';
  return 'Holding';
};

/**
 * Qualitative read on the A&R Alpha multiplier for the conversion sequence caption.
 * Exactly 1.0 is called out explicitly — it can mean genuine market consensus OR the
 * neutral fallback for a pick not yet captured in the ledger, and a competitor should
 * not be told "consensus" when it might just be the fallback.
 */
const getAlphaCaption = (alpha: number): string => {
  // Exactly 1.0 is called out by name rather than folded into "near market consensus" — it can
  // mean genuine consensus OR the neutral fallback, and a competitor shouldn't be told the
  // former when it might be the latter. "Converts at face value" is accurate either way and
  // avoids exposing internal state-machine language ("ledger") in the UI.
  if (alpha === 1) return 'Neutral alpha. This pick converts Momentum at face value.';
  if (alpha >= 1.25) return 'Early, low-ownership conviction — well ahead of the market';
  if (alpha > 1) return 'Ahead of the market on this pick';
  if (alpha >= 0.75) return 'Near market consensus';
  return 'Widely owned — earning a discount on this pick';
};


// Derive artist tier from monthly listeners. NOTE: this is a pure audience-size
// classification — it has nothing to do with momentum direction. "RISING" used to sit in
// this ladder (1M–10M listeners) and visually doubled as a trend claim right next to the
// genre/region line, directly contradicting a chart reading "Declining" just below it.
// Renamed to "CONTENDER" — a size-tier word that can't be misread as a trajectory signal.
const getArtistTier = (listeners: number): { label: string; color: string } => {
  if (listeners >= 10_000_000) return { label: 'MAJOR', color: C.cyan };
  if (listeners >= 1_000_000) return { label: 'CONTENDER', color: C.green };
  if (listeners >= 100_000) return { label: 'INFLECTION', color: C.amber };
  if (listeners >= 10_000) return { label: 'SLEEPER', color: C.purple };
  return { label: 'WATCH', color: C.ts };
};

// Gauge component from dossier
const Gauge: React.FC<{ value: number; color: string }> = ({ value, color }) => {
  const v = Math.max(0, Math.min(100, value));
  const radius = 72;
  const centerX = 100;
  const centerY = 96;
  return (
    <div className="flex justify-center mb-4">
      <svg width="200" height="120" viewBox="0 0 200 120">
        <path
          d={`M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${centerX + radius} ${centerY}`}
          stroke="#2C2C2C"
          strokeWidth="10"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={`M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${centerX + radius} ${centerY}`}
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          fill="none"
          pathLength="100"
          strokeDasharray={`${v} 100`}
        />
        <text
          x={centerX}
          y="76"
          textAnchor="middle"
          fill={color}
          className="font-bold text-[28px] tabular-nums"
          style={{ fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif' }}
        >
          {value > 0 ? `${value}%` : '—'}
        </text>
        <text
          x={centerX}
          y="96"
          textAnchor="middle"
          fill={C.ts}
          className="font-semibold text-[10px] uppercase tracking-[0.1em]"
          style={{ fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif' }}
        >
          OWNERSHIP
        </text>
      </svg>
    </div>
  );
};

// Custom tooltip for the chart
const ChartTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-full px-2.5 py-1.5 text-[11px] font-semibold tabular-nums"
      style={{ background: '#111111', border: `1px solid ${C.border}`, color: C.tp }}>
      {label} · {payload[0].value.toFixed(1)}
    </div>
  );
};

// Status badge component
const StatusBadge: React.FC<{ tag: string; overrideLabel?: string }> = ({ tag, overrideLabel }) => {
  const tagConfig = STATUS_TAGS[tag as keyof typeof STATUS_TAGS];
  if (!tagConfig) return null;

  const colors: Record<string, { bg: string; text: string }> = {
    'breakout-window': { bg: 'rgba(30,211,198,0.12)', text: '#1ED3C6' },
    'rising': { bg: 'rgba(39,166,255,0.12)', text: '#27A6FF' },
    'rivalry-active': { bg: 'rgba(255,168,0,0.12)', text: '#FFA800' },
    'sleeping-giant': { bg: 'rgba(0,196,140,0.12)', text: '#00C48C' },
    'high-acceleration': { bg: 'rgba(168,85,247,0.12)', text: '#A855F7' },
    'portal-available': { bg: 'rgba(255,255,255,0.08)', text: '#888888' },
  };

  const style = colors[tag] || colors['portal-available'];

  return (
    <span
      className="inline-flex px-2 py-1 rounded text-[10px] font-bold uppercase tracking-[0.1em]"
      style={{ background: style.bg, color: style.text }}
    >
      {overrideLabel ?? tagConfig.label}
    </span>
  );
};

// ─────────────────────────────────────────────────────────────
// Momentum Drivers — collapsed-by-default scoring section.
// Default state reads as a single "what's driving this" glance;
// full component math lives behind a disclosure. Real data only.
// ─────────────────────────────────────────────────────────────

/** Small color-key swatch for the legend — a color key, not an icon, so it doesn't run afoul of the Unicode-icon ban. */
const LegendDot: React.FC<{ color: string }> = ({ color }) => (
  <span aria-hidden="true" className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle" style={{ background: color }} />
);

/** Proportional segmented bar — shows SHARE of the total Momentum, not raw point totals. */
const MomentumDriverBar: React.FC<{
  segments: Array<{ label: string; value: number; color: string }>;
}> = ({ segments }) => {
  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0) || 1;
  const ariaLabel = segments
    .map((s) => `${s.label}, ${Math.round((Math.max(0, s.value) / total) * 100)}% of Momentum`)
    .join('; ');

  return (
    <div
      className="flex w-full h-3.5 rounded-full overflow-hidden"
      style={{ background: C.border }}
      role="img"
      aria-label={ariaLabel}
    >
      {segments.map((s) => {
        const pct = (Math.max(0, s.value) / total) * 100;
        if (pct <= 0) return null;
        return (
          <motion.div
            key={s.label}
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
            style={{ background: s.color }}
          />
        );
      })}
    </div>
  );
};

/** Tiny inline trend line fed directly from real `windowMomentumHistory` values — evidence, not decoration. Always paired with a plain-language status label. */
const MiniSparkline: React.FC<{ data: number[]; color: string }> = ({ data, color }) => {
  if (data.length < 2) return null;
  const w = 60;
  const h = 20;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * w;
      const y = h - ((v - min) / range) * h;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" className="shrink-0">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />
    </svg>
  );
};

/** Expanded-state detail row — weighted pts + formula + plain-language trend + sparkline evidence. */
const ComponentDetailRow: React.FC<{
  label: string;
  weighted: number;
  subtextFormula: string;
  trend: DriverTrend;
  sparklineData: number[];
  color: string;
  dataTour?: string;
}> = ({ label, weighted, subtextFormula, trend, sparklineData, color, dataTour }) => (
  <div
    className="flex items-center justify-between gap-3 py-2.5"
    style={{ borderTop: `1px solid ${C.border}` }}
    data-tour={dataTour}
  >
    <div className="min-w-0">
      <div className="text-[10px] font-bold uppercase tracking-[0.1em] mb-0.5" style={{ color: C.ts }}>
        {label}
      </div>
      <div className="text-[11px] tabular-nums" style={{ color: C.tm }}>
        {subtextFormula} · {trend}
      </div>
    </div>
    <div className="flex items-center gap-3 shrink-0">
      {sparklineData.length >= 2 && <MiniSparkline data={sparklineData} color={color} />}
      <div className="text-[15px] font-bold tabular-nums" style={{ color }}>
        +{weighted.toFixed(2)} pts
      </div>
    </div>
  </div>
);

export const ArtistProfilePage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { signArtist, rosterArtists, isLocked, removeArtistById, weekId } = useRoster();
  const { toggle: toggleWatchlist, isWatchlisted } = useWatchlist();
  const { data: currentWindow } = useCurrentWindow();
  const { artists: liveArtists } = useArtistsWithMetrics();
  const { artists: allLiveArtists } = useAllArtists();
  const { hasStaffPass } = useStaffEntitlement();
  const JORDAN = SPECIALISTS.find((s) => s.id === 'ar')!;

  // Resolve DB artist ID for narrative API (needs UUID, not slug)
  const [resolvedArtistDbId, setResolvedArtistDbId] = useState<string | undefined>(undefined);
  // Spotify ID resolved from DB — used for artists that lack a hardcoded spotifyId in the directory
  const [resolvedSpotifyId, setResolvedSpotifyId] = useState<string | undefined>(undefined);

  // Live streaming velocity (Spotify / Last.fm / YouTube) from the context endpoint
  const { data: artistContext } = useArtistContext(resolvedArtistDbId ?? null);
  // Momentum Drivers — collapsed by default; component math revealed on demand
  const [driversExpanded, setDriversExpanded] = useState(false);

  // Sign confirmation + Stamp-the-Call state
  const [chartView, setChartView] = useState<'windows' | 'cycles'>('windows');
  const [pendingSign, setPendingDraft] = useState<DirectoryArtist | null>(null);
  const [stampTarget, setStampTarget] = useState<{ artist: DirectoryArtist; dbArtistId: string } | null>(null);
  const [callRecord, setCallRecord] = useState<CallRecordResponse | 'loading' | 'awaiting' | null>(null);
  const [pendingDrop, setPendingDrop] = useState<DirectoryArtist | null>(null);
  const [signError, setDraftError] = useState<string | null>(null);

  // §6 — fetch the §6.5 CallRecord when the stamp target is set. Degrade gap: signArtist
  // does not return a pickId so we use the artist DB UUID as proxy; the live endpoint may
  // 404 → honest 'awaiting' state until BE includes pickId in the sign response.
  useEffect(() => {
    if (!stampTarget) { setCallRecord(null); return; }
    setCallRecord('loading');
    getCallRecord(stampTarget.dbArtistId)
      .then((r) => setCallRecord(r))
      .catch(() => setCallRecord('awaiting'));
  }, [stampTarget]);

  // Owned By state
  const [owners, setOwners] = useState<Array<{ handle: string; display_name: string | null; avatar_url: string | null; tier: string }>>([]);
  const [ownersLoading, setOwnersLoading] = useState(false);
  const [realOwnershipPct, setRealOwnershipPct] = useState<number>(0);
  const [windowMomentumHistory, setWindowMomentumHistory] = useState<ArtistMomentumWindow[]>([]);

  // Try directory first, then Supabase fallback
  const directoryArtist = useMemo(() => {
    if (!slug) return undefined;
    return getArtistBySlug(slug);
  }, [slug]);

  const [dbArtist, setDbArtist] = useState<DirectoryArtist | null>(null);
  const [dbLoading, setDbLoading] = useState(false);

  useEffect(() => {
    if (directoryArtist || !slug) return;
    setDbLoading(true);
    (async () => {
      try {
        // Try exact slug-to-name match first, then progressively looser matches
        // "jay-z" → try "jay-z" (exact), then "jay z" (spaces), then "%jay%z%" (wildcard)
        const exactName = slug.replace(/-/g, ' ');
        let { data } = await supabase
          .from('artists')
          .select('id, name, spotify_id, spotify_image_url, image_url, genres, popularity')
          .ilike('name', exactName)
          .limit(1)
          .maybeSingle();

        // If no match with spaces, try with hyphens preserved (e.g. "Jay-Z")
        if (!data) {
          const hyphenName = slug; // slug already has hyphens
          ({ data } = await supabase
            .from('artists')
            .select('id, name, spotify_id, spotify_image_url, image_url, genres, popularity')
            .ilike('name', hyphenName)
            .limit(1)
            .maybeSingle());
        }
        if (data) {
          const slugify = (n: string) => n.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').trim();
          setDbArtist({
            id: data.id,
            slug: slugify(data.name),
            name: data.name,
            image: data.spotify_image_url || data.image_url || '',
            spotifyId: data.spotify_id || undefined,
            genre: data.genres?.[0] || 'Hip-Hop',
            genres: data.genres || ['Hip-Hop'],
            region: '',
            monthlyListeners: 0,
            ownershipPct: 0,
            momentum: 0,
            acceleration: 0,
            culturalGravity: 0,
            longevity: 50,
            statusTags: [],
            signable: true,
            portalAvailable: false,
            rivalryActive: false,
            sparklineData: (() => {
              // Seeded sparkline for consistency when artist isn't in directory
              const hash = slug.split('').reduce((h, c) => ((h << 5) + h + c.charCodeAt(0)) | 0, 5381);
              let s = Math.abs(hash);
              return Array.from({ length: 20 }, () => {
                s = (s * 16807) % 2147483647;
                return 30 + ((s % 60));
              });
            })(),
          });
        }
      } catch {
        // Silent fail
      } finally {
        setDbLoading(false);
      }
    })();
  }, [slug, directoryArtist]);

  const artist = directoryArtist || dbArtist;

  // Resolve DB UUID for narrative API — dbArtist already has it; directory artists need lookup
  useEffect(() => {
    if (dbArtist) {
      setResolvedArtistDbId(dbArtist.id);
      return;
    }
    if (!directoryArtist) {
      setResolvedArtistDbId(undefined);
      return;
    }
    // Directory artist: resolve name → DB UUID + spotify_id
    (async () => {
      try {
        const { data } = await supabase
          .from('artists')
          .select('id, spotify_id')
          .ilike('name', directoryArtist.name)
          .limit(1)
          .maybeSingle();
        setResolvedArtistDbId(data?.id || undefined);
        setResolvedSpotifyId(data?.spotify_id || undefined);
      } catch {
        setResolvedArtistDbId(undefined);
        setResolvedSpotifyId(undefined);
      }
    })();
  }, [directoryArtist, dbArtist]);

  // Match this artist against live API data for consistent ownership + momentum
  const liveMatch = useMemo(() => {
    if (!artist || !liveArtists.length) return null;
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    return liveArtists.find(a => norm(a.name) === norm(artist.name)) || null;
  }, [artist, liveArtists]);

  // Use API ownership when available (authoritative source from backend roster query)
  useEffect(() => {
    if (liveMatch?.ownership !== undefined) {
      setRealOwnershipPct(Math.round(liveMatch.ownership * 10) / 10);
    }
  }, [liveMatch]);

  useEffect(() => {
    if (!resolvedArtistDbId) {
      setWindowMomentumHistory([]);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const data = await fetchApi<ArtistMomentumHistoryResponse>(`/api/artists/${resolvedArtistDbId}/momentum`);
        if (!cancelled) {
          setWindowMomentumHistory(data.windows || []);
        }
      } catch (error) {
        console.error('[ArtistProfile] Failed to fetch momentum history:', error);
        if (!cancelled) {
          setWindowMomentumHistory([]);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [resolvedArtistDbId]);

  // Canonical three-layer score (competition context) — drives the
  // Momentum → A&R Alpha → Motion sequence. arAlpha here is FORWARD-LOOKING
  // (what a pick made now would earn), per scoring contract §4.1.
  const [competitionScore, setCompetitionScore] = useState<ArtistScoreResponse | null>(null);
  useEffect(() => {
    if (!resolvedArtistDbId) {
      setCompetitionScore(null);
      return;
    }

    let cancelled = false;

    (async () => {
      try {
        const data = await fetchArtistScore(resolvedArtistDbId, 'competition');
        if (!cancelled) setCompetitionScore(data);
      } catch (error) {
        console.error('[ArtistProfile] Failed to fetch competition score:', error);
        if (!cancelled) setCompetitionScore(null);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [resolvedArtistDbId]);

  // Fetch owners — who has this artist on their current roster
  useEffect(() => {
    if (!artist) return;

    const fetchOwners = async () => {
      setOwnersLoading(true);
      try {
        // Resolve artist to DB ID
        const { data: dbRecord } = await supabase
          .from('artists')
          .select('id')
          .ilike('name', artist.name)
          .limit(1)
          .maybeSingle();

        if (!dbRecord) { setOwnersLoading(false); return; }

        const artistId = dbRecord.id;

        // Mirror the API's ownership source (loadLatestActiveRosters): take each
        // label's most-recent roster up to the current week, then keep the ones
        // that hold this artist. This is intentionally NOT restricted to a single
        // week and applies NO label-type filter, so human, bot (b071*), and ghost
        // (a0c1*) labels all surface — matching the ownership % shown elsewhere.
        const { data: rosterRows } = await supabase
          .from('rosters')
          .select('user_id, week_id, created_at, artist_slot_1, artist_slot_2, artist_slot_3, artist_slot_4, artist_slot_5')
          .lte('week_id', weekId)
          .order('created_at', { ascending: false })
          .limit(2000);

        // Keep only each user's latest roster (rows already sorted newest-first)
        const latestByUser = new Map<string, typeof rosterRows[number]>();
        for (const row of rosterRows || []) {
          if (!latestByUser.has(row.user_id)) latestByUser.set(row.user_id, row);
        }

        const owningUserIds = [...latestByUser.values()]
          .filter(r => [r.artist_slot_1, r.artist_slot_2, r.artist_slot_3, r.artist_slot_4, r.artist_slot_5].includes(artistId))
          .map(r => r.user_id);

        if (owningUserIds.length === 0) {
          setOwners([]);
          setOwnersLoading(false);
          return;
        }

        // Fetch label details — no tier/bot/ghost exclusion
        const { data: usersData } = await supabase
          .from('users')
          .select('handle, display_name, avatar_url, tier')
          .in('id', owningUserIds)
          .limit(50);

        setOwners((usersData || []) as Array<{ handle: string; display_name: string | null; avatar_url: string | null; tier: string }>);
      } catch (err) {
        console.error('[ArtistProfile] Error fetching owners:', err);
      }
      setOwnersLoading(false);
    };

    fetchOwners();
  }, [artist?.name, weekId]);

  const relatedArtists = useMemo(() => {
    if (!artist || !allLiveArtists.length) return [];
    return allLiveArtists
      .filter(a => a.id !== artist.id && a.slug !== artist.slug)
      .map(a => ({
        artist: a,
        score: (a.region === artist.region ? 3 : 0) +
               (a.genre === artist.genre ? 2 : 0) +
               (Math.abs(a.momentum - artist.momentum) < 10 ? 1 : 0),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map(item => item.artist);
  }, [artist, allLiveArtists]);

  // P1-7: server / precomputed values ONLY — never recompute Momentum from
  // accel/CG/longevity at render. Prefer the latest stored composite (the scoring
  // pipeline's value), then live listener-derived momentum, then the precomputed
  // directory value. No client-side component formula, no client narrative add-in.
  const liveMomentumScore = liveMatch?.momentum != null && Number.isFinite(liveMatch.momentum)
    ? roundScore(liveMatch.momentum)
    : null;
  const latestStoredMomentum = windowMomentumHistory[windowMomentumHistory.length - 1]?.composite_score ?? null;
  const momentumResolution = useMemo(() => {
    if (latestStoredMomentum != null) return { basis: 'stored' as const, score: roundScore(latestStoredMomentum) };
    if (liveMomentumScore != null) return { basis: 'live' as const, score: liveMomentumScore };
    return { basis: 'dossier' as const, score: roundScore(artist?.momentum ?? 0) };
  }, [latestStoredMomentum, liveMomentumScore, artist?.momentum]);
  const momentumScore = momentumResolution.score;
  const momentumBasis = momentumResolution.basis;
  const momentumTooltip = momentumBasis === 'live'
    ? 'Anchored to live listener movement — the most current server signal for this artist.'
    : momentumBasis === 'stored'
      ? 'The latest Momentum Score from the scoring pipeline: Acceleration 40% + Cultural Gravity 35% + Longevity 25%.'
      : 'Momentum Score: Acceleration 40% + Cultural Gravity 35% + Longevity 25%.';
  const momColor = momentumColor(momentumScore);
  const ownershipColor = ownColor(realOwnershipPct);
  const TrendIcon = momentumScore > 0 ? TrendingUp : TrendingDown;

  // FE-03 R1: real momentum history ONLY. The per-Daily windowMomentumHistory
  // (server composite_score) is the sole real series — plotted as-is, no scaling, no
  // synthetic endpoint, no sparkline remapping. There is NO real per-cycle source, so the
  // Cycles view renders an awaiting-state (at render) and is never fabricated.
  // releaseAdjusted is carried through for the §7 release-dot markers.
  const windowTrajectoryData = useMemo(
    () => windowMomentumHistory.map((entry) => ({
      week: `D${entry.window_number}`,
      score: roundScore(entry.composite_score),
      releaseAdjusted: entry.release_adjusted ?? false,
    })),
    [windowMomentumHistory],
  );

  // §1.1 — ONE canonical signal state from the shared machine. Replaces cycleTrendLabel,
  // viewTrendLabel, and the curated statusTags hero badge. Every surface reads from here.
  const signalState = deriveArtistSignalState(windowMomentumHistory);

  // Ownership direction — derived from signalState. "stable" and "new" (no data yet) are not
  // actively declining, so they read as "not fading" for Market Position label semantics.
  // Only "cooling" triggers the declining label (e.g. "Buzz fading", "Exit signal").
  const isRisingTrend = signalState !== 'cooling';

  // Chart delta for the Momentum chart footer (2-point: last vs. prior point in current view).
  // This is a supplementary per-view signal, not used for the hero chip or market position.
  const activeTrendData = chartView === 'windows' ? windowTrajectoryData : [];
  const chartDelta = activeTrendData.length >= 2
    ? activeTrendData[activeTrendData.length - 1].score - activeTrendData[activeTrendData.length - 2].score
    : null;

  // Momentum Drivers — derived entirely from real API + history values, zero invented copy.
  // Threshold scaling per CLAUDE.md guidance: Acceleration/Cultural Gravity ±3.0, Longevity
  // ±5.0 (wider band — Longevity is designed to be durable, so small wobbles shouldn't read
  // as directional signals).
  const primaryDriver = competitionScore?.components
    ? getPrimaryDriver(competitionScore.components, { cyan: C.cyan, amber: C.amber, purple: C.purple })
    : null;
  const accelTrend = getComponentTrend(windowMomentumHistory, 'acceleration_score', 3);
  const culturalTrend = getComponentTrend(windowMomentumHistory, 'cultural_gravity_score', 3);
  const longevityTrend = getComponentTrend(windowMomentumHistory, 'longevity_score', 5);
  const accelHistory = useMemo(
    () => windowMomentumHistory.map((w) => w.acceleration_score).filter((v): v is number => v != null),
    [windowMomentumHistory],
  );
  const culturalHistory = useMemo(
    () => windowMomentumHistory.map((w) => w.cultural_gravity_score).filter((v): v is number => v != null),
    [windowMomentumHistory],
  );
  const longevityHistory = useMemo(
    () => windowMomentumHistory.map((w) => w.longevity_score).filter((v): v is number => v != null),
    [windowMomentumHistory],
  );
  const alphaCaption = competitionScore?.arAlpha != null ? getAlphaCaption(competitionScore.arAlpha) : '';

  if (dbLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-bg-base text-text-secondary">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center text-text-metadata">Loading artist...</div>
        </main>
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="flex min-h-screen flex-col bg-bg-base text-text-secondary">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-[24px] font-bold text-text-primary mb-4">Artist Not Found</h1>
            <p className="text-text-metadata mb-6">The artist you're looking for doesn't exist.</p>
            <Link
              to="/artists"
              className="inline-flex items-center gap-2 text-brand-ui hover:underline"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Artists
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Check if artist is already in roster
  const isInRoster = rosterArtists.some(a => a.name.toLowerCase() === artist.name.toLowerCase());
  const isRosterFull = rosterArtists.length >= 5;
  const canSign = !!user && !isInRoster && !isRosterFull && !isLocked && artist.signable;

  const handleSign = () => {
    if (!user || isInRoster || isRosterFull || isLocked) return;
    setPendingDraft(artist);
  };

  const handleConfirmSign = useCallback(async (signTarget: DirectoryArtist) => {
    setPendingDraft(null);
    setDraftError(null);

    try {
      // Ensure artist exists in Supabase (auto-creates if missing)
      const { artist: dbArtist, error: lookupError } = await ensureArtistInDB(signTarget.name);

      if (!dbArtist) {
        console.error('Could not resolve artist in database:', signTarget.name, lookupError);
        setDraftError(lookupError || `Could not find "${signTarget.name}" in the artist pool.`);
        setTimeout(() => setDraftError(null), 4000);
        return;
      }

      const result = await signArtist(dbArtist);
      if (result.success) {
        // Trigger §6 Stamp-the-Call overlay (replaces auto-dismiss confetti)
        setStampTarget({ artist: signTarget, dbArtistId: dbArtist.id });
        // Add to ticker immediately
        const addToTicker = (window as unknown as Record<string, unknown>).__addSignToTicker as
          ((label: string, artistName: string) => void) | undefined;
        if (addToTicker) {
          addToTicker(profile?.display_name || 'Your Label', signTarget.name);
        }
      } else {
        setDraftError(result.error || 'Sign failed');
        setTimeout(() => setDraftError(null), 4000);
      }
    } catch (err) {
      console.error('Error in handleConfirmSign:', err);
      setDraftError('Something went wrong. Try again.');
      setTimeout(() => setDraftError(null), 4000);
    }
  }, [signArtist, profile?.display_name]);

  const handleConfirmDrop = useCallback(async (dropTarget: DirectoryArtist) => {
    setPendingDrop(null);

    // Look up the artist in Supabase to get the proper ID
    const { data: dbArtistData } = await supabase
      .from('artists')
      .select('id')
      .ilike('name', dropTarget.name)
      .limit(1)
      .single();

    if (!dbArtistData) {
      console.error('Artist not found in database:', dropTarget.name);
      return;
    }

    const result = await removeArtistById(dbArtistData.id);
    if (result.success) {
      console.log('Released:', dropTarget.name);
      // Notify ticker
      const addToTicker = (window as unknown as Record<string, unknown>).__addSignToTicker as
        ((label: string, artistName: string, eventType?: string) => void) | undefined;
      if (addToTicker) {
        addToTicker(profile?.display_name || 'A label', dropTarget.name, 'dropped');
      }
    } else {
      console.error('Release failed:', result.error);
    }
  }, [removeArtistById, profile?.display_name]);

  const handleWatchlist = () => {
    toggleWatchlist(artist.name);
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg-base text-text-secondary">
      <Header />

      <main className="flex-1 px-4 pb-24 md:px-6 md:pb-12 lg:px-8">
        <div className="mx-auto max-w-[1100px]">
          {/* Back Link */}
          <div className="py-6 flex items-center justify-between">
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-[0.1em] text-text-metadata hover:text-text-primary transition-colors"
            >
              ← Back To Artists
            </button>
            <TourGuideButton />
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4 md:gap-6">
            {/* Left Column - Main Content */}
            <div className="space-y-6" data-tour="artist-hero">
              {/* Hero Section */}
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="relative h-[200px] md:h-[280px] rounded-lg overflow-hidden mb-4">
                  <ArtistImage
                    artistName={artist.name}
                    fallbackImage={artist.image}
                    size="lg"
                    alt={artist.name}
                    className="w-full h-full object-cover object-[center_24%]"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: 'linear-gradient(to bottom, rgba(20,20,20,0.12) 0%, rgba(20,20,20,0.08) 48%, #141414 100%)',
                    }}
                  />
                  <div className="absolute left-5 right-5 bottom-5">
                    {/* §1.1 — single signal chip from the shared state machine */}
                    <div className="flex flex-wrap gap-2 mb-3">
                      <span
                        className="inline-flex rounded-full px-2.5 py-0.5 text-[9px] font-[700] uppercase tracking-[0.1em]"
                        style={{
                          color: SIGNAL_STATE_COLOR[signalState].text,
                          background: SIGNAL_STATE_COLOR[signalState].bg,
                          border: `1px solid ${SIGNAL_STATE_COLOR[signalState].border}`,
                        }}
                      >
                        {SIGNAL_STATE_LABEL[signalState]}
                      </span>
                    </div>

                    <div className="flex items-end justify-between gap-4">
                      <div className="min-w-0">
                        <h1 className="text-[24px] md:text-[32px] lg:text-[40px] font-bold text-text-primary leading-tight mb-2">
                          {artist.name}
                        </h1>
                        <div className="flex items-center gap-3 text-[13px] font-medium uppercase tracking-[0.08em] text-text-metadata">
                          <span>{artist.genre} · {artist.region}</span>
                          {(() => {
                            const tier = getArtistTier(artist.monthlyListeners);
                            const TIER_FILTER: Record<string, string> = {
                              MAJOR: '10000000', CONTENDER: '1000000',
                              INFLECTION: '100000', SLEEPER: '10000',
                            };
                            const minL = TIER_FILTER[tier.label];
                            const chipStyle = {
                              border: `1px solid ${tier.color}33`,
                              color: tier.color,
                              background: `${tier.color}11`,
                            };
                            const chipCls = 'rounded px-2 py-0.5 text-[9px] font-bold tracking-[0.12em] transition-opacity hover:opacity-70 focus-visible:ring-2 focus-visible:ring-brand-accent';
                            return minL ? (
                              <Link
                                to={`/artists?minListeners=${minL}`}
                                className={chipCls}
                                style={chipStyle}
                                aria-label={`Browse ${tier.label.toLowerCase()} artists`}
                              >
                                {tier.label}
                              </Link>
                            ) : (
                              <span className="rounded px-2 py-0.5 text-[9px] font-bold tracking-[0.12em]" style={chipStyle}>
                                {tier.label}
                              </span>
                            );
                          })()}
                        </div>
                      </div>

                      <div
                        className="shrink-0 rounded px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.1em]"
                        style={{ border: `1px solid ${C.tm}`, color: C.ts }}
                      >
                        {isInRoster ? 'In Roster' : artist.signable ? 'Available' : 'Drafted'}
                      </div>
                    </div>
                  </div>
                </div>

              </motion.section>

              {/* Signal Sources — raw data inputs; the spine of this page's data story */}
              <MultiSourceSection artistId={resolvedArtistDbId} />

              {/* Scoring pipeline bridge — sources above feed into the Momentum below */}
              <div
                className="flex items-center gap-3 px-1"
                aria-hidden="true"
              >
                <div style={{ flex: 1, height: 1, background: C.border }} />
                <span style={{ fontSize: 9, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: C.tm, whiteSpace: 'nowrap' }}>
                  Scoring pipeline
                </span>
                <div style={{ flex: 1, height: 1, background: C.border }} />
              </div>

              {/* Momentum Trajectory — with integrated score */}
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                <div
                  className="rounded-xl overflow-hidden"
                  style={{
                    background: C.elev,
                    border: `1px solid ${momColor}20`,
                  }}
                >
                  {/* Momentum score header inside the chart container */}
                  <div
                    className="px-5 pt-4 pb-3 flex items-end justify-between"
                    style={{
                      background: `linear-gradient(135deg, ${momColor}06 0%, transparent 60%)`,
                    }}
                  >
                    <div>
                      <div className="text-[10px] font-[600] uppercase tracking-[0.12em] text-text-metadata mb-1.5">
                        Momentum <InfoTooltip content={momentumTooltip} />
                      </div>
                      <div className="flex items-baseline gap-3">
                        <div
                          className="text-[36px] font-bold tabular-nums leading-none"
                          style={{
                            color: momColor,
                            textShadow: `0 0 32px ${momColor}25`,
                          }}
                        >
                          {momentumScore.toFixed(1)}
                        </div>
                        <span
                          className="px-2 py-0.5 rounded text-[9px] font-[700] uppercase tracking-wider"
                          style={{
                            background: SIGNAL_STATE_COLOR[signalState].bg,
                            color: SIGNAL_STATE_COLOR[signalState].text,
                            border: `1px solid ${SIGNAL_STATE_COLOR[signalState].border}`,
                          }}
                        >
                          {SIGNAL_STATE_LABEL[signalState]}
                        </span>
                      </div>
                    </div>
                    {/* Windows / Cycles toggle */}
                    <div className="flex items-center rounded-lg overflow-hidden border" style={{ borderColor: C.border }}>
                      <button
                        onClick={() => setChartView('windows')}
                        className="px-2.5 py-1 text-[9px] font-[600] uppercase tracking-[0.08em] transition-colors"
                        style={{
                          background: chartView === 'windows' ? `${momColor}15` : 'transparent',
                          color: chartView === 'windows' ? momColor : C.tm,
                        }}
                      >
                        Days
                      </button>
                      <button
                        onClick={() => setChartView('cycles')}
                        className="px-2.5 py-1 text-[9px] font-[600] uppercase tracking-[0.08em] transition-colors"
                        style={{
                          background: chartView === 'cycles' ? `${momColor}15` : 'transparent',
                          color: chartView === 'cycles' ? momColor : C.tm,
                          borderLeft: `1px solid ${C.border}`,
                        }}
                      >
                        Cycles
                      </button>
                    </div>
                  </div>

                  {/* Chart */}
                  <div className="px-4 pb-4">
                  {chartView === 'windows' && windowTrajectoryData.length >= 2 ? (
                    <div className="h-[120px] md:h-[160px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={windowTrajectoryData} margin={{ top: 4, right: 4, bottom: 0, left: -8 }}>
                          <defs>
                            <linearGradient id="momentumFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={momColor} stopOpacity={0.22} />
                              <stop offset="100%" stopColor={momColor} stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid vertical={false} stroke={C.subtle} strokeDasharray="2 6" />
                          <XAxis
                            dataKey="week"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: C.tm, fontSize: 10, fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif', fontWeight: 500 }}
                          />
                          <YAxis
                            orientation="right"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: C.tm, fontSize: 10, fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif', fontWeight: 500 }}
                            domain={['dataMin - 1', 'dataMax + 1']}
                            tickFormatter={(value) => `${value.toFixed(0)}`}
                          />
                          <Tooltip content={<ChartTooltip />} cursor={{ stroke: C.subtle }} />
                          <Area
                            type="monotone"
                            dataKey="score"
                            stroke={momColor}
                            strokeWidth={2}
                            fillOpacity={1}
                            fill="url(#momentumFill)"
                            dot={(props: { cx: number; cy: number; index: number; payload: { releaseAdjusted: boolean } }) => {
                              // §7: amber dot on release-adjusted windows; silent otherwise
                              if (props.payload.releaseAdjusted) {
                                return (
                                  <circle
                                    key={props.index}
                                    cx={props.cx}
                                    cy={props.cy}
                                    r={4}
                                    fill={C.amber}
                                    stroke="#141414"
                                    strokeWidth={1.5}
                                  />
                                );
                              }
                              return <g key={props.index} />;
                            }}
                            activeDot={{ r: 5, fill: momColor, stroke: '#141414', strokeWidth: 2 }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    // FE-03 R1 awaiting-state: real data only. Days grows as Dailies settle;
                    // Cycles has no real per-cycle source yet (toggle stays, line lands later).
                    <div className="flex h-[120px] md:h-[160px] flex-col items-center justify-center text-center">
                      <div className="text-[10px] font-[700] uppercase tracking-[0.2em]" style={{ color: momColor }}>
                        {chartView === 'cycles' ? 'Cycle Trajectory' : 'Trajectory Building'}
                      </div>
                      <p className="mt-2 max-w-[260px] text-[12px] leading-relaxed" style={{ color: C.ts }}>
                        {chartView === 'cycles'
                          ? 'Per-cycle momentum history opens once this artist has scored Cycles. The view is live — the line lands with the data.'
                          : 'Momentum history builds as each Daily settles. The first points are landing now.'}
                      </p>
                    </div>
                  )}
                  <div className="grid grid-cols-3 gap-3 mt-4 pt-3" style={{ borderTop: `1px solid ${C.border}` }}>
                    <div>
                      <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-text-metadata mb-1">
                        {chartView === 'windows' ? '24H Delta' : 'Weekly Delta'}{' '}
                        <InfoTooltip content={chartView === 'windows' ? 'Change in momentum from the previous daily scoring.' : 'Change in momentum score from the previous cycle.'} />
                      </div>
                      <div
                        className="text-[12px] font-semibold tabular-nums"
                        style={{ color: chartDelta == null ? C.ts : chartDelta >= 0 ? C.green : C.red }}
                      >
                        {chartDelta == null ? '—' : `${chartDelta >= 0 ? '+' : ''}${chartDelta.toFixed(1)}`}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-text-metadata mb-1">
                        Peak Score <InfoTooltip content="Highest momentum score recorded in the current scoring window." />
                      </div>
                      <div className="text-[12px] font-semibold tabular-nums text-text-primary">
                        {activeTrendData.length > 0 ? Math.max(...activeTrendData.map(d => d.score)).toFixed(1) : '—'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-text-metadata mb-1">
                        Trend
                      </div>
                      <div
                        className="text-[12px] font-semibold"
                        style={{ color: chartDelta == null ? C.ts : chartDelta > 0 ? C.green : chartDelta < 0 ? C.red : C.ts }}
                      >
                        {chartDelta == null ? '—' : chartDelta > 1.5 ? 'Rising Fast' : chartDelta > 0 ? 'Rising' : chartDelta < -1.5 ? 'Declining' : 'Stable'}
                      </div>
                    </div>
                  </div>
                  {/* §7 release-dot legend — only if at least one release-adjusted window exists */}
                  {windowMomentumHistory.some((w) => w.release_adjusted) && (
                    <div className="mt-2 flex items-center gap-1.5 text-[10px]" style={{ color: C.ts }}>
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ background: C.amber }}
                        aria-hidden="true"
                      />
                      Release during window
                    </div>
                  )}
                  </div>
                </div>
              </motion.section>

              {/* Momentum Drivers — collapsed by default; reads as one glance, not a data dump */}
              <motion.section
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-text-metadata mb-3">
                  What's Driving {artist.name}'s Momentum <InfoTooltip content="What's contributing to this artist's Momentum Score right now, shown as a share of the total. Values are pre-computed by the scoring engine — no frontend math." />
                </div>

                {competitionScore?.components && primaryDriver ? (
                  <div data-tour="momentum-drivers" className="rounded-xl px-5 py-5" style={{ background: C.elev, border: `1px solid ${C.border}` }}>
                    {/* Primary driver — elevated as the headline read; names the real largest share plus a comparative insight templated from real relative magnitudes */}
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-[10px] font-bold uppercase tracking-[0.1em]" style={{ color: C.ts }}>Primary driver</span>
                      <span className="text-[16px] font-[800] tabular-nums" style={{ color: primaryDriver.color }}>{primaryDriver.label}</span>
                      <span className="text-[13px] tabular-nums" style={{ color: C.tm }}>+{primaryDriver.weighted.toFixed(2)} pts</span>
                    </div>
                    <div className="mt-1.5 text-[14px] leading-snug" style={{ color: C.tp }}>
                      {primaryDriver.insight}
                    </div>

                    {/* Segmented bar — proportional SHARE of the total, not raw point totals */}
                    <div className="mt-4">
                      <MomentumDriverBar
                        segments={[
                          // P2-1: Direct Beef Bonus is RETIRED — beef is display-layer and never a
                          // Momentum component. Momentum is Acceleration + Cultural Gravity + Longevity.
                          { label: 'Acceleration', value: competitionScore.components.acceleration.weighted, color: C.cyan },
                          { label: 'Cultural Gravity', value: competitionScore.components.culturalGravity.weighted, color: C.amber },
                          { label: 'Longevity', value: competitionScore.components.longevity.weighted, color: C.purple },
                        ]}
                      />
                    </div>

                    {/* Bar + primary driver carry the headline read on their own — the per-component
                        breakdown lives one tap away in "View scoring math" rather than crowding
                        the collapsed view with a second, harder-to-read legend line. */}

                    <motion.button
                      type="button"
                      onClick={() => setDriversExpanded((v) => !v)}
                      aria-expanded={driversExpanded}
                      aria-controls="momentum-drivers-detail"
                      whileHover={{ background: 'rgba(255,255,255,0.06)', color: C.tp }}
                      transition={{ duration: 0.15 }}
                      className="mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                      style={{ color: C.ts, background: 'rgba(255,255,255,0.03)', border: `1px solid ${C.border}` }}
                    >
                      View scoring math
                      <motion.span
                        animate={{ rotate: driversExpanded ? 180 : 0 }}
                        transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                        className="inline-flex"
                      >
                        <ChevronDown size={13} />
                      </motion.span>
                    </motion.button>

                    <AnimatePresence initial={false}>
                      {driversExpanded && (
                        <motion.div
                          id="momentum-drivers-detail"
                          key="momentum-drivers-detail"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="mt-1">
                            {/* Full component legend — relocated here from the collapsed view per
                                feedback that it was "barely legible" at a glance; it reads better
                                as a reference line alongside the math disclosure than competing
                                with the primary-driver headline above. */}
                            <div className="mb-3 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[11px] tabular-nums" style={{ color: C.ts }}>
                              {([
                                { label: 'Acceleration', weighted: competitionScore.components.acceleration.weighted, color: C.cyan },
                                { label: 'Cultural Gravity', weighted: competitionScore.components.culturalGravity.weighted, color: C.amber },
                                { label: 'Longevity', weighted: competitionScore.components.longevity.weighted, color: C.purple },
                                // P2-1: no Direct Beef Bonus component — retired.
                              ] as const).map((c, i, arr) => (
                                <React.Fragment key={c.label}>
                                  <span className="inline-flex items-center">
                                    <LegendDot color={c.color} />{c.label} <span className="ml-1 font-semibold" style={{ color: C.tp }}>+{c.weighted.toFixed(2)}</span>
                                  </span>
                                  {i < arr.length - 1 && <span aria-hidden="true" style={{ color: C.tm }}>·</span>}
                                </React.Fragment>
                              ))}
                            </div>

                            <ComponentDetailRow
                              label="Acceleration"
                              weighted={competitionScore.components.acceleration.weighted}
                              subtextFormula={`${competitionScore.components.acceleration.raw.toFixed(1)} raw × 0.40`}
                              trend={accelTrend}
                              sparklineData={accelHistory}
                              color={C.cyan}
                              dataTour="metric-acceleration"
                            />
                            <ComponentDetailRow
                              label="Cultural Gravity"
                              weighted={competitionScore.components.culturalGravity.weighted}
                              subtextFormula={`${competitionScore.components.culturalGravity.raw.toFixed(1)} raw × 0.35`}
                              trend={culturalTrend}
                              sparklineData={culturalHistory}
                              color={C.amber}
                              dataTour="metric-cultural-gravity"
                            />
                            <ComponentDetailRow
                              label="Longevity"
                              weighted={competitionScore.components.longevity.weighted}
                              subtextFormula={`${competitionScore.components.longevity.raw.toFixed(1)} raw × 0.25`}
                              trend={longevityTrend}
                              sparklineData={longevityHistory}
                              color={C.purple}
                              dataTour="metric-longevity"
                            />

                            {/* P2-1: the "Direct Beef Bonus" Momentum row is removed — the bonus
                                is retired and beef never contributes to Momentum. */}

                            <div className="mt-1 flex items-center justify-between gap-4 pt-3" style={{ borderTop: `1px solid ${C.cyan}22` }}>
                              <div className="text-[11px] font-bold uppercase tracking-[0.1em]" style={{ color: C.ts }}>
                                Momentum total
                              </div>
                              <div className="flex items-baseline gap-1.5 tabular-nums">
                                <span className="text-[20px] font-[800]" style={{ color: C.cyan }}>
                                  {competitionScore.momentumScore.toFixed(1)}
                                </span>
                                <span className="text-[12px] font-semibold" style={{ color: C.tm }}>/ 15</span>
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* §2: Momentum × Alpha = Motion bridge moved to the Pick Economics sidebar card. */}
                  </div>
                ) : (
                  /* Fallback while score data loads */
                  <div className="rounded-lg px-4 py-6 text-center" style={{ background: C.elev, border: `1px solid ${C.border}` }}>
                    <div className="text-[11px] text-text-metadata">Loading scoring breakdown…</div>
                  </div>
                )}
              </motion.section>

              {/* §1.2 Narrative Feed — free for all tiers, evidence behind Cultural Gravity */}
              <NarrativeFeed artistId={resolvedArtistDbId} />

              {/* Spotify Embed — prefers hardcoded directory spotifyId, falls back to DB-resolved ID.
                  P0-3: gate the bordered wrapper on a VALID Spotify ID so a leaked internal UUID
                  (swap-added artists missing spotify_artist_id) hides the whole section — no empty frame. */}
              {(() => {
                const embedSpotifyId = isValidSpotifyId(artist?.spotifyId)
                  ? artist!.spotifyId
                  : isValidSpotifyId(resolvedSpotifyId)
                    ? resolvedSpotifyId
                    : undefined;
                if (!embedSpotifyId && !isValidSpotifyId(artist?.featuredTrackId)) return null;
                return (
                  <div style={{ borderTop: `1px solid ${C.subtle}`, borderBottom: `1px solid ${C.subtle}` }}>
                    <SpotifyEmbed
                      artistName={artist!.name}
                      spotifyId={embedSpotifyId}
                      featuredTrackId={artist?.featuredTrackId}
                    />
                  </div>
                );
              })()}

              {/* Comparable picks — renamed from "Similar Artists," which read as generic
                  streaming-app discovery copy. "Comparable {Region} Picks" frames this as
                  competitive intelligence (who else is moving in this artist's lane) rather
                  than a passive recommendation rail, consistent with the rest of the page's
                  shift from evidence-dump to insight-led framing. */}
              {relatedArtists.length > 0 && (
                <motion.section
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-text-metadata">
                      Comparable {artist.region} Picks
                    </div>
                    <Link
                      to={`/artists?region=${artist.region}`}
                      className="text-[10px] font-semibold uppercase tracking-[0.08em] text-brand-ui hover:underline"
                    >
                      View all from {artist.region} →
                    </Link>
                  </div>
                  <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
                    {relatedArtists.map((related) => (
                      <DirectoryArtistCard key={related.id} artist={related} isOnRoster={rosterArtists.some(ra => ra.name.toLowerCase() === related.name.toLowerCase())} />
                    ))}
                  </div>
                </motion.section>
              )}
            </div>

            {/* Right Column - Sidebar */}
            <aside className="space-y-6">
              {/* Market Position */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="rounded-lg p-4"
                style={{ background: '#111111', border: `1px solid ${C.border}` }}
              >
                <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-text-metadata mb-4">
                  Market Position <InfoTooltip content="% of active rosters containing this artist. Lower ownership at pick time earns a stronger A&R Alpha." />
                </div>
                <Gauge value={realOwnershipPct} color={ownershipColor} />

                <div className="grid grid-cols-2 gap-3 mb-3">
                  <div>
                    <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-text-metadata mb-1">
                      Status
                    </div>
                    <div
                      className="text-[14px] font-semibold"
                      style={{
                        color: ownershipColorFn(realOwnershipPct),
                      }}
                    >
                      {getMarketPositionLabel(realOwnershipPct, isRisingTrend)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-medium uppercase tracking-[0.1em] text-text-metadata mb-1">
                      Signing Window <InfoTooltip content="Whether this artist's roster slot is currently open or locked." />
                    </div>
                    <div
                      className="text-[14px] font-semibold"
                      style={{ color: artist.signable ? C.cyan : C.tm }}
                    >
                      {artist.signable ? 'Open' : 'Closed'}
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* §2 — Pick Economics: A&R Alpha + Motion. Always visible; the bridge between
                  artist signal and competitive edge. Companion to Market Position. */}
              {competitionScore?.arAlpha != null && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.06 }}
                  className="rounded-lg p-4"
                  style={{ background: '#111111', border: `1px solid ${C.border}` }}
                >
                  <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-text-metadata mb-3">
                    Pick Economics <InfoTooltip content="A&R Alpha is your ownership-adjusted multiplier. Motion = Momentum × Alpha — the actual leaderboard value of this pick." />
                  </div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="text-center">
                      <div className="text-[22px] font-[800] tabular-nums" style={{ color: C.cyan }}>
                        {momentumScore.toFixed(1)}
                      </div>
                      <div className="mt-0.5 text-[9px] font-[700] uppercase tracking-[0.1em]" style={{ color: C.ts }}>
                        Momentum
                      </div>
                    </div>
                    <span className="text-[14px] pb-4" style={{ color: C.tm }}>×</span>
                    <div className="text-center">
                      <div className="text-[22px] font-[800] tabular-nums" style={{ color: '#C8A96A' }}>
                        {competitionScore.arAlpha.toFixed(2)}×
                      </div>
                      <div className="mt-0.5 text-[9px] font-[700] uppercase tracking-[0.1em]" style={{ color: '#C8A96A' }}>
                        A&R Alpha
                      </div>
                    </div>
                    <span className="text-[14px] pb-4" style={{ color: C.tm }}>=</span>
                    <div className="text-center">
                      <div className="text-[24px] font-[800] tabular-nums" style={{ color: '#D4A843' }}>
                        {(competitionScore.motionScore ?? momentumScore * competitionScore.arAlpha).toFixed(1)}
                      </div>
                      <div className="mt-0.5 text-[9px] font-[700] uppercase tracking-[0.1em]" style={{ color: '#D4A843' }}>
                        Motion
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] leading-snug" style={{ color: C.ts }}>
                    {alphaCaption}
                  </p>
                </motion.div>
              )}

              {/* Owned By — avatar stack */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.05 }}
                className="rounded-lg p-4"
                style={{ background: '#111111', border: `1px solid ${C.border}` }}
              >
                <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-text-metadata mb-3">
                  Signed By {owners.length > 0 && <span style={{ color: C.cyan }}>({owners.length})</span>}
                </div>
                {ownersLoading ? (
                  <div style={{ fontSize: 11, color: '#444', padding: '8px 0' }}>
                    Loading...
                  </div>
                ) : owners.length === 0 ? (
                  <div style={{ fontSize: 11, color: '#444', padding: '8px 0' }}>
                    No labels have signed this artist yet
                  </div>
                ) : (
                  <OwnerAvatarStack owners={owners} maxVisible={8} size={32} />
                )}
              </motion.div>

              {/* Quick Stats */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="rounded-lg p-4"
                style={{ background: '#111111', border: `1px solid ${C.border}` }}
              >
                <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-text-metadata mb-4">
                  Quick Stats
                </div>

                {/* §1.3: Spotify listeners removed — shown in Streaming Velocity (duplicate). */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-[12px] text-text-metadata">Cultural Gravity</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[12px] font-semibold tabular-nums" style={{ color: C.amber }}>
                        {/* §9.1: server CG (scoring pipeline) wins; curated estimate is fallback; — if neither. */}
                        {competitionScore?.components
                          ? competitionScore.components.culturalGravity.raw.toFixed(1)
                          : artist.culturalGravity != null
                            ? artist.culturalGravity.toFixed(1)
                            : '—'}
                      </span>
                      {/* §5 provenance receipt — "live" = from this cycle's scoring data; "est." = directory estimate */}
                      <span
                        className="text-[8px] font-[600] uppercase tracking-[0.08em] px-1 py-px rounded"
                        style={{ color: 'rgba(234,234,234,0.3)', background: 'rgba(255,255,255,0.04)' }}
                      >
                        {competitionScore?.components ? 'live' : 'est.'}
                      </span>
                    </div>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[12px] text-text-metadata">Genre</span>
                    <span className="text-[12px] font-semibold text-text-primary">
                      {artist.genre}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[12px] text-text-metadata">Region</span>
                    <span className="text-[12px] font-semibold text-text-primary">
                      {artist.region}
                    </span>
                  </div>
                </div>
              </motion.div>

              {/* Action Buttons */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
                className="space-y-3"
              >
                {/* §1.5: ROSTER FULL dead end removed — show a roster management link instead
                    of a disabled button that leaves the user with no path forward. */}
                {isRosterFull && !isInRoster ? (
                  <Link
                    to="/roster"
                    data-tour="add-to-roster-btn"
                    className="w-full flex items-center justify-center gap-2 rounded-lg px-6 py-3 min-h-[44px] text-[12px] font-bold uppercase tracking-[0.1em] transition-colors active:scale-[0.97]"
                    style={{ color: C.ts, border: `1px solid ${C.border}`, background: 'transparent' }}
                  >
                    Manage Roster to Make Room
                  </Link>
                ) : (
                  <button
                    onClick={handleSign}
                    data-tour="add-to-roster-btn"
                    className="w-full flex items-center justify-center gap-2 rounded-lg px-6 py-3 min-h-[44px] text-[12px] font-bold uppercase tracking-[0.1em] transition-all active:scale-[0.97]"
                    style={{
                      background: isInRoster ? 'transparent' : canSign ? C.cyan : 'transparent',
                      color: isInRoster ? '#555' : canSign ? C.app : C.tm,
                      border: isInRoster ? `1px solid ${C.border}` : canSign ? `1px solid ${C.cyan}` : `1px solid ${C.border}`,
                      cursor: isInRoster ? 'default' : canSign ? 'pointer' : 'not-allowed',
                    }}
                    disabled={!canSign}
                  >
                    {isInRoster ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    {isInRoster ? 'On Your Roster' : isLocked ? 'Roster Locked' : 'Sign Artist'}
                  </button>
                )}

                {isInRoster && !isLocked && (
                  <button
                    onClick={() => setPendingDrop(artist)}
                    className="w-full flex items-center justify-center gap-2 rounded-lg px-6 py-2.5 text-[12px] font-bold uppercase tracking-[0.1em] transition-all text-red-500/60 hover:text-red-500 border border-red-500/10 hover:border-red-500/30"
                    style={{ background: 'transparent', marginTop: -4 }}
                  >
                    Release from Roster
                  </button>
                )}

                {signError && (
                  <div style={{
                    background: 'rgba(255,77,77,0.1)', border: '1px solid rgba(255,77,77,0.2)',
                    borderRadius: 8, padding: '10px 14px', fontSize: 12, color: '#FF4D4D',
                    textAlign: 'center', animation: 'signFadeIn 0.15s ease',
                  }}>
                    {signError}
                  </div>
                )}

                <button
                  onClick={handleWatchlist}
                  className={`w-full flex items-center justify-center gap-2 rounded-lg px-6 py-3 min-h-[44px] text-[12px] font-bold uppercase tracking-[0.1em] transition-all ${
                    artist && isWatchlisted(artist.name)
                      ? 'text-brand-ui border-brand-ui/30 bg-brand-ui/5'
                      : 'text-text-secondary hover:text-text-primary hover:border-[#333333]'
                  }`}
                  style={{ background: artist && isWatchlisted(artist.name) ? 'rgba(0,229,255,0.05)' : 'transparent', border: `1px solid ${artist && isWatchlisted(artist.name) ? 'rgba(0,229,255,0.3)' : C.border}` }}
                >
                  <Bookmark className="h-4 w-4" fill={artist && isWatchlisted(artist.name) ? 'currentColor' : 'none'} />
                  {artist && isWatchlisted(artist.name) ? 'Watchlisted' : 'Add to Watchlist'}
                </button>
              </motion.div>

              {/* Scout Report — Staff Pass gated (§4B). STAFF_DISCLOSURE=null gates named full
                  reports until legal clears (§4C / staffPass.ts §9.3 constitutional seam). */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 }}
              >
                {hasStaffPass && STAFF_DISCLOSURE ? (
                  <ScoutReportCard
                    artistId={artist.id}
                    artistName={artist.name}
                    userId={user?.id}
                  />
                ) : (
                  <div style={{ background: '#111111', border: `1px solid ${C.border}`, borderRadius: 8, padding: '12px 14px' }}>
                    <div style={{ fontSize: 9, fontWeight: 600, color: C.tm, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>
                      Scout Report
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <SpecialistFace specialist={JORDAN} entitled={hasStaffPass} size={40} showIdentity={false} />
                      <div>
                        {!hasStaffPass ? (
                          <>
                            <div style={{ fontSize: 12, fontWeight: 600, color: '#EAEAEA', marginBottom: 3, lineHeight: 1.4 }}>
                              Jordan's read on {artist.name}
                            </div>
                            <div style={{ fontSize: 11, color: '#555', lineHeight: 1.5 }}>
                              Unlocked with Staff Pass
                            </div>
                          </>
                        ) : (
                          <>
                            <div style={{ fontSize: 12, fontWeight: 600, color: '#EAEAEA', marginBottom: 3, lineHeight: 1.4 }}>
                              Analysis being readied
                            </div>
                            <div style={{ fontSize: 11, color: '#555', lineHeight: 1.5 }}>
                              Available soon with your Staff Pass.
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                    {!hasStaffPass && (
                      <Link
                        to="/staff"
                        style={{ display: 'block', marginTop: 12, fontSize: 9, fontWeight: 700, color: JORDAN.color, textTransform: 'uppercase', letterSpacing: '0.1em', textDecoration: 'none', opacity: 0.85, textAlign: 'center' }}
                      >
                        Get Staff Pass →
                      </Link>
                    )}
                  </div>
                )}
              </motion.div>

              {/* Decision strip — SIGN + WATCH only (§1: PASS ruled out, unspecced). */}
              {!isInRoster && !isLocked && artist.signable && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 }}
                  style={{ background: '#0f0f0f', border: `1px solid ${C.border}`, borderRadius: 8, padding: '12px 14px' }}
                >
                  <div style={{ fontSize: 9, fontWeight: 600, color: C.tm, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>
                    Your Call
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    {[
                      { label: 'Sign', color: C.cyan, handler: handleSign },
                      { label: 'Watch', color: C.amber, handler: handleWatchlist },
                    ].map(({ label, color, handler }) => (
                      <button
                        key={label}
                        onClick={handler}
                        className="active:scale-[0.97] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                        style={{
                          background: 'transparent',
                          border: `1px solid ${color}33`,
                          borderRadius: 6, padding: '8px 4px',
                          fontSize: 9, fontWeight: 700, color,
                          textTransform: 'uppercase', letterSpacing: '0.1em', cursor: 'pointer',
                        }}
                        aria-label={`${label} ${artist.name}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </aside>
          </div>
        </div>
      </main>

      {/* Confirmation Modal */}
      {pendingSign && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            animation: 'signFadeIn 0.15s ease',
          }}
          onClick={() => setPendingDraft(null)}
        >
          <div
            style={{
              background: '#111', border: '1px solid #222', borderRadius: 16,
              padding: '40px 48px', maxWidth: 420, width: '90%', textAlign: 'center',
              animation: 'signSlideUp 0.2s ease',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ marginBottom: 20 }}>
              <ArtistImage artistName={pendingSign.name} size="md" alt={pendingSign.name}
                className="w-[72px] h-[72px] rounded-full border-2 border-[#222] mx-auto block" />
            </div>
            <div style={{ fontSize: 9, color: '#444',
              textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 8 }}>
              {profile?.display_name || 'Your Label'}
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#F2F0EB', marginBottom: 8, lineHeight: 1.2 }}>
              Sign {pendingSign.name}?
            </div>
            <div style={{ fontSize: 14, color: '#555', lineHeight: 1.6, marginBottom: 32 }}>
              This takes one of your 5 roster slots for the cycle.
              Rosters lock{' '}
              <span style={{ color: '#F2F0EB' }}>Thursday at 9 PM EST</span>.
              Your read is on record.
            </div>
            <div style={{
              display: 'flex', justifyContent: 'center', gap: 32,
              marginBottom: 32, padding: '16px 0',
              borderTop: '1px solid #1a1a1a', borderBottom: '1px solid #1a1a1a',
            }}>
              {[
                { label: 'Momentum', value: momentumScore.toFixed(1) },
                { label: 'Tier', value: getMarketPositionLabel(realOwnershipPct, isRisingTrend) },
                { label: 'Listeners', value: pendingSign.monthlyListeners
                  ? `${(pendingSign.monthlyListeners / 1000000).toFixed(1)}M` : '—' },
                {
                  label: 'Ownership',
                  value: formatOwnership(realOwnershipPct),
                  color: ownershipColorFn(realOwnershipPct),
                },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 9, color: '#444',
                    textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>{label}</div>
                  <div style={{ fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 16,
                    fontWeight: 700, color: color || '#F2F0EB' }}>{value}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                onClick={() => handleConfirmSign(pendingSign)}
                style={{
                  background: '#00E5FF', color: '#0A0A0A', border: 'none',
                  borderRadius: 8, padding: '14px 24px', fontSize: 15, fontWeight: 800,
                  cursor: 'pointer', letterSpacing: '0.02em',
                  transition: 'transform 0.1s ease, opacity 0.1s ease',
                }}
                onMouseDown={e => (e.currentTarget.style.transform = 'scale(0.98)')}
                onMouseUp={e => (e.currentTarget.style.transform = 'scale(1)')}
              >
                Sign {pendingSign.name}
              </button>
              <button
                onClick={() => setPendingDraft(null)}
                style={{
                  background: 'transparent', color: '#444', border: '1px solid #222',
                  borderRadius: 8, padding: '12px 24px', fontSize: 14, cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Drop Confirmation Modal */}
      {pendingDrop && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            animation: 'signFadeIn 0.15s ease',
          }}
          onClick={() => setPendingDrop(null)}
        >
          <div
            style={{
              background: '#111', border: '1px solid #222', borderRadius: 16,
              padding: '40px 48px', maxWidth: 400, width: '90%', textAlign: 'center',
              animation: 'signSlideUp 0.2s ease',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ marginBottom: 20 }}>
              <ArtistImage artistName={pendingDrop.name} size="md" alt={pendingDrop.name}
                className="w-[72px] h-[72px] rounded-full border-2 border-[#222] mx-auto block" />
            </div>
            <div style={{ fontSize: 9, color: '#ef4444',
              textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 12 }}>
              Release Artist
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#F2F0EB', marginBottom: 12 }}>
              Drop {pendingDrop.name}?
            </div>
            <div style={{ fontSize: 14, color: '#555', lineHeight: 1.6, marginBottom: 32 }}>
              This frees up a roster slot but removes your position on{' '}
              <span style={{ color: '#F2F0EB' }}>{pendingDrop.name}</span>{' '}
              for the cycle. You can re-sign before lock if the slot is available.
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                onClick={() => handleConfirmDrop(pendingDrop)}
                style={{
                  background: 'transparent', color: '#ef4444',
                  border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8,
                  padding: '14px 24px', fontSize: 15, fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Release {pendingDrop.name}
              </button>
              <button
                onClick={() => setPendingDrop(null)}
                style={{
                  background: '#00E5FF', color: '#0A0A0A', border: 'none',
                  borderRadius: 8, padding: '12px 24px', fontSize: 14, fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Keep on Roster
              </button>
            </div>
          </div>
        </div>
      )}

      {/* §6 — Stamp-the-Call overlay: mints the §6.5 shareCard on successful sign.
          Degrade gap: signArtist returns no pickId; getCallRecord uses artist DB UUID
          as proxy. If the live endpoint 404s, degrades to honest awaiting state.
          Real wiring: BE must include pickId in the sign/roster-change response. */}
      {stampTarget && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1100,
            background: 'rgba(0,0,0,0.88)', backdropFilter: 'blur(12px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: '24px', animation: 'signFadeIn 0.15s ease',
          }}
          onClick={() => { setStampTarget(null); setCallRecord(null); }}
        >
          <div
            style={{
              maxWidth: 440, width: '100%',
              animation: 'signSlideUp 0.25s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Eyebrow */}
            <div style={{ marginBottom: 16, textAlign: 'center' }}>
              <p style={{ fontSize: 9, fontWeight: 700, color: C.cyan, textTransform: 'uppercase', letterSpacing: '0.2em', margin: '0 0 6px' }}>
                Stamp the Call
              </p>
              <p style={{ fontSize: 12, color: '#555', margin: 0 }}>
                Signed to {profile?.display_name || 'Your Label'} · {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
            </div>

            {/* Loading */}
            {callRecord === 'loading' && (
              <div style={{ background: '#111111', border: `1px solid ${C.border}`, borderRadius: 22, padding: '48px 24px', textAlign: 'center' }}>
                <p style={{ fontSize: 12, color: '#555', margin: 0 }}>Minting your Call Record…</p>
              </div>
            )}

            {/* Awaiting — honest state, pickId seam not yet wired */}
            {callRecord === 'awaiting' && (
              <div style={{ background: '#111111', border: `1px solid ${C.border}`, borderRadius: 22, padding: '40px 24px', textAlign: 'center' }}>
                <p style={{ fontSize: 9, fontWeight: 700, color: C.cyan, textTransform: 'uppercase', letterSpacing: '0.16em', margin: '0 0 12px' }}>
                  The Call
                </p>
                <p style={{ fontSize: 26, fontWeight: 900, color: '#F2F0EB', lineHeight: 1.1, margin: '0 0 8px', fontFamily: "'Cabinet Grotesk', sans-serif" }}>
                  {stampTarget.artist.name}
                </p>
                <p style={{ fontSize: 11, color: '#555', margin: '0 0 20px' }}>
                  {getMarketPositionLabel(realOwnershipPct, isRisingTrend)} · {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
                <p style={{ fontSize: 12, color: '#555', lineHeight: 1.65, maxWidth: 280, margin: '0 auto 20px' }}>
                  Your Call Record is being minted — it'll appear on your label page when ready.
                </p>
                <Link
                  to="/label"
                  onClick={() => { setStampTarget(null); setCallRecord(null); }}
                  style={{ fontSize: 11, fontWeight: 700, color: C.cyan, textDecoration: 'none', textTransform: 'uppercase', letterSpacing: '0.1em' }}
                >
                  View Label Page →
                </Link>
              </div>
            )}

            {/* Ready — full §6.5 CallRecord (export + share) */}
            {callRecord && callRecord !== 'loading' && callRecord !== 'awaiting' && (
              <CallRecord record={callRecord} />
            )}

            {/* Dismiss */}
            <button
              onClick={() => { setStampTarget(null); setCallRecord(null); }}
              style={{
                display: 'block', width: '100%', marginTop: 12,
                background: 'none', border: 'none',
                fontSize: 12, color: '#555', cursor: 'pointer', padding: '8px',
              }}
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
