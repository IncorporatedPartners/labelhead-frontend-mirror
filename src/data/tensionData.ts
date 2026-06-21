// ── Rivalry Type System ──────────────────────────────────────
// Three distinct rivalry classes per signal architecture

export type RivalryType = 'ACTIVE_CONFLICT' | 'COMPETITIVE_OVERLAP' | 'LEGACY_NARRATIVE';
export type RivalryConfidence = 'HIGH' | 'MEDIUM' | 'LOW';
export type SignalTier = 1 | 2 | 3 | 4 | 5;
export type SignRecommendation = 'buy' | 'monitor' | 'risk';

// ── Signal / Evidence System ────────────────────────────────

export interface RivalrySignal {
  tier: SignalTier;
  source: 'artist' | 'affiliate' | 'media' | 'market' | 'fan';
  label: string;         // e.g. "Diss track released", "Interview callout"
  description: string;   // what happened
  artist?: string;       // which artist originated it (if applicable)
  date: string;          // "2H AGO", "1D AGO", "2026-03-14", etc.
  impactScore?: number;  // optional numeric weight
}

// Source labels for display
export const SIGNAL_SOURCE_LABELS: Record<RivalrySignal['source'], string> = {
  artist: 'Artist-Originated',
  affiliate: 'Affiliate-Originated',
  media: 'Media-Originated',
  market: 'Market Behavior',
  fan: 'Fan-Originated',
};

export const SIGNAL_SOURCE_COLORS: Record<RivalrySignal['source'], string> = {
  artist: '#FF4D4D',
  affiliate: '#FFA800',
  media: '#00E5FF',
  market: '#00C48C',
  fan: '#555555',
};

export const RIVALRY_TYPE_LABELS: Record<RivalryType, string> = {
  ACTIVE_CONFLICT: 'Active Conflict',
  COMPETITIVE_OVERLAP: 'Competitive Overlap',
  LEGACY_NARRATIVE: 'Legacy Narrative',
};

export const RIVALRY_TYPE_COLORS: Record<RivalryType, string> = {
  ACTIVE_CONFLICT: '#FF4D4D',
  COMPETITIVE_OVERLAP: '#FFA800',
  LEGACY_NARRATIVE: '#555555',
};

// ── Trigger Event (for timeline visualization) ──────────────

export interface TriggerEvent {
  id: string;
  date: string;          // relative or absolute
  dayIndex: number;      // position on timeline (0-30)
  tier: SignalTier;
  source: RivalrySignal['source'];
  label: string;         // short: "DISS TRACK", "INTERVIEW SHOT"
  description: string;   // longer: what happened
  artist?: string;       // who triggered it
  heatContribution: number; // how much this event contributed to RHI
}

// ── Rivalry Artist ──────────────────────────────────────────

export interface RivalryArtist {
  name: string;
  imageUrl: string;
  momentumDelta: number;
  ownershipPct: number;
}

// ── Signing Utility ───────────────────────────────────────────

export interface SignUtility {
  artistName: string;
  momentumDelta: number;
  ownershipPct: number;
  pointImpact: string;      // "+8 PTS EST."
  volatility: 'HIGH' | 'MEDIUM' | 'LOW';
  recommendation: SignRecommendation;
  recommendationLabel: string;
  reasoning: string;
}

// ── Rivalry Heat Index ──────────────────────────────────────

export interface RivalryHeatIndex {
  score: number;            // 0-100
  change7d: number;         // delta vs 7 days prior
  components: {
    originStrength: number;   // weighted by signal tier
    escalation: number;       // reciprocal responses, cross-platform spread
    marketReaction: number;   // stream/search/social velocity deltas
    narrativePersistence: number; // sustained beyond 48hrs
    noisePenalty: number;     // fan-only chatter, no artist trigger
  };
}

// ── Evidence Summary ────────────────────────────────────────

export interface EvidenceSummary {
  artist: number;
  affiliate: number;
  media: number;
  market: number;
  fan: number;
}

// ── Main Rivalry Interface ──────────────────────────────────

export interface Rivalry {
  id: string;
  type: RivalryType;
  confidence: RivalryConfidence;
  genre: 'HIP-HOP' | 'R&B' | 'POP' | 'DRILL';
  artistA: RivalryArtist;
  artistB: RivalryArtist;
  activeDays: number;
  beneficiary: string;          // which artist is currently benefiting
  heatIndex: RivalryHeatIndex;
  evidenceSummary: EvidenceSummary;
  triggerEvents: TriggerEvent[];
  draftUtility: [SignUtility, SignUtility];
  analystRead: string;          // 1-2 sentence analyst-grade assessment
  updatedAt: string;
}

// ── Historical Rivalry ──────────────────────────────────────

export interface HistoricalRivalry {
  id: string;
  name: string;
  type: RivalryType;
  duration: string;
  winner: string;
  pointsGenerated: string;
  peakHeat: number;
}

// ── Static Data ─────────────────────────────────────────────
// High-quality fallback data that demonstrates the real data model

export const TENSION_RIVALRIES: Rivalry[] = [
  {
    id: 'drake-kendrick',
    type: 'ACTIVE_CONFLICT',
    confidence: 'HIGH',
    genre: 'HIP-HOP',
    artistA: { name: 'Kendrick Lamar', imageUrl: '', momentumDelta: 22.1, ownershipPct: 18 },
    artistB: { name: 'Drake', imageUrl: '', momentumDelta: -8.2, ownershipPct: 42 },
    activeDays: 340,
    beneficiary: 'Kendrick Lamar',
    heatIndex: {
      score: 84,
      change7d: +12,
      components: { originStrength: 92, escalation: 78, marketReaction: 88, narrativePersistence: 95, noisePenalty: 15 },
    },
    evidenceSummary: { artist: 4, affiliate: 2, media: 18, market: 6, fan: 240 },
    triggerEvents: [
      { id: 'dk-1', date: '340D AGO', dayIndex: 0, tier: 1, source: 'artist', label: 'DISS TRACK', description: 'Kendrick releases "Like That" with direct Drake name-drops', artist: 'Kendrick Lamar', heatContribution: 25 },
      { id: 'dk-2', date: '330D AGO', dayIndex: 3, tier: 1, source: 'artist', label: 'RESPONSE TRACK', description: 'Drake responds with "Push Ups" and "Taylor Made Freestyle"', artist: 'Drake', heatContribution: 22 },
      { id: 'dk-3', date: '320D AGO', dayIndex: 6, tier: 1, source: 'artist', label: 'DISS TRACK', description: 'Kendrick releases "Euphoria" — 6-minute direct assault', artist: 'Kendrick Lamar', heatContribution: 28 },
      { id: 'dk-4', date: '315D AGO', dayIndex: 8, tier: 1, source: 'artist', label: 'ESCALATION', description: '"Not Like Us" drops — becomes cultural anthem, TikTok explosion', artist: 'Kendrick Lamar', heatContribution: 30 },
      { id: 'dk-5', date: '310D AGO', dayIndex: 9, tier: 2, source: 'affiliate', label: 'AFFILIATE POST', description: 'Multiple OVO affiliates post cryptic responses', heatContribution: 8 },
      { id: 'dk-6', date: '60D AGO', dayIndex: 20, tier: 1, source: 'artist', label: 'PERFORMANCE', description: 'Kendrick performs "Not Like Us" at Super Bowl — catalog bump sustained', artist: 'Kendrick Lamar', heatContribution: 20 },
      { id: 'dk-7', date: '14D AGO', dayIndex: 26, tier: 3, source: 'media', label: 'PRESS FRAMING', description: 'Major publications run retrospectives on beef, legacy implications', heatContribution: 6 },
      { id: 'dk-8', date: '3D AGO', dayIndex: 29, tier: 4, source: 'market', label: 'STREAM SURGE', description: '"Not Like Us" re-enters viral charts after Grammy performance clips resurface', heatContribution: 8 },
    ],
    draftUtility: [
      { artistName: 'Kendrick Lamar', momentumDelta: 22.1, ownershipPct: 18, pointImpact: '+18 PTS EST.', volatility: 'MEDIUM', recommendation: 'buy', recommendationLabel: 'BUY WINDOW OPEN', reasoning: 'Sustained cultural dominance with ownership still below saturation threshold. A&R Alpha intact.' },
      { artistName: 'Drake', momentumDelta: -8.2, ownershipPct: 42, pointImpact: '-4 PTS EST.', volatility: 'HIGH', recommendation: 'risk', recommendationLabel: 'COMPRESSION RISK', reasoning: 'High ownership + negative momentum = A&R Alpha near zero. Rebuild potential exists but timing uncertain.' },
    ],
    analystRead: 'Direct lyrical conflict across multiple tracks, sustained by Super Bowl performance and ongoing media retrospectives. Kendrick holds decisive cultural authority. Drake exposure carries compression risk at 42% ownership.',
    updatedAt: 'UPDATED 2H AGO',
  },
  {
    id: 'nicki-megan',
    type: 'ACTIVE_CONFLICT',
    confidence: 'HIGH',
    genre: 'HIP-HOP',
    artistA: { name: 'Nicki Minaj', imageUrl: '', momentumDelta: -3.1, ownershipPct: 28 },
    artistB: { name: 'Megan Thee Stallion', imageUrl: '', momentumDelta: 6.4, ownershipPct: 12 },
    activeDays: 420,
    beneficiary: 'Megan Thee Stallion',
    heatIndex: {
      score: 62,
      change7d: -4,
      components: { originStrength: 70, escalation: 55, marketReaction: 58, narrativePersistence: 72, noisePenalty: 22 },
    },
    evidenceSummary: { artist: 3, affiliate: 1, media: 8, market: 4, fan: 180 },
    triggerEvents: [
      { id: 'nm-1', date: '420D AGO', dayIndex: 0, tier: 1, source: 'artist', label: 'DISS TRACK', description: 'Nicki releases "Big Foot" — direct shots at Megan', artist: 'Nicki Minaj', heatContribution: 20 },
      { id: 'nm-2', date: '415D AGO', dayIndex: 2, tier: 1, source: 'artist', label: 'RESPONSE', description: 'Megan responds with "HISS" — streaming breakout', artist: 'Megan Thee Stallion', heatContribution: 22 },
      { id: 'nm-3', date: '410D AGO', dayIndex: 4, tier: 2, source: 'affiliate', label: 'CREW RESPONSE', description: 'Barbz and Hotties escalate across platforms', heatContribution: 6 },
      { id: 'nm-4', date: '90D AGO', dayIndex: 18, tier: 3, source: 'media', label: 'PRESS COMPARISON', description: 'Complex runs "State of Female Rap" feature framing head-to-head', heatContribution: 5 },
      { id: 'nm-5', date: '30D AGO', dayIndex: 24, tier: 4, source: 'market', label: 'RELEASE WINDOW', description: 'Megan album cycle overlaps Nicki tour — attention split visible in data', heatContribution: 7 },
      { id: 'nm-6', date: '5D AGO', dayIndex: 29, tier: 5, source: 'fan', label: 'FAN DEBATE', description: 'Renewed #NickiVsMegan trending after awards show snub discourse', heatContribution: 3 },
    ],
    draftUtility: [
      { artistName: 'Megan Thee Stallion', momentumDelta: 6.4, ownershipPct: 12, pointImpact: '+6 PTS EST.', volatility: 'MEDIUM', recommendation: 'buy', recommendationLabel: 'BUY WINDOW OPEN', reasoning: 'Positive velocity with low ownership. A&R Alpha strong at 12%.' },
      { artistName: 'Nicki Minaj', momentumDelta: -3.1, ownershipPct: 28, pointImpact: '-2 PTS EST.', volatility: 'MEDIUM', recommendation: 'risk', recommendationLabel: 'COMPRESSION RISK', reasoning: 'Ownership elevated at 28%. Negative momentum compounds A&R Alpha decay.' },
    ],
    analystRead: 'Origin-level conflict (diss tracks on both sides) now in sustained cooling phase. Megan captures upside from release cycle timing. Nicki ownership too crowded for meaningful A&R Alpha.',
    updatedAt: 'UPDATED 4H AGO',
  },
  {
    id: 'future-metro',
    type: 'ACTIVE_CONFLICT',
    confidence: 'MEDIUM',
    genre: 'HIP-HOP',
    artistA: { name: 'Future', imageUrl: '', momentumDelta: 9.8, ownershipPct: 8 },
    artistB: { name: 'Metro Boomin', imageUrl: '', momentumDelta: -1.2, ownershipPct: 5 },
    activeDays: 180,
    beneficiary: 'Future',
    heatIndex: {
      score: 58,
      change7d: +3,
      components: { originStrength: 62, escalation: 45, marketReaction: 65, narrativePersistence: 55, noisePenalty: 18 },
    },
    evidenceSummary: { artist: 2, affiliate: 3, media: 6, market: 5, fan: 90 },
    triggerEvents: [
      { id: 'fm-1', date: '180D AGO', dayIndex: 0, tier: 1, source: 'artist', label: 'SOCIAL SHOTS', description: 'Future unfollows Metro, posts cryptic "solo" messaging on IG', artist: 'Future', heatContribution: 15 },
      { id: 'fm-2', date: '150D AGO', dayIndex: 5, tier: 2, source: 'affiliate', label: 'PRODUCER SPLIT', description: 'Multiple producers signal loyalty to one side in studio bookings', heatContribution: 8 },
      { id: 'fm-3', date: '90D AGO', dayIndex: 15, tier: 4, source: 'market', label: 'SOLO RELEASE', description: 'Future drops solo project — no Metro production credits', artist: 'Future', heatContribution: 12 },
      { id: 'fm-4', date: '30D AGO', dayIndex: 25, tier: 3, source: 'media', label: 'INTERVIEW', description: 'Metro addresses split in podcast appearance — "creative differences"', artist: 'Metro Boomin', heatContribution: 7 },
      { id: 'fm-5', date: '7D AGO', dayIndex: 28, tier: 4, source: 'market', label: 'CHART MOVEMENT', description: 'Future solo tracks outperforming WLR-era collaborative catalog', heatContribution: 6 },
    ],
    draftUtility: [
      { artistName: 'Future', momentumDelta: 9.8, ownershipPct: 8, pointImpact: '+9 PTS EST.', volatility: 'MEDIUM', recommendation: 'buy', recommendationLabel: 'BUY WINDOW OPEN', reasoning: 'Solo momentum accelerating with very low ownership. Strong A&R Alpha opportunity.' },
      { artistName: 'Metro Boomin', momentumDelta: -1.2, ownershipPct: 5, pointImpact: '+1 PTS EST.', volatility: 'LOW', recommendation: 'monitor', recommendationLabel: 'MONITOR', reasoning: 'Low ownership but flat momentum. Producer role limits streaming upside. Watch for collaborative catalyst.' },
    ],
    analystRead: 'Artist-originated split confirmed by social signals and solo release strategy. Future capturing streaming upside at very low ownership — high A&R Alpha opportunity. Metro floor intact but ceiling capped without artist-facing releases.',
    updatedAt: 'UPDATED 1H AGO',
  },
  {
    id: 'travis-carti',
    type: 'COMPETITIVE_OVERLAP',
    confidence: 'MEDIUM',
    genre: 'HIP-HOP',
    artistA: { name: 'Travis Scott', imageUrl: '', momentumDelta: 4.4, ownershipPct: 22 },
    artistB: { name: 'Playboi Carti', imageUrl: '', momentumDelta: 11.6, ownershipPct: 9 },
    activeDays: 60,
    beneficiary: 'Playboi Carti',
    heatIndex: {
      score: 45,
      change7d: +8,
      components: { originStrength: 30, escalation: 25, marketReaction: 62, narrativePersistence: 48, noisePenalty: 28 },
    },
    evidenceSummary: { artist: 0, affiliate: 1, media: 5, market: 4, fan: 120 },
    triggerEvents: [
      { id: 'tc-1', date: '60D AGO', dayIndex: 0, tier: 3, source: 'media', label: 'LANE COMPARISON', description: 'Pitchfork feature frames Carti as "post-Travis" sound evolution', heatContribution: 8 },
      { id: 'tc-2', date: '45D AGO', dayIndex: 8, tier: 4, source: 'market', label: 'RELEASE OVERLAP', description: 'Both in active album rollout cycles — competing for same audience segment', heatContribution: 10 },
      { id: 'tc-3', date: '30D AGO', dayIndex: 15, tier: 4, source: 'market', label: 'PLAYLIST DISPLACEMENT', description: 'Carti tracks replacing Travis in key editorial playlists', heatContribution: 12 },
      { id: 'tc-4', date: '14D AGO', dayIndex: 22, tier: 5, source: 'fan', label: 'FAN DEBATE', description: '"Who owns the experimental trap lane" discourse trending', heatContribution: 3 },
      { id: 'tc-5', date: '3D AGO', dayIndex: 28, tier: 3, source: 'media', label: 'PRESS FRAMING', description: 'Complex editorial: "Carti surpasses Travis as Gen-Z\'s festival headliner"', heatContribution: 7 },
    ],
    draftUtility: [
      { artistName: 'Playboi Carti', momentumDelta: 11.6, ownershipPct: 9, pointImpact: '+12 PTS EST.', volatility: 'HIGH', recommendation: 'buy', recommendationLabel: 'BUY WINDOW OPEN', reasoning: 'Ownership hasn\'t caught up to media velocity. High A&R Alpha upside but volatile — album reception dependent.' },
      { artistName: 'Travis Scott', momentumDelta: 4.4, ownershipPct: 22, pointImpact: '+3 PTS EST.', volatility: 'LOW', recommendation: 'monitor', recommendationLabel: 'MONITOR', reasoning: 'Stable floor but ownership approaching saturation. Limited A&R Alpha at 22%.' },
    ],
    analystRead: 'Competitive overlap, not direct conflict. No artist-originated signals — this is market and media framing a lane battle. Carti capturing narrative momentum with low ownership. Travis stable but ceiling-capped by ownership saturation.',
    updatedAt: 'UPDATED 6H AGO',
  },
  {
    id: 'cole-kendrick',
    type: 'LEGACY_NARRATIVE',
    confidence: 'LOW',
    genre: 'HIP-HOP',
    artistA: { name: 'J. Cole', imageUrl: '', momentumDelta: 1.2, ownershipPct: 15 },
    artistB: { name: 'Kendrick Lamar', imageUrl: '', momentumDelta: 22.1, ownershipPct: 18 },
    activeDays: 360,
    beneficiary: 'Kendrick Lamar',
    heatIndex: {
      score: 28,
      change7d: -2,
      components: { originStrength: 15, escalation: 10, marketReaction: 25, narrativePersistence: 55, noisePenalty: 40 },
    },
    evidenceSummary: { artist: 1, affiliate: 0, media: 4, market: 1, fan: 140 },
    triggerEvents: [
      { id: 'ck-1', date: '360D AGO', dayIndex: 0, tier: 1, source: 'artist', label: 'TRACK DELETION', description: 'Cole releases then deletes "7 Minute Drill" diss — public retreat from beef', artist: 'J. Cole', heatContribution: 12 },
      { id: 'ck-2', date: '180D AGO', dayIndex: 15, tier: 5, source: 'fan', label: 'LEGACY DEBATE', description: 'Fan discourse about Cole\'s exit as "missed opportunity for his legacy"', heatContribution: 2 },
      { id: 'ck-3', date: '14D AGO', dayIndex: 28, tier: 5, source: 'fan', label: 'FAN COMPARISON', description: 'Ongoing "Big Three" ranking discussions post-Kendrick dominance', heatContribution: 1 },
    ],
    draftUtility: [
      { artistName: 'J. Cole', momentumDelta: 1.2, ownershipPct: 15, pointImpact: '+1 PTS EST.', volatility: 'LOW', recommendation: 'monitor', recommendationLabel: 'MONITOR', reasoning: 'Stable but unremarkable. Legacy narrative not converting to streaming momentum.' },
      { artistName: 'Kendrick Lamar', momentumDelta: 22.1, ownershipPct: 18, pointImpact: '+18 PTS EST.', volatility: 'MEDIUM', recommendation: 'buy', recommendationLabel: 'BUY WINDOW OPEN', reasoning: 'See Drake-Kendrick rivalry for primary analysis. Ownership still below saturation.' },
    ],
    analystRead: 'Legacy narrative only. Cole\'s public exit from the beef and track deletion is the sole artist-originated signal. Remaining discourse is fan-driven ranking debate with no measurable market impact. Should not occupy prime real estate unless reactivated by new event.',
    updatedAt: 'UPDATED 12H AGO',
  },
];

export const FEATURED_RIVALRY_ID = 'drake-kendrick';

export const HISTORICAL_RIVALRIES: HistoricalRivalry[] = [
  { id: 'pusha-drake', name: 'Pusha T vs. Drake', type: 'ACTIVE_CONFLICT', duration: '18 DAYS', winner: 'Pusha T', pointsGenerated: '+16.8 PTS FOR HOLDERS', peakHeat: 94 },
  { id: 'ice-spice-latto', name: 'Ice Spice vs. Latto', type: 'COMPETITIVE_OVERLAP', duration: '11 DAYS', winner: 'Latto', pointsGenerated: '+9.4 PTS FOR HOLDERS', peakHeat: 61 },
  { id: 'durk-yb', name: 'Lil Durk vs. YoungBoy Never Broke Again', type: 'ACTIVE_CONFLICT', duration: '27 DAYS', winner: 'YoungBoy Never Broke Again', pointsGenerated: '+13.1 PTS FOR HOLDERS', peakHeat: 78 },
];
