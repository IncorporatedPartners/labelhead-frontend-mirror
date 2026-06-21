import React, { useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, MapPin, TrendingUp, Gem, Star, Trophy, Flame, Music2, Zap, Swords } from 'lucide-react';
import {
  REGIONS,
  type DirectoryArtist,
} from '../../data/artistConstants';
import { selectRotatingArtists } from '../../utils/artistDiscovery';
import { getOwnershipColor } from '../../utils/ownership';
import { ArtistImage } from '../ArtistImage';
import InfoTooltip from '../ui/InfoTooltip';
import { useRoster } from '../../context/RosterContext';
import { useRivalryIntelligence } from '../../hooks/useRivalryIntelligence';

interface DiscoveryEntryPointsProps {
  onRegionSelect: (region: string) => void;
  onQuickFilter: (filter: string) => void;
  /** Pre-merged artists with live API data (ownership, momentum). Falls back to curated if not provided. */
  artists?: DirectoryArtist[];
}

/**
 * Release recency boost — applied to every section's score function so that
 * all categories surface recently-releasing artists to the front.
 *
 * Tiers are deliberately steep so a fresh drop decisively beats a comparable
 * non-releasing artist. Within-week drops get a massive boost because those
 * artists have the highest volatility and are most likely to be recognizable
 * from current news/social — exactly the profile a savvy label owner wants.
 */
function releaseBoost(artist: DirectoryArtist): number {
  const d = artist.daysSinceRelease;
  // Guard: negative values are pre-announced future releases — treat as no boost.
  // Without this, d=-60 would incorrectly match d<=7 and get the max boost.
  if (d != null && d >= 0) {
    if (d <= 7)  return 35.0;   // dropped THIS WEEK — highest volatility, max signal
    if (d <= 30) return 14.0;   // this month — still prominently featured
    if (d <= 60) return 6.0;    // 31-60 days — solid lift
    if (d <= 90) return 2.5;    // 61-90 days — light lift
    return 0;
  }
  // Fallback when daysSinceRelease not yet populated from API
  if (artist.inReleaseWindow) return 14.0;
  return 0;
}

// Mini artist card for discovery strips
const MiniArtistCard: React.FC<{ artist: DirectoryArtist }> = ({ artist }) => {
  const momentumColor = artist.momentum > 0 ? '#27A6FF' : '#FF4757';

  return (
    <Link
      to={`/artists/${artist.slug}`}
      className="group relative shrink-0 w-[160px] rounded-xl border border-[#222222] bg-bg-card overflow-hidden transition-all duration-200 hover:border-[#333333] hover:-translate-y-[2px] hover:shadow-[0_8px_24px_rgba(0,229,255,0.06)]"
    >
      {/* Fresh drop badge */}
      {artist.inReleaseWindow && (
        <div className="absolute top-2 left-2 z-10 flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8px] font-[700] uppercase tracking-wider"
          style={{ background: '#00C48C22', border: '1px solid #00C48C55', color: '#00C48C' }}
        >
          <Music2 className="h-2.5 w-2.5" />
          {artist.daysSinceRelease != null && artist.daysSinceRelease <= 7 ? 'This Week' : 'New Drop'}
        </div>
      )}
      <div className="h-[100px] w-full overflow-hidden">
        <ArtistImage
          artistName={artist.name}
          fallbackImage={artist.image}
          size="md"
          alt={artist.name}
          className="h-full w-full object-cover"
        />
      </div>
      <div className="p-3">
        <div className="text-[12px] font-[600] text-text-primary truncate group-hover:text-brand-ui transition-colors">
          {artist.name}
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <div
            className="text-[14px] font-[800] tabular-nums leading-none"
            style={{
              color: momentumColor,
              fontFamily: "'Cabinet Grotesk', sans-serif",
              textShadow: `0 0 16px ${momentumColor}25`,
            }}
          >
            {artist.momentum.toFixed(1)}
          </div>
          <span className="text-[8px] font-[600] uppercase tracking-wider text-text-metadata">
            {artist.ownershipPct}% owned
          </span>
        </div>
      </div>
    </Link>
  );
};

// Scrollable artist strip component
const ArtistStrip: React.FC<{
  title: React.ReactNode;
  subtitle: string;
  icon: React.ReactNode;
  artists: DirectoryArtist[];
  accentColor?: string;
  actionLabel?: string;
  actionHref?: string;
}> = ({ title, subtitle, icon, artists, accentColor = '#27A6FF', actionLabel, actionHref }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const scrollAmount = direction === 'left' ? -340 : 340;
      scrollRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  if (artists.length === 0) return null;

  return (
    <div className="relative group/strip">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ background: `${accentColor}15`, border: `1px solid ${accentColor}30` }}
          >
            <span style={{ color: accentColor }}>{icon}</span>
          </div>
          <div>
            <h3 className="text-[14px] font-[700] text-text-primary">{title}</h3>
            <p className="text-[11px] text-text-metadata">{subtitle}</p>
          </div>
        </div>
        {actionLabel && actionHref && (
          <Link
            to={actionHref}
            className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata hover:text-brand-ui transition-colors"
          >
            {actionLabel} →
          </Link>
        )}
      </div>

      {/* Scroll buttons — desktop only */}
      <button
        onClick={() => scroll('left')}
        aria-label="Scroll left"
        className="absolute left-0 top-1/2 z-10 hidden md:flex h-8 w-8 items-center justify-center rounded-full bg-bg-card/95 border border-[#222222] text-text-metadata opacity-0 group-hover/strip:opacity-100 transition-opacity hover:text-text-primary hover:border-[#333333] -translate-y-1/2 translate-y-4"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        onClick={() => scroll('right')}
        aria-label="Scroll right"
        className="absolute right-0 top-1/2 z-10 hidden md:flex h-8 w-8 items-center justify-center rounded-full bg-bg-card/95 border border-[#222222] text-text-metadata opacity-0 group-hover/strip:opacity-100 transition-opacity hover:text-text-primary hover:border-[#333333] -translate-y-1/2 translate-y-4"
      >
        <ChevronRight className="h-4 w-4" />
      </button>

      {/* Artist scroll area */}
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto scrollbar-hide scroll-smooth pb-2"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
      >
        {artists.map((artist) => (
          <MiniArtistCard key={artist.id} artist={artist} />
        ))}
      </div>
    </div>
  );
};

// Region chip component
const RegionChip: React.FC<{
  region: string;
  count: number;
  onClick: () => void;
}> = ({ region, count, onClick }) => (
  <button
    onClick={onClick}
    className="shrink-0 flex items-center gap-2 rounded-full border border-[#222222] bg-bg-card px-4 py-2 transition-all duration-200 hover:border-brand-ui/30 hover:bg-bg-elevated group"
  >
    <MapPin className="h-3.5 w-3.5 text-text-metadata group-hover:text-brand-ui transition-colors" />
    <span className="text-[12px] font-[600] text-text-primary group-hover:text-brand-ui transition-colors">
      {region}
    </span>
    <span className="text-[10px] text-text-metadata">
      {count}
    </span>
  </button>
);

export const DiscoveryEntryPoints: React.FC<DiscoveryEntryPointsProps> = ({
  onRegionSelect,
  onQuickFilter,
  artists: mergedArtists,
}) => {
  // Only render sections once live API data is available — the static
  // DIRECTORY_ARTISTS fallback has empty image URLs for almost every artist,
  // which triggers per-card Supabase queries and a long API queue waterfall.
  const sourceArtists = mergedArtists && mergedArtists.length > 0 ? mergedArtists : [];

  // Exclude artists already on the user's roster from "Unsigned" sections
  const { rosterArtists } = useRoster();
  const rosterArtistIds = new Set(rosterArtists.map(a => a.id));

  // Beef Watch — artists in active rivalries
  const { beefArtistIds } = useRivalryIntelligence();

  const {
    justDroppedArtists,
    unsignedHypeArtists,
    breakoutWindowArtists,
    iconsArtists,
    legendsArtists,
    popularThisWeek,
  } = useMemo(() => ({

    // Just Dropped — artists who released new music recently.
    // Within-week drops (daysSinceRelease ≤ 7) score dramatically higher so
    // they always lead the section. These have the highest volatility and
    // are exactly the artists fans are talking about right now.
    justDroppedArtists: selectRotatingArtists({
      artists: sourceArtists,
      label: 'artists-just-dropped',
      limit: 12,
      maxPool: 60,
      filter: (artist) => artist.inReleaseWindow === true || (artist.daysSinceRelease != null && artist.daysSinceRelease <= 60),
      score: (artist) => {
        const d = artist.daysSinceRelease;
        // Within-week gets a massive head-start over any other recency tier
        const weekBoost = d != null && d <= 7 ? 50 : 0;
        return (
          weekBoost +
          releaseBoost(artist) +
          artist.momentum * 1.5 +
          artist.acceleration * 1.0 +
          Math.log10(Math.max(artist.monthlyListeners, 1)) * 1.0
        );
      },
    }),

    // Unsigned Hype — high-momentum, fully undrafted artists
    unsignedHypeArtists: selectRotatingArtists({
      artists: sourceArtists,
      label: 'artists-unsigned-hype',
      limit: 12,
      maxPool: 32,
      filter: (artist) =>
        artist.monthlyListeners > 1_500_000 &&
        artist.ownershipPct === 0 &&
        artist.momentum > 2 &&
        !rosterArtistIds.has(artist.id),
      score: (artist) =>
        artist.momentum * 1.9 +
        artist.acceleration * 1.1 +
        Math.log10(Math.max(artist.monthlyListeners, 1)) * 1.8 -
        artist.ownershipPct * 0.18 +
        releaseBoost(artist),
    }),

    // Breakout Windows — fast-accelerating, low-ownership artists
    breakoutWindowArtists: selectRotatingArtists({
      artists: sourceArtists,
      label: 'artists-breakout-windows',
      limit: 12,
      maxPool: 28,
      filter: (artist) =>
        artist.momentum >= 6 &&
        artist.acceleration > 1 &&
        artist.ownershipPct < 20,
      score: (artist) =>
        artist.momentum * 1.8 +
        artist.acceleration * 1.9 +
        artist.culturalGravity * 0.45 -
        artist.ownershipPct * 0.12 +
        releaseBoost(artist),
    }),

    // Icons — the globally dominant superstars (30M+ monthly listeners).
    // Think Drake, Kendrick, Beyoncé, Eminem, Bad Bunny, Travis Scott, etc.
    // Sorted by listener count at baseline; a new release pushes them to the front.
    iconsArtists: selectRotatingArtists({
      artists: sourceArtists,
      label: 'artists-icons',
      limit: 12,
      maxPool: 30,
      filter: (artist) => artist.monthlyListeners > 30_000_000,
      score: (artist) =>
        Math.log10(Math.max(artist.monthlyListeners, 1)) * 4.0 +
        artist.momentum * 0.5 +
        releaseBoost(artist) * 1.5, // huge bonus if an Icon is back in market
    }),

    // Legends — the foundational, golden-era artists whose cultural impact
    // outlasts their release cadence. High longevity is the primary signal.
    // Think 2Pac, Biggie, Nas, Jay-Z, Wu-Tang, Snoop, Outkast, Ice Cube, etc.
    // A new release from a Legend is a massive scoring event.
    legendsArtists: selectRotatingArtists({
      artists: sourceArtists,
      label: 'artists-legends',
      limit: 12,
      maxPool: 30,
      filter: (artist) => artist.longevity > 85 && artist.monthlyListeners > 3_000_000,
      score: (artist) =>
        artist.longevity * 1.6 +
        Math.log10(Math.max(artist.monthlyListeners, 1)) * 2.0 +
        releaseBoost(artist) * 2.0, // 2× release boost — a Legend dropping is an event
    }),

    // Trending This Cycle — highest momentum right now
    popularThisWeek: selectRotatingArtists({
      artists: sourceArtists,
      label: 'artists-trending-cycle',
      limit: 12,
      maxPool: 36,
      filter: (artist) => artist.momentum > 4,
      score: (artist) =>
        artist.momentum * 2 +
        artist.acceleration +
        Math.max(0, 18 - artist.ownershipPct) * 0.08 +
        releaseBoost(artist),
    }),
  }), [rosterArtistIds, sourceArtists]);

  // Beef Watch — artists in active rivalries, sorted by momentum
  const beefWatchArtists = useMemo(() => {
    if (beefArtistIds.size === 0) return [];
    return sourceArtists
      .filter((a) => beefArtistIds.has(a.id))
      .sort((a, b) => Math.abs(b.momentum) - Math.abs(a.momentum))
      .slice(0, 12);
  }, [beefArtistIds, sourceArtists]);

  // Count artists per region
  const regionCounts = REGIONS.map(region => ({
    region,
    count: sourceArtists.filter(a => a.region === region).length,
  })).filter(r => r.count > 0).sort((a, b) => b.count - a.count);

  return (
    <div className="space-y-6 py-6 border-b border-[#1A1A1A] overflow-x-hidden">
      {/* Section Header */}
      <div>
        <h2 className="text-[11px] font-[600] uppercase tracking-[0.12em] text-text-metadata mb-1">
          Discovery Entry Points
        </h2>
        <p className="text-[13px] text-text-secondary">
          Start exploring the market through curated entry points
        </p>
      </div>

      {/* Region Chips */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <MapPin className="h-4 w-4 text-brand-ui" />
          <span className="text-[12px] font-[600] text-text-primary">Start with a Region</span>
        </div>
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2" style={{ scrollbarWidth: 'none' }}>
          {regionCounts.slice(0, 10).map(({ region, count }) => (
            <RegionChip
              key={region}
              region={region}
              count={count}
              onClick={() => onRegionSelect(region)}
            />
          ))}
        </div>
      </div>

      {/* Just Dropped — the highest-recency section; leads the page when live */}
      {justDroppedArtists.length > 0 && (
        <ArtistStrip
          title={<>Just Dropped <InfoTooltip content="Artists who released new music in the last 60 days. Drops from the last 7 days are pushed to the front — they carry the highest volatility and are the most talked-about artists right now." /></>}
          subtitle="Recent releases — this week's drops lead the section"
          icon={<Zap className="h-4 w-4" />}
          artists={justDroppedArtists}
          accentColor="#F59E0B"
          actionLabel="View All"
          actionHref="/artists?status=fresh-drop"
        />
      )}

      {/* Beef Watch — artists in active rivalries */}
      {beefWatchArtists.length > 0 && (
        <ArtistStrip
          title={<>Beef Watch <InfoTooltip content="Artists currently involved in active rivalries, beefs, or public confrontations. Beef is a cultural signal we surface for context — it is a display-layer tag and does NOT move Momentum. Track these as high-attention narratives to watch." /></>}
          subtitle="Active rivalries — a cultural signal to watch, not a Momentum input"
          icon={<Swords className="h-4 w-4" />}
          artists={beefWatchArtists}
          accentColor="#FF4D4D"
          actionLabel="Rivalries"
          actionHref="/rivalries"
        />
      )}

      {/* Unsigned Hype */}
      {unsignedHypeArtists.length > 0 && (
        <ArtistStrip
          title={<>Unsigned Hype <InfoTooltip content="Artists with high listener momentum but no ownership. Artists who just dropped new music are strongly prioritized — going to market is the strongest buy signal." /></>}
          subtitle="High listeners, no ownership — new releases move to the front"
          icon={<Gem className="h-4 w-4" />}
          artists={unsignedHypeArtists}
          accentColor="#00C48C"
          actionLabel="View All"
          actionHref="/artists?ownership=unsignedHype"
        />
      )}

      {/* Breakout Windows */}
      {breakoutWindowArtists.length > 0 && (
        <ArtistStrip
          title={<>Breakout Windows <InfoTooltip content="Artists accelerating fast with low ownership. New releases are heavily prioritized — a drop during a breakout window is the highest-conviction signal on the platform." /></>}
          subtitle="High momentum, accelerating — new releases move to the front"
          icon={<Flame className="h-4 w-4" />}
          artists={breakoutWindowArtists}
          accentColor="#FF6B35"
          actionLabel="View All"
          actionHref="/artists?status=breakout-window"
        />
      )}

      {/* Icons */}
      {iconsArtists.length > 0 && (
        <ArtistStrip
          title={<>Icons <InfoTooltip content="Global superstars with 30M+ monthly listeners. Drake, Kendrick, Beyoncé, Eminem, Bad Bunny, and peers. Sorted by listener scale — new releases push them to the front." /></>}
          subtitle="Global superstars — new releases are major re-rating events"
          icon={<Star className="h-4 w-4" />}
          artists={iconsArtists}
          accentColor="#F59E0B"
          actionLabel="View All"
          actionHref="/artists?ownership=icons"
        />
      )}

      {/* Legends */}
      {legendsArtists.length > 0 && (
        <ArtistStrip
          title={<>Legends <InfoTooltip content="Foundational hip-hop and R&B artists whose cultural impact endures. 2Pac, Biggie, Nas, Jay-Z, Wu-Tang, Snoop, Outkast, and peers. A new release from a Legend is a scoring event." /></>}
          subtitle="Golden-era icons — a new release is a major market event"
          icon={<Trophy className="h-4 w-4" />}
          artists={legendsArtists}
          accentColor="#A855F7"
          actionLabel="View All"
          actionHref="/artists?ownership=legends"
        />
      )}

      {/* Trending This Cycle */}
      {popularThisWeek.length > 0 && (
        <ArtistStrip
          title="Trending This Cycle"
          subtitle="Highest momentum gains right now — recent releases prioritized"
          icon={<TrendingUp className="h-4 w-4" />}
          artists={popularThisWeek}
          accentColor="#27A6FF"
          actionLabel="View All"
          actionHref="/artists?sort=momentum"
        />
      )}
    </div>
  );
};
