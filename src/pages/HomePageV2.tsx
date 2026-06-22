import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, TrendingUp, TrendingDown } from 'lucide-react';
import { ArtistImage } from '../components/ArtistImage';
import { useArtistsWithMetrics } from '../hooks/useArtistsWithMetrics';
import { useAuth } from '../context/AuthContext';
import { useAuthGate } from '../context/AuthGateContext';
import { useBulkMomentum } from '../hooks/useBulkMomentum';
import { getArtistProfileUrl } from '../utils/artistLinks';
import { FOCAL_POINTS } from '../data/focalPoints';
import type { ArtistWithMetrics } from '../lib/api';

/**
 * HomePageV2 — Phase 1: the DSP-clone shelf SKELETON (preview /home-v2).
 *
 * This is the FOUNDATION pass. We inherit a proven DSP homepage's craft — the
 * layout grid, spacing rhythm, type-scale contrast, card proportions, and the
 * long vertical stack of horizontal content shelves — and render it ENTIRELY in
 * LabelHead tokens (Rich Black + Neue Montreal + cyan/amber) with real artist
 * content. Apple Music is the craft reference (editorial restraint, spacing
 * discipline); Tidal is the structure reference (a vertical stack of varied
 * shelves). It reads like a standings page, not a scoreboard.
 *
 * EXPLICITLY OUT of Phase 1 (the methodical add-back, one element per later pass):
 * The Call micro-game, the logged-in command center, the coach's nudge, the
 * waiver wire, roster-at-a-glance, and the dual-trendline chart. The hero slot's
 * STRUCTURE is reserved so The Call can occupy it later with no re-layout.
 *
 * INTEGRITY SPINE (carried forward, non-negotiable):
 *  - Every displayed Momentum number comes from useBulkMomentum (overlay-corrected,
 *    the ONE canonical source). Honest-empty "—" when a score is absent — never a
 *    delta, curated guess, or raw composite_score.
 *  - Every image is FOCAL_POINTS face-gated (non-portrait images never render).
 *  - Each shelf excludes artists missing its sort metric (honest-omit; no zero-fill).
 *  - No fabricated prose — no bylines, no invented analysis. Phase 1 carries none.
 *  - Motion NEVER gates content visibility: every shelf and card is fully visible
 *    with animation disabled (entrance keyframes are transform-only; base state is
 *    opacity 1). prefers-reduced-motion respected.
 *
 * BOTH STATES this phase share the SAME public shelf spine — the only difference
 * is the hero eyebrow + CTA (auth-aware). Roster/rank/nudge are add-backs.
 */

// ─── Design tokens ───────────────────────────────────────────────────────────
// Rich Black bg, off-white type, cyan = live/positive signal ONLY, amber =
// heat/caution ONLY. NO third accent (no red/green this phase).
const V = {
  bg: '#0A0A0A', elev: '#111111', elev2: '#161616',
  border: 'rgba(242,240,235,0.08)', borderSub: 'rgba(242,240,235,0.05)',
  tp: '#F2F0EB', ts: 'rgba(242,240,235,0.56)', tm: 'rgba(242,240,235,0.34)', t0: 'rgba(242,240,235,0.16)',
  cyan: '#00E5FF', amber: '#F5A623',
  // Display face = the GLOBAL font token (no hardcoded face). It resolves to
  // Neue Montreal in src/index.css and tracks future swaps automatically.
  cab: 'var(--font-sans)',
};

// ─── Helpers (carried forward from the integrity spine) ──────────────────────
const slugify = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const hasCleanImage = (name: string) => Boolean(FOCAL_POINTS[slugify(name)]);
const focalFor = (name: string) => FOCAL_POINTS[slugify(name)] ?? 'center 30%';
const fmtMomentum = (m: number | undefined | null): string => (m == null ? '—' : m.toFixed(1));
const fmtSigned = (n: number): string => `${n >= 0 ? '' : '−'}${Math.abs(n).toFixed(1)}`;
const fmtListeners = (n: number | null | undefined): string => {
  if (!n || n <= 0) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return `${n}`;
};

// ─── Shared atoms ────────────────────────────────────────────────────────────
const SectionLabel: React.FC<{ children: React.ReactNode; color?: string }> = ({ children, color = V.ts }) => (
  <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', color }}>{children}</div>
);
const LiveDot: React.FC = () => <span className="lh-live" style={{ width: 7, height: 7, borderRadius: 99, background: V.cyan, display: 'inline-block' }} />;
const H2: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 style={{ fontFamily: V.cab, fontSize: 'clamp(22px,2.4vw,28px)', fontWeight: 700, letterSpacing: '-0.02em', color: V.tp, margin: 0 }}>{children}</h2>
);
const primaryBtn: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: 10, background: V.cyan, color: '#06181B',
  fontFamily: V.cab, fontSize: 15, fontWeight: 800, letterSpacing: '0.01em', border: 'none',
  borderRadius: 12, padding: '14px 26px', cursor: 'pointer', textDecoration: 'none',
};

// ═══════════════════════════════════════════════════════════════════════════
//  FEATURED BAND (hero slot) — the current top mover, editorial-banner craft.
//  STRUCTURE RESERVED: The Call (logged-out) will occupy this footprint later
//  with no re-layout. Phase 1 fills it with the highest-Acceleration artist.
// ═══════════════════════════════════════════════════════════════════════════
const FeaturedBand: React.FC<{
  pick: { a: ArtistWithMetrics; accel: number | null } | null;
  momentum: number | undefined;
  eyebrow: React.ReactNode;
  cta: { label: string; onClick?: () => void; to?: string };
}> = ({ pick, momentum, eyebrow, cta }) => (
  <section className="lh-hero" style={{ position: 'relative', width: '100%', minHeight: 'clamp(380px, 46vw, 560px)', overflow: 'hidden', background: V.bg }}>
    <div className="lh-hero-img" style={{ position: 'absolute', top: 0, right: 0, width: 'auto', height: '100%', aspectRatio: '11000 / 3413' }}>
      <img
        src="/images/hero-listener.jpg"
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        loading="eager"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', maxWidth: 'none', objectFit: 'contain', objectPosition: 'right center' }}
      />
      {/* Cyan is a live-signal reflection, localized to the headphones. */}
      <div className="lh-headphone-glow" aria-hidden="true" />
    </div>
    {/* Left charcoal blends the studio gray into Rich Black and protects copy. */}
    <div className="lh-hero-scrim" aria-hidden="true" />
    <div style={{ position: 'relative', maxWidth: 1320, margin: '0 auto', height: '100%', minHeight: 'inherit', padding: 'clamp(24px,3vw,48px) clamp(16px,4vw,40px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, alignSelf: 'flex-start' }}>
        <LiveDot />{eyebrow}
      </div>
      <div>
        {pick ? (
          <>
            <div style={{ marginBottom: 14 }}>
              <SectionLabel color={V.cyan}>{pick.accel != null ? 'Featured · Top mover this Daily' : 'Featured · Top of the pool'}</SectionLabel>
            </div>
            <h1 style={{ fontFamily: V.cab, fontSize: 'clamp(40px,6.4vw,88px)', fontWeight: 800, letterSpacing: '-0.03em', color: V.tp, lineHeight: 0.96, margin: 0, maxWidth: 980 }}>
              {pick.a.name}
            </h1>
            <div style={{ marginTop: 22, display: 'flex', alignItems: 'flex-end', gap: 'clamp(20px,3vw,40px)', flexWrap: 'wrap' }}>
              <div>
                <SectionLabel>Momentum</SectionLabel>
                <div style={{ fontFamily: V.cab, fontSize: 'clamp(34px,4.4vw,56px)', fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: V.tp, lineHeight: 1 }}>
                  {fmtMomentum(momentum)}
                </div>
              </div>
              {/* Honest-omit: the Acceleration stat renders ONLY when a real value
                  exists. The live /api/artists-with-metrics endpoint currently omits
                  momentumComponents, so this is absent until that data is wired. */}
              {pick.accel != null && (
                <div>
                  <SectionLabel>Acceleration</SectionLabel>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 2 }}>
                    <TrendingUp size={20} color={V.cyan} />
                    <span style={{ fontFamily: V.cab, fontSize: 'clamp(30px,4vw,48px)', fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: V.cyan, lineHeight: 1 }}>
                      {fmtSigned(pick.accel)}
                    </span>
                  </div>
                </div>
              )}
              {cta.to ? (
                <Link to={cta.to} className="lh-hero-cta active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent" style={{ ...primaryBtn, marginBottom: 2 }}>
                  {cta.label} <ArrowRight size={18} />
                </Link>
              ) : (
                <button onClick={cta.onClick} className="lh-hero-cta active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent" style={{ ...primaryBtn, marginBottom: 2 }}>
                  {cta.label} <ArrowRight size={18} />
                </button>
              )}
            </div>
          </>
        ) : (
          // Honest-empty: no clean-image artist carries Acceleration yet. No
          // fabricated data — just the brand line and the way in.
          <>
            <h1 style={{ fontFamily: V.cab, fontSize: 'clamp(36px,5.2vw,68px)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.0, color: V.tp, margin: 0, maxWidth: 820 }}>
              Sign the artists<br />before the world catches up.
            </h1>
            {cta.to ? (
              <Link to={cta.to} className="lh-hero-cta" style={{ ...primaryBtn, marginTop: 24 }}>{cta.label} <ArrowRight size={18} /></Link>
            ) : (
              <button onClick={cta.onClick} className="lh-hero-cta" style={{ ...primaryBtn, marginTop: 24 }}>{cta.label} <ArrowRight size={18} /></button>
            )}
          </>
        )}
      </div>
    </div>
  </section>
);

// ═══════════════════════════════════════════════════════════════════════════
//  SHELF — a horizontal, snap-scrolling row of artist cards (DSP shelf pattern).
// ═══════════════════════════════════════════════════════════════════════════
type Tone = 'pos' | 'caution' | 'muted';
const toneColor = (t: Tone) => (t === 'pos' ? V.cyan : t === 'caution' ? V.amber : V.tm);

interface ShelfItem {
  a: ArtistWithMetrics;
  momentum: number | undefined;
  secondary: { label: string; value: string; tone: Tone; icon?: 'up' | 'down' };
  rank?: number;
}

const ShelfCard: React.FC<{ item: ShelfItem; index: number }> = ({ item, index }) => {
  const { a, momentum, secondary, rank } = item;
  const Icon = secondary.icon === 'down' ? TrendingDown : secondary.icon === 'up' ? TrendingUp : null;
  return (
    <Link
      to={getArtistProfileUrl(a.name)}
      className="group lh-card lh-fade active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
      style={{ animationDelay: `${Math.min(index * 0.04, 0.32)}s`, flex: '0 0 auto', width: 'clamp(168px, 22vw, 200px)', scrollSnapAlign: 'start', textDecoration: 'none' }}
    >
      <div style={{ position: 'relative', width: '100%', aspectRatio: '1 / 1', borderRadius: 14, overflow: 'hidden', background: V.elev, border: `1px solid ${V.border}` }}>
        <ArtistImage
          artistName={a.name} fallbackImage={a.imageUrl ?? undefined} size="md" alt={a.name}
          className="h-full w-full object-cover lh-card-img" style={{ objectPosition: focalFor(a.name) }}
        />
        {rank != null && (
          <div style={{ position: 'absolute', top: 10, left: 10, minWidth: 24, height: 24, padding: '0 7px', borderRadius: 99, background: 'rgba(10,10,10,0.62)', backdropFilter: 'blur(8px)', border: `1px solid ${V.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: V.tp }}>
            {rank}
          </div>
        )}
      </div>
      {/* Name NEVER truncates — it wraps; a 2-line min-height keeps captions aligned. */}
      <div style={{ marginTop: 12, fontFamily: V.cab, fontSize: 15, fontWeight: 700, letterSpacing: '-0.01em', color: V.tp, lineHeight: 1.2, minHeight: 36 }}>
        {a.name}
      </div>
      <div style={{ marginTop: 6, display: 'flex', alignItems: 'baseline', gap: 8, fontSize: 12.5 }}>
        <span style={{ color: V.ts }}>
          Momentum <span style={{ color: V.tp, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{fmtMomentum(momentum)}</span>
        </span>
        <span aria-hidden style={{ color: V.t0 }}>·</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, color: toneColor(secondary.tone), fontWeight: secondary.tone === 'muted' ? 500 : 700, fontVariantNumeric: 'tabular-nums' }}>
          {Icon && <Icon size={12} />}
          {secondary.value}
        </span>
      </div>
    </Link>
  );
};

const Shelf: React.FC<{
  title: string; subtitle: string; items: ShelfItem[]; loading: boolean; viewAllTo?: string;
}> = ({ title, subtitle, items, loading, viewAllTo }) => (
  <section style={{ marginTop: 'clamp(40px,5vw,68px)' }}>
    <div style={{ maxWidth: 1320, margin: '0 auto', padding: '0 clamp(16px,4vw,40px)' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, marginBottom: 18 }}>
        <div>
          <H2>{title}</H2>
          <p style={{ marginTop: 6, fontSize: 13.5, color: V.ts, maxWidth: 560 }}>{subtitle}</p>
        </div>
        {viewAllTo && items.length > 0 && (
          <Link to={viewAllTo} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: V.ts, whiteSpace: 'nowrap', textDecoration: 'none' }}>
            View all <ArrowUpRight size={14} />
          </Link>
        )}
      </div>
    </div>
    {items.length > 0 ? (
      <div
        className="lh-shelf"
        style={{ display: 'flex', gap: 16, overflowX: 'auto', scrollSnapType: 'x proximity', padding: '4px clamp(16px,4vw,40px) 8px', WebkitOverflowScrolling: 'touch' }}
      >
        {/* A leading/trailing spacer keeps the row centered to the 1320 container. */}
        <div style={{ flex: '0 0 0', width: 'max(0px, calc((100% - 1320px) / 2))' }} aria-hidden />
        {items.map((item, i) => <ShelfCard key={item.a.id} item={item} index={i} />)}
        <div style={{ flex: '0 0 1px', width: 1 }} aria-hidden />
      </div>
    ) : (
      <div style={{ maxWidth: 1320, margin: '0 auto', padding: '0 clamp(16px,4vw,40px)' }}>
        <div style={{ background: V.elev, border: `1px solid ${V.border}`, borderRadius: 16, padding: 48, textAlign: 'center', fontSize: 11, letterSpacing: '0.12em', textTransform: 'uppercase', color: V.tm }}>
          {loading ? 'Loading momentum…' : 'Nothing qualifies for this shelf yet.'}
        </div>
      </div>
    )}
  </section>
);

// ─── Entrance CSS — transform-only; base state is VISIBLE (opacity 1). If an
// animation never runs (reduced-motion, unsupported), content still shows.
// Visibility is NEVER gated on motion. ───────────────────────────────────────
const GLOBAL_CSS = `
@keyframes lhFadeUp { from { transform: translateY(16px); } to { transform: none; } }
@keyframes lhPulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.5; transform: scale(0.82); } }
.lh-fade { animation: lhFadeUp 0.5s cubic-bezier(0.16,1,0.3,1) both; }
.lh-live { animation: lhPulse 2s ease-in-out infinite; box-shadow: 0 0 10px ${V.cyan}; }
.lh-hero-scrim { position: absolute; inset: 0; background: linear-gradient(90deg, #0A0A0A 0%, rgba(10,10,10,0.99) 32%, rgba(10,10,10,0.80) 46%, rgba(10,10,10,0.16) 59%, transparent 68%), linear-gradient(180deg, rgba(10,10,10,0.16) 0%, transparent 52%, rgba(10,10,10,0.72) 100%); }
.lh-headphone-glow { position: absolute; z-index: 1; top: 9%; right: 23.5%; width: 12%; aspect-ratio: 1; border-radius: 999px; background: radial-gradient(circle, rgba(0,229,255,0.20) 0%, rgba(0,229,255,0.07) 30%, transparent 70%); filter: blur(22px); mix-blend-mode: screen; pointer-events: none; }
.lh-card-img { transition: transform 600ms cubic-bezier(0.16,1,0.3,1); will-change: transform; }
.lh-card:hover .lh-card-img { transform: scale(1.04); }
.lh-shelf { scrollbar-width: none; }
.lh-shelf::-webkit-scrollbar { display: none; }
@media (max-width: 640px) {
  .lh-hero-cta { flex-basis: 100%; justify-content: center; max-width: calc(100vw - 32px); margin-top: 8px !important; }
}
@media (prefers-reduced-motion: reduce) {
  .lh-fade, .lh-live, .lh-card-img { animation: none !important; transition: none !important; }
}
`;

// ═══════════════════════════════════════════════════════════════════════════
//  Main — the auth fork (Phase 1: shared shelf spine; eyebrow + CTA differ).
// ═══════════════════════════════════════════════════════════════════════════
export const HomePageV2: React.FC = () => {
  const { user, profile } = useAuth();
  const { openAuthGate } = useAuthGate();
  const { artists: liveArtists, loading: artistsLoading } = useArtistsWithMetrics();

  useEffect(() => { document.title = 'LabelHead — Founding Season'; }, []);

  // ── Canonical Momentum: ONE bulk fetch over the live pool. Every Momentum
  //    number on this page resolves through momentumById (honest-empty when absent).
  const ids = useMemo(() => [...new Set(liveArtists.map((a) => a.id))], [liveArtists]);
  const { momentumById, componentsById, loading: momentumLoading } = useBulkMomentum(ids);
  const mom = (id: string): number | undefined => momentumById.get(id);
  // Canonical acceleration (0–15) from the SAME overlay-corrected bulk source.
  // Absent = honest-omit (artist not served components); a real 0 is legitimate.
  const accelOf = (id: string): number | undefined => componentsById.get(id)?.acceleration;
  const loading = artistsLoading || momentumLoading;

  // Image gate: only artists with a clean FOCAL_POINTS portrait are eligible to
  // render (non-portrait images never show).
  const cleanArtists = useMemo(() => liveArtists.filter((a) => hasCleanImage(a.name)), [liveArtists]);

  // Hero = highest-Acceleration clean artist (the "top mover"), via the corrected
  // bulk components. Honest fallback to highest Momentum (accel honest-omitted),
  // then null → static brand band.
  const heroPick = useMemo(() => {
    const byAccel = cleanArtists
      .map((a) => ({ a, accel: accelOf(a.id) }))
      .filter((x): x is { a: ArtistWithMetrics; accel: number } => x.accel != null)
      .sort((x, y) => y.accel - x.accel)[0];
    if (byAccel) return byAccel;
    const byMom = cleanArtists
      .map((a) => ({ a, m: mom(a.id) }))
      .filter((x): x is { a: ArtistWithMetrics; m: number } => x.m != null && x.m > 0)
      .sort((x, y) => y.m - x.m)[0];
    return byMom ? { a: byMom.a, accel: accelOf(byMom.a.id) ?? null } : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleanArtists, momentumById, componentsById]);

  const heroId = heroPick?.a.id;
  const SHELF_CAP = 16;

  // Shelf 1 — MOVERS: sorted by highest canonical Acceleration (0–15) from the
  // corrected bulk source. Real 0/low values are legitimate and kept.
  const movers = useMemo<ShelfItem[]>(() =>
    cleanArtists
      .filter((a) => a.id !== heroId)
      .map((a) => ({ a, accel: accelOf(a.id) }))
      .filter((x): x is { a: ArtistWithMetrics; accel: number } => x.accel != null)
      .sort((x, y) => y.accel - x.accel)
      .slice(0, SHELF_CAP)
      .map(({ a, accel }) => ({
        a, momentum: mom(a.id),
        secondary: { label: 'Acceleration', value: fmtSigned(accel), tone: accel < 0 ? 'caution' : 'pos', icon: accel < 0 ? 'down' : 'up' },
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  [cleanArtists, heroId, momentumById, componentsById]);

  // Shelf 2 — MOST MOMENTUM: sorted by highest corrected Momentum (who's biggest).
  const mostMomentum = useMemo<ShelfItem[]>(() =>
    cleanArtists
      .filter((a) => a.id !== heroId)
      .map((a) => ({ a, m: mom(a.id) }))
      .filter((x): x is { a: ArtistWithMetrics; m: number } => x.m != null && x.m > 0)
      .sort((x, y) => y.m - x.m)
      .slice(0, SHELF_CAP)
      .map(({ a, m }, i) => ({
        a, momentum: m, rank: i + 1,
        secondary: { label: 'Listeners', value: `${fmtListeners(a.listeners)} listeners`, tone: 'muted' },
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  [cleanArtists, heroId, momentumById]);

  // Shelf 3 — AUDIENCE SURGING: sorted by highest listenersDelta (raw growth — a
  // distinct cut from Acceleration).
  const surging = useMemo<ShelfItem[]>(() =>
    cleanArtists
      .filter((a) => a.id !== heroId)
      .map((a) => ({ a, d: a.listenersDelta }))
      .filter((x): x is { a: ArtistWithMetrics; d: number } => x.d != null && x.d > 0)
      .sort((x, y) => y.d - x.d)
      .slice(0, SHELF_CAP)
      .map(({ a, d }) => ({
        a, momentum: mom(a.id),
        secondary: { label: 'Audience', value: `+${fmtListeners(d)}`, tone: 'pos', icon: 'up' },
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  [cleanArtists, heroId, momentumById]);

  // Shelf 4 — LOSING ALTITUDE: sorted ascending by canonical Acceleration (lowest
  // first). NOTE: live acceleration floors ~2.09 and never goes negative, so this
  // is currently "least-rising," not "declining" — the down-arrow is shown only
  // for a genuinely negative value (see handback flag). Real 0/low kept (not filtered).
  const cooling = useMemo<ShelfItem[]>(() =>
    cleanArtists
      .filter((a) => a.id !== heroId)
      .map((a) => ({ a, accel: accelOf(a.id) }))
      .filter((x): x is { a: ArtistWithMetrics; accel: number } => x.accel != null)
      .sort((x, y) => x.accel - y.accel)
      .slice(0, SHELF_CAP)
      .map(({ a, accel }) => ({
        a, momentum: mom(a.id),
        secondary: { label: 'Acceleration', value: fmtSigned(accel), tone: 'caution', icon: accel < 0 ? 'down' : undefined },
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  [cleanArtists, heroId, momentumById, componentsById]);

  const labelName = profile?.display_name || profile?.handle || 'Your Label';

  // The ONLY auth difference this phase: hero eyebrow + CTA. The shelf spine below
  // is identical in both states (roster/rank/nudge are later add-backs).
  const eyebrow = user
    ? <SectionLabel>{labelName} · Founding Season</SectionLabel>
    : <SectionLabel>Founding Season · Play free — no signup</SectionLabel>;
  const cta = user
    ? (heroPick ? { label: 'See the signal', to: getArtistProfileUrl(heroPick.a.name) } : { label: 'Go to your roster', to: '/roster' })
    : { label: 'Build your label', onClick: () => openAuthGate() };

  return (
    <div style={{ background: V.bg, minHeight: '100%' }}>
      <style>{GLOBAL_CSS}</style>

      <FeaturedBand pick={heroPick} momentum={heroPick ? mom(heroPick.a.id) : undefined} eyebrow={eyebrow} cta={cta} />

      <Shelf
        title="Movers"
        subtitle="Rising fastest right now — sorted by Acceleration, the pool's velocity signal."
        items={movers} loading={loading} viewAllTo="/market"
      />
      <Shelf
        title="Most Momentum"
        subtitle="Who's biggest right now — ranked by corrected Momentum across the pool."
        items={mostMomentum} loading={loading} viewAllTo="/market"
      />
      <Shelf
        title="Audience surging"
        subtitle="Raw listener growth this window — a distinct cut from Acceleration."
        items={surging} loading={loading} viewAllTo="/market"
      />
      <Shelf
        title="Losing altitude"
        subtitle="The slowest-accelerating artists in the pool — quiet now, watch the turn."
        items={cooling} loading={loading} viewAllTo="/market"
      />

      <div style={{ height: 'clamp(64px,8vw,112px)' }} />
    </div>
  );
};

export default HomePageV2;
