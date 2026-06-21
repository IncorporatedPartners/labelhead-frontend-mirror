import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/Header';
import { LegacyArtistCard } from '../../components/legacy/LegacyArtistCard';
import { LegacyLeagueCard } from '../../components/legacy/LegacyLeagueCard';
import { RarityLabel } from '../../components/legacy/RarityLabel';
import { useLegacyArtists } from '../../hooks/useLegacyArtists';
import { useLegacyLeagues } from '../../hooks/useLegacyLeagues';
import { useSpotifyArtistImage } from '../../hooks/useSpotifyArtistImage';
import { RARITY_ORDER, RARITY_COLORS } from '../../types/legacy';
import { SiteFooter } from '../../components/layout/SiteFooter';

const PoolSkeletonCard: React.FC = () => (
  <div className="h-[220px] w-[220px] shrink-0 animate-pulse rounded-xl bg-bg-card" />
);

const LeagueSkeletonCard: React.FC = () => (
  <div className="animate-pulse rounded-xl bg-bg-card p-4 space-y-3">
    <div className="h-5 w-2/3 rounded-lg bg-bg-elevated" />
    <div className="h-3 w-1/3 rounded-lg bg-bg-elevated" />
    <div className="h-3 w-1/4 rounded-lg bg-bg-elevated" />
  </div>
);

export const LegacyHubPage: React.FC = () => {
  const poolRef = useRef<HTMLElement>(null);
  const { artists, isLoading: artistsLoading } = useLegacyArtists();
  const { leagues, isLoading: leaguesLoading } = useLegacyLeagues();

  const poolPreview = [...artists]
    .sort((a, b) => {
      const rd = RARITY_ORDER[a.rarity_tier] - RARITY_ORDER[b.rarity_tier];
      return rd !== 0 ? rd : a.era_year - b.era_year;
    })
    .slice(0, 10);

  const featuredArtist = poolPreview[0] ?? null;
  const { imageUrl: heroImageUrl } = useSpotifyArtistImage(featuredArtist?.spotify_artist_id);
  const heroRarityColor = featuredArtist ? RARITY_COLORS[featuredArtist.rarity_tier] : '#F59E0B';

  const activeLeagues = [...leagues]
    .filter((l) => l.status === 'OPEN' || l.status === 'ACTIVE')
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 6);

  return (
    <div className="min-h-screen bg-bg-base font-sans text-text-secondary">
      <Header />

      <main>
        {/* ── SECTION A: HERO ──────────────────────────────────────── */}
        <section className="relative overflow-hidden" style={{ minHeight: '460px' }}>
          {/* Blurred background atmosphere */}
          {heroImageUrl && (
            <img
              src={heroImageUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover"
              style={{
                filter: 'blur(80px)',
                transform: 'scale(1.3)',
                opacity: 0.28,
              }}
            />
          )}

          {/* Rarity color ambient glow */}
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at 70% 40%, ${heroRarityColor}18 0%, transparent 65%)`,
            }}
          />

          {/* Bottom gradient to bg-base */}
          <div className="absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-bg-base to-transparent" />

          {/* Content */}
          <div className="relative mx-auto max-w-[900px] px-5 py-16 md:px-8 md:py-20">
            <div className="flex items-center gap-12">
              {/* Left: copy + CTAs */}
              <div className="flex-1">
                <p className="text-[11px] font-[600] uppercase tracking-[0.18em] text-text-metadata">
                  Legacy Eras
                </p>
                <h1 className="mt-2 font-sans text-[40px] font-[700] leading-[1.08] text-text-heading md:text-[54px]">
                  The Legacy<br />Pool
                </h1>
                <p className="mt-4 max-w-[400px] font-sans text-[15px] leading-relaxed text-text-metadata">
                  Twenty-five eras. Documented dominance. Score points based on how their catalog
                  performs today.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => poolRef.current?.scrollIntoView({ behavior: 'smooth' })}
                    className="rounded-full border border-brand-accent px-6 py-2.5 text-[12px] font-[600] uppercase tracking-[0.1em] text-brand-accent transition-colors hover:bg-brand-accent/10 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                  >
                    Browse the Pool
                  </button>
                  <Link
                    to="/legacy/create"
                    className="rounded-full bg-brand-accent px-6 py-2.5 text-[12px] font-[600] uppercase tracking-[0.1em] text-bg-base transition-opacity hover:opacity-90 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                  >
                    Create a League
                  </Link>
                </div>
              </div>

              {/* Right: featured artist card — desktop only */}
              {featuredArtist && heroImageUrl && (
                <Link
                  to={`/legacy/pool/${featuredArtist.id}`}
                  className="relative hidden shrink-0 overflow-hidden rounded-2xl md:block"
                  style={{ width: '210px', height: '250px' }}
                  aria-label={`${featuredArtist.artist_name} — ${featuredArtist.display_label}`}
                >
                  <img
                    src={heroImageUrl}
                    alt={featuredArtist.artist_name}
                    className="h-full w-full object-cover"
                  />
                  {/* Gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent" />
                  {/* Rarity top line */}
                  <div
                    className="absolute inset-x-0 top-0 h-[2px]"
                    style={{ background: heroRarityColor }}
                  />
                  {/* Text */}
                  <div className="absolute inset-x-0 bottom-0 p-4">
                    <RarityLabel tier={featuredArtist.rarity_tier} colored />
                    <p className="mt-1 font-sans text-[15px] font-[700] leading-tight text-white">
                      {featuredArtist.artist_name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-white/55">
                      {featuredArtist.era_year} · {featuredArtist.display_label}
                    </p>
                  </div>
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* ── SECTION B: POOL PREVIEW ──────────────────────────────── */}
        <section ref={poolRef} className="pb-16 md:pb-20">
          <div className="mx-auto max-w-[900px] px-5 md:px-8">
            <div className="mb-5 flex items-baseline justify-between">
              <h2 className="font-sans text-[13px] font-[700] uppercase tracking-[0.12em] text-text-metadata">
                The Pool
              </h2>
              <Link
                to="/legacy/pool"
                className="text-[11px] font-[500] uppercase tracking-[0.1em] text-text-metadata transition-colors hover:text-text-heading"
              >
                View All →
              </Link>
            </div>
          </div>

          {/* Horizontal scroll rail */}
          <div className="overflow-x-auto scrollbar-hide">
            <div className="flex gap-3 px-5 md:px-8" style={{ width: 'max-content' }}>
              {artistsLoading
                ? Array.from({ length: 6 }).map((_, i) => <PoolSkeletonCard key={i} />)
                : poolPreview.map((artist) => (
                    <div key={artist.id} className="w-[220px] shrink-0">
                      <LegacyArtistCard artist={artist} />
                    </div>
                  ))}
            </div>
          </div>
        </section>

        {/* ── SECTION C: ACTIVE LEAGUES ────────────────────────────── */}
        <section className="mx-auto max-w-[900px] px-5 pb-20 md:px-8">
          <div className="mb-5 flex items-baseline justify-between">
            <h2 className="font-sans text-[13px] font-[700] uppercase tracking-[0.12em] text-text-metadata">
              Active Leagues
            </h2>
            <Link
              to="/legacy/leagues"
              className="text-[11px] font-[500] uppercase tracking-[0.1em] text-text-metadata transition-colors hover:text-text-heading"
            >
              View All →
            </Link>
          </div>

          {leaguesLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <LeagueSkeletonCard key={i} />
              ))}
            </div>
          ) : activeLeagues.length === 0 ? (
            <p className="text-[13px] text-text-muted">
              No leagues active yet.{' '}
              <Link
                to="/legacy/create"
                className="text-text-metadata underline underline-offset-2 hover:text-text-heading"
              >
                Be the first.
              </Link>
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {activeLeagues.map((league) => (
                <LegacyLeagueCard key={league.id} league={league} />
              ))}
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </div>
  );
};
