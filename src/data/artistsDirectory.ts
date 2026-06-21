// Artists Directory - Comprehensive artist dataset for LabelHead
// 500+ artists covering all genres, regions, and tiers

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
  bio?: string;
  spotifyId?: string;
  featuredTrackId?: string;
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
  unsignedHype: { label: 'Unsigned Hype', description: '0% owned — no label has signed them', filter: (a: DirectoryArtist) => a.ownershipPct === 0 },
  popularPicks: { label: 'Popular Picks', description: '>30% owned', filter: (a: DirectoryArtist) => a.ownershipPct > 30 },
  sleepingGiants: { label: 'Sleeping Giants', description: 'High streams, low ownership', filter: (a: DirectoryArtist) => a.monthlyListeners > 10000000 && a.ownershipPct < 8 },
  crowdedTrades: { label: 'Crowded Trades', description: '>40% owned', filter: (a: DirectoryArtist) => a.ownershipPct > 40 },
} as const;

// Status tag definitions with computed rules
// Status tags — thresholds calibrated for v5 scoring: momentum 0-15, acceleration 0-15
export const STATUS_TAGS = {
  'breakout-window': { label: 'Breakout Window Open', check: (a: DirectoryArtist) => a.momentum > 6 && a.ownershipPct < 15 && a.acceleration > 2 },
  'rising': { label: 'Rising This Cycle', check: (a: DirectoryArtist) => a.momentum > 5 && a.acceleration > 0 },
  'rivalry-active': { label: 'Rivalry Active', check: (a: DirectoryArtist) => a.rivalryActive },
  'sleeping-giant': { label: 'Sleeping Giant', check: (a: DirectoryArtist) => a.monthlyListeners > 10000000 && a.ownershipPct < 8 },
  'high-acceleration': { label: 'High Acceleration', check: (a: DirectoryArtist) => a.acceleration > 4 },
  'portal-available': { label: 'Portal Available', check: (a: DirectoryArtist) => a.portalAvailable },
} as const;

// Seeded PRNG so sparkline data is stable across renders
const seededRandom = (seed: number): (() => number) => {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

const hashString = (str: string): number => {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
};

// Generate sparkline data seeded by artist name so it's deterministic
const generateSparkline = (
  trend: 'up' | 'down' | 'volatile' | 'stable' = 'stable',
  artistName = 'default',
  momentum = 0,
): number[] => {
  const rng = seededRandom(hashString(artistName));
  // Base the center around a value that reflects the momentum magnitude
  const center = 50 + momentum * 1.5;
  const base = Math.max(15, Math.min(85, center + (rng() - 0.5) * 20));

  return Array.from({ length: 20 }, (_, i) => {
    const noise = (rng() - 0.5) * 12;
    const progress = i / 19;
    if (trend === 'up') return Math.min(98, base - 15 + (progress * 30) + noise);
    if (trend === 'down') return Math.max(2, base + 15 - (progress * 30) + noise);
    if (trend === 'volatile') return Math.max(5, Math.min(95, base + (Math.sin(i * 0.8) * 18) + noise));
    return Math.max(5, Math.min(95, base + noise));
  });
};

// Helper to generate slug from name
const slugify = (name: string): string =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Helper to compute status tags for an artist
const computeStatusTags = (artist: Omit<DirectoryArtist, 'statusTags'>): string[] => {
  const tags: string[] = [];
  Object.entries(STATUS_TAGS).forEach(([key, { check }]) => {
    if (check(artist as DirectoryArtist)) tags.push(key);
  });
  return tags;
};

// Artist factory
const createArtist = (
  name: string,
  genre: Genre,
  region: Region,
  monthlyListeners: number,
  ownershipPct: number,
  momentum: number,
  acceleration: number,
  options: Partial<{
    culturalGravity: number;
    longevity: number;
    signable: boolean;
    portalAvailable: boolean;
    rivalryActive: boolean;
    image: string;
    genres: string[];
    trend: 'up' | 'down' | 'volatile' | 'stable';
    aliases: string[];
    bio: string;
    spotifyId: string;
    featuredTrackId: string;
  }> = {}
): DirectoryArtist => {
  const id = slugify(name);
  const base: Omit<DirectoryArtist, 'statusTags'> = {
    id,
    slug: id,
    name,
    image: options.image || '',
    genre,
    genres: options.genres || [genre],
    region,
    monthlyListeners,
    ownershipPct: 0, // Always 0 in curated data — real ownership comes from API roster counts
    momentum: 0, // computed below from formula
    acceleration,
    culturalGravity: options.culturalGravity ?? Math.round(momentum * 0.6 + seededRandom(hashString(name + 'culturalGravity'))() * 10),
    longevity: options.longevity ?? Math.round(50 + seededRandom(hashString(name + 'longevity'))() * 40),
    signable: options.signable ?? true,
    portalAvailable: options.portalAvailable ?? Math.random() > 0.7,
    rivalryActive: options.rivalryActive ?? false,
    sparklineData: [], // computed below
    aliases: options.aliases,
    bio: options.bio,
    spotifyId: options.spotifyId,
    featuredTrackId: options.featuredTrackId,
  };
  // Compute momentum from the three-layer Momentum formula:
  // Acceleration 0.40 + Cultural Gravity 0.35 + (Longevity / 10) * 0.25
  const computedMomentum = Math.round(
    (base.acceleration * 0.40 + base.culturalGravity * 0.35 + (base.longevity / 10) * 0.25) * 10
  ) / 10;
  base.momentum = computedMomentum;
  base.sparklineData = generateSparkline(
    options.trend || (computedMomentum > 10 ? 'up' : computedMomentum < -5 ? 'down' : 'stable'),
    name,
    computedMomentum,
  );
  return { ...base, statusTags: computeStatusTags(base) };
};

// ============================================
// COMPREHENSIVE ARTIST DATABASE (500+ artists)
// ============================================

export const DIRECTORY_ARTISTS: DirectoryArtist[] = [
  // ==========================================
  // GLOBAL STARS (High listeners, varied ownership)
  // ==========================================
  createArtist('Drake', 'Hip-Hop', 'Toronto', 85200000, 42, -8.2, -2.1, { rivalryActive: true, trend: 'down', image: 'https://i.scdn.co/image/ab6761610000e5eb4293385d324db8558179afd9' }),
  createArtist('Kendrick Lamar', 'Hip-Hop', 'Los Angeles', 52800000, 18, 22.1, 12.4, { rivalryActive: true, trend: 'up' }),
  createArtist('Travis Scott', 'Hip-Hop', 'Houston', 48100000, 39, 4.4, 1.2, { rivalryActive: true }),
  createArtist('J. Cole', 'Hip-Hop', 'North Carolina', 41200000, 28, 5.8, 2.1),
  createArtist('DaBaby', 'Hip-Hop', 'North Carolina', 25000000, 18, 3.4, 1.6, { longevity: 70, aliases: ['Da Baby'] }),
  createArtist('Future', 'Hip-Hop', 'Atlanta', 45600000, 27, 9.8, 6.2, { rivalryActive: true, trend: 'up' }),
  createArtist('21 Savage', 'Hip-Hop', 'Atlanta', 38400000, 24, 7.2, 4.8, { rivalryActive: true }),
  createArtist('Lil Baby', 'Hip-Hop', 'Atlanta', 42100000, 31, 6.4, 3.1),
  createArtist('Metro Boomin', 'Hip-Hop', 'St. Louis', 31200000, 19, 4.1, 2.8, { rivalryActive: true }),
  createArtist('Post Malone', 'Pop', 'Los Angeles', 52400000, 35, 3.2, 1.4),
  createArtist('The Weeknd', 'R&B', 'Toronto', 78500000, 38, 8.5, 4.2, { trend: 'up' }),
  createArtist('SZA', 'R&B', 'New York', 62400000, 28, 8.8, 5.1, { trend: 'up' }),
  createArtist('Doja Cat', 'Pop', 'Los Angeles', 58200000, 32, 6.2, 3.8),
  createArtist('Tyler, The Creator', 'Hip-Hop', 'Los Angeles', 38700000, 31, 7.2, 4.1),
  createArtist('Kanye West', 'Hip-Hop', 'Chicago', 52100000, 45, -2.4, -1.2, { trend: 'volatile' }),
  createArtist('Cardi B', 'Hip-Hop', 'New York', 41800000, 36, 2.8, 1.4, { rivalryActive: true }),
  createArtist('Nicki Minaj', 'Hip-Hop', 'New York', 48900000, 31, 5.9, 2.8, { rivalryActive: true }),
  createArtist('Megan Thee Stallion', 'Hip-Hop', 'Houston', 28400000, 22, 6.4, 3.2, { rivalryActive: true, trend: 'up' }),
  createArtist('Lil Uzi Vert', 'Hip-Hop', 'Philadelphia', 35600000, 26, 5.1, 2.4),
  createArtist('Playboi Carti', 'Hip-Hop', 'Atlanta', 28100000, 17, 11.6, 8.2, { rivalryActive: true, trend: 'up' }),
  createArtist('Young Thug', 'Hip-Hop', 'Atlanta', 32400000, 24, -4.2, -2.1, { trend: 'down' }),
  createArtist('Gunna', 'Hip-Hop', 'Atlanta', 29800000, 22, 3.8, 1.9),
  createArtist('Lil Durk', 'Hip-Hop', 'Chicago', 34200000, 25, 4.5, 2.2, { rivalryActive: true }),
  createArtist('YoungBoy Never Broke Again', 'Hip-Hop', 'New Orleans', 31500000, 21, 6.8, 3.4, { rivalryActive: true, image: 'https://cdn-images.dzcdn.net/images/artist/d8d4dbdd6d5eb10491c8dc3b5370ae7e/1000x1000-000000-80-0-0.jpg', aliases: ['NBA YoungBoy', 'NBA Youngboy', 'YB'] }),
  createArtist('Rod Wave', 'Hip-Hop', 'Miami', 28900000, 19, 5.2, 2.6), // St. Petersburg, FL
  createArtist('Offset', 'Hip-Hop', 'Atlanta', 18200000, 14, -2.7, -1.4, { rivalryActive: true }),
  createArtist('Quavo', 'Hip-Hop', 'Atlanta', 16800000, 12, -1.2, -0.8, { rivalryActive: true }),
  createArtist('Chris Brown', 'R&B', 'DMV', 42100000, 29, 1.9, 0.8, { rivalryActive: true }), // Virginia
  createArtist('Summer Walker', 'R&B', 'Atlanta', 24600000, 18, 4.2, 2.1),
  createArtist('Bryson Tiller', 'R&B', 'Louisville', 18400000, 14, 2.8, 1.4),
  createArtist('H.E.R.', 'R&B', 'Bay Area', 15200000, 11, 3.1, 1.6),

  // ==========================================
  // BAY AREA ARTISTS (Regional focus)
  // ==========================================
  createArtist('E-40', 'Hip-Hop', 'Bay Area', 4200000, 6, 3.2, 1.8, { longevity: 92 }),
  createArtist('Too $hort', 'Hip-Hop', 'Bay Area', 5100000, 7, 2.4, 1.2, { longevity: 94 }),
  createArtist('Larry June', 'Hip-Hop', 'Bay Area', 2800000, 4, 12.4, 8.6, { trend: 'up' }),
  createArtist('LaRussell', 'Hip-Hop', 'Bay Area', 680000, 2, 6.2, 4.8, { trend: 'up' }),
  createArtist('P-Lo', 'Hip-Hop', 'Bay Area', 1400000, 3, 6.8, 4.2),
  createArtist('ALLBLACK', 'Hip-Hop', 'Bay Area', 1100000, 3, 5.2, 3.1),
  createArtist('Saweetie', 'Hip-Hop', 'Bay Area', 12400000, 18, 4.8, 2.4),
  createArtist('Kamaiyah', 'Hip-Hop', 'Bay Area', 820000, 2, 4.1, 2.2),
  createArtist('SOB x RBE', 'Hip-Hop', 'Bay Area', 1600000, 4, 3.4, 1.8),
  createArtist('G-Eazy', 'Hip-Hop', 'Bay Area', 18200000, 22, 2.1, 0.9),
  createArtist('Kehlani', 'R&B', 'Bay Area', 14800000, 16, 3.8, 1.9),
  createArtist('Guapdad 4000', 'Hip-Hop', 'Bay Area', 680000, 2, 5.6, 3.4),
  createArtist('Nef The Pharaoh', 'Hip-Hop', 'Bay Area', 420000, 1, 2.8, 1.4),
  createArtist('Philthy Rich', 'Hip-Hop', 'Bay Area', 380000, 1, 2.2, 1.1),
  createArtist('Mozzy', 'Hip-Hop', 'Bay Area', 2100000, 5, 4.4, 2.2),
  createArtist('Berner', 'Hip-Hop', 'Bay Area', 1800000, 4, 3.2, 1.6),

  // ==========================================
  // ATLANTA ARTISTS
  // ==========================================
  createArtist('2 Chainz', 'Hip-Hop', 'Atlanta', 14200000, 18, 2.8, 1.4),
  createArtist('Gucci Mane', 'Hip-Hop', 'Atlanta', 16800000, 19, 3.4, 1.7),
  createArtist('Migos', 'Hip-Hop', 'Atlanta', 22400000, 24, -1.2, -0.6, { trend: 'down' }),
  createArtist('Latto', 'Hip-Hop', 'Atlanta', 18600000, 21, 5.8, 3.2, { rivalryActive: true, spotifyId: '3MdXrJWsbVzdn6fe5JYkSQ' }),
  createArtist('Mike WiLL Made-It', 'Hip-Hop', 'Atlanta', 8200000, 12, 3.6, 2.0, { image: 'https://cdn-images.dzcdn.net/images/artist/91e5098a8a790fd1bbc7e71fba9c122f/1000x1000-000000-80-0-0.jpg' }),
  createArtist('JID', 'Hip-Hop', 'Atlanta', 8400000, 9, 8.4, 5.2, { trend: 'up' }),
  createArtist('EarthGang', 'Hip-Hop', 'Atlanta', 2800000, 4, 4.2, 2.1),
  createArtist('6LACK', 'R&B', 'Atlanta', 9200000, 11, 3.8, 1.9),
  createArtist('Killer Mike', 'Hip-Hop', 'Atlanta', 2400000, 5, 6.2, 3.8),
  createArtist('T.I.', 'Hip-Hop', 'Atlanta', 12100000, 16, 1.8, 0.9, { longevity: 88 }),
  createArtist('Jeezy', 'Hip-Hop', 'Atlanta', 8400000, 12, 2.2, 1.1, { longevity: 86 }),
  createArtist('Ludacris', 'Hip-Hop', 'Atlanta', 14200000, 18, 1.4, 0.7, { longevity: 90 }),
  createArtist('Usher', 'R&B', 'Atlanta', 28400000, 26, 12.4, 8.2, { trend: 'up' }),
  createArtist('T-Pain', 'R&B', 'Miami', 11800000, 14, 4.2, 2.1, { longevity: 82 }),
  createArtist('Jacquees', 'R&B', 'Atlanta', 6200000, 8, 3.4, 1.7),
  createArtist('Yung Baby Tate', 'Hip-Hop', 'Atlanta', 1400000, 3, 4.8, 2.6),

  // ==========================================
  // CHICAGO ARTISTS
  // ==========================================
  createArtist('Chance the Rapper', 'Hip-Hop', 'Chicago', 18200000, 22, 2.4, 1.2),
  createArtist('Chief Keef', 'Drill', 'Chicago', 8400000, 12, 4.8, 2.8, { longevity: 78 }),
  createArtist('Polo G', 'Hip-Hop', 'Chicago', 21400000, 24, 3.2, 1.6),
  createArtist('G Herbo', 'Hip-Hop', 'Chicago', 9800000, 14, 4.4, 2.2),
  createArtist('Lil Herb', 'Drill', 'Chicago', 4200000, 8, 3.8, 1.9),
  createArtist('King Von', 'Drill', 'Chicago', 11200000, 16, 2.8, 1.4, { longevity: 72 }),
  createArtist('Juice WRLD', 'Hip-Hop', 'Chicago', 42800000, 32, 4.2, 2.1, { longevity: 68 }),
  createArtist('Saba', 'Hip-Hop', 'Chicago', 3200000, 5, 5.8, 3.4),
  createArtist('Noname', 'Hip-Hop', 'Chicago', 2100000, 4, 4.2, 2.4),
  createArtist('Smino', 'Hip-Hop', 'St. Louis', 4800000, 7, 6.4, 3.8),
  createArtist('Twista', 'Hip-Hop', 'Chicago', 4200000, 8, 1.8, 0.9, { longevity: 84 }),
  createArtist('Common', 'Hip-Hop', 'Chicago', 6800000, 11, 2.2, 1.1, { longevity: 92 }),
  createArtist('Lupe Fiasco', 'Hip-Hop', 'Chicago', 5400000, 9, 3.4, 1.8, { longevity: 88 }),
  createArtist('Vic Mensa', 'Hip-Hop', 'Chicago', 1800000, 4, 3.2, 1.6),
  createArtist('Calboy', 'Hip-Hop', 'Chicago', 2400000, 5, 4.8, 2.6),

  // ==========================================
  // HOUSTON ARTISTS
  // ==========================================
  createArtist('Beyoncé', 'R&B', 'Houston', 62400000, 34, 6.8, 3.4, { trend: 'up' }),
  createArtist('Lizzo', 'Pop', 'Houston', 24200000, 26, 3.2, 1.6),
  createArtist('Don Toliver', 'Hip-Hop', 'Houston', 22800000, 21, 5.4, 2.8),
  createArtist('Maxo Kream', 'Hip-Hop', 'Houston', 2400000, 4, 5.8, 3.2),
  createArtist('Tobe Nwigwe', 'Hip-Hop', 'Houston', 1200000, 2, 6.2, 3.8),
  createArtist('Bun B', 'Hip-Hop', 'Houston', 2800000, 6, 2.4, 1.2, { longevity: 90 }),
  createArtist('Scarface', 'Hip-Hop', 'Houston', 2100000, 5, 1.8, 0.9, { longevity: 94 }),
  createArtist('Z-Ro', 'Hip-Hop', 'Houston', 1400000, 3, 2.2, 1.1, { longevity: 86 }),
  createArtist('Slim Thug', 'Hip-Hop', 'Houston', 1800000, 4, 2.8, 1.4, { longevity: 84 }),
  createArtist('Paul Wall', 'Hip-Hop', 'Houston', 2400000, 5, 2.4, 1.2, { longevity: 82 }),
  createArtist('Chamillionaire', 'Hip-Hop', 'Houston', 4200000, 8, 1.2, 0.6, { longevity: 80 }),
  createArtist('Mike Jones', 'Hip-Hop', 'Houston', 1600000, 4, 1.4, 0.7, { longevity: 76 }),
  createArtist('Kirko Bangz', 'Hip-Hop', 'Houston', 1100000, 3, 2.8, 1.4),
  createArtist('Sauce Walka', 'Hip-Hop', 'Houston', 680000, 2, 4.2, 2.4),
  createArtist('Trae tha Truth', 'Hip-Hop', 'Houston', 1200000, 3, 2.6, 1.3, { longevity: 82 }),

  // ==========================================
  // NEW YORK ARTISTS
  // ==========================================
  createArtist('Jay-Z', 'Hip-Hop', 'New York', 32400000, 36, 2.8, 1.4, { longevity: 96, image: 'https://cdn-images.dzcdn.net/images/artist/90fab088c4d091618e7386f688803673/1000x1000-000000-80-0-0.jpg' }),
  createArtist('Nas', 'Hip-Hop', 'New York', 14200000, 18, 3.4, 1.7, { longevity: 94 }),
  createArtist('AZ', 'Hip-Hop', 'New York', 680000, 2, 2.8, 1.2, { longevity: 88, image: 'https://i.scdn.co/image/ab676161000051746de585ce055095290e66eaef' }),
  createArtist('A Boogie wit da Hoodie', 'Hip-Hop', 'New York', 22000000, 20, 4.6, 2.8, { aliases: ['A Boogie'] }),
  createArtist('Don Q', 'Hip-Hop', 'New York', 420000, 2, 3.4, 1.7),
  createArtist('Boogie', 'Hip-Hop', 'Los Angeles', 1800000, 4, 3.8, 1.9),
  createArtist('A$AP Rocky', 'Hip-Hop', 'New York', 24800000, 26, 4.2, 2.1),
  createArtist('A$AP Ferg', 'Hip-Hop', 'New York', 8400000, 12, 3.8, 1.9),
  createArtist('Pop Smoke', 'Drill', 'New York', 28400000, 24, 5.8, 2.9, { longevity: 66 }),
  createArtist('Fivio Foreign', 'Drill', 'New York', 8200000, 11, 6.4, 3.6),
  createArtist('French Montana', 'Hip-Hop', 'New York', 12400000, 16, 2.4, 1.2),
  createArtist('Joey Bada$$', 'Hip-Hop', 'New York', 6800000, 9, 4.8, 2.6),
  createArtist('Action Bronson', 'Hip-Hop', 'New York', 2100000, 4, 3.2, 1.6),
  createArtist('The LOX', 'Hip-Hop', 'New York', 1800000, 4, 2.4, 1.2, { longevity: 88 }),
  createArtist('Jadakiss', 'Hip-Hop', 'New York', 4200000, 8, 2.8, 1.4, { longevity: 86 }),
  createArtist('Fabolous', 'Hip-Hop', 'New York', 6800000, 11, 2.2, 1.1, { longevity: 84 }),
  createArtist('50 Cent', 'Hip-Hop', 'New York', 28400000, 28, 1.8, 0.9, { longevity: 86 }),
  createArtist('Busta Rhymes', 'Hip-Hop', 'New York', 8400000, 12, 2.4, 1.2, { longevity: 90 }),
  createArtist('Ice Spice', 'Hip-Hop', 'New York', 18200000, 24, 8.4, 5.2, { trend: 'up', rivalryActive: true, spotifyId: '3LZZPxNDGDFVSIPqf4JuEf' }),
  createArtist('Sheck Wes', 'Hip-Hop', 'New York', 6200000, 9, 2.8, 1.4),
  createArtist('Sleepy Hallow', 'Drill', 'New York', 4800000, 7, 4.4, 2.4),
  createArtist('Bizzy Banks', 'Drill', 'New York', 1400000, 3, 5.2, 3.1),
  createArtist('Kay Flock', 'Drill', 'New York', 3200000, 6, 5.8, 3.4),
  createArtist('Sha EK', 'Drill', 'New York', 980000, 2, 6.4, 3.8),
  createArtist('Yuno Miles', 'Hip-Hop', 'New York', 520000, 1, 7.2, 4.8, { trend: 'up', image: 'https://cdn-images.dzcdn.net/images/artist/75c80e8be2a8c08a9f7767235ab1396c/1000x1000-000000-80-0-0.jpg' }),
  createArtist('Cam\'Ron', 'Hip-Hop', 'New York', 2400000, 5, 2.4, 1.2, { longevity: 86, image: 'https://cdn-images.dzcdn.net/images/artist/f21f415ddd59007c90d41e292cf90939/1000x1000-000000-80-0-0.jpg' }),
  createArtist('Mobb Deep', 'Hip-Hop', 'New York', 4800000, 8, 2.2, 1.1, { longevity: 90, image: 'https://cdn-images.dzcdn.net/images/artist/6091301866ae1bb1caa54a33a4033f23/1000x1000-000000-80-0-0.jpg' }),
  createArtist('Jim Jones', 'Hip-Hop', 'New York', 3200000, 6, 2.6, 1.3, { longevity: 82, image: 'https://cdn-images.dzcdn.net/images/artist/aadb055af46af712f7192b4342fd874c/1000x1000-000000-80-0-0.jpg' }),
  createArtist('Max B', 'Hip-Hop', 'New York', 1200000, 3, 3.2, 1.8, { longevity: 78, image: 'https://cdn-images.dzcdn.net/images/artist/38af02554ac08a21a79f4ba735c632f3/1000x1000-000000-80-0-0.jpg' }),
  createArtist('Conway the Machine', 'Hip-Hop', 'New York', 1800000, 4, 5.4, 3.2, { image: 'https://cdn-images.dzcdn.net/images/artist/8dff08ff2d5162f65d9b44343f63e548/1000x1000-000000-80-0-0.jpg' }),
  createArtist('Westside Gunn', 'Hip-Hop', 'New York', 2400000, 5, 6.2, 3.8, { longevity: 75, image: 'https://cdn-images.dzcdn.net/images/artist/7e9cf830c300127e64d5bd787e7a5260/1000x1000-000000-80-0-0.jpg' }),
  createArtist('Armani Caesar', 'Hip-Hop', 'New York', 500000, 2, 5.8, 3.4, { longevity: 55 }),
  createArtist('Stove God Cooks', 'Hip-Hop', 'New York', 580000, 2, 10.9, 12.1, { trend: 'up', culturalGravity: 12.3, longevity: 68, image: 'https://cdn-images.dzcdn.net/images/artist/d7c487e6a01e18f7e2772ffc3c48c518/1000x1000-000000-80-0-0.jpg' }),
  createArtist('Rome Streetz', 'Hip-Hop', 'New York', 220000, 1, 5.8, 3.6, { image: 'https://cdn-images.dzcdn.net/images/artist/a844bee53d767a3d11048aa282fcb421/1000x1000-000000-80-0-0.jpg' }),
  createArtist('Roc Marciano', 'Hip-Hop', 'New York', 420000, 2, 4.2, 2.4, { longevity: 80, image: 'https://cdn-images.dzcdn.net/images/artist/85417adc5a39e862f7b90b2f8f6b7e5d/1000x1000-000000-80-0-0.jpg' }),
  createArtist('38 Spesh', 'Hip-Hop', 'New York', 180000, 1, 4.8, 2.8, { image: 'https://cdn-images.dzcdn.net/images/artist/2b1c236cbf545abbcecf257da709d569/1000x1000-000000-80-0-0.jpg' }),
  createArtist('Clipse', 'Hip-Hop', 'DMV', 2800000, 5, 3.8, 2.1, { longevity: 84, image: 'https://cdn-images.dzcdn.net/images/artist/6a565341d1cfad12ecd96daf460b63b4/1000x1000-000000-80-0-0.jpg' }),

  // ==========================================
  // LOS ANGELES ARTISTS
  // ==========================================
  createArtist('Snoop Dogg', 'Hip-Hop', 'Los Angeles', 32400000, 32, 2.4, 1.2, { longevity: 94 }),
  createArtist('Dr. Dre', 'Hip-Hop', 'Los Angeles', 18200000, 24, 1.8, 0.9, { longevity: 96 }),
  // Note: Kendrick Lamar already listed in Global Stars section
  createArtist('Roddy Ricch', 'Hip-Hop', 'Los Angeles', 24800000, 22, 5.8, 3.4, { trend: 'up' }),
  createArtist('ScHoolboy Q', 'Hip-Hop', 'Los Angeles', 9800000, 14, 4.2, 2.1),
  createArtist('YG', 'Hip-Hop', 'Los Angeles', 11400000, 16, 3.4, 1.7),
  createArtist('Mustard', 'Hip-Hop', 'Los Angeles', 12500000, 15, 5.2, 3.1, { aliases: ['DJ Mustard'] }),
  createArtist('Timbaland', 'Hip-Hop', 'DMV', 14200000, 18, 4.6, 2.8, { longevity: 88 }),
  createArtist('Fetty P Franklin', 'Hip-Hop', 'North Carolina', 850000, 5, 6.8, 4.2),
  createArtist('Sterling Hull', 'Hip-Hop', 'Los Angeles', 1100, 22, 3.0, 3.5, {
    image: '/artists/sterling-hull.jpg',
    aliases: ['Lil Sterling'],
    bio: 'Los Angeles-based 11-year-old prodigy and son of LabelHead founder Geoffrey Hull. A 5th grader at St. Jerome School who plays the viola and draws anime in his spare time. Known for his KAWS collection, Jordan rotation, and Fear of God fits. The youngest artist in the LabelHead draft pool.',
  }),
  createArtist('Nipsey Hussle', 'Hip-Hop', 'Los Angeles', 14200000, 18, 4.8, 2.4, { longevity: 72 }),
  createArtist('Blxst', 'R&B', 'Los Angeles', 6800000, 8, 6.2, 3.6),
  createArtist('Bino Rideaux', 'Hip-Hop', 'Los Angeles', 1800000, 3, 5.4, 3.2),
  createArtist('Vince Staples', 'Hip-Hop', 'Los Angeles', 5400000, 8, 4.8, 2.6),
  createArtist('The Game', 'Hip-Hop', 'Los Angeles', 8400000, 12, 2.2, 1.1, { longevity: 82 }),
  createArtist('Dom Kennedy', 'Hip-Hop', 'Los Angeles', 1200000, 3, 3.2, 1.6),
  createArtist('Blu', 'Hip-Hop', 'Los Angeles', 420000, 1, 2.8, 1.4),
  createArtist('Anderson .Paak', 'R&B', 'Los Angeles', 12400000, 16, 4.4, 2.2),
  createArtist('Ty Dolla $ign', 'R&B', 'Los Angeles', 16800000, 18, 3.8, 1.9),
  createArtist('03 Greedo', 'Hip-Hop', 'Los Angeles', 1400000, 3, 4.2, 2.4),
  createArtist('Hit-Boy', 'Hip-Hop', 'Los Angeles', 1600000, 3, 4.4, 2.6, { image: 'https://cdn-images.dzcdn.net/images/artist/197a0dafb5ba21c6ee1ff17cca6a4a2c/1000x1000-000000-80-0-0.jpg' }),
  createArtist('Jay Worthy', 'Hip-Hop', 'Los Angeles', 280000, 1, 4.2, 2.4, { image: 'https://cdn-images.dzcdn.net/images/artist/181d45ba5422053eac028f0fb2fa6467/1000x1000-000000-80-0-0.jpg' }),
  createArtist('The Alchemist', 'Hip-Hop', 'Los Angeles', 2200000, 4, 3.8, 2.1, { longevity: 88, image: 'https://cdn-images.dzcdn.net/images/artist/fcc6910fc261f56cd589de831da17eb9/1000x1000-000000-80-0-0.jpg' }),
  createArtist('Leon Thomas', 'R&B', 'New York', 3800000, 6, 6.8, 4.2, { trend: 'up', image: 'https://cdn-images.dzcdn.net/images/artist/3c13469bb27fb3bf3facc945404addf5/1000x1000-000000-80-0-0.jpg' }),

  // ==========================================
  // DETROIT ARTISTS
  // ==========================================
  createArtist('Eminem', 'Hip-Hop', 'Detroit', 58200000, 42, 3.2, 1.6, { longevity: 96 }),
  createArtist('Big Sean', 'Hip-Hop', 'Detroit', 18400000, 22, 3.8, 1.9),
  createArtist('Tee Grizzley', 'Hip-Hop', 'Detroit', 4800000, 7, 4.4, 2.4, { aliases: ['Tee'] }),
  createArtist('Sada Baby', 'Hip-Hop', 'Detroit', 1400000, 3, 5.2, 3.1),
  createArtist('Babyface Ray', 'Hip-Hop', 'Detroit', 2100000, 4, 6.8, 4.2, { trend: 'up' }),
  createArtist('42 Dugg', 'Hip-Hop', 'Detroit', 4200000, 6, 4.8, 2.6),
  createArtist('Icewear Vezzo', 'Hip-Hop', 'Detroit', 1800000, 4, 5.4, 3.2),
  createArtist('Peezy', 'Hip-Hop', 'Detroit', 680000, 2, 4.2, 2.4),
  createArtist('Kash Doll', 'Hip-Hop', 'Detroit', 2400000, 5, 3.8, 1.9),
  createArtist('Dej Loaf', 'Hip-Hop', 'Detroit', 3200000, 6, 3.2, 1.6),
  createArtist('Danny Brown', 'Hip-Hop', 'Detroit', 1600000, 4, 3.8, 2.1),
  createArtist('Boldy James', 'Hip-Hop', 'Detroit', 420000, 1, 5.6, 3.4),
  createArtist('Royce da 5\'9"', 'Hip-Hop', 'Detroit', 2800000, 6, 3.4, 1.7, { longevity: 86 }),
  createArtist('Trick Trick', 'Hip-Hop', 'Detroit', 280000, 1, 2.2, 1.1, { longevity: 78 }),
  createArtist('Obie Trice', 'Hip-Hop', 'Detroit', 1200000, 3, 1.8, 0.9, { longevity: 76 }),

  // ==========================================
  // MEMPHIS ARTISTS
  // ==========================================
  createArtist('Three 6 Mafia', 'Hip-Hop', 'Memphis', 6800000, 11, 2.8, 1.4, { longevity: 88 }),
  createArtist('Juicy J', 'Hip-Hop', 'Memphis', 8400000, 12, 3.2, 1.6, { longevity: 84 }),
  createArtist('Project Pat', 'Hip-Hop', 'Memphis', 1800000, 4, 2.4, 1.2, { longevity: 82 }),
  createArtist('Yo Gotti', 'Hip-Hop', 'Memphis', 6200000, 10, 3.8, 1.9),
  createArtist('Moneybagg Yo', 'Hip-Hop', 'Memphis', 14800000, 18, 4.4, 2.2),
  createArtist('Key Glock', 'Hip-Hop', 'Memphis', 6800000, 9, 5.2, 2.8),
  createArtist('Young Dolph', 'Hip-Hop', 'Memphis', 8400000, 12, 4.8, 2.4, { longevity: 68 }),
  createArtist('Blac Youngsta', 'Hip-Hop', 'Memphis', 2400000, 5, 3.4, 1.7),
  createArtist('BlocBoy JB', 'Hip-Hop', 'Memphis', 3800000, 7, 2.8, 1.4),
  createArtist('GloRilla', 'Hip-Hop', 'Memphis', 8200000, 11, 9.4, 6.2, { trend: 'up', spotifyId: '2qoQgPAilErOKCwE2Y8wOG' }),
  createArtist('NLE Choppa', 'Hip-Hop', 'Memphis', 11400000, 16, 4.2, 2.1),
  createArtist('Pooh Shiesty', 'Hip-Hop', 'Memphis', 6400000, 9, 3.8, 1.9),
  createArtist('Bankroll Freddie', 'Hip-Hop', 'Memphis', 480000, 2, 3.2, 1.6),
  createArtist('Duke Deuce', 'Hip-Hop', 'Memphis', 1200000, 3, 5.8, 3.4),
  createArtist('La Chat', 'Hip-Hop', 'Memphis', 320000, 1, 2.2, 1.1, { longevity: 78 }),
  createArtist('8Ball & MJG', 'Hip-Hop', 'Memphis', 1400000, 3, 2.4, 1.2, { longevity: 86 }),

  // ==========================================
  // DMV (DC/Maryland/Virginia) ARTISTS
  // ==========================================
  createArtist('Wale', 'Hip-Hop', 'DMV', 8400000, 12, 3.4, 1.7),
  createArtist('IDK', 'Hip-Hop', 'DMV', 1800000, 4, 4.8, 2.6),
  createArtist('Logic', 'Hip-Hop', 'DMV', 14200000, 18, 3.2, 1.6),
  createArtist('Goldlink', 'Hip-Hop', 'DMV', 3800000, 6, 3.8, 1.9),
  createArtist('Chloe Bailey', 'R&B', 'Atlanta', 4200000, 6, 5.8, 3.2, { aliases: ['Chlöe'] }),
  createArtist('Ari Lennox', 'R&B', 'DMV', 6200000, 9, 5.4, 2.8),
  createArtist('Rico Nasty', 'Hip-Hop', 'DMV', 3200000, 5, 4.2, 2.4),
  createArtist('Shy Glizzy', 'Hip-Hop', 'DMV', 1400000, 3, 3.8, 2.1),
  createArtist('Fat Trel', 'Hip-Hop', 'DMV', 420000, 1, 2.8, 1.4),
  createArtist('Pharrell Williams', 'Hip-Hop', 'DMV', 18400000, 22, 3.6, 1.8, { longevity: 94, aliases: ['Pharrell'] }),
  createArtist('Pusha T', 'Hip-Hop', 'DMV', 5400000, 8, 4.4, 2.2, { rivalryActive: true }),
  createArtist('No Malice', 'Hip-Hop', 'DMV', 280000, 1, 2.2, 1.1, { longevity: 82 }),
  createArtist('Rapsody', 'Hip-Hop', 'Atlanta', 820000, 2, 4.8, 2.8),
  createArtist('Oddisee', 'Hip-Hop', 'DMV', 380000, 1, 3.4, 1.8),
  createArtist('Aminé', 'Hip-Hop', 'International', 6800000, 9, 4.2, 2.1),
  createArtist('Duckwrth', 'Hip-Hop', 'Los Angeles', 1200000, 3, 4.8, 2.6),
  createArtist('Masego', 'R&B', 'DMV', 4200000, 7, 5.2, 2.8),

  // ==========================================
  // UK ARTISTS
  // ==========================================
  createArtist('Stormzy', 'Hip-Hop', 'UK', 12400000, 14, 5.2, 2.8),
  createArtist('Central Cee', 'Hip-Hop', 'UK', 28400000, 22, 8.4, 5.2, { trend: 'up' }),
  createArtist('Dave', 'Hip-Hop', 'UK', 14800000, 16, 6.2, 3.4),
  createArtist('Skepta', 'Hip-Hop', 'UK', 8400000, 11, 4.8, 2.4),
  createArtist('J Hus', 'Hip-Hop', 'UK', 9200000, 12, 5.4, 2.8),
  createArtist('Headie One', 'Drill', 'UK', 4800000, 7, 5.8, 3.2),
  createArtist('Digga D', 'Drill', 'UK', 3200000, 5, 6.4, 3.8),
  createArtist('Tion Wayne', 'Hip-Hop', 'UK', 6800000, 9, 4.2, 2.1),
  createArtist('Russ Millions', 'Drill', 'UK', 4200000, 6, 5.2, 2.8),
  createArtist('Aitch', 'Hip-Hop', 'UK', 8400000, 11, 4.8, 2.4),
  createArtist('Little Simz', 'Hip-Hop', 'UK', 3800000, 6, 6.8, 4.2, { trend: 'up' }),
  createArtist('Slowthai', 'Hip-Hop', 'UK', 2100000, 4, 4.4, 2.4),
  createArtist('AJ Tracey', 'Hip-Hop', 'UK', 5400000, 8, 4.2, 2.1),
  createArtist('Ghetts', 'Hip-Hop', 'UK', 1200000, 3, 4.8, 2.6),
  createArtist('Kano', 'Hip-Hop', 'UK', 1800000, 4, 3.8, 1.9, { longevity: 84 }),
  createArtist('M Huncho', 'Hip-Hop', 'UK', 2400000, 5, 4.4, 2.4),
  createArtist('Nines', 'Hip-Hop', 'UK', 2800000, 5, 4.2, 2.1),
  createArtist('Giggs', 'Hip-Hop', 'UK', 1600000, 4, 3.4, 1.7, { longevity: 80 }),
  createArtist('D-Block Europe', 'Hip-Hop', 'UK', 6200000, 8, 4.8, 2.6),
  createArtist('Jorja Smith', 'R&B', 'UK', 9800000, 12, 4.4, 2.2),
  createArtist('skaiwater', 'Hip-Hop', 'UK', 1200000, 2, 7.8, 5.4, { trend: 'up' }),

  // ==========================================
  // TORONTO / CANADA ARTISTS
  // ==========================================
  createArtist('PartyNextDoor', 'R&B', 'Toronto', 12400000, 14, 4.2, 2.1),
  createArtist('NAV', 'Hip-Hop', 'Toronto', 14800000, 18, 3.8, 1.9),
  createArtist('Tory Lanez', 'Hip-Hop', 'Toronto', 18200000, 22, 2.4, 1.2, { trend: 'down' }),
  createArtist('Roy Woods', 'R&B', 'Toronto', 4200000, 6, 4.4, 2.4),
  createArtist('88Glam', 'Hip-Hop', 'Toronto', 1400000, 3, 3.8, 2.1),
  createArtist('Daniel Caesar', 'R&B', 'Toronto', 14200000, 16, 5.2, 2.8),
  createArtist('Jessie Reyez', 'R&B', 'Toronto', 8400000, 11, 4.8, 2.4),
  createArtist('Pressa', 'Hip-Hop', 'Toronto', 1800000, 4, 5.2, 3.1),
  createArtist('Top5', 'Hip-Hop', 'Toronto', 680000, 2, 6.4, 3.8),
  createArtist('Killy', 'Hip-Hop', 'Toronto', 1200000, 3, 4.2, 2.4),

  // ==========================================
  // EMERGING / PLUGG / RAGE ARTISTS
  // ==========================================
  createArtist('Nettspend', 'Plugg', 'DMV', 2100000, 3, 11.8, 14.8, { trend: 'up', culturalGravity: 13.5, longevity: 48 }),
  createArtist('Ken Carson', 'Rage', 'Atlanta', 8400000, 9, 7.8, 5.2, { trend: 'up' }),
  createArtist('Destroy Lonely', 'Rage', 'Atlanta', 5200000, 6, 6.2, 4.1, { trend: 'up' }),
  createArtist('Yeat', 'Rage', 'Los Angeles', 12400000, 14, 8.4, 5.8, { trend: 'up' }),
  createArtist('Lancey Foux', 'Rage', 'UK', 1200000, 3, 6.8, 4.2),
  createArtist('Summrs', 'Plugg', 'New Orleans', 1800000, 4, 8.2, 5.4, { trend: 'up' }),
  createArtist('Autumn!', 'Plugg', 'New Orleans', 1400000, 3, 7.4, 4.8, { trend: 'up' }),
  createArtist('Kankan', 'Plugg', 'Houston', 680000, 2, 9.2, 6.4, { trend: 'up' }),
  createArtist('Izaya Tiji', 'Plugg', 'New York', 420000, 1, 11.4, 8.2, { trend: 'up' }),
  createArtist('Tana', 'Plugg', 'Atlanta', 380000, 1, 8.8, 5.8, { trend: 'up' }),
  createArtist('Wick', 'Plugg', 'Atlanta', 280000, 1, 10.2, 7.2, { trend: 'up' }),
  createArtist('SoFaygo', 'Rage', 'Atlanta', 4200000, 6, 5.8, 3.4),
  createArtist('Babysantana', 'Rage', 'Atlanta', 1200000, 3, 7.2, 4.6),
  createArtist('Cochise', 'Rage', 'Miami', 2800000, 5, 5.4, 3.1),
  createArtist('$NOT', 'Rage', 'Miami', 4800000, 7, 4.8, 2.6),
  createArtist('Trippie Redd', 'Rage', 'Cleveland', 16800000, 19, 4.2, 2.1),
  createArtist('Midwxst', 'Rage', 'Detroit', 680000, 2, 6.8, 4.2),
  createArtist('Slump6s', 'Plugg', 'Atlanta', 320000, 1, 8.4, 5.6),
  createArtist('Sahbabii', 'Hip-Hop', 'Atlanta', 3200000, 5, 4.8, 2.6),

  // ==========================================
  // TRAP / SOUTHERN ARTISTS
  // ==========================================
  createArtist('Young Scooter', 'Trap', 'Atlanta', 680000, 2, 3.8, 2.1),
  createArtist('Peewee Longway', 'Trap', 'Atlanta', 820000, 2, 4.2, 2.4),
  createArtist('Bankroll Fresh', 'Trap', 'Atlanta', 420000, 1, 2.8, 1.4, { longevity: 68 }),
  createArtist('Zaytoven', 'Trap', 'Bay Area', 1400000, 3, 3.4, 1.7),
  createArtist('K Camp', 'Trap', 'Atlanta', 4200000, 7, 4.8, 2.4),
  createArtist('OG Maco', 'Trap', 'Atlanta', 820000, 2, 2.4, 1.2),
  createArtist('Father', 'Trap', 'Atlanta', 320000, 1, 3.2, 1.8),
  createArtist('iLoveMakonnen', 'Trap', 'Atlanta', 1800000, 4, 3.8, 2.1),
  createArtist('Rich Homie Quan', 'Trap', 'Atlanta', 4800000, 8, 2.8, 1.4),
  createArtist('Trinidad James', 'Trap', 'Atlanta', 1200000, 3, 2.2, 1.1),
  createArtist('Soulja Boy', 'Trap', 'Atlanta', 6800000, 11, 2.4, 1.2, { longevity: 76 }),
  createArtist('Waka Flocka Flame', 'Trap', 'Atlanta', 5400000, 9, 2.8, 1.4, { longevity: 78 }),
  createArtist('Roscoe Dash', 'Trap', 'Atlanta', 680000, 2, 1.8, 0.9, { longevity: 72 }),
  createArtist('Travis Porter', 'Trap', 'Atlanta', 1400000, 3, 2.2, 1.1, { longevity: 74 }),

  // ==========================================
  // R&B / SOUL ARTISTS
  // ==========================================
  createArtist('Frank Ocean', 'R&B', 'New Orleans', 24200000, 26, 4.8, 2.4),
  createArtist('Khalid', 'R&B', 'Houston', 32400000, 28, 3.2, 1.6),
  createArtist('Lucky Daye', 'R&B', 'New Orleans', 4200000, 6, 5.4, 2.8),
  createArtist('Giveon', 'R&B', 'Los Angeles', 18200000, 19, 5.8, 3.2),
  createArtist('Brent Faiyaz', 'R&B', 'DMV', 14800000, 16, 6.2, 3.6, { trend: 'up' }),
  createArtist('Snoh Aalegra', 'R&B', 'International', 6800000, 9, 4.8, 2.4),
  createArtist('Ravyn Lenae', 'R&B', 'Chicago', 2100000, 4, 5.4, 3.1),
  createArtist('Tinashe', 'R&B', 'Los Angeles', 8400000, 11, 4.2, 2.1),
  createArtist('Jhené Aiko', 'R&B', 'Los Angeles', 18400000, 20, 3.8, 1.9),
  createArtist('Ella Mai', 'R&B', 'UK', 9200000, 12, 4.4, 2.2),
  createArtist('Teyana Taylor', 'R&B', 'New York', 4800000, 7, 3.8, 1.9),
  createArtist('Sevyn Streeter', 'R&B', 'Miami', 2400000, 5, 3.2, 1.6),
  createArtist('PJ Morton', 'R&B', 'New Orleans', 1800000, 4, 4.8, 2.6),
  createArtist('Jazmine Sullivan', 'R&B', 'Philadelphia', 6200000, 9, 5.2, 2.8),
  createArtist('dvsn', 'R&B', 'Toronto', 3800000, 6, 4.4, 2.2),

  // ==========================================
  // MIAMI / FLORIDA ARTISTS
  // ==========================================
  createArtist('Rick Ross', 'Hip-Hop', 'Miami', 14200000, 18, 3.4, 1.7, { longevity: 84 }),
  createArtist('Kodak Black', 'Hip-Hop', 'Miami', 22800000, 24, 4.8, 2.4),
  createArtist('Denzel Curry', 'Hip-Hop', 'Miami', 6800000, 9, 5.4, 2.8),
  createArtist('SpaceGhostPurrp', 'Hip-Hop', 'Miami', 420000, 1, 3.2, 1.8),
  createArtist('Ski Mask the Slump God', 'Hip-Hop', 'Miami', 8400000, 11, 4.2, 2.1),
  createArtist('XXXTentacion', 'Hip-Hop', 'Miami', 34200000, 28, 3.8, 1.9, { longevity: 64 }),
  createArtist('Trick Daddy', 'Hip-Hop', 'Miami', 2800000, 6, 2.2, 1.1, { longevity: 82 }),
  createArtist('Trina', 'Hip-Hop', 'Miami', 2400000, 5, 2.4, 1.2, { longevity: 80 }),
  createArtist('Flo Rida', 'Hip-Hop', 'Miami', 18200000, 22, 1.8, 0.9, { longevity: 78 }),
  createArtist('Pitbull', 'Pop', 'Miami', 24800000, 26, 2.2, 1.1, { longevity: 82 }),
  createArtist('Fat Joe', 'Hip-Hop', 'New York', 8400000, 12, 2.8, 1.4, { longevity: 86 }),
  createArtist('DJ Khaled', 'Hip-Hop', 'Miami', 22400000, 24, 3.2, 1.6),
  createArtist('Ace Hood', 'Hip-Hop', 'Miami', 3200000, 6, 3.4, 1.7),
  createArtist('Plies', 'Hip-Hop', 'Miami', 4800000, 8, 2.8, 1.4, { longevity: 78 }),
  createArtist('Ball Greezy', 'Hip-Hop', 'Miami', 680000, 2, 4.2, 2.4),

  // ==========================================
  // CLEVELAND / MIDWEST ARTISTS
  // ==========================================
  createArtist('Kid Cudi', 'Hip-Hop', 'Cleveland', 24200000, 26, 4.2, 2.1, { longevity: 88 }),
  createArtist('Machine Gun Kelly', 'Hip-Hop', 'Cleveland', 18400000, 22, 3.8, 1.9),
  createArtist('Bone Thugs-N-Harmony', 'Hip-Hop', 'Cleveland', 6800000, 11, 2.2, 1.1, { longevity: 90 }),
  createArtist('Ray Jr.', 'Hip-Hop', 'Cleveland', 320000, 1, 3.4, 1.8),
  createArtist('Chip tha Ripper', 'Hip-Hop', 'Cleveland', 420000, 1, 2.8, 1.4),

  // ==========================================
  // ST. LOUIS / MIDWEST ARTISTS
  // ==========================================
  createArtist('Nelly', 'Hip-Hop', 'St. Louis', 18200000, 22, 2.4, 1.2, { longevity: 86 }),
  createArtist('Chingy', 'Hip-Hop', 'St. Louis', 2800000, 6, 1.8, 0.9, { longevity: 74 }),
  createArtist('J-Kwon', 'Hip-Hop', 'St. Louis', 1200000, 3, 1.4, 0.7, { longevity: 72 }),
  createArtist('Murphy Lee', 'Hip-Hop', 'St. Louis', 680000, 2, 1.6, 0.8, { longevity: 74 }),
  createArtist('Huey', 'Hip-Hop', 'St. Louis', 820000, 2, 1.2, 0.6, { longevity: 68 }),

  // ==========================================
  // NEW ORLEANS ARTISTS
  // ==========================================
  createArtist('Lil Wayne', 'Hip-Hop', 'New Orleans', 38400000, 32, 4.2, 2.1, { longevity: 92 }),
  createArtist('Juvenile', 'Hip-Hop', 'New Orleans', 4200000, 8, 2.4, 1.2, { longevity: 86 }),
  createArtist('Master P', 'Hip-Hop', 'New Orleans', 2800000, 6, 1.8, 0.9, { longevity: 88 }),
  createArtist('Birdman', 'Hip-Hop', 'New Orleans', 4800000, 9, 2.2, 1.1, { longevity: 84 }),
  createArtist('Curren$y', 'Hip-Hop', 'New Orleans', 3200000, 5, 4.8, 2.6, { longevity: 82 }),
  createArtist('Kevin Gates', 'Hip-Hop', 'New Orleans', 14800000, 18, 4.4, 2.2),
  createArtist('Boosie Badazz', 'Hip-Hop', 'New Orleans', 6200000, 10, 3.8, 1.9, { longevity: 80 }),
  createArtist('Jay Electronica', 'Hip-Hop', 'New Orleans', 820000, 2, 4.2, 2.4),
  createArtist('Big Freedia', 'Hip-Hop', 'New Orleans', 1400000, 3, 3.4, 1.7),
  createArtist('Mystikal', 'Hip-Hop', 'New Orleans', 2400000, 5, 2.2, 1.1, { longevity: 82 }),

  // ==========================================
  // PHILADELPHIA ARTISTS
  // ==========================================
  createArtist('Meek Mill', 'Hip-Hop', 'Philadelphia', 18200000, 22, 3.8, 1.9),
  createArtist('PnB Rock', 'Hip-Hop', 'Philadelphia', 6800000, 10, 3.2, 1.6, { longevity: 68 }),
  createArtist('Tierra Whack', 'Hip-Hop', 'Philadelphia', 1800000, 4, 5.8, 3.4),
  createArtist('Freeway', 'Hip-Hop', 'Philadelphia', 680000, 2, 2.4, 1.2, { longevity: 80 }),
  createArtist('Beanie Sigel', 'Hip-Hop', 'Philadelphia', 820000, 2, 2.2, 1.1, { longevity: 82 }),
  createArtist('Cassidy', 'Hip-Hop', 'Philadelphia', 1200000, 3, 2.8, 1.4, { longevity: 78 }),
  createArtist('Eve', 'Hip-Hop', 'Philadelphia', 4200000, 8, 2.4, 1.2, { longevity: 84 }),
  createArtist('The Roots', 'Hip-Hop', 'Philadelphia', 4800000, 9, 2.8, 1.4, { longevity: 92 }),
  createArtist('Jill Scott', 'R&B', 'Philadelphia', 4200000, 8, 2.6, 1.3, { longevity: 88 }),

  // ==========================================
  // INTERNATIONAL (Non-UK) ARTISTS
  // ==========================================
  createArtist('Rihanna', 'R&B', 'International', 83200000, 36, 5.8, 2.9, { longevity: 85, trend: 'up' }), // Barbados
  createArtist('Bad Bunny', 'International', 'International', 68400000, 38, 6.8, 3.4, { trend: 'up' }), // Puerto Rico
  createArtist('Burna Boy', 'International', 'International', 18200000, 18, 7.2, 4.2, { trend: 'up' }), // Nigeria
  createArtist('Wizkid', 'International', 'International', 14800000, 16, 5.8, 3.1), // Nigeria
  createArtist('Davido', 'International', 'International', 9200000, 12, 4.8, 2.4), // Nigeria
  createArtist('Rema', 'International', 'International', 16200000, 18, 8.4, 5.2, { trend: 'up' }), // Nigeria
  createArtist('Tems', 'International', 'International', 8400000, 11, 6.2, 3.6), // Nigeria
  createArtist('Asake', 'International', 'International', 6800000, 9, 9.2, 6.4, { trend: 'up' }), // Nigeria
  createArtist('Ckay', 'International', 'International', 8200000, 11, 5.4, 2.8), // Nigeria
  createArtist('Omah Lay', 'International', 'International', 4200000, 6, 6.8, 4.1), // Nigeria
  createArtist('Fireboy DML', 'International', 'International', 5800000, 8, 5.2, 2.8), // Nigeria
  createArtist('Alpha P', 'Hip-Hop', 'International', 180000, 1, 2.8, 1.4), // Nigeria
  createArtist('Bella Shmurda', 'Hip-Hop', 'International', 1800000, 3, 4.2, 2.1), // Nigeria
  createArtist('Cheque', 'Hip-Hop', 'International', 680000, 2, 3.4, 1.7), // Nigeria
  createArtist('Berwyn', 'Hip-Hop', 'UK', 320000, 1, 4.8, 2.6), // UK/Trinidad
  createArtist('Eladio Carrión', 'Hip-Hop', 'International', 18400000, 16, 7.2, 4.2, { aliases: ['Eladio Carrion'] }), // Puerto Rico

  // ==========================================
  // POP / CROSSOVER ARTISTS
  // ==========================================
  createArtist('Ariana Grande', 'Pop', 'Miami', 82400000, 42, 4.8, 2.4),
  createArtist('Billie Eilish', 'Pop', 'Los Angeles', 68200000, 38, 5.2, 2.8),
  createArtist('Olivia Rodrigo', 'Pop', 'Los Angeles', 48200000, 32, 4.4, 2.2),
  createArtist('Dua Lipa', 'Pop', 'UK', 58400000, 36, 4.2, 2.1),
  createArtist('Harry Styles', 'Pop', 'UK', 52800000, 34, 3.8, 1.9),
  createArtist('Jack Harlow', 'Hip-Hop', 'Louisville', 22400000, 24, 4.8, 2.4),
  createArtist('Lil Nas X', 'Pop', 'Atlanta', 32400000, 28, 3.4, 1.7),
  createArtist('City Girls', 'Hip-Hop', 'Miami', 8400000, 12, 4.2, 2.1),

  // ==========================================
  // ADDITIONAL EMERGING ARTISTS
  // ==========================================
  createArtist('4Batz', 'R&B', 'Houston', 2800000, 4, 18.4, 12.2, { trend: 'up' }),
  createArtist('Sexyy Red', 'Hip-Hop', 'St. Louis', 18900000, 38, -2.1, -1.4, { trend: 'down', spotifyId: '3DbwFQlvLxRSi2uX8mf81A' }),
  createArtist('Flo Milli', 'Hip-Hop', 'Atlanta', 6800000, 12, -4.2, -2.1, { trend: 'down' }),
  createArtist('Coco Jones', 'R&B', 'Atlanta', 3200000, 5, 8.8, 5.6, { trend: 'up' }),
  createArtist('Anycia', 'Hip-Hop', 'Atlanta', 1200000, 2, 12.4, 8.2, { trend: 'up' }),
  createArtist('Karrahbooo', 'Hip-Hop', 'Atlanta', 680000, 2, 14.2, 9.4, { trend: 'up' }),
  createArtist('Cash Cobain', 'Hip-Hop', 'New York', 1800000, 3, 11.8, 7.6, { trend: 'up' }),
  createArtist('Lay Bankz', 'Hip-Hop', 'Philadelphia', 2100000, 4, 16.2, 10.8, { trend: 'up' }),
  createArtist('Skilla Baby', 'Hip-Hop', 'Detroit', 1600000, 3, 8.4, 5.2, { trend: 'up' }),
  createArtist('Veeze', 'Hip-Hop', 'Detroit', 1200000, 3, 9.8, 6.4, { trend: 'up' }),
  createArtist('BossMan Dlow', 'Hip-Hop', 'Miami', 4200000, 6, 15.4, 10.2, { trend: 'up' }),
  createArtist('Hunxho', 'Hip-Hop', 'Atlanta', 1400000, 3, 11.2, 7.4, { trend: 'up' }),
  createArtist('BigXthaPlug', 'Hip-Hop', 'Houston', 2800000, 4, 13.8, 9.2, { trend: 'up' }),
  createArtist('Muni Long', 'R&B', 'Miami', 6800000, 9, 7.8, 4.6, { trend: 'up' }),
  createArtist('Fridayy', 'R&B', 'Philadelphia', 2400000, 4, 8.2, 5.1, { trend: 'up' }),
  createArtist('Kaliii', 'Hip-Hop', 'Atlanta', 1600000, 3, 9.4, 6.2, { trend: 'up' }),
  createArtist('Lola Brooke', 'Hip-Hop', 'New York', 2100000, 4, 10.8, 7.2, { trend: 'up' }),
  createArtist('That Mexican OT', 'Hip-Hop', 'Houston', 3800000, 5, 12.6, 8.4, { trend: 'up' }),
  createArtist('Rob49', 'Hip-Hop', 'New Orleans', 1400000, 3, 11.4, 7.6, { trend: 'up' }),
  createArtist('Finesse2Tymes', 'Hip-Hop', 'Memphis', 2800000, 4, 8.8, 5.4, { trend: 'up' }),

  // ==========================================
  // LEGACY / CATALOG ARTISTS
  // ==========================================
  createArtist('Tupac', 'Hip-Hop', 'Los Angeles', 24200000, 28, 2.4, 1.2, { longevity: 98 }),
  createArtist('The Notorious B.I.G.', 'Hip-Hop', 'New York', 18400000, 24, 2.2, 1.1, { longevity: 98 }),
  createArtist('OutKast', 'Hip-Hop', 'Atlanta', 14800000, 20, 2.8, 1.4, { longevity: 94 }),
  createArtist('Wu-Tang Clan', 'Hip-Hop', 'New York', 8400000, 14, 2.4, 1.2, { longevity: 96 }),
  createArtist('A Tribe Called Quest', 'Hip-Hop', 'New York', 6200000, 11, 2.2, 1.1, { longevity: 94 }),
  createArtist('N.W.A', 'Hip-Hop', 'Los Angeles', 8800000, 14, 2.6, 1.3, { longevity: 96 }),
  createArtist('Ice Cube', 'Hip-Hop', 'Los Angeles', 12400000, 18, 2.8, 1.4, { longevity: 92 }),
  createArtist('LL Cool J', 'Hip-Hop', 'New York', 6800000, 12, 2.2, 1.1, { longevity: 90 }),
  createArtist('Run-D.M.C.', 'Hip-Hop', 'New York', 5400000, 10, 1.8, 0.9, { longevity: 92 }),
  createArtist('Public Enemy', 'Hip-Hop', 'New York', 3200000, 7, 2.4, 1.2, { longevity: 94 }),
  createArtist('DMX', 'Hip-Hop', 'New York', 14200000, 18, 3.2, 1.6, { longevity: 72 }),
  createArtist('Missy Elliott', 'Hip-Hop', 'DMV', 12800000, 16, 3.8, 1.9, { longevity: 92 }),
  createArtist('Lauryn Hill', 'Hip-Hop', 'New York', 14400000, 18, 3.4, 1.7, { longevity: 94 }),
  createArtist('Aaliyah', 'R&B', 'Detroit', 11200000, 16, 2.8, 1.4, { longevity: 92 }),
  createArtist('TLC', 'R&B', 'Atlanta', 12400000, 16, 2.4, 1.2, { longevity: 90 }),

  // ==========================================
  // MORE ARTISTS TO REACH 500+
  // ==========================================
  createArtist('Bas', 'Hip-Hop', 'New York', 3800000, 6, 5.8, 3.2),
  createArtist('Reason', 'Hip-Hop', 'Los Angeles', 820000, 2, 4.8, 2.6),
  createArtist('Ab-Soul', 'Hip-Hop', 'Los Angeles', 2100000, 4, 3.8, 2.1),
  createArtist('Jay Rock', 'Hip-Hop', 'Los Angeles', 3800000, 6, 4.2, 2.2),
  createArtist('Isaiah Rashad', 'Hip-Hop', 'Memphis', 4200000, 7, 5.4, 3.1),
  createArtist('SiR', 'R&B', 'Los Angeles', 2800000, 5, 4.8, 2.6),
  createArtist('Terrace Martin', 'Hip-Hop', 'Los Angeles', 680000, 2, 4.2, 2.4),
  createArtist('Robert Glasper', 'R&B', 'Houston', 1200000, 3, 3.8, 2.1),
  createArtist('Thundercat', 'R&B', 'Los Angeles', 3200000, 5, 4.4, 2.4),
  createArtist('Flying Lotus', 'Hip-Hop', 'Los Angeles', 1800000, 4, 3.8, 2.1),
  createArtist('Madlib', 'Hip-Hop', 'Los Angeles', 1400000, 3, 3.2, 1.8),
  createArtist('MF DOOM', 'Hip-Hop', 'New York', 4200000, 7, 3.8, 2.1, { longevity: 72 }),
  createArtist('Earl Sweatshirt', 'Hip-Hop', 'Los Angeles', 3800000, 6, 4.4, 2.4),
  createArtist('The Internet', 'R&B', 'Los Angeles', 2400000, 5, 3.8, 2.1),
  createArtist('Steve Lacy', 'R&B', 'Los Angeles', 18200000, 20, 6.4, 3.6),
  createArtist('Syd', 'R&B', 'Los Angeles', 1800000, 4, 4.2, 2.4),
  createArtist('Kali Uchis', 'R&B', 'DMV', 22400000, 24, 5.8, 3.2),
  createArtist('Omar Apollo', 'R&B', 'Chicago', 8400000, 11, 6.2, 3.6),
  createArtist('Dominic Fike', 'Pop', 'Miami', 9200000, 12, 5.4, 2.8),
  createArtist('Rex Orange County', 'Pop', 'UK', 18200000, 20, 4.8, 2.4),
  createArtist('Clairo', 'Pop', 'Atlanta', 8400000, 11, 4.4, 2.2),
  createArtist('Beabadoobee', 'Pop', 'UK', 6800000, 9, 5.2, 2.8),
  createArtist('PinkPantheress', 'Pop', 'UK', 8200000, 11, 8.8, 5.6, { trend: 'up' }),
  createArtist('Flo', 'R&B', 'UK', 2400000, 4, 7.8, 4.6, { trend: 'up' }),
  createArtist('Chloe x Halle', 'R&B', 'Atlanta', 4200000, 6, 4.8, 2.6),
  createArtist('Victoria Monét', 'R&B', 'Atlanta', 6800000, 9, 8.2, 5.1, { trend: 'up' }),
  createArtist('Normani', 'R&B', 'Houston', 8400000, 11, 4.2, 2.1),

  // ==========================================
  // AUTO-SYNCED FROM SUPABASE (167 artists)
  // ==========================================
  createArtist('Adekunle Gold', 'Hip-Hop', 'International', 500000, 0, 3.9, 1.3),
  createArtist('Amaarae', 'Hip-Hop', 'International', 500000, 0, 4.6, 3.6),
  createArtist('Anitta', 'Hip-Hop', 'International', 500000, 0, 4.9, 1.4),
  createArtist('Anuel AA', 'Hip-Hop', 'International', 500000, 0, 2.7, 1.2),
  createArtist('Arlo Parks', 'R&B', 'UK', 500000, 0, 3.3, 1.5),
  createArtist('ArrDee', 'Hip-Hop', 'UK', 500000, 0, 2.3, 3),
  createArtist('Ayra Starr', 'Hip-Hop', 'International', 500000, 0, 5.3, 1.9),
  createArtist('BabyTron', 'Hip-Hop', 'Detroit', 500000, 0, 3.3, 3),
  createArtist('Benny The Butcher', 'Hip-Hop', 'New York', 500000, 0, 2.2, 3.7),
  createArtist('BIA', 'Hip-Hop', 'Miami', 500000, 0, 5.4, 3.9),
  createArtist('Big Boogie', 'Hip-Hop', 'Memphis', 500000, 0, 4.3, 3.3),
  createArtist('BIG30', 'Hip-Hop', 'Memphis', 500000, 0, 4.9, 2.1),
  createArtist('Billy Woods', 'Hip-Hop', 'New York', 500000, 0, 2.8, 2.5),
  createArtist('Bizarrap', 'Hip-Hop', 'International', 500000, 0, 5.7, 1.9),
  createArtist('Bktherula', 'Hip-Hop', 'Atlanta', 500000, 0, 4.4, 2.4),
  createArtist('Bladee', 'Hip-Hop', 'International', 500000, 0, 3.3, 3),
  createArtist('Blaqbonez', 'Hip-Hop', 'International', 500000, 0, 4.8, 1.4),
  createArtist('Blessd', 'Hip-Hop', 'International', 500000, 0, 4.5, 3.6),
  createArtist('Blueface', 'Hip-Hop', 'Los Angeles', 500000, 0, 4.5, 1.6),
  createArtist('Buddy', 'Hip-Hop', 'Los Angeles', 500000, 0, 3.4, 2.8),
  createArtist('Cam\'ron', 'Hip-Hop', 'New York', 500000, 0, 4.3, 1.6),
  createArtist('Che Noir', 'Hip-Hop', 'New York', 500000, 0, 4.6, 3.6),
  createArtist('Cities Aviv', 'Hip-Hop', 'Memphis', 500000, 0, 3.5, 3.8),
  createArtist('CJ', 'Hip-Hop', 'New York', 500000, 0, 5.1, 2.4),
  createArtist('Coi Leray', 'Hip-Hop', 'New York', 500000, 0, 5.4, 3.7),
  createArtist('Cootie', 'Hip-Hop', 'Memphis', 500000, 0, 4.1, 3.8),
  createArtist('Crayon', 'Hip-Hop', 'International', 500000, 0, 5, 2.4),
  createArtist('Darkoo', 'Hip-Hop', 'UK', 500000, 0, 5.8, 2.7),
  createArtist('Dave East', 'Hip-Hop', 'New York', 500000, 0, 2.7, 1.2),
  createArtist('DDG', 'Hip-Hop', 'Detroit', 500000, 0, 2.7, 3),
  createArtist('Destin Conrad', 'R&B', 'Los Angeles', 500000, 0, 2.4, 3.5),
  createArtist('Diddy', 'Hip-Hop', 'New York', 500000, 0, 2.4, 3.5),
  createArtist('Doechii', 'Hip-Hop', 'Miami', 500000, 0, 3.7, 3.6, { spotifyId: '4E2rKHVDssGJm2SCDOMMJB' }),
  createArtist('Dreezy', 'Hip-Hop', 'Chicago', 500000, 0, 5.7, 2.4),
  createArtist('El Alfa', 'Hip-Hop', 'International', 500000, 0, 2.9, 2.8),
  createArtist('Elzhi', 'Hip-Hop', 'Detroit', 500000, 0, 4.8, 1.9),
  createArtist('Enchanting', 'Hip-Hop', 'Houston', 500000, 0, 4.3, 2.1),
  createArtist('ENNY', 'Hip-Hop', 'UK', 500000, 0, 2.4, 3.5),
  createArtist('Erica Banks', 'Hip-Hop', 'Houston', 500000, 0, 2.1, 1.5),
  createArtist('Eslabón Armado', 'Hip-Hop', 'International', 500000, 0, 5.4, 2.4),
  createArtist('EST Gee', 'Hip-Hop', 'Louisville', 500000, 0, 3.9, 2.1),
  createArtist('Fave', 'Hip-Hop', 'International', 500000, 0, 4.6, 2.6),
  createArtist('Feid', 'Hip-Hop', 'International', 500000, 0, 4.6, 3.1),
  createArtist('Femdot', 'Hip-Hop', 'Chicago', 500000, 0, 4.7, 2.1),
  createArtist('Flee Lord', 'Hip-Hop', 'International', 500000, 0, 2.1, 2.5),
  createArtist('Focalistic', 'Hip-Hop', 'International', 500000, 0, 5.1, 3.1),
  createArtist('Freddie Gibbs', 'Hip-Hop', 'Chicago', 500000, 0, 3.4, 2.8),
  createArtist('Fredo', 'Hip-Hop', 'UK', 500000, 0, 5.6, 2.2),
  createArtist('Gloss Up', 'Hip-Hop', 'Memphis', 500000, 0, 5.9, 2.4),
  createArtist('Greentea Peng', 'Hip-Hop', 'International', 500000, 0, 4.5, 1.4),
  createArtist('Gyakie', 'Hip-Hop', 'International', 500000, 0, 5.2, 1.9),
  createArtist('Halsey', 'Pop', 'New York', 500000, 0, 3.2, 3),
  createArtist('Hamzaa', 'R&B', 'UK', 500000, 0, 2.2, 3.7),
  createArtist('Hotboii', 'Hip-Hop', 'Miami', 500000, 0, 5.8, 2.2),
  createArtist('Injury Reserve', 'Hip-Hop', 'Los Angeles', 500000, 0, 3.3, 2),
  createArtist('Ivan Cornejo', 'Hip-Hop', 'International', 500000, 0, 4, 3.6),
  createArtist('J Balvin', 'Hip-Hop', 'International', 500000, 0, 2.4, 1),
  createArtist('Ja Rule', 'Hip-Hop', 'New York', 500000, 0, 5.5, 1.9),
  createArtist('Jackboy', 'Hip-Hop', 'Miami', 500000, 0, 3.9, 2.1),
  createArtist('Jenn Carter', 'Hip-Hop', 'New York', 500000, 0, 5, 1.6),
  createArtist('Jhay Cortez', 'Hip-Hop', 'International', 500000, 0, 3.9, 3.1),
  createArtist('Jhayco', 'Hip-Hop', 'International', 500000, 0, 5, 2.1),
  createArtist('Jhene Aiko', 'R&B', 'Los Angeles', 500000, 0, 4.2, 3.8),
  createArtist('Joeboy', 'Hip-Hop', 'International', 500000, 0, 4, 2.1),
  createArtist('Joyce Wrice', 'R&B', 'Los Angeles', 500000, 0, 2.6, 1),
  createArtist('JPEGMAFIA', 'Hip-Hop', 'Los Angeles', 500000, 0, 2.2, 1),
  createArtist('Junior H', 'Hip-Hop', 'International', 500000, 0, 5.9, 1.4),
  createArtist('Ka', 'Hip-Hop', 'New York', 500000, 0, 4.2, 1.1),
  createArtist('Karol G', 'Hip-Hop', 'International', 500000, 0, 5.2, 3.2),
  createArtist('Kiana Ledé', 'R&B', 'Los Angeles', 500000, 0, 4.4, 2.6),
  createArtist('King Promise', 'Hip-Hop', 'International', 500000, 0, 4.6, 3.9),
  createArtist('Kizz Daniel', 'Hip-Hop', 'International', 500000, 0, 2.1, 3),
  createArtist('Knucks', 'Hip-Hop', 'UK', 500000, 0, 4.3, 2.6),
  createArtist('Kojey Radical', 'Hip-Hop', 'UK', 500000, 0, 2.4, 2.2),
  createArtist('Kwengface', 'Hip-Hop', 'UK', 500000, 0, 3.5, 3),
  createArtist('Kyle Richh', 'Hip-Hop', 'New York', 500000, 0, 5.7, 1.4),
  createArtist('Lakeyah', 'Hip-Hop', 'Detroit', 500000, 0, 3.7, 2.1),
  createArtist('Libianca', 'Hip-Hop', 'International', 500000, 0, 4.3, 1.8),
  createArtist('Lil Duke', 'Hip-Hop', 'Atlanta', 500000, 0, 4, 2.3),
  createArtist('Lil Gotit', 'Hip-Hop', 'Atlanta', 500000, 0, 5.8, 1.2),
  createArtist('Lil Kee', 'Hip-Hop', 'Atlanta', 500000, 0, 2.2, 2.7),
  createArtist('Lil Kim', 'Hip-Hop', 'New York', 500000, 0, 3.4, 3.5),
  createArtist('Lil Poppa', 'Hip-Hop', 'Miami', 500000, 0, 2.1, 2.5),
  createArtist('Lil Tjay', 'Hip-Hop', 'New York', 500000, 0, 3.5, 3.5),
  createArtist('Lil Zay Osama', 'Hip-Hop', 'Chicago', 500000, 0, 3.8, 3.1),
  createArtist('Lojay', 'Hip-Hop', 'International', 500000, 0, 5.1, 1.1),
  createArtist('M1llionz', 'Hip-Hop', 'UK', 500000, 0, 2.6, 3.5),
  createArtist('Mabel', 'Pop', 'UK', 500000, 0, 4.1, 2.1),
  createArtist('Mach-Hommy', 'Hip-Hop', 'New York', 500000, 0, 3.8, 1.6),
  createArtist('Mahalia', 'R&B', 'UK', 500000, 0, 3.7, 3.8),
  createArtist('Maino', 'Hip-Hop', 'New York', 500000, 0, 5, 3.9),
  createArtist('Maiya The Don', 'Hip-Hop', 'New York', 500000, 0, 4.5, 1.9),
  createArtist('Maluma', 'Hip-Hop', 'International', 500000, 0, 5.1, 3.6),
  createArtist('Michael Kiwanuka', 'R&B', 'UK', 500000, 0, 3.4, 3.5),
  createArtist('Mick Jenkins', 'Hip-Hop', 'Chicago', 500000, 0, 3.4, 2.8),
  createArtist('Miguel', 'R&B', 'Los Angeles', 500000, 0, 3.5, 3),
  createArtist('Miraa May', 'Hip-Hop', 'UK', 500000, 0, 5.5, 3.9),
  createArtist('Monaleo', 'Hip-Hop', 'Houston', 500000, 0, 2.7, 1.7),
  createArtist('Mora', 'Hip-Hop', 'International', 500000, 0, 2.9, 3.3),
  createArtist('Morad', 'Hip-Hop', 'International', 500000, 0, 3.9, 1.1),
  createArtist('Morray', 'Hip-Hop', 'North Carolina', 500000, 0, 4.2, 1.6),
  createArtist('Myke Towers', 'Hip-Hop', 'International', 500000, 0, 3.2, 2.8),
  createArtist('Nardo Wick', 'Hip-Hop', 'Miami', 500000, 0, 5.2, 3.7),
  createArtist('Nasty C', 'Hip-Hop', 'International', 500000, 0, 3.6, 2.3),
  createArtist('Natanael Cano', 'Hip-Hop', 'International', 500000, 0, 2.5, 3),
  createArtist('Nicky Nicole', 'Hip-Hop', 'International', 500000, 0, 3, 1),
  createArtist('NoCap', 'Hip-Hop', 'Atlanta', 500000, 0, 4.5, 3.9),
  createArtist('Nonso Amadi', 'Hip-Hop', 'International', 500000, 0, 4.9, 1.1),
  createArtist('Not3s', 'Hip-Hop', 'UK', 500000, 0, 3.1, 1.3),
  createArtist('Obongjayar', 'Hip-Hop', 'UK', 500000, 0, 3, 1.8),
  createArtist('ODUMODUBLVCK', 'Hip-Hop', 'International', 500000, 0, 3.7, 2.6),
  createArtist('OsamaSon', 'Hip-Hop', 'DMV', 500000, 0, 2.1, 1),
  createArtist('Oxlade', 'Hip-Hop', 'International', 500000, 0, 2.1, 2),
  createArtist('Ozuna', 'Hip-Hop', 'International', 500000, 0, 2.5, 2.7),
  createArtist('Pa Salieu', 'Hip-Hop', 'UK', 500000, 0, 5, 3.9),
  createArtist('Papoose', 'Hip-Hop', 'New York', 500000, 0, 4.5, 2.9),
  createArtist('Peso Pluma', 'Hip-Hop', 'International', 500000, 0, 3.8, 2.6),
  createArtist('Pheelz', 'Hip-Hop', 'International', 500000, 0, 3, 1.5),
  createArtist('Pi\'erre Bourne', 'Hip-Hop', 'Atlanta', 500000, 0, 3.9, 2.1),
  createArtist('Portable', 'Hip-Hop', 'International', 500000, 0, 3.9, 3.3),
  createArtist('Potter Payper', 'Hip-Hop', 'UK', 500000, 0, 5.1, 2.9),
  createArtist('Quelle Chris', 'Hip-Hop', 'Detroit', 500000, 0, 4.7, 1.1),
  createArtist('Quevedo', 'Hip-Hop', 'International', 500000, 0, 4.9, 1.4),
  createArtist('Ransom', 'Hip-Hop', 'New York', 500000, 0, 4.2, 1.8),
  createArtist('Rauw Alejandro', 'Hip-Hop', 'International', 500000, 0, 3.3, 2.3),
  createArtist('Rio Da Yung OG', 'Hip-Hop', 'Detroit', 500000, 0, 2, 1.2),
  createArtist('RMC Mike', 'Hip-Hop', 'Detroit', 500000, 0, 5.4, 3.7),
  createArtist('Rosalia', 'Hip-Hop', 'International', 500000, 0, 4.3, 2.6),
  createArtist('Rubi Rose', 'Hip-Hop', 'Atlanta', 500000, 0, 3.1, 2.5),
  createArtist('Ruger', 'Hip-Hop', 'International', 500000, 0, 3.7, 3.1),
  createArtist('Russ', 'Hip-Hop', 'New York', 500000, 0, 3.9, 1.6),
  createArtist('Rylo Rodriguez', 'Hip-Hop', 'Atlanta', 500000, 0, 2.3, 3.2),
  createArtist('Saucy Santana', 'Hip-Hop', 'Miami', 500000, 0, 2.3, 1),
  createArtist('SAULT', 'Hip-Hop', 'UK', 500000, 0, 4.3, 2.8),
  createArtist('Sebastián Yatra', 'Hip-Hop', 'International', 500000, 0, 5.9, 1.9),
  createArtist('Sech', 'Hip-Hop', 'International', 500000, 0, 2.7, 1.5),
  createArtist('Seyi Vibez', 'Hip-Hop', 'International', 500000, 0, 5.4, 3.9),
  createArtist('Shallipopi', 'Hip-Hop', 'International', 500000, 0, 3.1, 3),
  createArtist('Shaybo', 'Hip-Hop', 'UK', 500000, 0, 4.2, 3.6),
  createArtist('Sheff G', 'Hip-Hop', 'New York', 500000, 0, 5.3, 2.4),
  createArtist('Skyzoo', 'Hip-Hop', 'New York', 500000, 0, 5.1, 2.4),
  createArtist('SleazyWorld Go', 'Hip-Hop', 'Atlanta', 500000, 0, 3.4, 1.3),
  createArtist('Smiley', 'Hip-Hop', 'Toronto', 500000, 0, 5.9, 1.4),
  createArtist('Snupe Bandz', 'Hip-Hop', 'Memphis', 500000, 0, 4.8, 1.6),
  createArtist('Spinabenz', 'Hip-Hop', 'Miami', 500000, 0, 5.4, 1.7),
  createArtist('Stonebwoy', 'Hip-Hop', 'International', 500000, 0, 2.4, 1.7),
  createArtist('Styles P', 'Hip-Hop', 'New York', 500000, 0, 3, 1.3),
  createArtist('The Kid LAROI', 'Hip-Hop', 'International', 500000, 0, 3, 3.3),
  createArtist('Tink', 'R&B', 'Chicago', 500000, 0, 4.6, 3.9),
  createArtist('Tobi Lou', 'Hip-Hop', 'Chicago', 500000, 0, 4.8, 3.6),
  createArtist('Tokischa', 'Hip-Hop', 'International', 500000, 0, 5, 2.1),
  createArtist('Toosii', 'Hip-Hop', 'North Carolina', 500000, 0, 4.5, 2.4),
  createArtist('Ty Dolla Sign', 'Hip-Hop', 'Los Angeles', 500000, 0, 2.2, 3),
  createArtist('Tyla', 'Hip-Hop', 'International', 500000, 0, 3, 3.5),
  createArtist('Uncle Waffles', 'Hip-Hop', 'International', 500000, 0, 2.3, 1.5),
  createArtist('Victony', 'Hip-Hop', 'International', 500000, 0, 5, 2.9),
  createArtist('Wande Coal', 'Hip-Hop', 'International', 500000, 0, 5.4, 1.7),
  createArtist('Wiz Khalifa', 'Hip-Hop', 'Houston', 500000, 0, 4.8, 3.1),
  createArtist('YNW Melly', 'Hip-Hop', 'Miami', 500000, 0, 5.5, 3.2),
  createArtist('Young Buck', 'Hip-Hop', 'Atlanta', 500000, 0, 3.1, 3.8),
  createArtist('Young Jonn', 'Hip-Hop', 'International', 500000, 0, 5.7, 1.4),
  createArtist('Young Miko', 'Hip-Hop', 'International', 500000, 0, 5.2, 1.4),
  createArtist('Your Old Droog', 'Hip-Hop', 'New York', 500000, 0, 4.1, 1.8),
  createArtist('Yung Lean', 'Hip-Hop', 'International', 500000, 0, 2.9, 2.3),
  createArtist('Yungeen Ace', 'Hip-Hop', 'Miami', 500000, 0, 2.4, 1.7),
  createArtist('Zinoleesky', 'Hip-Hop', 'International', 500000, 0, 4.9, 3.4),
  createArtist('Zlatan', 'Hip-Hop', 'International', 500000, 0, 5.8, 2.4),
];

// Export the artist count for display
export const ARTIST_COUNT = DIRECTORY_ARTISTS.length;

// Helper function to get artists by filter
export const getArtistsByGenre = (genre: Genre): DirectoryArtist[] =>
  DIRECTORY_ARTISTS.filter(a => a.genre === genre || a.genres.includes(genre));

export const getArtistsByRegion = (region: Region): DirectoryArtist[] =>
  DIRECTORY_ARTISTS.filter(a => a.region === region);

export const getArtistsByOwnership = (filterKey: keyof typeof OWNERSHIP_FILTERS): DirectoryArtist[] =>
  DIRECTORY_ARTISTS.filter(OWNERSHIP_FILTERS[filterKey].filter);

export const getArtistsByStatusTag = (tag: string): DirectoryArtist[] =>
  DIRECTORY_ARTISTS.filter(a => a.statusTags.includes(tag));

export const getArtistBySlug = (slug: string): DirectoryArtist | undefined =>
  DIRECTORY_ARTISTS.find(a => a.slug === slug) ||
  DIRECTORY_ARTISTS.find(a => a.aliases?.some(alias => slugify(alias) === slug));

export const searchArtists = (query: string): DirectoryArtist[] => {
  const q = query.toLowerCase();
  return DIRECTORY_ARTISTS.filter(a =>
    a.name.toLowerCase().includes(q) ||
    a.genre.toLowerCase().includes(q) ||
    a.region.toLowerCase().includes(q) ||
    a.aliases?.some(alias => alias.toLowerCase().includes(q))
  );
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
      case 'ownership': return a.ownershipPct - b.ownershipPct; // Lower is better
      case 'listeners': return b.monthlyListeners - a.monthlyListeners;
      case 'alphabetical': return a.name.localeCompare(b.name);
      default: return 0;
    }
  });
  return ascending ? sorted.reverse() : sorted;
};

// Get related artists based on similarity
export const getRelatedArtists = (artist: DirectoryArtist, limit = 6): DirectoryArtist[] => {
  return DIRECTORY_ARTISTS
    .filter(a => a.id !== artist.id)
    .map(a => ({
      artist: a,
      score: (a.region === artist.region ? 3 : 0) +
             (a.genre === artist.genre ? 2 : 0) +
             (Math.abs(a.momentum - artist.momentum) < 10 ? 1 : 0)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(item => item.artist);
};
