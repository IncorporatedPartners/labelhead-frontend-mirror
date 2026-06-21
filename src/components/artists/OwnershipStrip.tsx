import React, { useRef, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Gem, Users, TrendingUp } from 'lucide-react';
import { type DirectoryArtist } from '../../data/artistConstants';
import { selectRotatingArtists } from '../../utils/artistDiscovery';
import { formatOwnership, ownershipColor as ownershipColorFn } from '../../utils/format';
import { ArtistImage } from '../ArtistImage';

/** Release recency boost applied to all ownership section scores. */
function releaseBoost(artist: DirectoryArtist): number {
  const d = artist.daysSinceRelease;
  if (d != null) {
    if (d <= 7)  return 35.0;   // this week — max volatility signal
    if (d <= 30) return 14.0;
    if (d <= 60) return 6.0;
    if (d <= 90) return 2.5;
    return 0;
  }
  if (artist.inReleaseWindow) return 14.0;
  return 0;
}

// Compact artist card for ownership strips
const CompactArtistCard: React.FC<{ artist: DirectoryArtist }> = ({ artist }) => {
  const momentumColor = artist.momentum > 0 ? '#27A6FF' : '#FF4757';
  const ownershipColor = ownershipColorFn(artist.ownershipPct);

  return (
    <Link
      to={`/artists/${artist.slug}`}
      className="group shrink-0 w-[140px] rounded-xl border border-[#222222] bg-bg-card overflow-hidden transition-all duration-200 hover:border-[#333333] hover:-translate-y-[2px] hover:shadow-[0_8px_24px_rgba(0,229,255,0.08)]"
    >
      <div className="relative h-[90px] w-full overflow-hidden">
        <ArtistImage
          artistName={artist.name}
          fallbackImage={artist.image}
          size="sm"
          alt={artist.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {/* Ownership badge */}
        <div
          className="absolute bottom-2 right-2 px-1.5 py-0.5 rounded text-[9px] font-bold tabular-nums"
          style={{
            background: `${ownershipColor}20`,
            color: ownershipColor,
            border: `1px solid ${ownershipColor}40`,
          }}
        >
          {formatOwnership(artist.ownershipPct)}
        </div>
      </div>
      <div className="p-2.5">
        <div className="text-[11px] font-semibold text-text-primary truncate group-hover:text-brand-ui transition-colors">
          {artist.name}
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <div
            className="text-[13px] font-[800] tabular-nums leading-none"
            style={{
              color: momentumColor,
              fontFamily: "'Cabinet Grotesk', sans-serif",
              textShadow: `0 0 14px ${momentumColor}20`,
            }}
          >
            {artist.momentum.toFixed(1)}
          </div>
          <span className="text-[8px] font-[600] uppercase tracking-wider text-text-metadata">
            {artist.genre}
          </span>
        </div>
      </div>
    </Link>
  );
};

// Rail component for each ownership category
const OwnershipRail: React.FC<{
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  artists: DirectoryArtist[];
  accentColor: string;
  viewAllHref: string;
}> = ({ title, subtitle, icon, artists, accentColor, viewAllHref }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -300 : 300;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  if (artists.length === 0) return null;

  return (
    <div className="relative group/rail">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-7 w-7 items-center justify-center rounded-lg"
            style={{ background: `${accentColor}15`, border: `1px solid ${accentColor}30` }}
          >
            <span style={{ color: accentColor }}>{icon}</span>
          </div>
          <div>
            <h4 className="text-[12px] font-bold text-text-primary">{title}</h4>
            <p className="text-[10px] text-text-metadata">{subtitle}</p>
          </div>
        </div>
        <Link
          to={viewAllHref}
          className="text-[9px] font-semibold uppercase tracking-[0.08em] text-text-metadata hover:text-brand-ui transition-colors"
        >
          View All →
        </Link>
      </div>

      {/* Scroll buttons */}
      <button
        onClick={() => scroll('left')}
        className="absolute left-0 top-1/2 translate-y-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-bg-card/95 border border-[#222222] text-text-metadata opacity-0 group-hover/rail:opacity-100 transition-opacity hover:text-text-primary hover:border-[#333333]"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        onClick={() => scroll('right')}
        className="absolute right-0 top-1/2 translate-y-2 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-bg-card/95 border border-[#222222] text-text-metadata opacity-0 group-hover/rail:opacity-100 transition-opacity hover:text-text-primary hover:border-[#333333]"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      {/* Artist scroll area */}
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto scrollbar-hide scroll-smooth pb-1"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {artists.map((artist) => (
          <CompactArtistCard key={artist.id} artist={artist} />
        ))}
      </div>
    </div>
  );
};

interface OwnershipStripProps {
  /** Pre-merged artists with live API data. Falls back to curated if not provided. */
  artists?: DirectoryArtist[];
}

export const OwnershipStrip: React.FC<OwnershipStripProps> = ({ artists: mergedArtists }) => {
  // Only render from live API data — the static DIRECTORY_ARTISTS fallback has empty image
  // URLs for almost every artist, which triggers per-card Supabase queries on mount.
  const sourceArtists = mergedArtists && mergedArtists.length > 0 ? mergedArtists : [];

  // Compute ownership categories
  const { unsignedHypeStars, crowdedTrades, hiddenValue } = useMemo(() => {
    const unsignedHype = selectRotatingArtists({
      artists: sourceArtists,
      label: 'ownership-unsigned-hype-stars',
      limit: 10,
      maxPool: 28,
      filter: (artist) =>
        artist.monthlyListeners > 2_000_000 &&
        artist.ownershipPct === 0 &&
        artist.momentum > 2.5,
      score: (artist) =>
        artist.momentum * 1.8 +
        artist.acceleration +
        Math.log10(Math.max(artist.monthlyListeners, 1)) * 2 -
        artist.ownershipPct * 0.18 +
        releaseBoost(artist),
    });

    const crowded = selectRotatingArtists({
      artists: sourceArtists,
      label: 'ownership-crowded-trades',
      limit: 10,
      maxPool: 24,
      filter: (artist) => artist.ownershipPct > 20,
      score: (artist) =>
        artist.ownershipPct * 1.25 +
        artist.momentum * 0.55 +
        artist.longevity * 0.08 +
        releaseBoost(artist),
    });

    const hidden = selectRotatingArtists({
      artists: sourceArtists,
      label: 'ownership-hidden-value',
      limit: 10,
      maxPool: 30,
      filter: (artist) =>
        artist.monthlyListeners > 500_000 &&
        artist.monthlyListeners < 15_000_000 &&
        artist.ownershipPct < 18 &&
        artist.momentum > 4,
      score: (artist) =>
        artist.momentum * 2 +
        artist.acceleration * 1.1 +
        artist.culturalGravity * 0.45 -
        artist.ownershipPct * 0.12 +
        releaseBoost(artist),
    });

    return {
      unsignedHypeStars: unsignedHype,
      crowdedTrades: crowded,
      hiddenValue: hidden,
    };
  }, [sourceArtists]);

  // Don't render if no data
  if (unsignedHypeStars.length === 0 && crowdedTrades.length === 0 && hiddenValue.length === 0) {
    return null;
  }

  return (
    <div className="space-y-6 py-6 border-b border-[#1A1A1A]">
      {/* Section Header */}
      <div>
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-text-metadata mb-1">
          Ownership Opportunities
        </h3>
        <p className="text-[13px] text-text-secondary">
          Strategic entry points based on market positioning
        </p>
      </div>

      {/* Rails */}
      <div className="space-y-6">
        <OwnershipRail
          title="Unsigned Hype Stars"
          subtitle="High listeners, low ownership — early alpha potential"
          icon={<Gem className="h-3.5 w-3.5" />}
          artists={unsignedHypeStars}
          accentColor="#00C48C"
          viewAllHref="/artists?ownership=unsigned hype"
        />

        <OwnershipRail
          title="Hidden Value"
          subtitle="Rising momentum, under the radar"
          icon={<TrendingUp className="h-3.5 w-3.5" />}
          artists={hiddenValue}
          accentColor="#A855F7"
          viewAllHref="/artists?ownership=unsigned hype&sort=momentum"
        />

        <OwnershipRail
          title="Crowded Trades"
          subtitle="High ownership — consider contrarian plays"
          icon={<Users className="h-3.5 w-3.5" />}
          artists={crowdedTrades}
          accentColor="#FFA800"
          viewAllHref="/artists?ownership=popularPicks"
        />
      </div>
    </div>
  );
};
