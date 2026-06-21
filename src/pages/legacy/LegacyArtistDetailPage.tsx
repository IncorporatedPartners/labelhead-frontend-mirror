import React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Header } from '../../components/Header';
import { RarityLabel } from '../../components/legacy/RarityLabel';
import { LegacyScoreHistory } from '../../components/legacy/LegacyScoreHistory';
import { useLegacyArtist } from '../../hooks/useLegacyArtists';
import { useLegacyLeagues } from '../../hooks/useLegacyLeagues';
import { useSpotifyArtistImage } from '../../hooks/useSpotifyArtistImage';
import { SpotifyPlayerFacade } from '../../components/legacy/SpotifyPlayerFacade';
import { RARITY_COLORS } from '../../types/legacy';

const Skeleton: React.FC = () => (
  <div className="space-y-4 py-4">
    <div className="h-8 w-1/2 rounded-xl bg-bg-elevated" />
    <div className="h-4 w-1/3 rounded-lg bg-bg-elevated" />
    <div className="mt-8 h-[120px] rounded-xl bg-bg-elevated" />
  </div>
);

export const LegacyArtistDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { artist, isLoading, error, refetch } = useLegacyArtist(id ?? '');
  const { leagues } = useLegacyLeagues();
  const { imageUrl } = useSpotifyArtistImage(artist?.spotify_artist_id);

  const activeLeagueCount = leagues.filter(
    (l) => l.status === 'ACTIVE' || l.status === 'OPEN'
  ).length;

  const rarityColor = artist ? RARITY_COLORS[artist.rarity_tier] : '#71717A';

  return (
    <div className="min-h-screen bg-bg-base font-sans text-text-secondary">
      <Header />

      {error ? (
        <div className="mx-auto max-w-[760px] px-5 py-12 text-center md:px-8">
          <p className="text-[13px] text-text-muted">Unable to load. Try again.</p>
          <button
            onClick={refetch}
            className="mt-3 text-[12px] font-[500] text-text-metadata underline underline-offset-2 hover:text-text-heading active:scale-[0.97]"
          >
            Retry
          </button>
        </div>
      ) : isLoading ? (
        <div className="mx-auto max-w-[760px] px-5 py-8 md:px-8">
          <Skeleton />
        </div>
      ) : !artist ? (
        <p className="py-12 text-center text-[13px] text-text-muted">Era not found.</p>
      ) : (
        <>
          {/* ── HERO ────────────────────────────────────────────────── */}
          <div className="relative overflow-hidden" style={{ minHeight: '340px' }}>
            {/* Blurred image atmosphere */}
            {imageUrl && (
              <img
                src={imageUrl}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 h-full w-full object-cover"
                style={{
                  filter: 'blur(64px)',
                  transform: 'scale(1.35)',
                  opacity: 0.38,
                }}
              />
            )}

            {/* Rarity color ambient glow */}
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(ellipse at 25% 60%, ${rarityColor}22 0%, transparent 62%)`,
              }}
            />

            {/* Bottom fade to bg */}
            <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-bg-base to-transparent" />

            {/* Content */}
            <div className="relative mx-auto max-w-[760px] px-5 pb-14 pt-8 md:px-8">
              <Link
                to="/legacy/pool"
                className="inline-block text-[11px] font-[500] uppercase tracking-[0.1em] text-text-metadata transition-colors hover:text-text-heading"
              >
                ← The Pool
              </Link>

              <div className="mt-7 flex items-start gap-6">
                {/* Artist photo */}
                {imageUrl ? (
                  <img
                    src={imageUrl}
                    alt={artist.artist_name}
                    className="h-[148px] w-[148px] shrink-0 rounded-2xl object-cover shadow-2xl"
                    style={{ boxShadow: `0 20px 60px ${rarityColor}30, 0 8px 24px rgba(0,0,0,0.5)` }}
                  />
                ) : (
                  <div
                    className="h-[148px] w-[148px] shrink-0 rounded-2xl"
                    style={{
                      background: `linear-gradient(145deg, ${rarityColor}40 0%, #111 100%)`,
                      boxShadow: `0 20px 60px ${rarityColor}20`,
                    }}
                  />
                )}

                {/* Text */}
                <div className="min-w-0 pt-1">
                  <RarityLabel tier={artist.rarity_tier} colored />
                  <h1 className="mt-2 font-sans text-[36px] font-[700] leading-tight text-text-heading md:text-[44px]">
                    {artist.artist_name}
                  </h1>
                  <p className="mt-2 font-sans text-[14px] text-text-metadata">
                    {artist.era_year} · {artist.display_label}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ── BODY ────────────────────────────────────────────────── */}
          <div className="mx-auto max-w-[760px] space-y-8 px-5 pb-20 md:px-8">
            {/* Spotify player (facade loads full embed on click) */}
            {artist.spotify_artist_id && (
              <div>
                <p className="mb-3 text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                  On Spotify
                </p>
                <SpotifyPlayerFacade
                  artistId={artist.spotify_artist_id}
                  artistName={artist.artist_name}
                  imageUrl={imageUrl}
                  eraYear={artist.era_year}
                  displayLabel={artist.display_label}
                />
              </div>
            )}

            {/* Current score */}
            <div className="rounded-xl border border-border-default bg-bg-card p-5">
              <p className="mb-1 text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                Current Score
              </p>
              <p
                className="font-sans text-[36px] font-[700] text-text-heading"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {artist.current_score != null ? artist.current_score.toFixed(2) : '—'}
              </p>
            </div>

            {/* Score history */}
            <div>
              <p className="mb-4 text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                Score History
              </p>
              <LegacyScoreHistory scores={artist.score_history ?? []} />
            </div>

            {/* League activity */}
            <div className="rounded-xl border border-border-default bg-bg-card p-5">
              <p className="font-sans text-[13px] text-text-secondary">
                This era's catalog is currently active in{' '}
                <span className="font-[600] text-text-heading">{activeLeagueCount}</span>{' '}
                {activeLeagueCount === 1 ? 'league' : 'leagues'} this Cycle.
              </p>
            </div>

            {/* CTA */}
            <div>
              <button
                onClick={() => navigate(`/legacy/create?artist=${artist.id}`)}
                className="rounded-full border border-brand-accent bg-transparent px-6 py-2.5 text-[12px] font-[600] uppercase tracking-[0.1em] text-brand-accent transition-colors hover:bg-brand-accent/10 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
              >
                Add to a league
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
