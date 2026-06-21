import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Loader2, Calendar, Shield, Trophy, TrendingUp, Zap, Music, ArrowLeft, Eye } from 'lucide-react';
import { Header } from '../components/Header';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { DIRECTORY_ARTISTS } from '../data/artistsDirectory';
import type { User, Roster, Score } from '../types/database';
import { formatCycleLabel } from '../utils/cycleFormat';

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

const formatDate = (iso: string): string => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
};

const diceBearAvatar = (seed: string) =>
  `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(seed)}&backgroundColor=111111&textColor=00E5FF`;

// ── Types ──────────────────────────────────────────────────────

interface RosterArtistWithMomentum {
  name: string;
  imageUrl: string | null;
  genre: string | null;
  momentum: number | null;
  sparklineData: number[];
}

interface SignaturePick {
  artistName: string;
  artistImage: string | null;
  weekId: string;
  compositeScore: number;
}

interface PeakWeek {
  weekId: string;
  totalPoints: number;
  rank: number | null;
  artists: Array<{ name: string; image_sm: string | null }>;
}

interface WeekRecord {
  weekId: string;
  isLocked: boolean;
  totalPoints: number | null;
  rank: number | null;
  artists: Array<{ name: string; image_sm: string | null }>;
}

interface ProfileData {
  user: Pick<User, 'handle' | 'display_name' | 'avatar_url' | 'tier' | 'created_at'>;
  stats: {
    weeksPlayed: number;
    totalPoints: number;
    bestRank: number | null;
    avgPointsPerWeek: number;
    avgRank: number | null;
  };
  signaturePick: SignaturePick | null;
  peakWeek: PeakWeek | null;
  weeks: WeekRecord[];
}

// ── Inline sparkline SVG ───────────────────────────────────────

const InlineSparkline: React.FC<{ data: number[]; color: string }> = ({ data, color }) => {
  if (data.length < 2) return null;
  const W = 48, H = 18;
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((v, i) => {
    const px = (i / (data.length - 1)) * W;
    const py = H - ((v - min) / range) * (H - 2) - 1;
    return `${px.toFixed(1)},${py.toFixed(1)}`;
  }).join(' ');
  return (
    <svg width={W} height={H} style={{ overflow: 'visible', flexShrink: 0 }}>
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.6}
      />
    </svg>
  );
};

// ── Component ──────────────────────────────────────────────────

export const ProfilePage: React.FC = () => {
  const { handle } = useParams<{ handle: string }>();
  const { profile: authProfile } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!handle) return;

    const fetchProfile = async () => {
      setLoading(true);
      setNotFound(false);

      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('id, handle, display_name, avatar_url, tier, created_at')
        .eq('handle', handle)
        .single();

      if (userError || !userData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const userId = userData.id;

      const { data: rosterData } = await supabase
        .from('rosters')
        .select('week_id, is_locked, locked_at, artist_slot_1, artist_slot_2, artist_slot_3, artist_slot_4, artist_slot_5')
        .eq('user_id', userId)
        .order('week_id', { ascending: false })
        .limit(50);

      const allArtistIds = new Set<string>();
      if (rosterData) {
        for (const r of rosterData) {
          const roster = r as Roster;
          [roster.artist_slot_1, roster.artist_slot_2, roster.artist_slot_3, roster.artist_slot_4, roster.artist_slot_5]
            .filter(Boolean)
            .forEach(id => allArtistIds.add(id!));
        }
      }

      let artistMap: Record<string, { name: string; image_sm: string | null }> = {};
      if (allArtistIds.size > 0) {
        const { data: artists } = await supabase
          .from('artists')
          .select('id, name, image_sm')
          .in('id', Array.from(allArtistIds));

        if (artists) {
          artistMap = Object.fromEntries(artists.map((a: any) => [a.id, { name: a.name, image_sm: a.image_sm }]));
        }
      }

      const { data: leaderboardData } = await supabase
        .from('leaderboard_cache')
        .select('week_id, total_points, rank, delta, discovery_score')
        .eq('user_id', userId)
        .order('week_id', { ascending: false });

      const lbMap: Record<string, { total_points: number | null; rank: number | null }> = {};
      if (leaderboardData) {
        for (const entry of leaderboardData) {
          lbMap[entry.week_id] = { total_points: entry.total_points, rank: entry.rank };
        }
      }

      const lbEntries = leaderboardData || [];
      const weeksWithPoints = lbEntries.filter(e => e.total_points != null && e.total_points > 0);
      const totalPoints = lbEntries.reduce((sum, e) => sum + (e.total_points || 0), 0);
      const ranksArray = lbEntries.map(e => e.rank).filter((r): r is number => r != null && r > 0);
      const bestRank = ranksArray.length > 0 ? Math.min(...ranksArray) : null;
      const avgRank = ranksArray.length > 0 ? Math.round(ranksArray.reduce((a, b) => a + b, 0) / ranksArray.length) : null;
      const weeksPlayed = weeksWithPoints.length || (rosterData ? rosterData.filter(r => (r as Roster).is_locked).length : 0);
      const avgPointsPerWeek = weeksPlayed > 0 ? Math.round(totalPoints / weeksPlayed) : 0;

      let signaturePick: SignaturePick | null = null;
      if (rosterData && allArtistIds.size > 0) {
        const weekArtistPairs: Array<{ weekId: string; artistId: string }> = [];
        for (const r of rosterData) {
          const roster = r as Roster;
          const ids = [roster.artist_slot_1, roster.artist_slot_2, roster.artist_slot_3, roster.artist_slot_4, roster.artist_slot_5].filter(Boolean) as string[];
          for (const artistId of ids) {
            weekArtistPairs.push({ weekId: roster.week_id, artistId });
          }
        }

        const { data: scoresData } = await supabase
          .from('scores')
          .select('artist_id, week_id, composite')
          .in('artist_id', Array.from(allArtistIds))
          .not('composite', 'is', null)
          .order('composite', { ascending: false })
          .limit(200);

        if (scoresData && scoresData.length > 0) {
          const weekArtistSet = new Set(weekArtistPairs.map(p => `${p.weekId}:${p.artistId}`));
          for (const score of scoresData) {
            const key = `${score.week_id}:${score.artist_id}`;
            if (weekArtistSet.has(key) && score.composite != null) {
              const artistInfo = artistMap[score.artist_id];
              signaturePick = {
                artistName: artistInfo?.name || 'Unknown',
                artistImage: artistInfo?.image_sm || null,
                weekId: score.week_id,
                compositeScore: Math.round(score.composite * 10) / 10,
              };
              break;
            }
          }
        }
      }

      let peakWeek: PeakWeek | null = null;
      if (lbEntries.length > 0) {
        const best = lbEntries.reduce((prev, curr) =>
          (curr.total_points || 0) > (prev.total_points || 0) ? curr : prev
        );
        if (best.total_points && best.total_points > 0) {
          const peakRoster = rosterData?.find(r => (r as Roster).week_id === best.week_id) as Roster | undefined;
          const peakArtists = peakRoster
            ? [peakRoster.artist_slot_1, peakRoster.artist_slot_2, peakRoster.artist_slot_3, peakRoster.artist_slot_4, peakRoster.artist_slot_5]
                .filter(Boolean)
                .map(id => artistMap[id!] || { name: 'Unknown', image_sm: null })
            : [];
          peakWeek = {
            weekId: best.week_id,
            totalPoints: Math.round(best.total_points),
            rank: best.rank,
            artists: peakArtists,
          };
        }
      }

      const weeks: WeekRecord[] = (rosterData || []).map(r => {
        const roster = r as Roster;
        const ids = [roster.artist_slot_1, roster.artist_slot_2, roster.artist_slot_3, roster.artist_slot_4, roster.artist_slot_5].filter(Boolean) as string[];
        const lb = lbMap[roster.week_id];
        return {
          weekId: roster.week_id,
          isLocked: roster.is_locked,
          totalPoints: lb?.total_points ?? null,
          rank: lb?.rank ?? null,
          artists: ids.map(id => artistMap[id] || { name: 'Unknown', image_sm: null }),
        };
      });

      setProfile({
        user: userData as ProfileData['user'],
        stats: { weeksPlayed, totalPoints: Math.round(totalPoints), bestRank, avgPointsPerWeek, avgRank },
        signaturePick,
        peakWeek,
        weeks,
      });
      setLoading(false);
    };

    fetchProfile();
  }, [handle]);

  // ── Loading ────────────────────────────────────────────────

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: '#0A0A0A' }}>
        <Header />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 56px)' }}>
          <Loader2 style={{ width: 32, height: 32, color: '#00E5FF' }} className="animate-spin" />
        </div>
      </div>
    );
  }

  // ── Not Found ──────────────────────────────────────────────

  if (notFound || !profile) {
    return (
      <div style={{ minHeight: '100vh', background: '#0A0A0A' }}>
        <Header />
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', height: 'calc(100vh - 56px)', gap: 16,
        }}>
          <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: '#444' }}>
            NOT FOUND
          </div>
          <div style={{ fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 24, fontWeight: 700, color: '#F2F0EB' }}>
            No label found for @{handle}
          </div>
          <Link to="/home" style={{ color: '#00E5FF', fontSize: 13, textDecoration: 'none' }}>
            Return to home
          </Link>
        </div>
      </div>
    );
  }

  // ── Derived values ─────────────────────────────────────────

  const { user, stats, signaturePick, peakWeek, weeks } = profile;
  const isOwnProfile = authProfile?.handle === handle;
  const accentColor = isOwnProfile ? '#00E5FF' : '#FF9F4A';
  const accentBg = isOwnProfile ? 'rgba(0,229,255,0.05)' : 'rgba(255,159,74,0.05)';
  const accentBorder = isOwnProfile ? 'rgba(0,229,255,0.12)' : 'rgba(255,159,74,0.12)';
  const tierColor: Record<string, string> = { founding: '#00E5FF', pro: '#FFA800', free: '#888888' };
  const labelColor = tierColor[user.tier] || '#888';
  const avatarSrc = user.avatar_url || diceBearAvatar(user.handle);

  // Current roster — most recent week that has artists
  const currentRosterRow = weeks.find(w => w.artists.length > 0);
  const currentRosterArtists: RosterArtistWithMomentum[] = (currentRosterRow?.artists ?? []).map(a => {
    const dir = getDirectoryEntry(a.name);
    return {
      name: a.name,
      imageUrl: a.image_sm,
      genre: dir?.genre ?? null,
      momentum: dir?.momentum ?? null,
      sparklineData: dir?.sparklineData ?? [],
    };
  });

  const maxMomentum = Math.max(...currentRosterArtists.map(a => Math.abs(a.momentum ?? 0)), 1);

  // Shared card style
  const cardStyle: React.CSSProperties = {
    background: '#0D0D0D',
    border: '1px solid #1A1A1A',
    borderRadius: 12,
    padding: 20,
  };

  const overline: React.CSSProperties = {
    fontSize: 10,
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    color: '#555',
    marginBottom: 12,
  };

  const bigNum: React.CSSProperties = {
    fontSize: 28,
    fontWeight: 700,
    color: '#F2F0EB',
    fontVariantNumeric: 'tabular-nums',
  };

  // ── Render ─────────────────────────────────────────────────

  return (
    <div style={{ minHeight: '100vh', background: '#0A0A0A', color: '#F2F0EB' }}>
      <Header />

      <div className="mx-auto max-w-[800px] px-4 pt-8 pb-[120px] md:px-6 md:pt-12">
        {/* Back link */}
        <Link
          to="/leaderboard"
          className="inline-flex items-center gap-2 mb-8 hover:text-[#F2F0EB] transition-colors"
          style={{ fontSize: 11, letterSpacing: '0.1em', textTransform: 'uppercase', textDecoration: 'none', color: '#555' }}
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Leaderboard
        </Link>

        {/* ─── Scouting Report Banner (rival labels only) ───── */}
        {!isOwnProfile && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '9px 16px',
              borderRadius: 8,
              background: 'rgba(255,159,74,0.05)',
              border: '1px solid rgba(255,159,74,0.15)',
              marginBottom: 24,
            }}
          >
            <Eye style={{ width: 13, height: 13, color: '#FF9F4A', flexShrink: 0 }} />
            <span style={{
              fontSize: 9, fontWeight: 700, textTransform: 'uppercase',
              letterSpacing: '0.2em', color: '#FF9F4A',
            }}>
              Scouting Report
            </span>
            <span style={{ fontSize: 11, color: '#444', marginLeft: 2 }}>
              {user.display_name || `@${user.handle}`}
            </span>
          </div>
        )}

        {/* ─── Header ─────────────────────────────────────── */}
        <div className="flex items-start gap-5 mb-8">
          <div
            className="shrink-0 rounded-full overflow-hidden"
            style={{ width: 72, height: 72, border: `2px solid ${accentColor}33`, background: '#111' }}
          >
            <img
              src={avatarSrc}
              alt={user.handle}
              className="w-full h-full object-cover"
              onError={(e) => { (e.target as HTMLImageElement).src = diceBearAvatar(user.handle); }}
            />
          </div>

          <div className="flex-1 min-w-0">
            <h1 style={{
              fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 30, fontWeight: 800,
              color: '#F2F0EB', margin: 0, lineHeight: 1.1,
            }}>
              {user.display_name || `@${user.handle}`}
            </h1>
            {user.display_name && (
              <div style={{ fontSize: 13, color: '#555', marginTop: 4 }}>
                @{user.handle}
              </div>
            )}

            <div className="flex items-center gap-3 mt-3 flex-wrap">
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '3px 9px', borderRadius: 4,
                border: `1px solid ${labelColor}33`, background: `${labelColor}0F`,
              }}>
                <Shield style={{ width: 11, height: 11, color: labelColor }} />
                <span style={{
                  fontSize: 9, letterSpacing: '0.14em',
                  textTransform: 'uppercase', color: labelColor, fontWeight: 700,
                }}>
                  {user.tier}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Calendar style={{ width: 11, height: 11, color: '#3A3A3A' }} />
                <span style={{ fontSize: 10, color: '#555' }}>
                  Since {formatDate(user.created_at)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Accent divider */}
        <div style={{ width: 32, height: 2, background: accentColor, marginBottom: 32 }} />

        {/* ─── Current Roster ──────────────────────────────── */}
        {currentRosterArtists.length > 0 && (
          <div style={{ marginBottom: 32 }}>
            <div style={{ ...overline, marginBottom: 16 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    display: 'inline-block', width: 6, height: 6,
                    borderRadius: '50%', background: accentColor,
                    boxShadow: `0 0 8px ${accentColor}`,
                  }}
                />
                {isOwnProfile ? 'Your Roster' : 'Current Roster'}
              </span>
            </div>

            <div
              style={{
                background: '#0D0D0D',
                border: `1px solid ${accentBorder}`,
                borderRadius: 14,
                overflow: 'hidden',
              }}
            >
              {/* Roster header bar */}
              <div
                style={{
                  padding: '10px 18px',
                  background: accentBg,
                  borderBottom: `1px solid ${accentBorder}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{
                  fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
                  letterSpacing: '0.12em', color: accentColor,
                }}>
                  {currentRosterArtists.length}/5 artists signed
                </span>
                {currentRosterRow && (
                  <span style={{ fontSize: 10, color: '#444' }}>
                    {formatCycleLabel(currentRosterRow.weekId)}
                  </span>
                )}
              </div>

              {/* Artist rows */}
              <div>
                {currentRosterArtists.map((artist, i) => {
                  const mom = artist.momentum;
                  const momentumColor = mom === null
                    ? '#3A3A3A'
                    : mom >= 0 ? accentColor : '#FF4444';
                  const barPct = mom !== null ? Math.min(Math.abs(mom) / maxMomentum * 100, 100) : 0;

                  return (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 14,
                        padding: '12px 18px',
                        borderBottom: i < currentRosterArtists.length - 1
                          ? '1px solid rgba(255,255,255,0.03)'
                          : 'none',
                        transition: 'background-color 150ms ease',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                    >
                      {/* Slot number */}
                      <div style={{
                        width: 18, textAlign: 'right', flexShrink: 0,
                        fontSize: 11, fontWeight: 700, color: '#2A2A2A',
                        fontVariantNumeric: 'tabular-nums',
                      }}>
                        {i + 1}
                      </div>

                      {/* Artist image */}
                      <div style={{
                        width: 38, height: 38, borderRadius: 7, overflow: 'hidden',
                        flexShrink: 0, background: '#161616',
                        border: '1px solid rgba(255,255,255,0.06)',
                      }}>
                        {artist.imageUrl ? (
                          <img
                            src={artist.imageUrl}
                            alt={artist.name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div style={{
                            width: '100%', height: '100%',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            <Music size={14} style={{ color: '#2A2A2A' }} />
                          </div>
                        )}
                      </div>

                      {/* Name + bar */}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{
                          display: 'flex', alignItems: 'center',
                          justifyContent: 'space-between', marginBottom: 6,
                        }}>
                          <span style={{ fontSize: 13, fontWeight: 600, color: '#E8E6E1' }}>
                            {artist.name}
                          </span>
                          <span style={{
                            fontSize: 14, fontWeight: 700,
                            color: momentumColor, fontVariantNumeric: 'tabular-nums',
                            marginLeft: 12, flexShrink: 0,
                          }}>
                            {mom !== null
                              ? `${mom >= 0 ? '+' : ''}${mom.toFixed(1)}`
                              : '—'
                            }
                          </span>
                        </div>
                        {/* Momentum bar */}
                        <div style={{ height: 2, background: 'rgba(255,255,255,0.04)', borderRadius: 1 }}>
                          <div style={{
                            height: '100%',
                            width: `${barPct}%`,
                            background: momentumColor,
                            borderRadius: 1,
                            opacity: 0.5,
                            transition: 'width 600ms cubic-bezier(0.23, 1, 0.32, 1)',
                          }} />
                        </div>
                      </div>

                      {/* Sparkline */}
                      {artist.sparklineData.length >= 2 && (
                        <InlineSparkline data={artist.sparklineData} color={momentumColor} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ─── Stats Grid ─────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-3 mb-8 sm:grid-cols-3 md:grid-cols-5">
          {[
            { label: 'Cycles Played', value: stats.weeksPlayed || '—', color: '#F2F0EB' },
            { label: 'Total Points', value: stats.totalPoints || '—', color: accentColor },
            { label: 'Best Rank', value: stats.bestRank ? `#${stats.bestRank}` : '—', color: '#F2F0EB', icon: stats.bestRank ? <Trophy style={{ width: 14, height: 14, color: '#FFA800', marginRight: 4 }} /> : null },
            { label: 'Avg Pts/Cycle', value: stats.avgPointsPerWeek || '—', color: stats.avgPointsPerWeek > 0 ? '#00C48C' : '#F2F0EB' },
            { label: 'Avg Rank', value: stats.avgRank ? `#${stats.avgRank}` : '—', color: '#F2F0EB' },
          ].map(({ label, value, color, icon }) => (
            <div key={label} style={cardStyle}>
              <div style={overline}>{label}</div>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                {icon}
                <span style={{ ...bigNum, color }}>{String(value)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* ─── Signature Pick + Peak Week ─────────────────── */}
        <div className="grid grid-cols-1 gap-4 mb-8 md:grid-cols-2">
          {/* Signature Pick */}
          <div style={{ ...cardStyle, position: 'relative', overflow: 'hidden' }}>
            <div style={overline}>
              <span className="flex items-center gap-1.5">
                <Zap style={{ width: 11, height: 11, color: '#FFA800' }} />
                Signature Pick
              </span>
            </div>
            <div style={{ fontSize: 11, color: '#444', marginBottom: 16 }}>
              Highest-scoring artist ever drafted
            </div>
            {signaturePick ? (
              <div className="flex items-center gap-4">
                <div className="shrink-0 rounded-lg overflow-hidden"
                  style={{ width: 48, height: 48, background: '#161616', border: '1px solid #222' }}>
                  {signaturePick.artistImage ? (
                    <img src={signaturePick.artistImage} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Music style={{ width: 18, height: 18, color: '#2A2A2A' }} />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div style={{ fontSize: 17, fontWeight: 700, color: '#F2F0EB' }}>
                    {signaturePick.artistName}
                  </div>
                  <div style={{ fontSize: 10, color: '#555', marginTop: 2 }}>
                    {formatCycleLabel(signaturePick.weekId)}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div style={{ fontSize: 22, fontWeight: 700, color: accentColor, fontVariantNumeric: 'tabular-nums' }}>
                    +{signaturePick.compositeScore}
                  </div>
                  <div style={{ fontSize: 9, color: '#444', letterSpacing: '0.08em' }}>PTS</div>
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 11, color: '#2A2A2A', padding: '8px 0' }}>No scored picks yet</div>
            )}
          </div>

          {/* Peak Cycle */}
          <div style={{ ...cardStyle, position: 'relative', overflow: 'hidden' }}>
            <div style={overline}>
              <span className="flex items-center gap-1.5">
                <TrendingUp style={{ width: 11, height: 11, color: accentColor }} />
                Peak Cycle
              </span>
            </div>
            <div style={{ fontSize: 11, color: '#444', marginBottom: 16 }}>
              Best single-cycle performance
            </div>
            {peakWeek ? (
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span style={{ fontSize: 13, fontWeight: 700, color: '#F2F0EB' }}>
                    {formatCycleLabel(peakWeek.weekId)}
                  </span>
                  <div className="flex items-center gap-3">
                    <span style={{ fontSize: 18, fontWeight: 700, color: accentColor, fontVariantNumeric: 'tabular-nums' }}>
                      {peakWeek.totalPoints} pts
                    </span>
                    {peakWeek.rank && (
                      <span style={{ fontSize: 12, color: '#FFA800', fontWeight: 700 }}>
                        #{peakWeek.rank}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-1.5 flex-wrap">
                  {peakWeek.artists.map((a, i) => (
                    <span key={i} style={{
                      fontSize: 11, fontWeight: 500, color: '#777',
                      background: '#161616', padding: '3px 8px', borderRadius: 4,
                    }}>
                      {a.name}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div style={{ fontSize: 11, color: '#2A2A2A', padding: '8px 0' }}>No scored cycles yet</div>
            )}
          </div>
        </div>

        {/* ─── Pick History ───────────────────────────────── */}
        <div style={{ marginBottom: 40 }}>
          <div style={{ ...overline, marginBottom: 16 }}>
            {isOwnProfile ? 'Your Pick History' : 'Signing History'}
          </div>

          {weeks.length === 0 ? (
            <div style={{ fontSize: 12, color: '#2A2A2A', padding: '24px 0' }}>
              No roster history yet.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {weeks.map((week, weekIdx) => (
                <div
                  key={week.weekId}
                  style={{
                    background: '#0D0D0D',
                    border: '1px solid #191919',
                    borderRadius: 10,
                    overflow: 'hidden',
                  }}
                >
                  {/* Cycle header */}
                  <div
                    className="flex items-center justify-between"
                    style={{ padding: '12px 16px', borderBottom: week.artists.length > 0 ? '1px solid #161616' : 'none' }}
                  >
                    <div className="flex items-center gap-3">
                      {/* Timeline dot */}
                      <div style={{
                        width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
                        background: weekIdx === 0 ? accentColor : '#282828',
                        boxShadow: weekIdx === 0 ? `0 0 8px ${accentColor}80` : 'none',
                      }} />
                      <span style={{ fontSize: 12, fontWeight: 700, color: weekIdx === 0 ? '#F2F0EB' : '#888' }}>
                        {formatCycleLabel(week.weekId)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {week.totalPoints != null && week.totalPoints > 0 && (
                        <span style={{
                          fontSize: 12, fontWeight: 700, color: accentColor,
                          fontVariantNumeric: 'tabular-nums',
                        }}>
                          {Math.round(week.totalPoints)} pts
                        </span>
                      )}
                      {week.rank != null && week.rank > 0 && (
                        <span style={{ fontSize: 11, fontWeight: 600, color: '#FFA800' }}>
                          #{week.rank}
                        </span>
                      )}
                      <span style={{
                        fontSize: 8, letterSpacing: '0.12em', textTransform: 'uppercase',
                        color: week.isLocked ? accentColor : '#333',
                        padding: '2px 6px', borderRadius: 3,
                        background: week.isLocked ? `${accentColor}12` : 'transparent',
                        border: `1px solid ${week.isLocked ? `${accentColor}30` : '#222'}`,
                      }}>
                        {week.isLocked ? 'Locked' : 'Open'}
                      </span>
                    </div>
                  </div>

                  {/* Artist chips */}
                  {week.artists.length > 0 && (
                    <div className="flex gap-1.5 flex-wrap" style={{ padding: '10px 16px' }}>
                      {week.artists.map((artist, i) => {
                        const dir = getDirectoryEntry(artist.name);
                        const mom = dir?.momentum ?? null;
                        return (
                          <span
                            key={i}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              fontSize: 11,
                              fontWeight: 500,
                              color: '#777',
                              background: '#131313',
                              padding: '4px 9px',
                              borderRadius: 5,
                              border: '1px solid #1C1C1C',
                            }}
                          >
                            {artist.name}
                            {mom !== null && (
                              <span style={{
                                fontSize: 9,
                                fontWeight: 700,
                                color: mom >= 0 ? accentColor : '#FF4444',
                                fontVariantNumeric: 'tabular-nums',
                                opacity: 0.8,
                              }}>
                                {mom >= 0 ? '+' : ''}{mom.toFixed(1)}
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ─── Footer ─────────────────────────────────────── */}
        <div style={{ paddingTop: 16, borderTop: '1px solid #161616' }}>
          <Link
            to="/leaderboard"
            style={{ fontSize: 13, color: accentColor, textDecoration: 'none' }}
          >
            ← View Leaderboard
          </Link>
        </div>
      </div>
    </div>
  );
};
