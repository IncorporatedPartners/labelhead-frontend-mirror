import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Clock, TrendingUp, TrendingDown } from 'lucide-react';
import { ArtistImage } from '../components/ArtistImage';
import { HomeRivalrySection } from '../components/rivalries/HomeRivalrySection';
import { useArtistsWithMetrics } from '../hooks/useArtistsWithMetrics';
import { useCurrentWindow } from '../hooks/useWindowScoring';
import { useLeaderboard } from '../hooks/useLeaderboard';
import { useMyAnalytics } from '../hooks/useUserScores';
import { useRoster } from '../context/RosterContext';
import { useAuth } from '../context/AuthContext';
import { useAuthGate } from '../context/AuthGateContext';
import type { ArtistWithMetrics } from '../lib/api';
import { getArtistProfileUrl } from '../utils/artistLinks';
import { formatCycleLabel } from '../utils/cycleFormat';
import { useBulkMomentum } from '../hooks/useBulkMomentum';
import { FOCAL_POINTS } from '../data/focalPoints';

/**
 * HomePageV2 — Concept C "editorial split" homepage.
 *
 * Carries the ArtistProfileV2Page aesthetic (Rich Black, off-white, surgical
 * cyan/amber, Cabinet Grotesk, tabular-nums, editorial confidence) to the front
 * door. Preview route only (/home-v2) — promoted to /home on founder approval.
 *
 * DATA DISCIPLINE (forensic audit, see handback):
 *  - Every artist image in a cinematic slot is GATED on a detected face
 *    (FOCAL_POINTS membership). The Donda goat / non-portrait pool never
 *    renders in a hero or large card.
 *  - Momentum on EVERY surface reads from the canonical bulk endpoint
 *    (`useBulkMomentum` → GET /api/artists/momentum/bulk), the same stored,
 *    overlay-corrected composite the artist detail page shows. Honest-empty
 *    when the endpoint has no score — never a delta/curated fallback.
 *  - No fabricated A&R prose. The old "Losing Ground" templated strings +
 *    "Jordan Ellis · A&R Intelligence" byline are retired. The cooling section
 *    shows DATA ONLY (momentum, listeners), honest-empty when absent.
 *  - Rivalry Intelligence reuses the real, source-backed HomeRivalrySection.
 */

// ─── Design tokens (mirrored from ArtistProfileV2Page) ───────────────────────
const V = {
  bg: '#0A0A0A',
  elev: '#111111',
  elev2: '#161616',
  border: 'rgba(242,240,235,0.07)',
  borderSub: 'rgba(242,240,235,0.04)',
  tp: '#F2F0EB',
  ts: 'rgba(242,240,235,0.50)',
  tm: 'rgba(242,240,235,0.28)',
  t0: 'rgba(242,240,235,0.12)',
  cyan: '#00E5FF',
  green: '#00C48C',
  red: '#FF4D4D',
  amber: '#F5A623',
  cab: "'Cabinet Grotesk', sans-serif",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const slugify = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

/** Gate: only artists with a detected face get a cinematic image slot. */
const hasCleanImage = (name: string) => Boolean(FOCAL_POINTS[slugify(name)]);
const focalFor = (name: string) => FOCAL_POINTS[slugify(name)] ?? 'center 30%';

/** Format a Momentum value honest-empty: "—" when the canonical endpoint has none. */
const fmtMomentum = (m: number | undefined): string => (m == null ? '—' : m.toFixed(1));

const fmtListeners = (n: number | null | undefined): string => {
  if (!n || n <= 0) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return `${n}`;
};

// ─── Live countdown to a window close ────────────────────────────────────────
function useCountdown(targetIso: string | undefined): { label: string; live: boolean } {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!targetIso) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  if (!targetIso) return { label: '—', live: false };
  const target = new Date(targetIso).getTime();
  if (!Number.isFinite(target)) return { label: '—', live: false };
  const diff = target - now;
  if (diff <= 0) return { label: 'Closing', live: false };

  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1_000);
  const pad = (x: number) => String(x).padStart(2, '0');
  return { label: `${pad(h)}:${pad(m)}:${pad(s)}`, live: true };
}

// ─── Shared atoms ────────────────────────────────────────────────────────────
const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color: V.ts }}>
    {children}
  </div>
);

const card: React.CSSProperties = {
  background: V.elev,
  border: `1px solid ${V.border}`,
  borderRadius: 20,
};

// ─── Hero: editorial split ───────────────────────────────────────────────────
const EditorialHero: React.FC<{
  featured: ArtistWithMetrics | null;
  featuredMomentum: number | undefined;
  countdown: { label: string; live: boolean };
  windowNumber: number | null;
  topMover: { name: string; momentum: number } | null;
  leaders: { rank: number; name: string; points: number }[];
  onPrimary: () => void;
}> = ({ featured, featuredMomentum, countdown, windowNumber, topMover, leaders, onPrimary }) => {
  const focal = featured ? focalFor(featured.name) : 'center 30%';
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.55fr) minmax(0,1fr)', gap: 1, background: V.border, borderRadius: 24, overflow: 'hidden', border: `1px solid ${V.border}` }} className="lh2-hero">
      {/* ── Emotional hook ── */}
      <div style={{ position: 'relative', minHeight: 'clamp(420px, 46vw, 560px)', background: V.bg, overflow: 'hidden' }}>
        {featured ? (
          <ArtistImage
            artistName={featured.name}
            fallbackImage={featured.imageUrl ?? undefined}
            size="lg"
            alt={featured.name}
            fetchPriority="high"
            loading="eager"
            className="absolute inset-0 w-full h-full object-cover"
            style={{ objectPosition: focal }}
          />
        ) : null}
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(105deg, rgba(10,10,10,0.86) 0%, rgba(10,10,10,0.55) 38%, rgba(10,10,10,0.25) 70%, rgba(10,10,10,0.55) 100%)' }} />
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 'clamp(24px,3.5vw,44px)' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, alignSelf: 'flex-start' }}>
            <span style={{ width: 7, height: 7, borderRadius: 99, background: V.cyan, boxShadow: `0 0 10px ${V.cyan}` }} />
            <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: V.ts }}>
              Founding Season · Live
            </span>
          </div>

          <div style={{ maxWidth: 560 }}>
            {featured && (
              <Link
                to={getArtistProfileUrl(featured.name)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 14, fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', color: V.tp, background: 'rgba(10,10,10,0.45)', backdropFilter: 'blur(8px)', border: `1px solid ${V.border}`, borderRadius: 99, padding: '5px 12px' }}
              >
                Featured mover · {featured.name}
                <span style={{ color: V.cyan, fontVariantNumeric: 'tabular-nums', fontWeight: 800 }}>{fmtMomentum(featuredMomentum)}</span>
              </Link>
            )}
            <h1 style={{ fontFamily: V.cab, fontSize: 'clamp(40px, 5.6vw, 76px)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 0.98, color: V.tp, margin: 0 }}>
              Sign the artists<br />before the world<br />catches up.
            </h1>
            <p style={{ marginTop: 18, fontSize: 15, lineHeight: 1.55, color: V.ts, maxWidth: 440 }}>
              Build your label. Five picks a Cycle. Every call recorded, every pick public,
              every win earned — on real cultural momentum.
            </p>
            <button
              onClick={onPrimary}
              className="active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
              style={{ marginTop: 24, display: 'inline-flex', alignItems: 'center', gap: 10, background: V.cyan, color: '#06181B', fontFamily: V.cab, fontSize: 15, fontWeight: 800, letterSpacing: '0.01em', border: 'none', borderRadius: 12, padding: '14px 26px', cursor: 'pointer', boxShadow: `0 8px 30px ${V.cyan}33`, transition: 'transform 200ms cubic-bezier(0.23,1,0.32,1), box-shadow 200ms ease' }}
            >
              Enter the Daily
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Proof it's live ── */}
      <div style={{ background: V.elev, padding: 'clamp(20px,2.2vw,28px)', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {/* The Daily countdown */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <SectionLabel>The Daily</SectionLabel>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 9, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: countdown.live ? V.cyan : V.tm }}>
              <Clock size={11} /> {countdown.live ? 'Open' : 'Awaiting'}
            </span>
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 10 }}>
            <span style={{ fontFamily: V.cab, fontSize: 'clamp(34px,4vw,46px)', fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: V.tp, lineHeight: 1 }}>
              {countdown.label}
            </span>
          </div>
          <div style={{ marginTop: 4, fontSize: 11, color: V.tm }}>
            {countdown.live
              ? `Closes — Window ${windowNumber ?? '—'} of the Cycle`
              : 'The next Daily opens soon.'}
          </div>
        </div>

        <div style={{ height: 1, background: V.border }} />

        {/* #1 mover */}
        <div>
          <SectionLabel>#1 Mover</SectionLabel>
          {topMover ? (
            <Link to={getArtistProfileUrl(topMover.name)} style={{ marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <span style={{ fontFamily: V.cab, fontSize: 18, fontWeight: 700, color: V.tp }}>{topMover.name}</span>
              <span style={{ fontSize: 18, fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: V.cyan }}>{topMover.momentum.toFixed(1)}</span>
            </Link>
          ) : (
            <div style={{ marginTop: 8, fontSize: 12, color: V.tm }}>Momentum signals loading…</div>
          )}
        </div>

        <div style={{ height: 1, background: V.border }} />

        {/* Leaderboard top 3 */}
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <SectionLabel>Standings</SectionLabel>
            <Link to="/standings" style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: V.cyan }}>Full →</Link>
          </div>
          <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {leaders.length > 0 ? leaders.map((l) => (
              <div key={l.rank} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '8px 0', borderBottom: `1px solid ${V.borderSub}` }}>
                <span style={{ width: 18, fontSize: 12, fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: l.rank === 1 ? V.amber : V.tm }}>{l.rank}</span>
                <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 600, color: V.tp, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.name}</span>
                <span style={{ fontSize: 13, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: V.ts }}>{l.points.toFixed(1)}</span>
              </div>
            )) : (
              <div style={{ fontSize: 12, color: V.tm, padding: '8px 0' }}>Standings open when the first Daily settles.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Three-tier competition cards ────────────────────────────────────────────
const TIERS = [
  { key: 'daily', title: 'The Daily', window: '24 hours', blurb: 'A fresh scoring window every day. Your five picks earn Motion on the day’s momentum.' },
  { key: 'cycle', title: 'The Cycle', window: 'The unit', blurb: 'Dailies stack into a Cycle. Consistent calls compound — the standings are a season-long table.' },
  { key: 'season', title: 'Founding Season', window: 'The arc', blurb: 'The full run. Build the label that reads the culture earliest and holds the line.' },
] as const;

const TierCards: React.FC<{ countdown: { label: string; live: boolean }; cycleLabel: string }> = ({ countdown, cycleLabel }) => (
  <section style={{ marginTop: 56 }}>
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 18 }}>
      <h2 style={{ fontFamily: V.cab, fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', color: V.tp, margin: 0 }}>Win the day. Win the Cycle. Win the Season.</h2>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16 }}>
      {TIERS.map((t) => (
        <div key={t.key} style={{ ...card, padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <SectionLabel>{t.window}</SectionLabel>
            {t.key === 'daily' && (
              <span style={{ fontSize: 11, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: countdown.live ? V.cyan : V.tm }}>
                {countdown.live ? countdown.label : '—'}
              </span>
            )}
            {t.key === 'cycle' && (
              <span style={{ fontSize: 11, fontWeight: 700, color: V.tm }}>{cycleLabel}</span>
            )}
          </div>
          <div style={{ fontFamily: V.cab, fontSize: 22, fontWeight: 700, color: V.tp }}>{t.title}</div>
          <p style={{ fontSize: 13, lineHeight: 1.55, color: V.ts, margin: 0 }}>{t.blurb}</p>
        </div>
      ))}
    </div>
    <p style={{ marginTop: 16, fontSize: 12, letterSpacing: '0.04em', color: V.tm }}>
      Every call is recorded. Every pick is public. Every win is earned.
    </p>
  </section>
);

// ─── Cinematic mover card (image-gated) ──────────────────────────────────────
const MoverCard: React.FC<{ a: ArtistWithMetrics; momentum: number | undefined }> = ({ a, momentum }) => {
  const positive = momentum == null || momentum >= 0;
  return (
    <Link to={getArtistProfileUrl(a.name)} className="group" style={{ ...card, overflow: 'hidden', display: 'block' }}>
      <div style={{ position: 'relative', height: 150, overflow: 'hidden' }}>
        <ArtistImage
          artistName={a.name}
          fallbackImage={a.imageUrl ?? undefined}
          size="lg"
          alt={a.name}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          style={{ objectPosition: focalFor(a.name) }}
        />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(10,10,10,0) 30%, rgba(10,10,10,0.85) 100%)' }} />
      </div>
      <div style={{ padding: '14px 18px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ fontFamily: V.cab, fontSize: 17, fontWeight: 700, color: V.tp }}>{a.name}</div>
          <div style={{ fontSize: 17, fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: momentum == null ? V.tm : positive ? V.cyan : V.red }}>{fmtMomentum(momentum)}</div>
        </div>
        <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11, color: V.tm }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Momentum {momentum == null ? null : positive ? <TrendingUp size={13} color={V.cyan} /> : <TrendingDown size={13} color={V.red} />}
          </span>
          <span style={{ fontVariantNumeric: 'tabular-nums' }}>{fmtListeners(a.listeners)} listeners</span>
        </div>
      </div>
    </Link>
  );
};

// ─── Main ────────────────────────────────────────────────────────────────────
export const HomePageV2: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { openAuthGate } = useAuthGate();
  const { artists: liveArtists } = useArtistsWithMetrics();
  const { data: currentWindow } = useCurrentWindow();
  const { leaderboard } = useLeaderboard();
  const { weekId } = useRoster();

  const countdown = useCountdown(currentWindow?.closes_at);
  const cycleLabel = formatCycleLabel(weekId);

  // ── Canonical Momentum: ONE source for every surface ──
  // Read the stored, overlay-corrected composite from the bulk endpoint for all
  // live-pool ids in a single (chunked) fetch. mom(id) → number | undefined;
  // undefined is honest-empty (no stored score) — never a delta/curated guess.
  const ids = useMemo(() => liveArtists.map((a) => a.id), [liveArtists]);
  const { momentumById, loading: momentumLoading } = useBulkMomentum(ids);
  const mom = (id: string): number | undefined => momentumById.get(id);

  // Ranked movers — by corrected Momentum. Artists with no stored score are
  // honest-empty and simply aren't "movers" (nothing to rank or show).
  const rankedMovers = useMemo(() => {
    return liveArtists
      .map((a) => ({ a, m: momentumById.get(a.id) }))
      .filter((x): x is { a: ArtistWithMetrics; m: number } => x.m != null && x.m > 0)
      .sort((x, y) => y.m - x.m || (y.a.listenersDelta || 0) - (x.a.listenersDelta || 0))
      .map((x) => x.a);
  }, [liveArtists, momentumById]);

  const cleanMovers = useMemo(() => rankedMovers.filter((a) => hasCleanImage(a.name)), [rankedMovers]);

  const featured = cleanMovers[0] ?? null;
  const topMover = rankedMovers[0]
    ? { name: rankedMovers[0].name, momentum: momentumById.get(rankedMovers[0].id) ?? 0 }
    : null;

  const moverGrid = useMemo(() => cleanMovers.slice(0, 6), [cleanMovers]);

  // Trending — next band of momentum names (text rows, not gated since no image slot)
  const trending = useMemo(() => rankedMovers.slice(0, 9), [rankedMovers]);

  // Cooling off — DATA ONLY, no fabricated A&R prose (audit finding). Large
  // audiences whose CORRECTED Momentum sits below the pool floor. Honest-empty:
  // only artists that actually have a stored score can be flagged cooling.
  const cooling = useMemo(() => {
    return liveArtists
      .map((a) => ({ a, m: momentumById.get(a.id) }))
      .filter((x): x is { a: ArtistWithMetrics; m: number } => x.m != null && x.m < 2.5 && (x.a.listeners ?? 0) >= 250_000)
      .sort((x, y) => (y.a.listeners ?? 0) - (x.a.listeners ?? 0) || x.m - y.m)
      .slice(0, 6);
  }, [liveArtists, momentumById]);

  const leaders = useMemo(
    () => leaderboard.slice(0, 3).map((e) => ({ rank: e.rank, name: e.displayName || e.handle, points: e.totalPoints })),
    [leaderboard]
  );

  const onPrimary = () => {
    if (user) navigate('/market');
    else openAuthGate();
  };

  return (
    <div style={{ background: V.bg, minHeight: '100%' }}>
      <style>{`
        @media (max-width: 900px) {
          .lh2-hero { grid-template-columns: 1fr !important; }
        }
      `}</style>
      <div style={{ maxWidth: 1320, margin: '0 auto', padding: 'clamp(20px,3vw,36px) clamp(16px,4vw,40px) 96px' }}>

        <EditorialHero
          featured={featured}
          featuredMomentum={featured ? mom(featured.id) : undefined}
          countdown={countdown}
          windowNumber={currentWindow?.window_number ?? null}
          topMover={topMover}
          leaders={leaders}
          onPrimary={onPrimary}
        />

        <TierCards countdown={countdown} cycleLabel={cycleLabel} />

        {/* ── Biggest Movers ── */}
        <section style={{ marginTop: 56 }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 18 }}>
            <div>
              <h2 style={{ fontFamily: V.cab, fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', color: V.tp, margin: 0 }}>Biggest Movers</h2>
              <p style={{ marginTop: 6, fontSize: 13, color: V.ts }}>The strongest directional momentum in the draft pool right now.</p>
            </div>
            <Link to="/market" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: V.ts }}>
              View market <ArrowUpRight size={14} />
            </Link>
          </div>
          {moverGrid.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
              {moverGrid.map((a) => <MoverCard key={a.id} a={a} momentum={mom(a.id)} />)}
            </div>
          ) : (
            <div style={{ ...card, padding: 48, textAlign: 'center', fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.tm }}>
              {momentumLoading ? 'Loading Momentum…' : 'Momentum scores post as Dailies settle.'}
            </div>
          )}
        </section>

        {/* ── Trending ── */}
        <section style={{ marginTop: 56 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <TrendingUp size={16} color={V.cyan} />
            <h2 style={{ fontFamily: V.cab, fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', color: V.tp, margin: 0 }}>Trending</h2>
          </div>
          {trending.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0 32px' }}>
              {trending.map((a) => {
                const m = mom(a.id);
                return (
                  <Link key={a.id} to={getArtistProfileUrl(a.name)} className="group" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: `1px solid ${V.borderSub}` }}>
                    <ArtistImage artistName={a.name} fallbackImage={a.imageUrl ?? undefined} size="sm" alt={a.name} className="h-10 w-10 rounded-lg object-cover" style={{ objectPosition: focalFor(a.name), border: `1px solid ${V.border}` }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: V.tp }}>{a.name}</div>
                      <div style={{ fontSize: 11, color: V.tm, fontVariantNumeric: 'tabular-nums' }}>{fmtListeners(a.listeners)} listeners</div>
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: V.cyan }}>{fmtMomentum(m)}</div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div style={{ fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.tm, padding: '40px 0', textAlign: 'center' }}>
              {momentumLoading ? 'Loading Momentum…' : 'Momentum scores post as Dailies settle.'}
            </div>
          )}
        </section>

        {/* ── Cooling Off — DATA ONLY (no fabricated analysis) ── */}
        {cooling.length > 0 && (
          <section style={{ marginTop: 56 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <TrendingDown size={16} color={V.red} />
              <h2 style={{ fontFamily: V.cab, fontSize: 24, fontWeight: 700, letterSpacing: '-0.02em', color: V.tp, margin: 0 }}>Cooling Off</h2>
            </div>
            <p style={{ fontSize: 13, color: V.ts, marginBottom: 16 }}>Large audiences with momentum below the pool median. Read the table, make the call.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '0 32px' }}>
              {cooling.map(({ a, m }) => (
                <Link key={a.id} to={getArtistProfileUrl(a.name)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: `1px solid ${V.borderSub}` }}>
                  <ArtistImage artistName={a.name} fallbackImage={a.imageUrl ?? undefined} size="sm" alt={a.name} className="h-10 w-10 rounded-lg object-cover" style={{ objectPosition: focalFor(a.name), border: `1px solid ${V.border}` }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: V.tp }}>{a.name}</div>
                    <div style={{ fontSize: 11, color: V.tm, fontVariantNumeric: 'tabular-nums' }}>{fmtListeners(a.listeners)} listeners</div>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: V.red }}>{m.toFixed(1)}</div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* ── Rivalry Intelligence — REAL, source-backed (audit-verified) ── */}
        <div style={{ marginTop: 56 }}>
          <HomeRivalrySection />
        </div>
      </div>
    </div>
  );
};

export default HomePageV2;
