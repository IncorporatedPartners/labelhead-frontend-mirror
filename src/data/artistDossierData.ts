import { Artist } from './mockData';

export type DossierSignStatus = 'available' | 'queued' | 'rostered' | 'locked';
export type DossierStatus = 'emerging' | 'early_discovery' | 'crowded';

export interface ArtistDossierData {
  id: string;
  name: string;
  genre: string;
  origin: string;
  careerStage: string;
  imageUrl: string;
  status: DossierStatus;
  ownershipPct: number;
  momentum: number;
  artistPoolRank: number;
  percentile: string;
  leadTimeDays: number;
  baseline: string;
  projected: string;
  signVelocity: string;
  multiplier: string;
  scores: { acceleration: number; culturalGravity: number; longevity: number; composite: number };
  momentumTrajectory: Array<{ week: string; score: number }>;
  weeklyDelta: string;
  peakScore: string;
  trendLabel: string;
  trendDirection: 'up' | 'down' | 'flat';
  platformSignals: Array<{ platform: string; value: string; delta: number; trend: number[] }>;
  recentReleases: Array<{ id: string; title: string; releaseDate: string; streams: string; momentumContribution: string; thumbnailUrl: string }>;
  spotifyUrl: string;
  intelligenceFeed: Array<{ source: 'ANALYST SIGNAL' | 'PRESS' | 'A&R SIGNAL' | 'TOUR'; headline: string; detail: string; timestamp: string }>;
  scoutReport: string;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  updatedAt: string;
  signStatus: DossierSignStatus;
  pointsHistory: Array<{ week: string; points: number; delta: string }>;
  comparableLabels: Array<{ name: string; rank: number; points: string }>;
  externalLinks: Array<{ platform: 'Spotify' | 'Apple Music' | 'Instagram' | 'TikTok' | 'YouTube'; href: string }>;
}

const meta: Record<string, { origin: string; stage: ArtistDossierData['careerStage']; rank: number }> = {
  'Megan Thee Stallion': { origin: 'Houston, TX', stage: 'Established', rank: 1 },
  'Ken Carson': { origin: 'Atlanta, GA', stage: 'Rising', rank: 4 },
  'Flo Milli': { origin: 'Mobile, AL', stage: 'Established', rank: 38 },
  Nettspend: { origin: 'Richmond, VA', stage: 'Breakthrough', rank: 2 },
  Bas: { origin: 'Queens, NY', stage: 'Rising', rank: 12 },
  'Destroy Lonely': { origin: 'Atlanta, GA', stage: 'Breakthrough', rank: 6 },
  'Sterling Hull': { origin: 'Los Angeles, CA', stage: 'Emerging', rank: 380 },
  'Sexyy Red': { origin: 'St. Louis, MO', stage: 'Established', rank: 3 },
  'Stove God Cooks': { origin: 'Providence, RI', stage: 'Cult -> Breakthrough', rank: 31 },
};

const toStatus = (n: number): DossierStatus => (n <= 10 ? 'early_discovery' : n <= 30 ? 'emerging' : 'crowded');
const toDraftStatus = (state?: Artist['sign_state']): DossierSignStatus => state === 'In Queue' ? 'queued' : state === 'Signed' ? 'rostered' : state === 'Locked' ? 'locked' : 'available';
const clamp = (n?: number, m = 10) => Math.max(0, Math.min(100, Math.round((n || 0) * m)));

const trajectory = (momentum: number) => {
  const start = Math.max(6, Math.abs(momentum) * 0.38);
  const variance = [0, 1.8, 1.1, 3.2, 2.7, 4.4, 5.2, 6.1];
  return Array.from({ length: 8 }, (_, i) => ({ week: `C${i + 1}`, score: Number((start + (momentum >= 0 ? 1 : -0.7) * variance[i] + i * (momentum >= 0 ? 1.8 : -0.5)).toFixed(1)) }));
};

export const mapArtistToDossierData = (artist: Artist, imageUrl?: string): ArtistDossierData => {
  if (artist.name === 'Stove God Cooks') {
    return {
      id: artist.id,
      name: artist.name,
      genre: 'Hip-Hop · Rap',
      origin: 'Providence, RI',
      careerStage: 'Cult -> Breakthrough',
      imageUrl: imageUrl || artist.image,
      status: 'early_discovery',
      ownershipPct: 0,
      momentum: 10.9,
      artistPoolRank: 31,
      percentile: 'TOP 14%',
      leadTimeDays: 21,
      baseline: '340K',
      projected: '820K',
      signVelocity: '+3 LABELS SIGNED TODAY',
      multiplier: '1.8X',
      scores: { acceleration: 12.1, culturalGravity: 12.3, longevity: 68, composite: 10.9 },
      momentumTrajectory: [
        { week: 'C1', score: 5.2 },
        { week: 'C2', score: 5.4 },
        { week: 'C3', score: 5.1 },
        { week: 'C4', score: 5.8 },
        { week: 'C5', score: 6.4 },
        { week: 'C6', score: 7.8 },
        { week: 'C7', score: 9.4 },
        { week: 'C8', score: 10.9 },
      ],
      weeklyDelta: '+1.5 THIS CYCLE',
      peakScore: '10.9 - C8',
      trendLabel: 'ACCELERATING',
      trendDirection: 'up',
      platformSignals: [
        { platform: 'Spotify Saves', value: '180%', delta: 180, trend: [18, 21, 26, 30, 35, 44, 58] },
        { platform: 'TikTok Velocity', value: '240%', delta: 240, trend: [12, 15, 18, 22, 30, 41, 57] },
        { platform: 'YouTube Views', value: '1.4M', delta: 92, trend: [10, 10, 12, 14, 16, 20, 24] },
        { platform: 'Shazam Activity', value: '310%', delta: 310, trend: [8, 9, 11, 16, 22, 34, 48] },
        { platform: 'Instagram Growth', value: '+7.8K', delta: 11, trend: [4, 4, 5, 5, 6, 7, 8] },
        { platform: 'Apple Music', value: '165%', delta: 165, trend: [9, 11, 12, 16, 19, 23, 29] },
      ],
      recentReleases: [
        { id: '1', title: 'Patek', releaseDate: 'Feb 21, 2026', streams: '4.8M', momentumContribution: '+4.2 PTS', thumbnailUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=160' },
        { id: '2', title: 'Kitchen Lights', releaseDate: 'Jan 30, 2026', streams: '2.3M', momentumContribution: '+2.6 PTS', thumbnailUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=160' },
        { id: '3', title: 'Pyrex Dreams', releaseDate: 'Dec 12, 2025', streams: '1.7M', momentumContribution: '+1.8 PTS', thumbnailUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=160' },
        { id: '4', title: 'Whip Testimony', releaseDate: 'Nov 01, 2025', streams: '1.2M', momentumContribution: '+1.2 PTS', thumbnailUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=160' },
      ],
      spotifyUrl: `https://open.spotify.com/search/${encodeURIComponent(artist.name)}`,
      intelligenceFeed: [
        { source: 'ANALYST SIGNAL', headline: 'Shazam +310% - sync placement confirmed on Netflix series', detail: 'Passive discovery is materially outpacing his current ownership level.', timestamp: '18h ago' },
        { source: 'A&R SIGNAL', headline: "Spotify editorial - added to 'Most Necessary' playlist", detail: 'Editorial support is widening funnel entry beyond core fans.', timestamp: '2d ago' },
        { source: 'PRESS', headline: 'Griselda adjacent promo cycle beginning - feature on new Westside Gunn project confirmed', detail: 'Press cycle and audience adjacency create a likely second-leg catalyst.', timestamp: '3d ago' },
        { source: 'ANALYST SIGNAL', headline: "TikTok velocity spike - 'Patek' circulating in cooking content niche", detail: 'Organic niche usage is converting into broader platform discovery.', timestamp: '4d ago' },
        { source: 'ANALYST SIGNAL', headline: 'Spotify saves +180% over 7 days', detail: 'Audience intent metrics are rising faster than ownership saturation.', timestamp: '5d ago' },
        { source: 'TOUR', headline: 'Regional routing chatter building around Q2 support dates', detail: 'Live demand may extend the scoring runway past the current cycle.', timestamp: '6d ago' },
      ],
      scoutReport: 'Stove God Cooks is exhibiting a multi-platform convergence pattern that historically precedes breakout scoring cycles. A confirmed Netflix sync has generated passive Shazam discovery at a rate inconsistent with his current ownership level - the gap between his trajectory and his 6% market saturation represents significant upside for early drafters. The Westside Gunn feature positions him for a critical press cycle within the next 14-21 days. Competitors who move now are buying ahead of the news. The window is open.',
      confidence: 'HIGH',
      updatedAt: 'UPDATED 6H AGO',
      signStatus: 'available',
      pointsHistory: [
        { week: 'C1', points: 0, delta: '-' },
        { week: 'C2', points: 0, delta: '-' },
        { week: 'C3', points: 0, delta: '-' },
        { week: 'C4', points: 0, delta: '-' },
      ],
      comparableLabels: [
        { name: 'SoundBlind', rank: 3, points: '12,840' },
        { name: 'NightFreq', rank: 7, points: '11,200' },
        { name: 'VaultHead', rank: 12, points: '9,880' },
      ],
      externalLinks: [
        { platform: 'Spotify', href: `https://open.spotify.com/search/${encodeURIComponent(artist.name)}` },
        { platform: 'Apple Music', href: `https://music.apple.com/us/search?term=${encodeURIComponent(artist.name)}` },
        { platform: 'Instagram', href: `https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(artist.name)}` },
        { platform: 'TikTok', href: `https://www.tiktok.com/search?q=${encodeURIComponent(artist.name)}` },
        { platform: 'YouTube', href: `https://www.youtube.com/results?search_query=${encodeURIComponent(artist.name)}` },
      ],
    };
  }

  const m = meta[artist.name] || { origin: 'Atlanta, GA', stage: 'Rising' as const, rank: 10 };
  const curve = trajectory(artist.momentum_score);
  const peak = curve.reduce((best, point) => (point.score > best.score ? point : best), curve[0]);
  const signStatus = toDraftStatus(artist.sign_state);
  const acc = clamp(artist.acceleration);
  const cgr = clamp(artist.culturalGravity);
  const lon = clamp(artist.longevity);

  return {
    id: artist.id,
    name: artist.name,
    genre: artist.genre,
    origin: m.origin,
    careerStage: m.stage,
    imageUrl: imageUrl || artist.image,
    status: toStatus(artist.ownership_percentage || 0),
    ownershipPct: artist.ownership_percentage || 0,
    momentum: artist.momentum_score,
    artistPoolRank: m.rank,
    percentile: `TOP ${Math.max(1, Math.round((m.rank / 236) * 100))}%`,
    leadTimeDays: artist.lead_time_window || 0,
    baseline: artist.baseline_streams || '0',
    projected: artist.projected_streams || '0',
    signVelocity: `+${artist.sign_velocity || 0} LABELS SIGNED TODAY`,
    multiplier: `${artist.potential_multiplier || 1}X`,
    scores: { acceleration: acc, culturalGravity: cgr, longevity: lon, composite: Math.round(acc * 0.40 + cgr * 0.35 + lon * 0.25) },
    momentumTrajectory: curve,
    weeklyDelta: `${artist.change && artist.change >= 0 ? '+' : ''}${Math.abs((artist.change || 0) / 2).toFixed(1)} THIS CYCLE`,
    peakScore: `${peak.score.toFixed(1)} - ${peak.week}`,
    trendLabel: artist.momentum_score > 10 ? 'UP ACCELERATING' : artist.momentum_score < 0 ? 'DOWN COOLING' : 'STABLE',
    trendDirection: artist.momentum_score > 10 ? 'up' : artist.momentum_score < 0 ? 'down' : 'flat',
    platformSignals: [
      { platform: 'Spotify Saves', value: '142K', delta: 210, trend: [24, 30, 34, 41, 46, 55, 60] },
      { platform: 'TikTok Velocity', value: '8.4M', delta: 320, trend: [12, 18, 24, 28, 42, 58, 72] },
      { platform: 'YouTube Views', value: '2.1M', delta: 85, trend: [10, 12, 13, 16, 18, 20, 24] },
      { platform: 'Shazam Activity', value: '44K', delta: 165, trend: [8, 9, 10, 14, 18, 21, 26] },
      { platform: 'Instagram Growth', value: '+12.4K', delta: 8, trend: [4, 5, 5, 6, 6, 7, 8] },
      { platform: 'Apple Music', value: '890K', delta: 140, trend: [9, 11, 12, 14, 18, 20, 24] },
    ],
    recentReleases: [
      { id: '1', title: 'Overseas', releaseDate: 'Mar 01, 2026', streams: '14.2M', momentumContribution: '+4.2 PTS', thumbnailUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=160' },
      { id: '2', title: 'Paranoid', releaseDate: 'Feb 14, 2026', streams: '9.8M', momentumContribution: '+3.5 PTS', thumbnailUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=160' },
      { id: '3', title: 'Night Shift', releaseDate: 'Jan 28, 2026', streams: '7.1M', momentumContribution: '+2.1 PTS', thumbnailUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=160' },
      { id: '4', title: 'Southside Exit', releaseDate: 'Dec 19, 2025', streams: '5.9M', momentumContribution: '+1.4 PTS', thumbnailUrl: 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?w=160' },
    ],
    spotifyUrl: `https://open.spotify.com/search/${encodeURIComponent(artist.name)}`,
    intelligenceFeed: [
      { source: 'ANALYST SIGNAL', headline: 'TikTok velocity +320% - viral anomaly detected', detail: `${artist.name} crossed the anomaly threshold in the last 12 hours.`, timestamp: '2h ago' },
      { source: 'A&R SIGNAL', headline: 'Added to RapCaviar editorial playlist', detail: 'Editorial placement expanded likely discovery velocity.', timestamp: '4h ago' },
      { source: 'ANALYST SIGNAL', headline: 'Spotify saves +210% in 48 hours', detail: 'Save-rate acceleration is outpacing current ownership.', timestamp: '6h ago' },
      { source: 'PRESS', headline: 'Feature confirmed on upcoming Gunna project', detail: 'Co-sign likely widens audience overlap in adjacent markets.', timestamp: '1d ago' },
      { source: 'TOUR', headline: 'Tour dates announced - 12 cities, Q1', detail: 'Live demand signal extends the lead window.', timestamp: '2d ago' },
      { source: 'A&R SIGNAL', headline: 'Shazam +185% following sync placement', detail: 'Recent sync is converting exposure into direct search intent.', timestamp: '3d ago' },
    ],
    scoutReport: `${artist.name} is showing a rare combination of rising platform velocity and manageable market saturation. With ownership at ${artist.ownership_percentage || 0}% and a ${artist.lead_time_window || 0}-day lead window, this remains a strong signing case before roster lock. Competitors are circling, but the window is still actionable in the current cycle.`,
    confidence: artist.momentum_score > 15 ? 'HIGH' : artist.momentum_score > 0 ? 'MEDIUM' : 'LOW',
    updatedAt: 'UPDATED 2H AGO',
    signStatus,
    pointsHistory: signStatus === 'rostered'
      ? [{ week: 'C1', points: 18, delta: '+4' }, { week: 'C2', points: 26, delta: '+8' }, { week: 'C3', points: 31, delta: '+5' }, { week: 'C4', points: 42, delta: '+11' }]
      : [{ week: 'C1', points: 0, delta: '-' }, { week: 'C2', points: 0, delta: '-' }, { week: 'C3', points: 0, delta: '-' }, { week: 'C4', points: 0, delta: '-' }],
    comparableLabels: [{ name: 'SoundBlind', rank: 3, points: '12,840' }, { name: 'NightFreq', rank: 7, points: '11,200' }, { name: 'VaultHead', rank: 12, points: '9,880' }],
    externalLinks: [
      { platform: 'Spotify', href: `https://open.spotify.com/search/${encodeURIComponent(artist.name)}` },
      { platform: 'Apple Music', href: `https://music.apple.com/us/search?term=${encodeURIComponent(artist.name)}` },
      { platform: 'Instagram', href: `https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(artist.name)}` },
      { platform: 'TikTok', href: `https://www.tiktok.com/search?q=${encodeURIComponent(artist.name)}` },
      { platform: 'YouTube', href: `https://www.youtube.com/results?search_query=${encodeURIComponent(artist.name)}` },
    ],
  };
};
