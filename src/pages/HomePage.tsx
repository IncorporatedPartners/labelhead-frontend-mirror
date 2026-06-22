import React, { useMemo, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronRight, Clock, Users, Plus, Instagram, Youtube, TrendingUp, TrendingDown } from 'lucide-react';
import {
  Area,
  Bar,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
// Note: MOCK_ACTIVITY, MOCK_ARTISTS, MOCK_LEADERBOARD removed - using live data only
import { ArtistImage } from '../components/ArtistImage';
import { useTheme } from '../context/ThemeContext';
import { useRoster } from '../context/RosterContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getOwnershipColor } from '../utils/ownership';
import { formatOwnership, ownershipColor } from '../utils/format';
import {
  TENSION_RIVALRIES,
  RIVALRY_TYPE_LABELS,
  RIVALRY_TYPE_COLORS,
  SIGNAL_SOURCE_COLORS,
  SIGNAL_SOURCE_LABELS,
  type Rivalry,
} from '../data/tensionData';
import type { Artist } from '../data/mockData';
import InfoTooltip from '../components/ui/InfoTooltip';
import { WelcomeModal } from '../components/onboarding/WelcomeModal';
import { useAuthGate } from '../context/AuthGateContext';
import { TourGuideButton } from '../components/TourGuideButton';
import { WinCelebrationModal } from '../components/prizes/WinCelebrationModal';
import { PendingPrizeBanner } from '../components/prizes/PendingPrizeBanner';
import { usePrizeClaims } from '../hooks/usePrizeClaims';
import {
  HeroCarousel,
  WindowStatusBar,
  RosterPointsDisplay,
  WindowDeltaBadge,
  MomentumSparkline,
  PendingChangeIndicator,
  WindowLeaderboard,
  RosterChangePanel,
  PrizePoolBanner,
} from '../components/home';
import { HomeRivalrySection } from '../components/rivalries/HomeRivalrySection';
import type { HeroSlide } from '../components/home';
import {
  useCurrentWindow,
  useRosterWindows,
  usePendingChanges,
  cancelRosterChange,
} from '../hooks/useWindowScoring';
import { useArtistsWithMetrics } from '../hooks/useArtistsWithMetrics';
import { useMyAnalytics } from '../hooks/useUserScores';
import { useLeaderboard } from '../hooks/useLeaderboard';
import type { ArtistWithMetrics } from '../lib/api';
import { getArtistProfileUrl } from '../utils/artistLinks';
import { formatCycleLabel } from '../utils/cycleFormat';
import { DIRECTORY_ARTISTS, type DirectoryArtist } from '../data/artistsDirectory';
import type { Artist as DbArtist } from '../types/database';

// Social icons for footer
const TikTokIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.34 6.34 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.78 1.52V6.76a4.85 4.85 0 01-1.01-.07z"/>
  </svg>
);

const XIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

import { useBulkMomentum } from '../hooks/useBulkMomentum';

const HERO_CAROUSEL_SLIDE_COUNT = 5;
const HOME_TIMELINE_HISTORY_POINTS = 5;
const LOSING_GROUND_STAR_LISTENERS = 10_000_000;
const HERO_TRENDING_STAR_MIN_LISTENERS = 3_000_000;
const TRENDING_SIGNAL_LIMIT = 9;
const LIVE_TRENDING_MIN_LISTENERS = 100_000;

const roundScore = (value: number) => Math.round(value * 10) / 10;

const hashString = (value: string) => {
  let hash = 5381;
  for (let i = 0; i < value.length; i++) {
    hash = ((hash << 5) + hash + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
};

const createSeededRandom = (seed: number) => {
  let state = seed || 1;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
};

const buildVolatilePoints = (seedKey: string, count: number, anchor: number) => {
  const rng = createSeededRandom(hashString(seedKey));
  const safeAnchor = anchor > 0 ? anchor : 8 + rng() * 12;

  return Array.from({ length: count }, (_, index) => {
    const volatility = 0.58 + rng() * 0.9 + Math.sin((index + 1) * 1.37) * 0.18;
    return roundScore(Math.max(0, safeAnchor * volatility));
  });
};

// ── Canonical Momentum source ──
// Every Momentum value on this page reads the stored, overlay-corrected composite
// from the bulk endpoint (useBulkMomentum) by artist DB id — the same value the
// artist detail page shows. Read it inline as `momById.get(id) ?? null`:
// undefined/null is HONEST-EMPTY (render "—" / drop from ranked sections), never a
// delta/curated guess. The old four ad-hoc resolvers are gone — single source of truth.
type MomMap = ReadonlyMap<string, number>;

const curatedArtistToUiArtist = (artist: DirectoryArtist, momById: MomMap): Artist => {
  const m = momById.get(artist.id) ?? 0;
  return {
    id: artist.id,
    name: artist.name,
    genre: artist.genre,
    momentum_score: m,
    price: Math.round(artist.monthlyListeners / 1000),
    change: roundScore(m),
    image: artist.image || '',
    sparkline_data: artist.sparklineData,
    ownership_percentage: artist.ownershipPct,
  };
};

// Helper to transform API artist data to UI format
const transformApiArtist = (artist: ArtistWithMetrics, momById: MomMap): Artist => {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const curatedMatch = DIRECTORY_ARTISTS.find(d => norm(d.name) === norm(artist.name));
  // Callers filter to scored artists before transform, so ?? 0 never displays.
  const momentum = momById.get(artist.id) ?? 0;

  return {
    id: artist.id,
    name: artist.name,
    genre: curatedMatch?.genre || 'Hip-Hop',
    momentum_score: momentum,
    price: Math.round((artist.listeners || curatedMatch?.monthlyListeners || 0) / 1000),
    change: roundScore(momentum),
    image: artist.imageUrl || curatedMatch?.image || '',
    sparkline_data: curatedMatch?.sparklineData || buildVolatilePoints(`spark-${artist.id}`, 20, Math.max(momentum, 4)),
    ownership_percentage: artist.ownership ?? curatedMatch?.ownershipPct ?? 0,
  };
};

// Normalize name for matching API artists to curated directory
const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const getDirectoryArtistByName = (artistName: string) =>
  DIRECTORY_ARTISTS.find(d => normName(d.name) === normName(artistName));
const getCuratedMeta = (artist: ArtistWithMetrics) =>
  getDirectoryArtistByName(artist.name);

interface SignalItem {
  id: string;
  artistName: string;
  artistImage?: string;
  message: string;
  timestamp: string;
  isPositive: boolean;
  value: string;
  genre: string;
  ownership: number;
  acceleration: number;
}

interface LosingGroundCandidate {
  id: string;
  artistName: string;
  artistImage?: string;
  genre: string;
  ownership: number;
  listeners: number;
  momentum: number;
  acceleration: number;
}

const generateTrendingSignals = (artists: ArtistWithMetrics[], momById: MomMap): SignalItem[] => {
  return [...artists]
    .map(a => ({ artist: a, momentum: momById.get(a.id) ?? null }))
    .filter((x): x is { artist: ArtistWithMetrics; momentum: number } => x.momentum !== null && x.momentum > 0)
    .sort((a, b) => {
      const momDiff = b.momentum - a.momentum;
      if (Math.abs(momDiff) <= 1.5) {
        const gp = genrePriority(b.artist) - genrePriority(a.artist);
        if (gp !== 0) return gp;
      }
      return momDiff;
    })
    .slice(0, 9)
    .map(({ artist, momentum }) => {
      const ownership = artist.ownership ?? 0;
      const curated = getCuratedMeta(artist);
      let message: string;
      if (momentum > 10) message = `Momentum surging at ${momentum.toFixed(1)}`;
      else if (ownership < 5 && momentum > 3) message = `Low ownership (${ownership}%) · ${momentum.toFixed(1)} momentum`;
      else if (momentum > 5) message = `Strong momentum ${momentum.toFixed(1)}`;
      else if (momentum > 0) message = `Momentum ${momentum.toFixed(1)}`;
      else message = `Momentum ${momentum.toFixed(1)}`;
      return {
        id: `live-${artist.id}`, artistName: artist.name, artistImage: artist.imageUrl || undefined,
        message, timestamp: `${momentum.toFixed(1)} momentum`, isPositive: momentum > 0,
        value: momentum.toFixed(1), genre: curated?.genre || 'Hip-Hop', ownership, acceleration: curated?.acceleration ?? 0,
      };
    });
};

interface LiveTrendingCandidate {
  artist: ArtistWithMetrics;
  momentum: number;
  listenersDelta: number;
  listeners: number;
  ownership: number;
}

// Genre priority for trending sort — hip-hop culture drives the platform
const GENRE_PRIORITY: Record<string, number> = {
  'Hip-Hop': 3,
  'Rap': 3,
  'R&B': 2,
  'Latin': 1,
};
const genrePriority = (artist: ArtistWithMetrics): number => {
  const genre = getCuratedMeta(artist)?.genre || artist.genre || '';
  return GENRE_PRIORITY[genre] ?? 0;
};

const buildLiveTrendingCandidates = (artists: ArtistWithMetrics[], momById: MomMap): LiveTrendingCandidate[] => {
  return [...artists]
    .map((artist) => ({
      artist,
      momentum: momById.get(artist.id) ?? null,
      listenersDelta: Number(artist.listenersDelta) || 0,
      listeners: Number(artist.listeners) || 0,
      ownership: Number(artist.ownership) || 0,
    }))
    .filter((candidate): candidate is LiveTrendingCandidate =>
      candidate.momentum !== null &&
      candidate.listenersDelta > 0 &&
      (candidate.listeners >= LIVE_TRENDING_MIN_LISTENERS || candidate.momentum >= 2.5)
    )
    .sort((a, b) => {
      // Within a tight momentum band (±1.5), genre priority breaks the tie
      const momDiff = b.momentum - a.momentum;
      if (Math.abs(momDiff) <= 1.5) {
        const gp = genrePriority(b.artist) - genrePriority(a.artist);
        if (gp !== 0) return gp;
      }
      return momDiff ||
        b.listenersDelta - a.listenersDelta ||
        a.ownership - b.ownership ||
        b.listeners - a.listeners ||
        a.artist.name.localeCompare(b.artist.name);
    });
};

const generateLiveTrendingSignals = (candidates: LiveTrendingCandidate[]): SignalItem[] => {
  return candidates
    .slice(0, TRENDING_SIGNAL_LIMIT)
    .map(({ artist, momentum, listenersDelta }) => {
      const ownership = artist.ownership ?? 0;
      const curated = getCuratedMeta(artist);
      let message: string;
      if (momentum > 7) message = `Listener surge +${listenersDelta.toLocaleString()}`;
      else if (ownership < 5 && momentum > 3) message = `Low ownership (${ownership}%) · +${listenersDelta.toLocaleString()} listeners`;
      else if (momentum > 4) message = `Strong live move +${listenersDelta.toLocaleString()}`;
      else message = `Up +${listenersDelta.toLocaleString()} listeners`;
      return {
        id: `live-${artist.id}`,
        artistName: artist.name,
        artistImage: artist.imageUrl || undefined,
        message,
        timestamp: `+${momentum.toFixed(1)} live momentum`,
        isPositive: true,
        value: `+${momentum.toFixed(1)}`,
        genre: curated?.genre || 'Hip-Hop',
        ownership,
        acceleration: curated?.acceleration ?? 0,
      };
    });
};

const buildLosingGroundCandidates = (artists: DirectoryArtist[], momById: MomMap): LosingGroundCandidate[] => {
  const candidates = new Map<string, LosingGroundCandidate>();

  for (const artist of artists) {
    const key = normName(artist.name);
    if (candidates.has(key)) continue;

    // Honest-empty: only artists with a stored composite can be flagged.
    const momentum = momById.get(artist.id);
    if (momentum == null) continue;

    candidates.set(key, {
      id: artist.id,
      artistName: artist.name,
      artistImage: artist.image || undefined,
      genre: artist.genre,
      ownership: artist.ownershipPct ?? 0,
      listeners: artist.monthlyListeners ?? 0,
      momentum,
      acceleration: artist.acceleration ?? 0,
    });
  }

  return [...candidates.values()]
    .filter(artist => artist.listeners >= 100000 && artist.momentum < 2.5)
    .sort((a, b) =>
      b.listeners - a.listeners ||
      a.momentum - b.momentum ||
      a.acceleration - b.acceleration ||
      a.artistName.localeCompare(b.artistName)
    );
};

const buildLiveMoverCards = (artists: ArtistWithMetrics[], momById: MomMap): Artist[] => {
  return [...artists]
    .map((artist) => ({ artist, momentum: momById.get(artist.id) ?? null }))
    .filter((candidate): candidate is { artist: ArtistWithMetrics; momentum: number } => candidate.momentum != null)
    .sort((a, b) =>
      b.momentum - a.momentum ||
      (Number(b.artist.listenersDelta) || 0) - (Number(a.artist.listenersDelta) || 0) ||
      (Number(b.artist.listeners) || 0) - (Number(a.artist.listeners) || 0) ||
      a.artist.name.localeCompare(b.artist.name)
    )
    .slice(0, 6)
    .map(({ artist }) => transformApiArtist(artist, momById));
};

const buildLiveLosingGroundCandidates = (artists: ArtistWithMetrics[], momById: MomMap): LosingGroundCandidate[] => {
  return [...artists]
    .map((artist) => {
      const curated = getCuratedMeta(artist);
      const momentum = momById.get(artist.id) ?? null;
      return {
        id: artist.id,
        artistName: artist.name,
        artistImage: artist.imageUrl || curated?.image || undefined,
        genre: curated?.genre || 'Hip-Hop',
        ownership: artist.ownership ?? curated?.ownershipPct ?? 0,
        listeners: artist.listeners || curated?.monthlyListeners || 0,
        momentum,
        acceleration: curated?.acceleration ?? 0,
      };
    })
    .filter((candidate): candidate is LosingGroundCandidate => candidate.momentum != null)
    .filter((artist) => artist.listeners >= 250000 && artist.momentum < 2.5)
    .sort((a, b) =>
      b.listeners - a.listeners ||
      a.momentum - b.momentum ||
      a.acceleration - b.acceleration ||
      a.artistName.localeCompare(b.artistName)
    );
};

const generateLosingGroundSignals = (candidates: LosingGroundCandidate[]): SignalItem[] => {
  return candidates
    .slice(0, 9)
    .map((artist) => {
      let message: string;
      if (artist.momentum < -5) message = `Sharp decline at ${artist.momentum.toFixed(1)}`;
      else if (artist.momentum < 0) message = `Momentum declining at ${artist.momentum.toFixed(1)}`;
      else if (artist.listeners >= 1000000) message = `Major audience, momentum only +${artist.momentum.toFixed(1)}`;
      else if (artist.momentum < 1) message = `Stalling — momentum only +${artist.momentum.toFixed(1)}`;
      else if (artist.acceleration <= 0) message = `Momentum cooling at +${artist.momentum.toFixed(1)}`;
      else message = `Losing steam at +${artist.momentum.toFixed(1)}`;

      return {
        id: `decline-${artist.id}`,
        artistName: artist.artistName,
        artistImage: artist.artistImage,
        message,
        timestamp: `${artist.momentum.toFixed(1)} momentum`,
        isPositive: false,
        value: `${artist.momentum.toFixed(1)}`,
        genre: artist.genre,
        ownership: artist.ownership,
        acceleration: artist.acceleration,
      };
    });
};

type IntelligenceTone = 'positive' | 'negative' | 'neutral';

const sectionLabelClass = 'text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata';
const secondaryLabelClass = 'text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata';
const sectionHeadingClass = 'text-[22px] font-[700] tracking-[-0.02em] text-text-heading';
const getGlowTier1Class = (isLight: boolean) => isLight
  ? 'transition-[transform,border-color,filter,box-shadow] duration-300 hover:-translate-y-[1px] hover:border-border-hover hover:brightness-[1.02] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)]'
  : 'transition-[transform,border-color,filter,box-shadow] duration-300 hover:-translate-y-[1px] hover:border-border-hover hover:brightness-[1.02] hover:shadow-[0_10px_28px_rgba(0,229,255,0.045)]';
const getGlowTier2Class = (isLight: boolean) => isLight
  ? 'transition-[transform,border-color,filter,box-shadow] duration-300 hover:-translate-y-[2px] hover:border-border-hover hover:brightness-[1.03] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)]'
  : 'transition-[transform,border-color,filter,box-shadow] duration-300 hover:-translate-y-[2px] hover:border-border-hover hover:brightness-[1.03] hover:shadow-[0_14px_40px_rgba(0,229,255,0.08)]';
const getGlowTier3Class = (isLight: boolean) => isLight
  ? 'transition-[transform,border-color,filter,box-shadow] duration-300 hover:-translate-y-[1px] hover:border-border-hover hover:brightness-[1.04] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] active:scale-[0.97]'
  : 'transition-[transform,border-color,filter,box-shadow] duration-300 hover:-translate-y-[1px] hover:border-border-hover hover:brightness-[1.04] hover:shadow-[0_12px_28px_rgba(0,229,255,0.1)] active:scale-[0.97]';
const getSharedCardClass = (isLight: boolean) => `rounded-[22px] border border-border-default bg-bg-input ${getGlowTier2Class(isLight)}`;

const getSignalTone = (tone: IntelligenceTone) => {
  if (tone === 'positive') return 'text-brand-accent';
  if (tone === 'negative') return 'text-brand-negative';
  return 'text-text-heading';
};

const getRecommendationStyles = (recommendation: 'buy' | 'risk' | 'monitor') => {
  if (recommendation === 'buy') {
    return { text: 'var(--color-brand-positive)', border: 'rgba(0,196,140,0.22)', background: 'rgba(0,196,140,0.12)' };
  }
  if (recommendation === 'risk') {
    return { text: 'var(--color-brand-negative)', border: 'rgba(255,77,77,0.22)', background: 'rgba(255,77,77,0.12)' };
  }
  return { text: 'var(--color-brand-warning)', border: 'rgba(255,168,0,0.22)', background: 'rgba(255,168,0,0.12)' };
};

const RivalryCard: React.FC<{ rivalry: Rivalry }> = ({ rivalry }) => {
  const { resolvedTheme } = useTheme();
  const isLightRivalry = resolvedTheme === 'light';
  const typeColor = RIVALRY_TYPE_COLORS[rivalry.type];
  const heatScore = rivalry.heatIndex.score;
  const heatColor = heatScore >= 70 ? 'var(--color-brand-negative)' : heatScore >= 40 ? 'var(--color-brand-warning)' : 'var(--color-text-muted)';
  const heatChange = rivalry.heatIndex.change7d;
  const changeColor = heatChange > 0 ? 'var(--color-brand-accent)' : heatChange < 0 ? 'var(--color-brand-negative)' : 'var(--color-text-muted)';

  // Top 4 trigger events for compact timeline
  const topEvents = rivalry.triggerEvents
    .sort((a, b) => b.heatContribution - a.heatContribution)
    .slice(0, 4)
    .sort((a, b) => a.dayIndex - b.dayIndex);

  // Evidence source counts
  const evidenceSources = (['artist', 'affiliate', 'media', 'market', 'fan'] as const)
    .filter(s => rivalry.evidenceSummary[s] > 0);

  return (
    <div className={`overflow-hidden rounded-[22px] border border-border-default bg-bg-card ${getGlowTier1Class(isLightRivalry)}`}>
      {/* ── Header: Artists + Type ── */}
      <div className="border-b border-border-subtle px-6 py-5">
        <div className="flex items-center justify-between gap-4">
          <Link to={getArtistProfileUrl(rivalry.artistA.name)} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <ArtistImage artistName={rivalry.artistA.name} size="sm" alt={rivalry.artistA.name}
              className="h-10 w-10 rounded-full border border-border-default object-cover" />
            <div className="text-[14px] font-[700] text-text-heading hover:text-brand-ui transition-colors">{rivalry.artistA.name}</div>
          </Link>

          <div className="flex-1 text-center">
            <div className="text-[11px] font-[700] uppercase tracking-[0.1em]" style={{ color: typeColor }}>
              {RIVALRY_TYPE_LABELS[rivalry.type]}
            </div>
            <div className="mt-1 text-[9px] font-[600] text-text-dim uppercase tracking-[0.08em]">
              {rivalry.confidence} Confidence · {rivalry.activeDays}D
            </div>
          </div>

          <Link to={getArtistProfileUrl(rivalry.artistB.name)} className="flex items-center gap-3 hover:opacity-80 transition-opacity">
            <div className="text-right">
              <div className="text-[14px] font-[700] text-text-heading hover:text-brand-ui transition-colors">{rivalry.artistB.name}</div>
            </div>
            <ArtistImage artistName={rivalry.artistB.name} size="sm" alt={rivalry.artistB.name}
              className="h-10 w-10 rounded-full border border-border-default object-cover" />
          </Link>
        </div>

        {/* Heat + Momentum row */}
        <div className="mt-4 flex items-center justify-between">
          <span className={`text-[14px] font-[700] tabular-nums ${rivalry.artistA.momentumDelta > 0 ? 'text-brand-accent' : 'text-brand-negative'}`}>
            {rivalry.artistA.momentumDelta > 0 ? '+' : ''}{rivalry.artistA.momentumDelta}
          </span>

          {/* Heat gauge inline */}
          <div className="flex items-center gap-2">
            <div className="relative" style={{ width: 36, height: 36 }}>
              <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--color-border-subtle)" strokeWidth="3" />
                <circle cx="18" cy="18" r="15.5" fill="none" stroke={heatColor} strokeWidth="3"
                  strokeDasharray={`${(heatScore / 100) * 97.4} 97.4`} strokeLinecap="round"
                  style={{ filter: `drop-shadow(0 0 4px ${heatColor}66)` }} />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-[11px] font-[700] tabular-nums" style={{ color: heatColor }}>{heatScore}</span>
              </div>
            </div>
            <div>
              <div className="text-[8px] font-[600] uppercase tracking-[0.08em] text-text-muted">Heat</div>
              <div className="text-[10px] font-[700] tabular-nums" style={{ color: changeColor }}>
                {heatChange > 0 ? '+' : ''}{heatChange} <span className="text-text-dim font-[500]">7d</span>
              </div>
            </div>
          </div>

          <span className={`text-[14px] font-[700] tabular-nums ${rivalry.artistB.momentumDelta > 0 ? 'text-brand-accent' : 'text-brand-negative'}`}>
            {rivalry.artistB.momentumDelta > 0 ? '+' : ''}{rivalry.artistB.momentumDelta}
          </span>
        </div>

        <div className="mt-2 text-center text-[10px] font-[600] text-text-muted uppercase tracking-[0.08em]">
          Beneficiary: <span className="text-brand-accent">{rivalry.beneficiary}</span>
        </div>
      </div>

      {/* ── Compact Trigger Timeline ── */}
      <div className="border-b border-border-subtle px-6 py-4">
        <div className={`${sectionLabelClass} mb-3`}>Key Signals</div>
        <div className="space-y-2">
          {topEvents.map(event => (
            <div key={event.id} className="flex items-start gap-2.5">
              <div className="shrink-0 mt-[5px]">
                <div className="h-[6px] w-[6px] rounded-full" style={{ background: SIGNAL_SOURCE_COLORS[event.source] }} />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[9px] font-[700] uppercase tracking-[0.06em] mr-1.5" style={{ color: SIGNAL_SOURCE_COLORS[event.source] }}>
                  {event.label}
                </span>
                <span className="text-[11px] text-text-metadata">{event.description}</span>
              </div>
              <span className="shrink-0 text-[8px] font-[600] text-text-dim uppercase tracking-[0.06em] mt-[2px]">{event.date}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Analyst Read + Evidence ── */}
      <div className="px-6 py-4">
        <p className="text-[12px] leading-[1.6] text-text-metadata" style={{ fontFamily: "var(--font-sans)" }}>
          {rivalry.analystRead}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {evidenceSources.map(source => (
            <span key={source} className="text-[8px] font-[600] tabular-nums" style={{ color: SIGNAL_SOURCE_COLORS[source] }}>
              {SIGNAL_SOURCE_LABELS[source]} {rivalry.evidenceSummary[source]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export const HomePage: React.FC = () => {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';
  const hoverGlowShadow = isLight ? 'hover:shadow-[0_0_18px_rgba(0,0,0,0.06)]' : 'hover:shadow-[0_0_18px_rgba(0,229,255,0.08)]';
  const { user, profile } = useAuth();
  const { openAuthGate } = useAuthGate();
  const { showToast } = useToast();
  const { rosterArtists, isLocked, weekId, signArtist, roster, loading: rosterLoading, error: rosterError } = useRoster();
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showWinModal, setShowWinModal] = useState(false);
  const [trajectoryView, setTrajectoryView] = useState<'windows' | 'cycles'>('windows');
  const { pendingClaim, submitClaim, submitting: claimSubmitting } = usePrizeClaims();

  useEffect(() => {
    if (!user || !profile) return;
    const done = localStorage.getItem(`lh_onboarding_done_${user.id}`);
    if (!done) {
      setTimeout(() => setShowOnboarding(true), 800);
    }
  }, [user, profile]);

  // Auto-open win modal if there's an unclaimed prize (only once per session)
  useEffect(() => {
    if (pendingClaim && !showOnboarding) {
      const dismissedKey = `labelhead_win_dismissed_${pendingClaim.id}`;
      if (!sessionStorage.getItem(dismissedKey)) {
        setTimeout(() => setShowWinModal(true), 1200);
      }
    }
  }, [pendingClaim, showOnboarding]);

  // Window scoring state
  const { data: currentWindow } = useCurrentWindow();
  const { data: rosterWindows } = useRosterWindows(roster?.id);
  const { data: pendingChanges } = usePendingChanges(roster?.id);
  const [rosterPanelOpen, setRosterPanelOpen] = useState(false);

  // Fetch live data from API
  const { artists: liveArtists } = useArtistsWithMetrics();
  const {
    totalScore: userTotalScore,
    seasonTotal: userSeasonTotal,
    loading: analyticsLoading,
    error: analyticsError,
  } = useMyAnalytics();
  const { leaderboard } = useLeaderboard();
  const hasLiveArtistMetrics = liveArtists.length > 0;
  const liveArtistsByName = useMemo(
    () => new Map(liveArtists.map(artist => [normName(artist.name), artist])),
    [liveArtists]
  );
  const liveArtistsById = useMemo(
    () => new Map(liveArtists.map((artist) => [artist.id, artist])),
    [liveArtists]
  );

  const rosterSlotEntries = useMemo(() => {
    if (!roster) return [];

    return [
      roster.artist_slot_1,
      roster.artist_slot_2,
      roster.artist_slot_3,
      roster.artist_slot_4,
      roster.artist_slot_5,
    ]
      .map((artistId, index) => ({ artistId, slot: index + 1 }))
      .filter((entry): entry is { artistId: string; slot: number } => Boolean(entry.artistId));
  }, [roster]);

  // ── Canonical Momentum: one bulk fetch over every id we might display ──
  // Union of live pool + roster slots + curated directory dbIds, so even the
  // API-down fallback sections resolve the corrected composite. The hook chunks
  // and dedupes; absent id = honest-empty (no delta/curated guess).
  const allArtistIds = useMemo(() => {
    const ids = new Set<string>();
    liveArtists.forEach((a) => { if (a.id) ids.add(a.id); });
    rosterSlotEntries.forEach((e) => { if (e.artistId) ids.add(e.artistId); });
    DIRECTORY_ARTISTS.forEach((d) => { if (d.id) ids.add(d.id); });
    return [...ids];
  }, [liveArtists, rosterSlotEntries]);
  const { momentumById } = useBulkMomentum(allArtistIds);

  const resolvedRosterArtists = useMemo(() => {
    if (rosterArtists.length > 0) return rosterArtists;

    return rosterSlotEntries
      .map(({ artistId, slot }) => {
        const liveArtist = liveArtistsById.get(artistId);
        if (liveArtist) {
          const curated = getDirectoryArtistByName(liveArtist.name);
          return {
            id: liveArtist.id,
            spotify_id: '',
            name: liveArtist.name,
            image_lg: liveArtist.imageUrl ?? curated?.image ?? null,
            image_md: liveArtist.imageUrl ?? curated?.image ?? null,
            image_sm: liveArtist.imageUrl ?? curated?.image ?? null,
            image_url: liveArtist.imageUrl ?? curated?.image ?? null,
            image_synced_at: null,
            genres: curated?.genres ?? (curated?.genre ? [curated.genre] : ['Hip-Hop']),
            popularity: null,
            followers: liveArtist.listeners ?? null,
            is_in_draft_pool: true,
            created_at: '',
            updated_at: '',
            slot,
          } satisfies DbArtist & { slot: number };
        }

        const curated = DIRECTORY_ARTISTS.find((artist) => artist.id === artistId);
        if (!curated) return null;

        return {
          id: curated.id,
          spotify_id: '',
          name: curated.name,
          image_lg: curated.image || null,
          image_md: curated.image || null,
          image_sm: curated.image || null,
          image_url: curated.image || null,
          image_synced_at: null,
          genres: curated.genres ?? [curated.genre],
          popularity: null,
          followers: curated.monthlyListeners ?? null,
          is_in_draft_pool: true,
          created_at: '',
          updated_at: '',
          slot,
        } satisfies DbArtist & { slot: number };
      })
      .filter((artist): artist is DbArtist & { slot: number } => Boolean(artist));
  }, [liveArtistsById, rosterArtists, rosterSlotEntries]);

  const signedSlotCount = rosterSlotEntries.length;
  const currentLeaderboardEntry = useMemo(
    () => leaderboard.find((entry) => entry.userId === (profile?.id ?? user?.id)),
    [leaderboard, profile?.id, user?.id]
  );
  const effectiveUserTotalScore =
    analyticsError && currentLeaderboardEntry ? currentLeaderboardEntry.totalPoints : userTotalScore;
  const effectiveUserSeasonTotal =
    analyticsError && currentLeaderboardEntry ? currentLeaderboardEntry.seasonTotal : userSeasonTotal;

  // Staff preview for empty rosters
  const hasRealRoster = signedSlotCount > 0;
  const handleCancelPendingChange = async (changeId: string) => {
    if (!roster?.id) return;

    try {
      await cancelRosterChange(roster.id, changeId);
      showToast('Roster change cancelled.', 'info');
    } catch {
      showToast('Failed to cancel roster change.', 'error');
    }
  };

  // User's label name from profile
  const userLabelName = profile?.display_name || profile?.handle || 'Your Label';

  // Projected window score from roster momentum (used for live window/cycle projections)
  const projectedWindowScore = useMemo(() => {
    if (resolvedRosterArtists.length === 0) return 0;
    return roundScore(resolvedRosterArtists.reduce((sum, a) => {
      // Honest-empty: an unscored pick contributes 0 to the projection (no guess).
      const live = liveArtistsByName.get(normName(a.name));
      return sum + (live ? momentumById.get(live.id) ?? 0 : 0);
    }, 0));
  }, [resolvedRosterArtists, liveArtistsByName, momentumById]);

  const currentCycleNumber = useMemo(() => {
    const cycleMatch = weekId?.match(/W(\d+)$/);
    return cycleMatch ? parseInt(cycleMatch[1], 10) : 12;
  }, [weekId]);

  const projectedCycleScore = useMemo(() => {
    const scoredCyclePoints = roundScore(effectiveUserTotalScore || 0);
    const shouldProjectCurrentWindow = currentWindow?.status === 'open' || currentWindow?.status === 'pending' || currentWindow?.status === 'error';
    return roundScore(scoredCyclePoints + (shouldProjectCurrentWindow ? projectedWindowScore : 0));
  }, [effectiveUserTotalScore, currentWindow?.status, projectedWindowScore]);

  const { windowPerformanceSeries, cyclePerformanceSeries } = useMemo(() => {
    // FE-03 P1-6 (ruling R1): real datapoints only — no mock padding, no interpolation,
    // no synthetic volatility, ever. A short line is correct; it grows as windows settle.
    // The projected value is surfaced as the header "Projected Momentum" number, not drawn
    // into the history line.
    const historicalWindowActuals = (rosterWindows || [])
      .map((windowScore) => roundScore(windowScore.total_points))
      .slice(-(HOME_TIMELINE_HISTORY_POINTS - 1));

    const realCount = historicalWindowActuals.length;
    const currentWindowNumber = Math.max(1, currentWindow?.window_number ?? (realCount + 1));
    // Real closed windows are numbered up to currentWindowNumber - 1 (the open current
    // window isn't scored yet, so it never appears here — no duplicate-current label).
    const windowStartNumber = Math.max(1, currentWindowNumber - realCount);
    const windowSeries = historicalWindowActuals.map((points, index) => ({
      label: `W${windowStartNumber + index}`,
      points,
    }));

    // Cycles: no real per-cycle breakdown exists client-side (only season + current-cycle
    // totals). Per ruling R1.3 the Cycles view renders an awaiting-state instead of
    // fabricated per-cycle structure — so the series is intentionally empty.
    const cycleSeries: { label: string; points: number }[] = [];

    return {
      windowPerformanceSeries: windowSeries,
      cyclePerformanceSeries: cycleSeries,
    };
  }, [rosterWindows, currentWindow?.window_number]);

  const liveTrendingCandidates = useMemo(() => buildLiveTrendingCandidates(liveArtists, momentumById), [liveArtists, momentumById]);

  // Biggest Movers surfaces the strongest overall momentum names.
  // Trending uses live listener-delta movement separately.
  const movers = useMemo(() => {
    if (liveArtists.length > 0) {
      return buildLiveMoverCards(liveArtists, momentumById);
    }

    // API-down fallback: rank the directory by CORRECTED Momentum, honest-empty
    // (only artists with a stored composite appear — no curated momentum guess).
    return [...DIRECTORY_ARTISTS]
      .filter((d) => momentumById.has(d.id))
      .sort((a, b) =>
        (momentumById.get(b.id) ?? 0) - (momentumById.get(a.id) ?? 0) ||
        b.acceleration - a.acceleration ||
        b.monthlyListeners - a.monthlyListeners ||
        a.name.localeCompare(b.name)
      )
      .slice(0, 6)
      .map((d) => curatedArtistToUiArtist(d, momentumById));
  }, [liveArtists, momentumById]);

  // Generate trending signals from live data
  const trendingSignals = useMemo(
    () => {
      const liveSignals = generateLiveTrendingSignals(liveTrendingCandidates);
      return liveSignals.length > 0 ? liveSignals : generateTrendingSignals(liveArtists, momentumById);
    },
    [liveTrendingCandidates, liveArtists, momentumById]
  );

  const trendingColumns = useMemo(() => {
    if (trendingSignals.length >= 9) {
      return [trendingSignals.slice(0, 3), trendingSignals.slice(3, 6), trendingSignals.slice(6, 9)];
    }

    return [trendingSignals.slice(0, 3), trendingSignals.slice(3, 6), trendingSignals.slice(6, 9)];
  }, [trendingSignals]);

  const losingGroundCandidates = useMemo(
    () => liveArtists.length > 0
      ? buildLiveLosingGroundCandidates(liveArtists, momentumById)
      : buildLosingGroundCandidates(DIRECTORY_ARTISTS, momentumById),
    [liveArtists, momentumById]
  );

  const losingGroundColumns = useMemo(() => {
    const signals = generateLosingGroundSignals(losingGroundCandidates);
    return [signals.slice(0, 3), signals.slice(3, 6), signals.slice(6, 9)];
  }, [losingGroundCandidates]);

  // Build diverse hero slides from different categories
  const breakoutArtists: HeroSlide[] = useMemo(() => {
    const used = new Set<string>();
    const slides: HeroSlide[] = [];

    const heroTrending = liveTrendingCandidates
      .slice(0, TRENDING_SIGNAL_LIMIT)
      .map(({ artist }) => transformApiArtist(artist, momentumById));

    const heroTrendingStars = [...liveTrendingCandidates]
      .filter(({ listeners }) => listeners >= HERO_TRENDING_STAR_MIN_LISTENERS)
      .sort((a, b) =>
        b.listeners - a.listeners ||
        b.listenersDelta - a.listenersDelta ||
        b.momentum - a.momentum ||
        a.artist.name.localeCompare(b.artist.name)
      )
      .map(({ artist }) => transformApiArtist(artist, momentumById));

    const heroMovers = movers;

    const heroLosingGround = losingGroundCandidates
      .filter((artist) => artist.listeners >= LOSING_GROUND_STAR_LISTENERS)
      .sort((a, b) => b.listeners - a.listeners || a.momentum - b.momentum)
      .map((artist) => {
        const liveArtist = liveArtistsByName.get(normName(artist.artistName));
        const curatedArtist = getDirectoryArtistByName(artist.artistName);
        if (liveArtist) return transformApiArtist(liveArtist, momentumById);
        return curatedArtist ? curatedArtistToUiArtist(curatedArtist, momentumById) : null;
      })
      .filter((artist): artist is Artist => !!artist);

    const addSlide = (artist: Artist | undefined, category: HeroSlide['category']) => {
      if (!artist || used.has(normName(artist.name))) return;
      used.add(normName(artist.name));
      slides.push({
        artist,
        heroImage: artist.heroImage || artist.image || '',
        category,
      });
    };

    const pullNext = (pool: Artist[], category: HeroSlide['category']) => {
      const next = pool.find((artist) => !used.has(normName(artist.name)));
      addSlide(next, category);
    };

    const carouselPlan: Array<{ pool: Artist[]; category: HeroSlide['category'] }> = [
      { pool: heroTrendingStars, category: 'trending' },
      { pool: heroTrending, category: 'trending' },
      { pool: heroMovers, category: 'biggest-mover' },
      { pool: heroLosingGround, category: 'losing-ground' },
      { pool: heroMovers, category: 'biggest-mover' },
    ];

    carouselPlan.forEach(({ pool, category }) => {
      if (slides.length < HERO_CAROUSEL_SLIDE_COUNT) {
        pullNext(pool, category);
      }
    });

    const fallbackPools: Array<{ pool: Artist[]; category: HeroSlide['category'] }> = [
      { pool: heroTrendingStars, category: 'trending' },
      { pool: heroTrending, category: 'trending' },
      { pool: heroMovers, category: 'biggest-mover' },
      { pool: heroLosingGround, category: 'losing-ground' },
    ];

    while (slides.length < HERO_CAROUSEL_SLIDE_COUNT) {
      const beforeCount = slides.length;
      fallbackPools.forEach(({ pool, category }) => {
        if (slides.length < HERO_CAROUSEL_SLIDE_COUNT) {
          pullNext(pool, category);
        }
      });

      if (slides.length === beforeCount) break;
    }

    return slides.slice(0, HERO_CAROUSEL_SLIDE_COUNT);
  }, [liveTrendingCandidates, movers, losingGroundCandidates, momentumById, liveArtistsByName]);
  // Active Rivalries — show only high-signal rivalries (Active Conflict + Competitive Overlap with HIGH/MEDIUM confidence)
  // Filter out Legacy Narrative and LOW confidence from homepage — those belong on the full rivalries page
  const rivalryCards: Rivalry[] = [];
  const rivalriesLoading = false;
  const navigate = useNavigate();


  // Footer is rendered by AppShell (SiteFooter component)

  return (
    <div className="min-h-full bg-bg-section">
      {showOnboarding && user && (
        <WelcomeModal userId={user.id} onDismiss={() => setShowOnboarding(false)} />
      )}
      {showWinModal && pendingClaim && (
        <WinCelebrationModal
          claim={pendingClaim}
          onSubmit={submitClaim}
          submitting={claimSubmitting}
          onDismiss={() => {
            setShowWinModal(false);
            sessionStorage.setItem(`labelhead_win_dismissed_${pendingClaim.id}`, '1');
          }}
        />
      )}
      <div className="mx-auto max-w-[1520px] space-y-0 px-4 pb-24 pt-6 md:px-8 md:pb-10 md:pt-8">
        {pendingClaim && !showWinModal && (
          <PendingPrizeBanner
            claim={pendingClaim}
            onClaim={() => setShowWinModal(true)}
          />
        )}
        <PrizePoolBanner />

        <section className="grid items-start gap-6 xl:grid-cols-12">
          <div className="xl:col-span-8" data-tour="hero-carousel">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                Trending in Your Draft Pool
              </span>
              <TourGuideButton />
            </div>
            <HeroCarousel
              breakoutArtists={breakoutArtists}
              onViewAnalysis={(artist: Artist) => navigate(getArtistProfileUrl(artist.name))}
              onAddToRoster={(artist: Artist) => navigate(getArtistProfileUrl(artist.name))}
              glowClass={getGlowTier1Class(isLight)}
            />
          </div>

          <aside className="xl:col-span-4">
            <div className={`flex h-full flex-col rounded-[28px] border border-border-default bg-bg-card px-5 py-4 ${getGlowTier1Class(isLight)}`}>
              <div className="flex items-center justify-between">
                <div className={sectionLabelClass}>Leaderboard</div>
                <div className="flex items-center gap-1 rounded-full border border-brand-accent/25 bg-brand-accent/10 px-2 py-0.5">
                  <span className="text-[9px] font-[700] uppercase tracking-[0.08em] text-brand-accent">#1 wins cash</span>
                </div>
              </div>
              <WindowLeaderboard />
            </div>
          </aside>
        </section>

        <section className={`mt-6 md:mt-10 rounded-[28px] border border-border-default bg-bg-card px-5 py-4 ${getGlowTier1Class(isLight)}`}>
          <div className="grid gap-5 border-b border-border-subtle pb-3 xl:grid-cols-2">
            <div className={`rounded-[22px] border border-border-subtle bg-bg-card px-6 py-4 ${getGlowTier1Class(isLight)}`}>
              <div className={sectionLabelClass}>Your Label</div>
              {!user ? (
                <div style={{ padding: '24px 0' }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--color-text-heading)', marginTop: 8 }}>
                    Ready to compete?
                  </div>
                  <button
                    onClick={openAuthGate}
                    style={{ color: 'var(--color-brand-accent)', fontSize: 13, marginTop: 12, display: 'inline-block', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontWeight: 600 }}
                  >
                    Enter Competition &rarr;
                  </button>
                </div>
              ) : (
              <div className="mt-3">
                <h2 className="text-[22px] font-[700] tracking-[-0.025em] text-text-heading md:text-[28px]">{userLabelName}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-text-metadata">
                  <span>{formatCycleLabel(weekId)} <InfoTooltip content="Current competition cycle. Points are calculated and locked each Monday at midnight UTC." /> · Founding Season</span>
                  <span>Roster <InfoTooltip content="Number of artists currently on your active roster. Maximum 5." /> <span className="font-[700] text-text-heading tabular-nums">{signedSlotCount}/5</span></span>
                </div>
                <div className="mt-3">
                  <RosterPointsDisplay
                    currentWindowScore={rosterWindows?.find(rw => rw.window_id === currentWindow?.id)}
                    allWindowScores={rosterWindows ?? []}
                    projectedWindowScore={projectedWindowScore}
                    loading={rosterLoading}
                    error={rosterError}
                  />
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => setRosterPanelOpen(true)}
                    className="rounded-full border border-border-default bg-bg-card px-3 py-1.5 text-[11px] font-[600] uppercase tracking-[0.08em] text-text-heading transition-colors duration-150 hover:border-border-hover hover:text-brand-accent active:scale-[0.97]"
                  >
                    Manage Roster
                  </button>
                  <Link to="/market" className="rounded-full border border-border-default bg-bg-card px-3 py-1.5 text-[11px] font-[600] uppercase tracking-[0.08em] text-text-heading transition-colors duration-150 hover:border-border-hover hover:text-brand-accent active:scale-[0.97]">Artist Pool</Link>
                  <Link to="/settings" className="rounded-full border border-border-default bg-bg-card px-3 py-1.5 text-[11px] font-[600] uppercase tracking-[0.08em] text-text-heading transition-colors duration-150 hover:border-border-hover hover:text-brand-accent active:scale-[0.97]">Settings</Link>
                </div>
              </div>
              )}
            </div>

            <div className={`rounded-[22px] border border-border-subtle bg-bg-input px-6 py-4 ${getGlowTier1Class(isLight)}`}>
              {(() => {
                const activeChartData = trajectoryView === 'windows'
                  ? windowPerformanceSeries
                  : cyclePerformanceSeries;
                const projectedTotal = trajectoryView === 'windows'
                  ? projectedWindowScore
                  : projectedCycleScore;
                // FE-03 currency ruling: projectedTotal is a client Momentum sum, never Motion.
                const projectedLabel = 'Projected Momentum';
                // P1-6 (R1): chart only when this is the Windows view AND there are ≥2 real
                // points. Cycles is always an awaiting-state (no real per-cycle source yet).
                const showChart = trajectoryView === 'windows' && activeChartData.length >= 2;

                return (
                  <>
                    <div className="flex items-center justify-between">
                      <div>
                        <div className={sectionLabelClass}>Performance Timeline</div>
                        <div className="mt-1 text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                          {trajectoryView === 'windows' ? 'Previous windows + live projection' : 'Previous cycles + live projection'}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {/* Windows / Cycles toggle */}
                        <div className="flex items-center rounded-lg overflow-hidden border border-border-default">
                          <button
                            onClick={() => setTrajectoryView('windows')}
                            className={`px-2.5 py-1 text-[9px] font-[600] uppercase tracking-[0.08em] transition-colors ${
                              trajectoryView === 'windows' ? 'bg-brand-accent/15 text-brand-accent' : 'text-text-metadata hover:text-text-secondary'
                            }`}
                          >
                            Windows
                          </button>
                          <button
                            onClick={() => setTrajectoryView('cycles')}
                            className={`px-2.5 py-1 text-[9px] font-[600] uppercase tracking-[0.08em] transition-colors border-l border-border-default ${
                              trajectoryView === 'cycles' ? 'bg-brand-accent/15 text-brand-accent' : 'text-text-metadata hover:text-text-secondary'
                            }`}
                          >
                            Cycles
                          </button>
                        </div>
                        {hasRealRoster ? (
                          <div className="text-right">
                            <div className={`text-[22px] font-[700] tabular-nums ${projectedTotal >= 0 ? 'text-brand-accent' : 'text-brand-negative'}`}>
                              {projectedTotal >= 0 ? '+' : ''}{projectedTotal.toFixed(1)}
                            </div>
                            <div className="text-[9px] font-[600] uppercase tracking-[0.1em] text-text-metadata">{projectedLabel}</div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                    {showChart ? (
                      <div className="mt-3 h-[220px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <ComposedChart data={activeChartData} margin={{ top: 8, right: 12, left: -20, bottom: 4 }}>
                            <defs>
                              <linearGradient id="trajectoryGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="var(--color-brand-accent)" stopOpacity={0.25} />
                                <stop offset="100%" stopColor="var(--color-brand-accent)" stopOpacity={0.02} />
                              </linearGradient>
                            </defs>
                            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--color-text-muted)', fontSize: 10, fontWeight: 500 }} />
                            <YAxis
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: 'var(--color-text-muted)', fontSize: 10 }}
                              domain={[(dataMin: number) => Math.max(0, Math.floor(dataMin * 0.75)), (dataMax: number) => Math.max(10, Math.ceil(dataMax * 1.15))]}
                            />
                            <Tooltip
                              cursor={{ stroke: 'var(--color-border-default)', strokeDasharray: '4 2' }}
                              contentStyle={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border-default)', borderRadius: '12px', color: 'var(--color-text-heading)', fontSize: '12px' }}
                              formatter={(value: number, _name: string, item: { payload?: { isProjected?: boolean } }) => [
                                `${value >= 0 ? '+' : ''}${value.toFixed(1)}`,
                                item?.payload?.isProjected
                                  ? 'Projected'
                                  : trajectoryView === 'windows'
                                    ? 'Closed window'
                                    : 'Previous cycle'
                              ]}
                            />
                            <Bar
                              dataKey="points"
                              barSize={14}
                              radius={[5, 5, 0, 0]}
                              fill="rgba(0,229,255,0.12)"
                              isAnimationActive={true}
                              animationDuration={700}
                            />
                            <Area
                              type="natural"
                              dataKey="points"
                              stroke="none"
                              fill="url(#trajectoryGrad)"
                              isAnimationActive={true}
                              animationDuration={1200}
                              animationEasing="ease-out"
                            />
                            <Line
                              type="natural"
                              dataKey="points"
                              stroke="var(--color-brand-accent)"
                              strokeWidth={2.5}
                              dot={{ fill: 'var(--color-brand-accent)', r: 3, strokeWidth: 0 }}
                              activeDot={{ r: 5, fill: 'var(--color-brand-accent)', stroke: 'var(--color-bg-card)', strokeWidth: 2 }}
                              isAnimationActive={true}
                              animationDuration={1200}
                              animationEasing="ease-out"
                            />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      // P1-6 (R1.2 / R1.3): a designed awaiting-state, not a spinner — the
                      // feature is real, the data simply hasn't settled yet. No fabricated
                      // structure stands in for it.
                      <div className="mt-3 flex h-[220px] flex-col items-center justify-center border border-dashed border-border-default px-6 text-center">
                        <div className="text-[10px] font-[700] uppercase tracking-[0.2em] text-brand-accent">
                          {!hasRealRoster
                            ? 'No Roster Yet'
                            : trajectoryView === 'cycles'
                              ? 'Cycle Trajectory'
                              : 'Trajectory Building'}
                        </div>
                        <p className="mt-2 max-w-[280px] text-[12px] leading-relaxed text-text-muted">
                          {!hasRealRoster
                            ? 'Sign artists — your trajectory starts the first window that settles.'
                            : trajectoryView === 'cycles'
                              ? 'Per-cycle history opens once your first Cycle is scored. The view is live; the line lands with the data.'
                              : 'Your line grows as each window settles. The first points are landing now.'}
                        </p>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>

          <div className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className={sectionLabelClass}>Your Roster</div>
                <div className="mt-1 text-[20px] font-[700] text-text-heading">Active Roster</div>
              </div>
              <button
                onClick={() => setRosterPanelOpen(true)}
                className="text-[11px] font-[600] uppercase tracking-[0.08em] text-brand-accent hover:underline"
              >
                Manage Roster <ChevronRight className="inline h-3 w-3" />
              </button>
            </div>
            {!rosterLoading && signedSlotCount === 0 ? (
              <div className={`rounded-[22px] border border-border-default bg-bg-input p-12 text-center ${getGlowTier1Class(isLight)}`}>
                <Users className="w-12 h-12 text-text-dim mx-auto mb-4" />
                <h3 className="text-text-heading font-bold mb-2" style={{ fontFamily: "var(--font-sans)" }}>No artists signed.</h3>
                <p className="text-text-dim text-sm mb-6" style={{ fontSize: 12, letterSpacing: '0.04em' }}>Sign from the artist pool before lock.</p>
                <Link to="/market" className="inline-flex items-center gap-2 px-6 py-3 bg-brand-accent text-black rounded-lg text-sm font-bold uppercase tracking-wider hover:bg-brand-accent/90 transition-colors active:scale-95">
                  <Plus className="w-4 h-4" />
                  Sign Artists
                </Link>
              </div>
            ) : (
              <div className="rounded-[22px] bg-gradient-to-b from-[rgba(0,229,255,0.04)] to-transparent p-3">
                {resolvedRosterArtists.length === 0 ? (
                  <div className="rounded-[18px] border border-border-default bg-bg-input p-8 text-center text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                    Loading roster details...
                  </div>
                ) : null}
                {resolvedRosterArtists.length > 0 ? (
                <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {resolvedRosterArtists.map((artist) => {
                  // Get the best available image - prefer lg for quality
                  const artistImage = artist.image_lg || artist.image_md || artist.image_sm;
                  const genre = artist.genres?.[0] || 'Hip-Hop';
                  // Canonical Momentum by DB id; honest-empty ("—") when unscored.
                  const momentum = momentumById.get(artist.id) ?? null;
                  const momentumColor = momentum == null
                    ? 'var(--color-text-dim)'
                    : momentum >= 0 ? 'var(--color-brand-accent)' : 'var(--color-brand-negative)';
                  // Look up ownership from live API data
                  const normalizedName = artist.name.toLowerCase().replace(/[^a-z0-9]/g, '');
                  const liveMatch = liveArtists.find(a => a.name.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedName);
                  const ownershipPct: number | undefined = liveMatch?.ownership ?? undefined;
                  const ownershipColorVal = ownershipPct !== undefined ? getOwnershipColor(ownershipPct) : 'var(--color-text-dim)';

                  // Window scoring data for this artist
                  const currentWinScore = rosterWindows?.find(rw => rw.window_id === currentWindow?.id)
                    ?.artist_scores.find(as => as.artist_id === artist.id);
                  const prevWinScore = rosterWindows && rosterWindows.length >= 2
                    ? rosterWindows[rosterWindows.length - 2]?.artist_scores.find(as => as.artist_id === artist.id)
                    : undefined;
                  const pendingDrop = pendingChanges?.find(c => c.drop_artist_id === artist.id);

                  return (
                    <div key={artist.id} className="relative">
                      {/* Pending change overlay */}
                      {pendingDrop && (
                          <PendingChangeIndicator
                            change={pendingDrop}
                            type="dropping"
                            onCancel={handleCancelPendingChange}
                          />
                      )}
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
                                  fetchPriority="high"
                                />
                              </div>
                              {/* Slot indicator ring */}
                              <div
                                className="absolute -bottom-1 -right-1 h-6 w-6 rounded-full border-2 border-bg-input flex items-center justify-center text-[9px] font-[800] bg-brand-accent shadow-[0_0_8px_rgba(0,229,255,0.4)]"
                              >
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
                                  {momentum == null ? '—' : momentum.toFixed(1)}
                                </span>
                              </div>
                              <div className="mt-0.5 flex items-center justify-between">
                                <span className="text-[11px] text-text-metadata">{genre}</span>
                                <span className="text-[9px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                                  Momentum
                                </span>
                              </div>
                              {currentWinScore && (
                                <div className="mt-1">
                                  <WindowDeltaBadge
                                    compositeScore={currentWinScore.composite_score}
                                    previousScore={prevWinScore?.composite_score ?? null}
                                    releaseAdjusted={currentWinScore.release_adjusted}
                                  />
                                </div>
                              )}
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
                                  {artist.followers ? `${(artist.followers / 1000000).toFixed(1)}M` : '--'}
                                </div>
                              </div>

                              {/* Ownership */}
                              <div>
                                <div className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
                                  Ownership
                                </div>
                                <div className="text-[13px] font-[700] tabular-nums" style={{ color: ownershipColorVal }}>
                                  {ownershipPct !== undefined ? `${ownershipPct}%` : '—'}
                                </div>
                              </div>

                              {/* Popularity */}
                              <div>
                                <div className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
                                  Pop
                                </div>
                                <div className="text-[13px] font-[700] tabular-nums text-text-heading">
                                  {artist.popularity ?? '--'}
                                </div>
                              </div>
                            </div>

                            {/* Sparkline */}
                            <MomentumSparkline artistId={artist.id} />
                          </div>
                        </div>
                      </Link>
                    </div>
                  );
                })}
                {/* Empty slots */}
                {signedSlotCount < 5 && Array.from({ length: 5 - signedSlotCount }).map((_, i) => (
                  <Link
                    key={`empty-slot-${i}`}
                    to="/artists"
                    className={`group block rounded-[18px] border-2 border-dashed border-border-default overflow-hidden
                      transition-[border-color] duration-300 hover:border-border-hover active:scale-[0.97]`}
                  >
                    <div className="flex flex-col items-center justify-center h-full min-h-[160px] gap-3 p-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full border border-dashed border-border-hover bg-bg-elevated transition-colors duration-300 group-hover:border-brand-accent group-hover:bg-brand-accent/10">
                        <Plus className="h-5 w-5 text-text-metadata transition-colors duration-300 group-hover:text-brand-accent" />
                      </div>
                      <div className="text-center">
                        <div className="text-[12px] font-[600] text-text-metadata transition-colors duration-300 group-hover:text-text-secondary">
                          Sign Artist
                        </div>
                        <div className="mt-0.5 text-[10px] font-[500] text-text-metadata/60">
                          Slot {signedSlotCount + i + 1}
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
                ) : null}
              </div>
            )}
          </div>
        </section>

        {/* ── Window Status Bar — below roster ── */}
        <div className="mt-6">
          <WindowStatusBar />
        </div>

        {/* ── Trending ── */}
        <section className="mt-10 md:mt-[72px] rounded-[24px] border border-border-default bg-bg-card px-6 py-5">
          <div className="mb-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-brand-accent" />
              <h2 className={sectionHeadingClass}>Trending</h2>
            </div>
            <p className="mt-1 text-[13px] text-text-metadata">Strongest momentum signals across the artist pool.</p>
          </div>
          {trendingColumns.some(col => col.length > 0) ? (
            <div className="grid gap-x-8 gap-y-0 xl:grid-cols-3">
              {trendingColumns.map((column, columnIndex) => (
                <div key={columnIndex} className="divide-y divide-border-subtle">
                  {column.map((item) => (
                    <Link key={item.id} to={getArtistProfileUrl(item.artistName)} className="flex items-center gap-3 py-3 group cursor-pointer">
                      <ArtistImage artistName={item.artistName} fallbackImage={item.artistImage} size="sm" alt={item.artistName} className="h-10 w-10 rounded-lg object-cover border border-border-default shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-[600] text-text-heading group-hover:text-brand-accent transition-colors">{item.artistName}</div>
                        <div className="text-[11px] text-brand-accent">{item.message}</div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-text-dim">{item.genre}</span>
                          <span className="text-[10px] tabular-nums text-text-dim">{item.ownership}% owned</span>
                          {item.acceleration > 0 ? <TrendingUp className="h-2.5 w-2.5 text-brand-accent" /> : <TrendingDown className="h-2.5 w-2.5 text-brand-negative" />}
                        </div>
                      </div>
                      <div className="text-[13px] font-[700] tabular-nums text-brand-accent shrink-0">+{parseFloat(item.value).toFixed(1)}</div>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-text-dim)', padding: '48px 0', textAlign: 'center' }}>
              TRENDING SIGNALS LOADING...
            </div>
          )}
        </section>

        {/* ── Biggest Movers ── */}
<section className="mt-8 md:mt-12 rounded-[24px] border border-border-default bg-bg-card px-7 py-6">
          <div className="mb-7 flex items-end justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className={sectionHeadingClass}>Biggest Movers</h2>
                <ArrowRight className="h-5 w-5 text-text-metadata" />
              </div>
              <p className="mt-3 text-[14px] text-text-metadata">The artists creating the strongest directional movement across the artist pool.</p>
            </div>
            <Link to="/market" className={`inline-flex items-center gap-2 rounded-full border border-transparent px-2 py-1 text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata transition-[color,border-color,box-shadow] duration-300 hover:border-border-hover hover:text-text-heading ${isLight ? 'hover:shadow-[0_0_18px_rgba(0,0,0,0.06)]' : 'hover:shadow-[0_0_18px_rgba(0,229,255,0.08)]'}`}>
              View Market
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {movers.length > 0 ? (
            <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2 xl:grid-cols-3">
              {movers.map((artist) => {
                const artistOnRoster = rosterArtists.some(ra => ra.name.toLowerCase() === artist.name.toLowerCase());
                return (
                <Link key={artist.id} to={getArtistProfileUrl(artist.name)} className={`group overflow-hidden text-left ${artistOnRoster ? 'border-2 border-amber-500/40 bg-gradient-to-br from-amber-500/[0.12] via-amber-600/[0.06] to-transparent rounded-[22px]' : getSharedCardClass(isLight)}`}>
                  <div className="relative h-[136px] overflow-hidden">
                    <ArtistImage
                      artistName={artist.name}
                      fallbackImage={artist.image}
                      size="lg"
                      alt={artist.name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      style={{ objectPosition: artist.imagePosition || 'center 20%' }}
                    />
                    <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,20,20,0.02)_0%,rgba(20,20,20,0.18)_58%,rgba(20,20,20,0.88)_100%)]" />
                    {artistOnRoster && (
                      <div className="absolute top-2 right-2 z-10">
                        <div className="flex items-center gap-1 rounded-full bg-amber-500/25 border border-amber-500/50 px-2 py-0.5 backdrop-blur-sm">
                          <span className="text-[8px] font-[700] uppercase tracking-[0.08em] text-amber-300">In Roster</span>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="px-5 py-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-[16px] font-[700] text-text-heading">{artist.name}</div>
                        <div className="mt-1 text-[12px] uppercase tracking-[0.08em] text-text-metadata">{artist.genre}</div>
                      </div>
                      <div className={`text-[16px] font-[700] tabular-nums ${artist.momentum_score >= 0 ? 'text-brand-accent' : 'text-brand-negative'}`}>
                        {artist.momentum_score > 0 ? '+' : ''}{artist.momentum_score.toFixed(1)}
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-[12px] text-text-metadata">
                      {/* P3-2: the headline (top-right) already shows the Momentum number — the
                          pill must not duplicate it. No real server delta field exists here, so
                          show the direction glyph only, no number. */}
                      <span className="inline-flex items-center gap-1">
                        Momentum
                        {artist.momentum_score >= 0
                          ? <TrendingUp className="h-3.5 w-3.5 text-brand-accent" />
                          : <TrendingDown className="h-3.5 w-3.5 text-brand-negative" />}
                      </span>
                      <span>Ownership <span className="font-[700] tabular-nums" style={{ color: artist.ownership_percentage !== undefined ? getOwnershipColor(artist.ownership_percentage) : 'var(--color-text-dim)' }}>{artist.ownership_percentage !== undefined ? `${artist.ownership_percentage}%` : '—'}</span></span>
                    </div>
                  </div>
                </Link>
                );
              })}
            </div>
          ) : (
            <div style={{ fontSize: 10, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-text-dim)', padding: '48px 0', textAlign: 'center' }}>
              ARTIST SIGNALS LOADING...
            </div>
          )}
        </section>
        {/* ── Losing Ground — only rendered when data exists ── */}
        {losingGroundColumns.some(col => col.length > 0) && (
          <section className="mt-8 md:mt-12 rounded-[24px] border border-border-default bg-bg-card px-6 py-5">
            <div className="mb-4">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4" style={{ color: 'rgba(255,68,68,0.7)' }} />
                <h2 className={sectionHeadingClass}>Losing Ground</h2>
              </div>
              <p className="mt-1 text-[13px] text-text-metadata">Artists showing declining momentum signals.</p>
              <div className="mt-1 text-[10px] font-[600] text-brand-accent">Flagged by Jordan Ellis · A&R Intelligence</div>
            </div>
            <div className="grid gap-x-8 gap-y-0 xl:grid-cols-3">
              {losingGroundColumns.map((column, columnIndex) => (
                <div key={columnIndex} className="divide-y divide-border-subtle">
                  {column.map((item) => (
                    <Link key={item.id} to={getArtistProfileUrl(item.artistName)} className="flex items-center gap-3 py-3 group cursor-pointer">
                      <ArtistImage artistName={item.artistName} fallbackImage={item.artistImage} size="sm" alt={item.artistName} className="h-10 w-10 rounded-lg object-cover border border-border-default shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-[600] text-text-heading group-hover:text-brand-negative transition-colors">{item.artistName}</div>
                        <div className="text-[11px]" style={{ color: '#FF4444' }}>{item.message}</div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-text-dim">{item.genre}</span>
                          <span className="text-[10px] tabular-nums text-text-dim">{item.ownership}% owned</span>
                          <TrendingDown className="h-2.5 w-2.5" style={{ color: 'rgba(255,68,68,0.7)' }} />
                        </div>
                      </div>
                      <div className="text-[13px] font-[700] tabular-nums shrink-0" style={{ color: '#FF4444' }}>{item.timestamp}</div>
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </section>
        )}

        <HomeRivalrySection />
        {false && <section className="mt-10 md:mt-[72px] space-y-6">
          <div className="flex items-end justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className={sectionHeadingClass}>Rivalry Intelligence</h2>
                <ArrowRight className="h-5 w-5 text-text-metadata" />
              </div>
              <p className="mt-3 text-[14px] text-text-metadata">Head-to-head matchups that explain this week's momentum shifts in plain English.</p>
            </div>
            <Link to="/rivalries" className="text-[11px] font-[600] uppercase tracking-[0.08em] text-brand-accent hover:underline" style={{ fontFamily: "var(--font-sans)" }}>
              View All →
            </Link>
          </div>
          {rivalriesLoading ? (
            <div style={{ color: 'var(--color-text-dim)', fontSize: 11,
              textTransform: 'uppercase', letterSpacing: '0.1em', padding: '20px 0' }}>
              Loading rivalries...
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2 xl:grid-cols-3">
              {rivalryCards.map((rivalry) => (
                <RivalryCard key={rivalry.id} rivalry={rivalry} />
              ))}
            </div>
          )}
        </section>}

        {/* Footer rendered by AppShell */}

        {/* Artist clicks now navigate to /artists/:slug profile page */}

        {/* Pending signing indicators (shown below roster if any) */}
        {pendingChanges && pendingChanges.length > 0 && (
          <div className="mt-4 space-y-2">
            {pendingChanges.map((change) => (
              <PendingChangeIndicator
                key={change.id}
                change={change}
                type="signing"
                onCancel={handleCancelPendingChange}
              />
            ))}
          </div>
        )}
      </div>

      {/* Roster Change Panel */}
      <RosterChangePanel isOpen={rosterPanelOpen} onClose={() => setRosterPanelOpen(false)} />
    </div>
  );
};
