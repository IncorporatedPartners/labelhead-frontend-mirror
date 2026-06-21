// Artist Constants — types, genres, regions, filters, and sort helpers
// Data now comes from the /api/artists endpoint (DB is single source of truth)

// Re-export curated directory data for components not yet migrated to API
export { DIRECTORY_ARTISTS, ARTIST_COUNT, getArtistBySlug, searchArtists } from './artistsDirectory';

export interface DirectoryArtist {
  id: string;
  slug: string;
  name: string;
  image: string;
  genre: string;
  genres: string[];
  region: string;
  monthlyListeners: number;
  ownershipPct: number;
  momentum: number;
  acceleration: number;
  culturalGravity: number;
  longevity: number;
  statusTags: string[];
  signable: boolean;
  portalAvailable: boolean;
  rivalryActive: boolean;
  isWatchlisted?: boolean;
  sparklineData: number[];
  aliases?: string[];
  /** Short artist bio for Scout Report context */
  bio?: string;
  /** DB UUID for roster/signing operations */
  dbId?: string;
  /** Days since artist's latest Spotify release (null = unknown) */
  daysSinceRelease?: number | null;
  /** True if latest release is within the past 30 days */
  inReleaseWindow?: boolean;
}

// Genre definitions
export const GENRES = ['Hip-Hop', 'R&B', 'Drill', 'Plugg', 'Rage', 'Trap', 'Pop', 'International'] as const;
export type Genre = typeof GENRES[number];

// Region definitions
export const REGIONS = [
  'Bay Area', 'Los Angeles', 'Atlanta', 'Chicago', 'Detroit',
  'Memphis', 'Houston', 'New York', 'DMV', 'Toronto', 'UK',
  'Miami', 'Philadelphia', 'Cleveland', 'St. Louis', 'New Orleans', 'Louisville', 'North Carolina',
  'International'
] as const;
export type Region = typeof REGIONS[number];

// Ownership filter categories
export const OWNERSHIP_FILTERS = {
  unsigned: { label: 'Unsigned', description: '0% owned — no label has signed them', filter: (a: DirectoryArtist) => a.ownershipPct === 0 },
  unsignedHype: { label: 'Unsigned Hype', description: 'High momentum, no ownership', filter: (a: DirectoryArtist) => a.ownershipPct === 0 && a.momentum > 4 },
  icons: { label: 'Icons', description: 'Global superstars — 30M+ monthly listeners', filter: (a: DirectoryArtist) => a.monthlyListeners > 30_000_000 },
  legends: { label: 'Legends', description: 'Foundational hip-hop artists with enduring cultural impact', filter: (a: DirectoryArtist) => a.longevity > 85 && a.monthlyListeners > 3_000_000 },
  popularPicks: { label: 'Popular Picks', description: '>30% owned', filter: (a: DirectoryArtist) => a.ownershipPct > 30 },
  sleepingGiants: { label: 'Sleeping Giants', description: 'High streams, low ownership', filter: (a: DirectoryArtist) => a.monthlyListeners > 10000000 && a.ownershipPct < 8 },
  crowdedTrades: { label: 'Crowded Trades', description: '>40% owned', filter: (a: DirectoryArtist) => a.ownershipPct > 40 },
} as const;

// Status tag definitions with computed rules
// Thresholds calibrated for v5 scoring: momentum 0-15, acceleration 0-15
export const STATUS_TAGS = {
  'breakout-window': { label: 'Breakout Window Open', check: (a: DirectoryArtist) => a.momentum > 6 && a.ownershipPct < 15 && a.acceleration > 2 },
  'rising': { label: 'Rising This Cycle', check: (a: DirectoryArtist) => a.momentum > 5 && a.acceleration > 0 },
  'rivalry-active': { label: 'Rivalry Active', check: (a: DirectoryArtist) => a.rivalryActive },
  'sleeping-giant': { label: 'Sleeping Giant', check: (a: DirectoryArtist) => a.monthlyListeners > 10000000 && a.ownershipPct < 8 },
  'high-acceleration': { label: 'High Acceleration', check: (a: DirectoryArtist) => a.acceleration > 4 },
  'portal-available': { label: 'Portal Available', check: (a: DirectoryArtist) => a.portalAvailable },
  'fresh-drop': { label: 'Fresh Drop', check: (a: DirectoryArtist) => a.inReleaseWindow === true },
} as const;

// Compute which status tags apply to an artist based on current field values
export const computeStatusTags = (artist: Omit<DirectoryArtist, 'statusTags'>): string[] => {
  const tags: string[] = [];
  Object.entries(STATUS_TAGS).forEach(([key, { check }]) => {
    if (check(artist as DirectoryArtist)) tags.push(key);
  });
  return tags;
};

// Sort helpers
export type SortOption = 'momentum' | 'acceleration' | 'culturalGravity' | 'longevity' | 'ownership' | 'listeners' | 'alphabetical';

export const sortArtists = (artists: DirectoryArtist[], sortBy: SortOption, ascending = false): DirectoryArtist[] => {
  const sorted = [...artists].sort((a, b) => {
    switch (sortBy) {
      case 'momentum': return b.momentum - a.momentum;
      case 'acceleration': return b.acceleration - a.acceleration;
      case 'culturalGravity': return b.culturalGravity - a.culturalGravity;
      case 'longevity': return b.longevity - a.longevity;
      case 'ownership': return a.ownershipPct - b.ownershipPct;
      case 'listeners': return b.monthlyListeners - a.monthlyListeners;
      case 'alphabetical': return a.name.localeCompare(b.name);
      default: return 0;
    }
  });
  return ascending ? sorted.reverse() : sorted;
};

// Get related artists based on similarity (operates on any artist array)
export const getRelatedArtists = (artists: DirectoryArtist[], target: DirectoryArtist, limit = 6): DirectoryArtist[] => {
  return artists
    .filter(a => a.id !== target.id)
    .map(a => ({
      artist: a,
      score: (a.region === target.region ? 3 : 0) +
             (a.genre === target.genre ? 2 : 0) +
             (Math.abs(a.momentum - target.momentum) < 10 ? 1 : 0)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(item => item.artist);
};
