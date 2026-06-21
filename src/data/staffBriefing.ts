// Staff Briefing Data — LabelHead Market Intelligence System
// Cycle 11 Founding Season

export type StaffId = 'all' | 'ar' | 'an' | 'pr' | 'mi' | 'tf' | 'ap';

export type Stance = 'BULLISH' | 'CAUTIOUS' | 'FLAG' | 'NEUTRAL';

export type ArtistTag = 'EMERGING' | 'EARLY_DISCOVERY' | 'CROWDED' | 'ANALYST_SIGNAL';

export type SignStatus = 'available' | 'drafted' | 'in_queue';

export interface StaffMember {
  id: StaffId;
  name: string;
  role: string;
  shortLabel: string; // Short label for tab display
  color: string;
  price: string | null; // null = free
  isActive: boolean;
  headshotUrl?: string; // Unsplash headshot
}

export interface ArtistSignal {
  id: string;
  name: string;
  imageUrl: string;
  imageFocus: string;
  momentumScore: number;
  ownership: number;
  windowDays: number;
  multiplier: number;
  baseline: number;
  projected: number;
  signalSource: string;
  signalQuote?: string;
  tag: ArtistTag;
  signStatus: SignStatus;
  hasStaffConflict?: boolean;
  isHero?: boolean;
  useWideCard?: boolean;
}

export interface StaffDisagreement {
  artistId: string;
  artistName: string;
  arPosition: { stance: Stance; text: string };
  anPosition: { stance: Stance; text: string };
}

export interface AnalyticsBriefing {
  // FE-03 P0-2: nullable — null = no data / not loaded (never a collapsed 0).
  // Render via <StatValue loading error value={…} />; never default pending/failed to 0.
  labelRank: number | null;
  seasonPoints: number | null;
  weeklyDelta: number | null;
  avgMultiplier: number | null;
  multiplierDelta: number;
  narrativeBrief: string[];
  staffNote?: { artistId: string; artistName: string; text: string; stance: Stance };
}

export interface PressArticle {
  id: string;
  source: string;
  headline: string;
  publishedAt: string;
  rosterRelevant: boolean;
  relatedArtistId?: string;
}

export interface StaffBriefing {
  weekId: string;
  generatedAt: string;
  arScout: {
    intro: string;
    signals: ArtistSignal[];
  };
  analytics: AnalyticsBriefing;
  pressRoom: { articles: PressArticle[] };
  disagreements: StaffDisagreement[];
}

// Staff color palette
export const STAFF_COLORS: Record<StaffId, string> = {
  all: '#EAEAEA', // All Staff — neutral white
  ar: '#00E5FF', // A&R Scout — electric cyan
  an: '#FAC775', // Analytics — gold
  pr: '#1D9E75', // Press Room — emerald
  mi: '#E24B4A', // Market Intel — crimson
  tf: '#7F77DD', // Forecaster — violet
  ap: '#00E5FF', // Artist Dossiers — cyan
};

// Staff roster with Unsplash headshots
export const STAFF_MEMBERS: StaffMember[] = [
  {
    id: 'ar',
    name: 'Jordan Ellis',
    role: 'Head of A&R',
    shortLabel: 'A&R',
    color: STAFF_COLORS.ar,
    price: null,
    isActive: true,
    headshotUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop&crop=face', // Late-20s blonde woman, professional
  },
  {
    id: 'an',
    name: 'Marcus Webb',
    role: 'Director of Analytics',
    shortLabel: 'Analytics',
    color: STAFF_COLORS.an,
    price: '$9.99/mo',
    isActive: true,
    headshotUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face', // Early 30s handsome Black man
  },
  {
    id: 'pr',
    name: 'Press Room',
    role: '2 Correspondents',
    shortLabel: 'Press',
    color: STAFF_COLORS.pr,
    price: '$14.99/mo',
    isActive: true,
    headshotUrl: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=400&h=400&fit=crop&crop=face', // Professional journalist woman
  },
  {
    id: 'mi',
    name: 'Market Intel',
    role: 'Competitive Intel',
    shortLabel: 'Intel',
    color: STAFF_COLORS.mi,
    price: '$19.99/mo',
    isActive: true,
    headshotUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face', // Anonymous analyst look
  },
  {
    id: 'tf',
    name: 'Trend Forecaster',
    role: 'Macro Signals',
    shortLabel: 'Forecast',
    color: STAFF_COLORS.tf,
    price: '$39.99/mo',
    isActive: true,
    headshotUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&h=400&fit=crop&crop=face', // Professional woman, data strategist
  },
  {
    id: 'ap',
    name: 'Artist Intel',
    role: 'Per-Artist Deep Dives',
    shortLabel: 'Dossiers',
    color: STAFF_COLORS.ap,
    price: 'from $12.99/wk',
    isActive: false,
    headshotUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&h=400&fit=crop&crop=face', // Professional man, insider network
  },
];

// Staff profiles for detail modal
export interface StaffProfile {
  name: string;
  role: string;
  color: string;
  active: boolean;
  price: number | null;
  whoTheyAre: string;
  whatTheyDeliver: string[];
  strategicEdge: string;
  disagreesWithId: StaffId | null;
  disagreesNote: string | null;
  headshotUrl?: string;
}

export const STAFF_PROFILES: Record<StaffId, StaffProfile> = {
  all: {
    name: 'All Staff',
    role: 'Combined View',
    color: '#EAEAEA',
    active: true,
    price: null,
    whoTheyAre: '',
    whatTheyDeliver: [],
    strategicEdge: '',
    disagreesWithId: null,
    disagreesNote: null,
  },
  ar: {
    name: 'Jordan Ellis',
    role: 'Head of A&R',
    color: '#00E5FF',
    active: true,
    price: null,
    headshotUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop&crop=face',
    whoTheyAre: "Jordan spent eight years at Atlantic and Def Jam before going independent. She's seen more breakout cycles than anyone on your staff and has a specific instinct for identifying artists in the 3-10% ownership window before they cross over.",
    whatTheyDeliver: [
      'Cycle breakout signal — the single most important emerging artist this cycle',
      'Ownership saturation alerts — when to move before the Daily locks',
      'Early Discovery and Emerging classifications with lead time estimates',
      'Scout grid — all artist pool artists ranked by momentum and opportunity',
    ],
    strategicEdge: "Jordan is free. Every LabelHead competitor has her. Your edge comes from acting on her signals faster than everyone else.",
    disagreesWithId: 'an',
    disagreesNote: "Jordan and Marcus occasionally disagree on risk. Jordan sees opportunity; Marcus sees the math. You're the tiebreaker.",
  },
  an: {
    name: 'Marcus Webb',
    role: 'Director of Analytics',
    color: '#FAC775',
    active: true,
    price: 9.99,
    headshotUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face',
    whoTheyAre: "Marcus came out of a quant hedge fund before pivoting to music data. He doesn't care about vibes — he cares about whether the multiplier math actually holds. When Jordan gets excited, Marcus is the one asking if the ownership saturation will kill the A&R Alpha.",
    whatTheyDeliver: [
      'Cycle label performance breakdown — rank, points, multiplier trajectory',
      'A&R Alpha decay warnings — know when crowded picks are hurting you',
      'Pre-signing analysis — what a pick means for your roster, before you commit',
      'Cross-roster efficiency analysis — which picks are doing the most work',
    ],
    strategicEdge: "Most LabelHeads sign on instinct. Marcus gives you the math behind the instinct. The players who consistently finish top 10 all use analytics.",
    disagreesWithId: 'ar',
    disagreesNote: "Marcus and Jordan see the same artists differently. Jordan trusts momentum; Marcus trusts multipliers. Their disagreements are often your most valuable signal.",
  },
  pr: {
    name: 'Press Room',
    role: '2 Correspondents Active',
    color: '#1D9E75',
    active: true,
    price: 14.99,
    headshotUrl: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=400&h=400&fit=crop&crop=face',
    whoTheyAre: "Two working music journalists — one at a major publication, one independent — who filter the cycle's coverage through the lens of your roster and artist pool. You get articles that matter to your picks, not the general music news cycle.",
    whatTheyDeliver: [
      'Roster-filtered articles — only coverage relevant to artists you hold or are watching',
      'Cultural momentum signals — narrative acceleration before it shows in streaming data',
      'Publication-sourced context — The FADER, Pitchfork, Complex, Okayplayer, Hypebeast',
      'Roster relevance tags — instant identification of what affects your label',
    ],
    strategicEdge: "Streaming data tells you what happened. Press coverage tells you what's about to happen. The correspondents are your leading indicator layer.",
    disagreesWithId: null,
    disagreesNote: null,
  },
  mi: {
    name: 'Market Intel',
    role: 'Competitive Intelligence',
    color: '#FF4757',
    active: false,
    price: 19.99,
    headshotUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face',
    whoTheyAre: "An anonymous analyst who tracks every label's signing moves across the entire LabelHead field. You never know who they really are — that's intentional. What you get is a cycle-level read on what everyone else is doing before it shows up in the ownership percentages.",
    whatTheyDeliver: [
      'Rival label signing tracking — who signed what and when',
      'Ownership velocity alerts — when a low-ownership artist starts moving fast',
      'Signing window countdown — exact timing on when windows close based on field behavior',
      'Competitive positioning — how your label stacks up against the field strategically',
    ],
    strategicEdge: "Every other staff member tells you about artists. Market Intel tells you about your opponents. If you're serious about finishing top 5, this is not optional.",
    disagreesWithId: null,
    disagreesNote: null,
  },
  tf: {
    name: 'Trend Forecaster',
    role: 'Macro Signal Analysis',
    color: '#7F77DD',
    active: false,
    price: 39.99,
    headshotUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&h=400&fit=crop&crop=face',
    whoTheyAre: "A former DSP editorial strategist who now builds predictive models for cultural momentum. They work 30 days out — by the time something shows up in Jordan's A&R feed, the Forecaster already saw it three cycles ago.",
    whatTheyDeliver: [
      '30-day momentum projections for all artist pool artists',
      'Macro genre cycle intelligence — what sound is entering its breakout window',
      'Platform velocity cross-signal analysis — TikTok, Spotify, YouTube, Shazam',
      'Cultural calendar signals — SXSW, festival routing, release cycle forecasting',
    ],
    strategicEdge: "Jordan tells you who's hot now. The Forecaster tells you who will be hot when your roster locks next Thursday. That's the entire game.",
    disagreesWithId: null,
    disagreesNote: null,
  },
  ap: {
    name: 'Artist Intel',
    role: 'Per-Artist Deep Dives',
    color: '#00E5FF',
    active: false,
    price: 12.99,
    headshotUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&h=400&fit=crop&crop=face',
    whoTheyAre: "Direct intelligence pipelines from inside individual artists' operations — a network of managers, publicists, and insiders who provide per-cycle briefings on what's actually happening before it becomes public. You subscribe per artist.",
    whatTheyDeliver: [
      'Per-cycle artist briefings — drops, label conversations, tour routing, features',
      'Social signal intelligence — what the artist is building toward in real time',
      'Streaming analytics dossiers — detailed history and trajectory per artist',
      'Early release signals — advance notice on content that will move the score',
    ],
    strategicEdge: "14 artist portals currently available in your artist pool. Subscribers see signal that no one else has. The edge compounds the earlier you subscribe.",
    disagreesWithId: null,
    disagreesNote: null,
  },
};

// Top artists for sidebar - interface only, data comes from API
export interface TopArtist {
  id: string;
  name: string;
  genre: string;
  ownership: number;
  momentumScore: number;
  imageUrl: string;
  imageFocus: string;
}

// Empty array as fallback - actual data comes from API
export const TOP_ARTISTS: TopArtist[] = [];

// NOTE: Static briefing data has been removed.
// All briefing content is now generated from live database data via:
// - /api/briefing/jordan (A&R signals)
// - /api/briefing/marcus (Analytics performance)
// - /api/briefing/market-intel (Competitive intelligence)
// - /api/briefing/trend-forecaster (Multi-signal analysis)
// - /api/briefing/press-room (Live RSS feeds)
// See src/hooks/useStaffBriefing.ts for frontend hooks.

// Helper to get staff member by ID
export const getStaffMember = (id: StaffId): StaffMember | undefined => {
  return STAFF_MEMBERS.find((s) => s.id === id);
};

// Helper to get color with opacity
export const getStaffColorWithOpacity = (id: StaffId, opacity: number): string => {
  const color = STAFF_COLORS[id];
  // Convert hex to rgba
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
};
