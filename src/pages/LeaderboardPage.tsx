import React, { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Minus, Award, Zap, ArrowUpRight, ArrowDownRight, Star, Loader2, Music } from 'lucide-react';
import { useLeaderboard, useMyAnalytics } from '../hooks';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { getCurrentWeekId } from '../lib/constants';
import InfoTooltip from '../components/ui/InfoTooltip';
import { StatValue } from '../components/ui/StatValue';
import { TourGuideButton } from '../components/TourGuideButton';
import { DIRECTORY_ARTISTS } from '../data/artistsDirectory';
import type { LeaderboardEntry } from '../lib/api';

// ── Helpers ────────────────────────────────────────────────────

function normalizeArtistName(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getDirectoryEntry(name: string) {
  const norm = normalizeArtistName(name);
  return DIRECTORY_ARTISTS.find(a =>
    [a.name, ...(a.aliases ?? [])].some(k => normalizeArtistName(k) === norm)
  ) ?? null;
}

// ── Types ──────────────────────────────────────────────────────

interface RosterArtistDetail {
  name: string;
  imageUrl: string | null;
  genre: string;
  momentum: number;
  sparklineData: number[];
}

interface HoverCardState {
  artist: RosterArtistDetail;
  x: number;
  y: number;
  above: boolean;
}

interface LeaderboardDisplayEntry {
  rank: number;
  labelName: string;
  handle: string;
  points: number;
  delta: number;
  movement: 'up' | 'down' | 'neutral';
  movementValue?: number;
  avatar: string;
  discoveryScore: number;
  tier: 'Diamond' | 'Platinum' | 'Gold' | 'Silver';
  trend: string;
}

// ── Empty State ────────────────────────────────────────────────

const LeaderboardEmpty: React.FC = () => (
  <div style={{
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', padding: '80px 24px', textAlign: 'center', gap: 16,
  }}>
    <div style={{ fontSize: 10, letterSpacing: '0.15em', textTransform: 'uppercase', color: '#444' }}>
      FOUNDING SEASON
    </div>
    <div style={{
      fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 28, fontWeight: 800,
      color: '#F2F0EB', lineHeight: 1.1, maxWidth: 340,
    }}>
      Season scoring begins at first roster lock.
    </div>
    <div style={{
      fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 14,
      color: '#888', maxWidth: 300, lineHeight: 1.6,
    }}>
      Sign your artists and lock your roster to start competing.
    </div>
    <div style={{ width: 32, height: 2, background: '#00E5FF', marginTop: 8 }} />
  </div>
);

// ── Tier Badge ─────────────────────────────────────────────────

const TierBadge: React.FC<{ tier: string }> = ({ tier }) => {
  const configs = {
    Diamond: { color: 'text-emerald-400', bg: 'bg-emerald-400/10', border: 'border-emerald-400/20', icon: Zap },
    Platinum: { color: 'text-brand-data', bg: 'bg-brand-data/10', border: 'border-brand-data/20', icon: Award },
    Gold: { color: 'text-amber-400', bg: 'bg-amber-400/10', border: 'border-amber-400/20', icon: Star },
    Silver: { color: 'text-text-metadata', bg: 'bg-white/5', border: 'border-white/10', icon: Award },
  };
  const config = configs[tier as keyof typeof configs] || configs.Silver;
  const Icon = config.icon;
  return (
    <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest border ${config.bg} ${config.color} ${config.border}`}>
      <Icon className="w-3 h-3" />
      {tier}
    </div>
  );
};

// ── Artist Mini Card (hover popover) ───────────────────────────

const ArtistMiniCard: React.FC<{
  state: HoverCardState;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}> = ({ state, onMouseEnter, onMouseLeave }) => {
  const { artist, x, y, above } = state;
  const CARD_W = 224;
  const CARD_H = 128;

  const safeLeft = Math.max(8, Math.min(
    x - CARD_W / 2,
    (typeof window !== 'undefined' ? window.innerWidth : 1400) - CARD_W - 8
  ));
  const top = above ? y - CARD_H - 12 : y + 10;

  const momentumColor = artist.momentum >= 0 ? '#00E5FF' : '#FF4444';

  // Inline SVG sparkline
  let polyPoints = '';
  const sd = artist.sparklineData;
  if (sd.length >= 2) {
    const W = 56, H = 22;
    const min = Math.min(...sd), max = Math.max(...sd);
    const range = max - min || 1;
    polyPoints = sd.map((v, i) => {
      const px = (i / (sd.length - 1)) * W;
      const py = H - ((v - min) / range) * (H - 2) - 1;
      return `${px.toFixed(1)},${py.toFixed(1)}`;
    }).join(' ');
  }

  const nubLeft = Math.min(Math.max(x - safeLeft - 4, 12), CARD_W - 20);

  return (
    <div
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      style={{
        position: 'fixed',
        top,
        left: safeLeft,
        zIndex: 9999,
        width: CARD_W,
        background: 'rgba(10,10,10,0.98)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: 12,
        padding: '13px 14px 12px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.8), 0 0 0 1px rgba(0,229,255,0.05)',
        backdropFilter: 'blur(20px)',
        pointerEvents: 'auto',
      }}
    >
      {/* Nub arrow */}
      <div style={{
        position: 'absolute',
        [above ? 'bottom' : 'top']: -4,
        left: nubLeft,
        width: 8,
        height: 8,
        background: 'rgba(10,10,10,0.98)',
        transform: 'rotate(45deg)',
        borderStyle: 'solid',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.1)',
        ...(above
          ? { borderTopColor: 'transparent', borderLeftColor: 'transparent' }
          : { borderBottomColor: 'transparent', borderRightColor: 'transparent' }
        ),
      }} />

      <div style={{ display: 'flex', gap: 11, alignItems: 'flex-start' }}>
        {/* Image */}
        <div style={{
          width: 44, height: 44, borderRadius: 8, overflow: 'hidden', flexShrink: 0,
          background: '#161616', border: '1px solid rgba(255,255,255,0.07)',
        }}>
          {artist.imageUrl ? (
            <img
              src={artist.imageUrl} alt={artist.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              referrerPolicy="no-referrer"
            />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Music size={15} style={{ color: '#282828' }} />
            </div>
          )}
        </div>

        {/* Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: '#F0EEE9', lineHeight: 1.2, marginBottom: 2 }}>
            {artist.name}
          </div>
          <div style={{ fontSize: 9, color: '#404040', textTransform: 'uppercase', letterSpacing: '0.12em' }}>
            {artist.genre}
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 10 }}>
            <div>
              <div style={{ fontSize: 8, color: '#333', textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 2 }}>
                Momentum
              </div>
              <div style={{
                fontSize: 20, fontWeight: 700, color: momentumColor,
                fontVariantNumeric: 'tabular-nums', lineHeight: 1,
              }}>
                {artist.momentum.toFixed(1)}
              </div>
            </div>

            {polyPoints && (
              <svg width={56} height={22} style={{ overflow: 'visible', marginBottom: 1 }}>
                <polyline
                  points={polyPoints}
                  fill="none"
                  stroke={momentumColor}
                  strokeWidth={1.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={0.55}
                />
              </svg>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ── Main Component ─────────────────────────────────────────────

export const LeaderboardPage: React.FC = () => {
  const { leaderboard: apiLeaderboard, loading: apiLoading } = useLeaderboard();
  const { rank: myRank, totalScore, seasonTotal, loading: scoreLoading, error: scoreError } = useMyAnalytics();
  const { profile, user } = useAuth();

  // Supabase direct fallback when API returns empty
  const [fallbackEntries, setFallbackEntries] = useState<LeaderboardEntry[]>([]);
  const [fallbackLoading, setFallbackLoading] = useState(false);

  useEffect(() => {
    if (apiLoading || apiLeaderboard.length > 0) return;
    (async () => {
      setFallbackLoading(true);
      try {
        const { data: cached } = await supabase
          .from('leaderboard_cache')
          .select('*')
          .order('rank', { ascending: true })
          .limit(20);

        if (!cached || cached.length === 0) { setFallbackLoading(false); return; }

        const userIds = cached.map((r: any) => r.user_id);
        const { data: users } = await supabase
          .from('users')
          .select('id, handle, display_name, avatar_url')
          .in('id', userIds);

        const userMap: Record<string, any> = {};
        for (const u of users || []) { userMap[u.id] = u; }

        setFallbackEntries(cached.map((row: any) => {
          const u = userMap[row.user_id] || {};
          return {
            rank: row.rank,
            userId: row.user_id,
            handle: u.handle || row.handle || 'Unknown',
            displayName: u.display_name || row.display_name || u.handle || 'Unknown',
            avatarUrl: u.avatar_url || row.avatar_url || null,
            totalPoints: row.total_points ?? 0,
            seasonTotal: row.season_total ?? 0,
            weekId: row.week_id,
          };
        }));
      } catch (err) {
        console.error('Fallback leaderboard error:', err);
      } finally {
        setFallbackLoading(false);
      }
    })();
  }, [apiLoading, apiLeaderboard.length]);

  const effectiveLeaderboard = apiLeaderboard.length > 0 ? apiLeaderboard : fallbackEntries;
  const loading = apiLoading || fallbackLoading;

  const userLabelName = profile?.display_name || profile?.handle || '';
  const userHandle = profile?.handle || '';

  const leaderboardData: LeaderboardDisplayEntry[] = effectiveLeaderboard.map((entry) => ({
    rank: entry.rank,
    labelName: entry.displayName || entry.handle,
    handle: entry.handle,
    points: Math.round(entry.totalPoints),
    delta: 0,
    movement: 'neutral' as const,
    avatar: entry.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${entry.handle}`,
    discoveryScore: 0,
    tier: (entry.seasonTotal > 1000 ? 'Diamond' : entry.seasonTotal > 500 ? 'Platinum' : entry.seasonTotal > 100 ? 'Gold' : 'Silver') as 'Diamond' | 'Platinum' | 'Gold' | 'Silver',
    trend: '+0%',
  }));

  // ── Roster detail map ──────────────────────────────────────
  const [rosterDetailMap, setRosterDetailMap] = useState<Record<string, RosterArtistDetail[]>>({});

  useEffect(() => {
    (async () => {
      const weekId = getCurrentWeekId();
      let { data: allRosters } = await supabase
        .from('rosters')
        .select('user_id, artist_slot_1, artist_slot_2, artist_slot_3, artist_slot_4, artist_slot_5')
        .eq('week_id', weekId);

      if (!allRosters || allRosters.length === 0) {
        const { data: latestRoster } = await supabase
          .from('rosters')
          .select('week_id')
          .order('week_id', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (latestRoster) {
          const fallback = await supabase
            .from('rosters')
            .select('user_id, artist_slot_1, artist_slot_2, artist_slot_3, artist_slot_4, artist_slot_5')
            .eq('week_id', latestRoster.week_id);
          allRosters = fallback.data;
        }
      }

      if (!allRosters || allRosters.length === 0) return;

      const artistIds = new Set<string>();
      for (const r of allRosters) {
        [r.artist_slot_1, r.artist_slot_2, r.artist_slot_3, r.artist_slot_4, r.artist_slot_5]
          .filter(Boolean)
          .forEach(id => artistIds.add(id as string));
      }

      let artistDataMap: Record<string, { name: string; imageUrl: string | null }> = {};
      if (artistIds.size > 0) {
        const { data: artists } = await supabase
          .from('artists')
          .select('id, name, image_sm')
          .in('id', Array.from(artistIds));
        if (artists) {
          artistDataMap = Object.fromEntries(
            artists.map((a: any) => [a.id, { name: a.name, imageUrl: a.image_sm || null }])
          );
        }
      }

      const detailMap: Record<string, RosterArtistDetail[]> = {};
      for (const r of allRosters) {
        const ids = [r.artist_slot_1, r.artist_slot_2, r.artist_slot_3, r.artist_slot_4, r.artist_slot_5]
          .filter(Boolean) as string[];
        detailMap[r.user_id] = ids.map(id => {
          const info = artistDataMap[id] || { name: 'Unknown', imageUrl: null };
          const dir = getDirectoryEntry(info.name);
          return {
            name: info.name,
            imageUrl: info.imageUrl,
            genre: dir?.genre ?? 'Hip-Hop',
            momentum: dir?.momentum ?? 0,
            sparklineData: dir?.sparklineData ?? [],
          };
        });
      }
      setRosterDetailMap(detailMap);
    })();
  }, []);

  // handle → userId from effective leaderboard
  const handleToUserId: Record<string, string> = {};
  for (const entry of effectiveLeaderboard) {
    handleToUserId[entry.handle] = entry.userId;
  }

  // ── Hover card state ───────────────────────────────────────
  const [hoverCard, setHoverCard] = useState<HoverCardState | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>();

  const handleChipEnter = (e: React.MouseEvent, artist: RosterArtistDetail) => {
    clearTimeout(hoverTimer.current);
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const above = rect.top > 160;
    setHoverCard({
      artist,
      x: rect.left + rect.width / 2,
      y: above ? rect.top : rect.bottom,
      above,
    });
  };

  const handleChipLeave = () => {
    hoverTimer.current = setTimeout(() => setHoverCard(null), 140);
  };

  // ── Derived helpers ────────────────────────────────────────
  const maxPoints = Math.max(...leaderboardData.map(l => l.points), 1);

  const getTopRosterArtist = (handle: string): RosterArtistDetail | null => {
    const userId = handleToUserId[handle];
    if (!userId) return null;
    const artists = rosterDetailMap[userId];
    if (!artists || artists.length === 0) return null;
    return [...artists].sort((a, b) => b.momentum - a.momentum)[0];
  };

  const topThree = leaderboardData.slice(0, 3);
  const hasTopThree = topThree.length >= 3;
  const hasData = leaderboardData.length > 0;

  // ── Podium card renderer ────────────────────────────────────
  const PodiumCard: React.FC<{
    entry: LeaderboardDisplayEntry;
    size: 'lg' | 'sm';
    accentColor: string;
    accentBorder: string;
    accentBg: string;
    shadow?: string;
    rank: number;
  }> = ({ entry, size, accentColor, accentBorder, accentBg, shadow, rank }) => {
    const topArtist = getTopRosterArtist(entry.handle);
    const isLg = size === 'lg';

    return (
      <div
        className={`${accentBg} ${accentBorder} rounded-2xl flex flex-col items-center text-center relative overflow-hidden ${isLg ? 'h-80 p-8' : 'h-64 p-6'} justify-center group transition-all duration-300 border`}
        style={shadow ? { boxShadow: shadow } : undefined}
      >
        {/* Top accent bar */}
        <div className="absolute top-0 left-0 w-full" style={{ height: isLg ? 6 : 4, background: accentColor }} />

        {/* Artist background image */}
        {topArtist?.imageUrl && (
          <>
            <div
              className="absolute inset-0 opacity-[0.06] transition-opacity duration-500 group-hover:opacity-[0.13]"
              style={{
                backgroundImage: `url(${topArtist.imageUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center top',
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-bg-card via-transparent to-transparent" />
          </>
        )}

        {/* Avatar + rank badge */}
        <div className="relative mb-4" style={{ marginBottom: isLg ? 24 : 16 }}>
          <img
            src={entry.avatar}
            alt=""
            className={`rounded-full object-cover border-4 border-bg-elevated grayscale group-hover:grayscale-0 transition-all duration-500 ${isLg ? 'w-28 h-28' : 'w-20 h-20'}`}
            referrerPolicy="no-referrer"
          />
          <div
            className={`absolute -bottom-2 -right-2 rounded-full flex items-center justify-center font-bold border-4 border-bg-card ${isLg ? 'w-10 h-10 text-lg' : 'w-8 h-8 text-sm'}`}
            style={{ background: accentColor, color: rank === 1 ? '#000' : '#000' }}
          >
            {rank}
          </div>
          {rank === 1 && (
            <Trophy className="absolute -top-4 -right-4 w-10 h-10 text-amber-400 drop-shadow-[0_0_15px_rgba(251,191,36,0.6)]" />
          )}
        </div>

        <Link
          to={`/profile/${entry.handle}`}
          className={`relative font-sans font-bold text-text-primary hover:text-brand-ui transition-colors mb-2 ${isLg ? 'text-2xl font-[800]' : 'text-lg'}`}
        >
          {entry.labelName}
        </Link>

        <div className="relative"><TierBadge tier={entry.tier} /></div>

        <div className={`relative font-bold text-text-primary tabular-nums mt-4 ${isLg ? 'text-3xl' : 'text-2xl'}`}>
          {entry.points.toLocaleString()}
        </div>

        {/* Top pick */}
        {topArtist && (
          <div className="relative mt-3 text-center">
            <div className="text-[8px] text-text-metadata uppercase tracking-[0.15em] mb-0.5">Top Pick</div>
            <div className={`font-semibold text-text-secondary ${isLg ? 'text-[12px]' : 'text-[11px]'}`}>
              {topArtist.name}
            </div>
            <div
              className={`font-bold tabular-nums ${isLg ? 'text-[11px]' : 'text-[10px]'}`}
              style={{ color: topArtist.momentum >= 0 ? '#00E5FF' : '#FF4444' }}
            >
              {topArtist.momentum.toFixed(1)} momentum
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="px-4 md:px-8 p-4 sm:p-8 pb-24 md:pb-12 space-y-6 sm:space-y-10 bg-bg-base/40 min-h-full">
      {/* ── Header ──────────────────────────────────────────── */}
      <header className="flex flex-col gap-4 sm:gap-6">
        <div className="flex items-center gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-[24px] md:text-[32px] font-[800] text-text-primary tracking-tight mb-1 font-sans">
                Leaderboard
              </h1>
              <TourGuideButton />
            </div>
            <p className="text-[10px] sm:text-[11px] text-text-metadata uppercase tracking-[2px]">
              Global ranking of label performance
            </p>
          </div>
          {loading && <Loader2 className="w-5 h-5 animate-spin text-brand-ui" />}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2 sm:gap-4 overflow-x-auto scrollbar-hide">
            <div className="flex bg-bg-card p-1 rounded-lg border border-white/5 shrink-0">
              {['GLOBAL', 'FRIENDS'].map((tab, i) => (
                <button
                  key={tab}
                  className={`px-3 sm:px-6 py-1.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest rounded-md transition-all active:scale-[0.97] ${
                    i === 0 ? 'bg-text-primary text-black' : 'text-text-metadata hover:text-text-secondary'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
            <div className="flex bg-bg-card p-1 rounded-lg border border-white/5 shrink-0">
              {['THIS CYCLE', 'ALL TIME'].map((tab, i) => (
                <button
                  key={tab}
                  className={`px-3 sm:px-6 py-1.5 text-[9px] sm:text-[10px] font-bold uppercase tracking-widest rounded-md transition-all active:scale-[0.97] ${
                    i === 0 ? 'bg-bg-elevated text-text-primary' : 'text-text-metadata hover:text-text-secondary'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-bg-card border border-white/5 rounded-xl px-4 sm:px-6 py-3 flex items-center gap-4 sm:gap-8 shadow-lg">
            <div className="flex flex-col">
              <span className="text-[9px] text-text-metadata uppercase tracking-wider">Your Rank</span>
              <span className="text-[15px] font-bold tabular-nums text-text-primary">
                <StatValue loading={scoreLoading} error={scoreError} value={myRank} format={(v) => `#${v}`} skeletonWidth="2.5rem" />
              </span>
              {!loading && !myRank && user && (
                <span style={{ fontSize: 10, color: '#444', marginTop: 2 }}>
                  Sign artists to enter
                </span>
              )}
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] text-text-metadata uppercase tracking-wider">Cycle Score</span>
              <span className="text-[15px] font-bold tabular-nums text-brand-data">
                <StatValue loading={scoreLoading} error={scoreError} value={totalScore} format={(v) => v.toLocaleString()} skeletonWidth="3rem" />
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] text-text-metadata uppercase tracking-wider">Season Total</span>
              <span className="text-[15px] font-bold tabular-nums text-text-metadata">
                <StatValue loading={scoreLoading} error={scoreError} value={seasonTotal} format={(v) => v.toLocaleString()} skeletonWidth="3rem" />
              </span>
            </div>
          </div>
        </div>
      </header>

      {!hasData && !loading ? (
        <LeaderboardEmpty />
      ) : hasData ? (
        <>
          {/* ── Top 3 Podium ────────────────────────────────── */}
          {hasTopThree && (
            <div className="hidden sm:grid grid-cols-3 gap-4 lg:gap-6 items-end">
              <PodiumCard
                entry={topThree[1]}
                rank={2}
                size="sm"
                accentColor="#27A6FF"
                accentBorder="border-[#27A6FF]/20"
                accentBg="bg-bg-card hover:border-[#27A6FF]/40"
              />
              <PodiumCard
                entry={topThree[0]}
                rank={1}
                size="lg"
                accentColor="#00E5FF"
                accentBorder="border-brand-ui/20"
                accentBg="bg-brand-ui/5 hover:border-brand-ui/40"
                shadow="0 0 50px rgba(30,211,198,0.12)"
              />
              <PodiumCard
                entry={topThree[2]}
                rank={3}
                size="sm"
                accentColor="#B45309"
                accentBorder="border-amber-700/20"
                accentBg="bg-bg-card hover:border-amber-700/40"
              />
            </div>
          )}

          {/* ── Main Ranking Table ───────────────────────────── */}
          <div className="bg-bg-card border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.02]">
                  <th className="px-4 md:px-8 py-4 text-[10px] text-text-metadata uppercase tracking-widest">Rank</th>
                  <th className="px-4 md:px-8 py-4 text-[10px] text-text-metadata uppercase tracking-widest">Label</th>
                  <th className="hidden lg:table-cell px-8 py-4 text-[10px] text-text-metadata uppercase tracking-widest">
                    Current Roster
                  </th>
                  <th className="px-4 md:px-8 py-4 text-[10px] text-text-metadata uppercase tracking-widest text-right">
                    Points{' '}
                    <InfoTooltip content="Points earned this cycle only, before roster lock." />
                  </th>
                  <th className="hidden md:table-cell px-8 py-4 text-[10px] text-text-metadata uppercase tracking-widest text-right">
                    Delta{' '}
                    <InfoTooltip content="Change in rank position from last cycle." />
                  </th>
                  <th className="hidden md:table-cell px-8 py-4 text-[10px] text-text-metadata uppercase tracking-widest text-center">
                    Tier{' '}
                    <InfoTooltip content="Competitor tier earned through performance. Founding = Season 1 participant." />
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {leaderboardData.map((label) => {
                  const isCurrentUser = label.handle === userHandle || label.labelName === userLabelName;
                  const userId = handleToUserId[label.handle];
                  const artists = userId ? rosterDetailMap[userId] : undefined;
                  const heatPct = Math.round((label.points / maxPoints) * 100);

                  return (
                    <tr
                      key={label.handle}
                      className={`group transition-colors duration-150 ${
                        isCurrentUser ? 'hover:bg-brand-ui/[0.07]' : 'hover:bg-white/[0.025]'
                      }`}
                      style={{
                        borderLeft: isCurrentUser ? '2px solid #00E5FF' : '2px solid transparent',
                        backgroundImage: `linear-gradient(to right, ${
                          isCurrentUser
                            ? `rgba(0,229,255,0.06) ${heatPct}%, rgba(0,229,255,0.02) ${heatPct}%`
                            : `rgba(0,229,255,0.028) ${heatPct}%, transparent ${heatPct}%`
                        })`,
                      }}
                    >
                      {/* Rank */}
                      <td className="px-4 md:px-8 py-3 md:py-4">
                        <div className="flex flex-col">
                          <span
                            className={`text-[17px] font-bold tabular-nums ${
                              label.rank <= 3 ? 'text-brand-ui' : 'text-text-secondary'
                            }`}
                          >
                            {label.rank.toString().padStart(2, '0')}
                          </span>
                          {label.movementValue && label.movementValue > 0 && (
                            <span
                              className={`text-[9px] font-bold flex items-center gap-0.5 ${
                                label.movement === 'up' ? 'text-emerald-400' : 'text-rose-400'
                              }`}
                            >
                              {label.movement === 'up' ? '↑' : '↓'} {label.movementValue}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Label */}
                      <td className="px-4 md:px-8 py-3 md:py-4">
                        <div className="flex items-center gap-3 md:gap-4">
                          <img
                            src={label.avatar}
                            alt=""
                            className="w-9 h-9 md:w-10 md:h-10 rounded-lg object-cover border border-white/10 grayscale group-hover:grayscale-0 transition-all duration-300 shrink-0"
                            referrerPolicy="no-referrer"
                          />
                          <div className="flex flex-col min-w-0">
                            <Link
                              to={`/profile/${label.handle}`}
                              className="text-[13px] md:text-[14px] font-bold text-text-primary group-hover:text-brand-ui transition-colors font-sans"
                            >
                              {label.labelName}
                            </Link>
                            {isCurrentUser && (
                              <span className="text-[8px] text-brand-ui uppercase font-bold tracking-widest">
                                Your Label
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Current Roster — hoverable chips */}
                      <td className="hidden lg:table-cell px-8 py-3 md:py-4">
                        {!artists || artists.length === 0 ? (
                          <span className="text-[11px] text-[#282828]">No picks</span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {artists.map((artist, i) => (
                              <span
                                key={i}
                                onMouseEnter={(e) => handleChipEnter(e, artist)}
                                onMouseLeave={handleChipLeave}
                                className="text-[10px] font-semibold text-[#5A5A5A] bg-[#111] border border-transparent px-2 py-0.5 rounded cursor-default select-none transition-all duration-150 hover:text-[#D8D6D1] hover:border-white/10 hover:bg-[#1C1C1C]"
                              >
                                {artist.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      {/* Points */}
                      <td className="px-4 md:px-8 py-3 md:py-4 text-right">
                        <span className="text-[15px] font-bold tabular-nums text-text-primary">
                          {label.points.toLocaleString()}
                        </span>
                      </td>

                      {/* Delta */}
                      <td className="hidden md:table-cell px-8 py-4 text-right">
                        {label.delta === 0 ? (
                          <Minus className="w-3.5 h-3.5 text-[#282828] inline-block" />
                        ) : label.delta > 0 ? (
                          <span className="inline-flex items-center justify-end gap-1 text-emerald-400">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            <span className="text-[11px] font-bold tabular-nums">{label.delta}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-end gap-1 text-rose-400">
                            <ArrowDownRight className="w-3.5 h-3.5" />
                            <span className="text-[11px] font-bold tabular-nums">{Math.abs(label.delta)}</span>
                          </span>
                        )}
                      </td>

                      {/* Tier */}
                      <td className="hidden md:table-cell px-8 py-4">
                        <div className="flex justify-center">
                          <TierBadge tier={label.tier} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {/* ── Artist Hover Card ─────────────────────────────── */}
      {hoverCard && (
        <ArtistMiniCard
          state={hoverCard}
          onMouseEnter={() => clearTimeout(hoverTimer.current)}
          onMouseLeave={() => setHoverCard(null)}
        />
      )}
    </div>
  );
};
