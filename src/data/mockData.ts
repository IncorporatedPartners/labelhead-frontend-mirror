export interface Artist {
  id: string;
  name: string;
  genre: string;
  momentum_score: number;
  price: number;
  change: number;
  image: string;
  imagePosition?: string;
  heroImage?: string;
  heroImagePosition?: string;
  isSigned?: boolean;
  isWatchlisted?: boolean;
  baseline_streams?: string;
  projected_streams?: string;
  owned_by?: number;
  sparkline_data: number[];
  culturalGravity?: number;
  acceleration?: number;
  longevity?: number;
  lead_time_window?: number;
  potential_multiplier?: number;
  ownership_percentage?: number;
  sign_velocity?: number;
  sign_velocity_period?: string;
  intelligence_signal?: {
    type: 'Analyst' | 'A&R' | 'Press';
    text: string;
  };
  hover_stats?: {
    tiktok_velocity: string;
    spotify_save_rate: string;
    follower_growth: string;
  };
  sign_state?: 'Sign' | 'In Queue' | 'Signed' | 'Locked';
  drafted_at?: string; // e.g., "12 days ago"
  contribution_logic?: string; // e.g., "Early discovery bonus + Cultural Gravity"
  milestones?: {
    label: string;
    active: boolean;
  }[];
}

export interface Signal {
  id: string;
  type: 'surge' | 'drop' | 'new';
  category: 'Analyst' | 'A&R' | 'Press';
  artistName: string;
  message: string;
  time: string;
  ownership?: number;
}

export interface LabelLeaderboardEntry {
  rank: number;
  labelName: string;
  points: number;
  delta: number;
  movement: 'up' | 'down' | 'neutral';
  movementValue?: number;
  avatar: string;
  discoveryScore: number;
  tier: 'Diamond' | 'Platinum' | 'Gold' | 'Silver';
  trend: string;
}

const generateSparkline = (count: number, min: number, max: number) => 
  Array.from({ length: count }, () => Math.floor(Math.random() * (max - min + 1)) + min);

export const MOCK_ARTISTS: Artist[] = [
  {
    id: '1',
    name: 'Megan Thee Stallion',
    genre: 'Hip-Hop',
    momentum_score: 28.4,
    price: 1240,
    change: 12.4,
    image: 'https://picsum.photos/seed/megan/400/400',
    imagePosition: 'center 24%',
    heroImage: '/heroes/megan-thee-stallion-hero.jpg',
    heroImagePosition: '78% 12%',
    isSigned: true,
    baseline_streams: '1.0M',
    projected_streams: '1.8M',
    owned_by: 1240,
    sparkline_data: generateSparkline(20, 30, 90),
    culturalGravity: 15.2,
    acceleration: 8.4,
    longevity: 9.1,
    lead_time_window: 10,
    potential_multiplier: 1.8,
    ownership_percentage: 0,
    sign_velocity: 27,
    sign_velocity_period: 'this cycle',
    intelligence_signal: { type: 'Analyst', text: 'Trajectory score rising' },
    hover_stats: { tiktok_velocity: '+320%', spotify_save_rate: '+210%', follower_growth: '+15k' },
    sign_state: 'Signed',
    drafted_at: '14 days ago',
    contribution_logic: 'Early discovery bonus + Cultural Gravity',
    milestones: [
      { label: 'Signed', active: true },
      { label: 'Signal Spike', active: true },
      { label: 'Breakout', active: true },
      { label: 'Current', active: true }
    ]
  },
  {
    id: '2',
    name: 'Ken Carson',
    genre: 'Hip-Hop',
    momentum_score: 21.4,
    price: 890,
    change: 8.2,
    image: 'https://picsum.photos/seed/ken/400/400',
    imagePosition: 'center 18%',
    isSigned: false,
    baseline_streams: '1.6M',
    projected_streams: '2.8M',
    owned_by: 890,
    sparkline_data: generateSparkline(20, 40, 80),
    culturalGravity: 4.1,
    acceleration: 2.2,
    longevity: 7.5,
    lead_time_window: 18,
    potential_multiplier: 1.5,
    ownership_percentage: 0,
    sign_velocity: 12,
    sign_velocity_period: 'today',
    intelligence_signal: { type: 'A&R', text: 'Tour demand spike' },
    hover_stats: { tiktok_velocity: '+185%', spotify_save_rate: '+120%', follower_growth: '+8k' },
    sign_state: 'Sign'
  },
  {
    id: '3',
    name: 'Flo Milli',
    genre: 'Hip-Hop',
    momentum_score: -14.2,
    price: 640,
    change: -2.4,
    image: 'https://picsum.photos/seed/flo/400/400',
    imagePosition: 'center 18%',
    isSigned: false,
    baseline_streams: '420K',
    projected_streams: '380K',
    owned_by: 450,
    sparkline_data: generateSparkline(20, 20, 60),
    culturalGravity: -1.2,
    acceleration: -0.5,
    longevity: 6.2,
    lead_time_window: 0,
    potential_multiplier: 1.0,
    ownership_percentage: 0,
    sign_velocity: -5,
    sign_velocity_period: 'this cycle',
    intelligence_signal: { type: 'Press', text: 'Media coverage deceleration' },
    hover_stats: { tiktok_velocity: '-15%', spotify_save_rate: '-5%', follower_growth: '-2k' },
    sign_state: 'Sign'
  },
  {
    id: '4',
    name: 'Nettspend',
    genre: 'Hip-Hop',
    momentum_score: 11.8,
    price: 1120,
    change: 15.8,
    image: 'https://picsum.photos/seed/nettspend/400/400',
    imagePosition: 'center 14%',
    isSigned: true,
    baseline_streams: '920K',
    projected_streams: '1.5M',
    owned_by: 1120,
    sparkline_data: generateSparkline(20, 50, 95),
    culturalGravity: 13.5,
    acceleration: 14.8,
    longevity: 48,
    lead_time_window: 21,
    potential_multiplier: 2.2,
    ownership_percentage: 0,
    sign_velocity: 45,
    sign_velocity_period: 'this cycle',
    intelligence_signal: { type: 'Analyst', text: 'Viral anomaly detected' },
    hover_stats: { tiktok_velocity: '+450%', spotify_save_rate: '+310%', follower_growth: '+25k' },
    sign_state: 'In Queue',
    drafted_at: '2 days ago',
    contribution_logic: 'High acceleration + Low ownership multiplier',
    milestones: [
      { label: 'Signed', active: true },
      { label: 'Signal Spike', active: true },
      { label: 'Breakout', active: false },
      { label: 'Current', active: false }
    ]
  },
  {
    id: '5',
    name: 'Bas',
    genre: 'Hip-Hop',
    momentum_score: 18.4,
    price: 450,
    change: 4.1,
    image: 'https://picsum.photos/seed/bas/400/400',
    imagePosition: 'center 22%',
    isSigned: true,
    baseline_streams: '120K',
    projected_streams: '180K',
    owned_by: 320,
    sparkline_data: generateSparkline(20, 10, 40),
    culturalGravity: 2.1,
    acceleration: 1.4,
    longevity: 9.5,
    lead_time_window: 14,
    potential_multiplier: 1.3,
    ownership_percentage: 0,
    sign_velocity: 8,
    sign_velocity_period: 'today',
    intelligence_signal: { type: 'Press', text: 'Media coverage acceleration' },
    hover_stats: { tiktok_velocity: '+80%', spotify_save_rate: '+210%', follower_growth: '+5k' },
    sign_state: 'Signed',
    drafted_at: '5 days ago',
    contribution_logic: 'Steady longevity + A&R signal confirmation',
    milestones: [
      { label: 'Signed', active: true },
      { label: 'Signal Spike', active: true },
      { label: 'Breakout', active: true },
      { label: 'Current', active: true }
    ]
  },
  {
    id: '6',
    name: 'Stove God Cooks',
    genre: 'Hip-Hop',
    momentum_score: 10.9,
    price: 710,
    change: 6.8,
    image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200',
    imagePosition: 'center 16%',
    isSigned: false,
    baseline_streams: '340K',
    projected_streams: '820K',
    owned_by: 215,
    sparkline_data: [9, 10, 9, 10, 10, 13, 16, 19, 21, 24, 22, 25, 28, 30, 31, 29, 33, 36, 34, 38],
    culturalGravity: 12.3,
    acceleration: 12.1,
    longevity: 68,
    lead_time_window: 21,
    potential_multiplier: 1.8,
    ownership_percentage: 0,
    sign_velocity: 3,
    sign_velocity_period: 'today',
    intelligence_signal: { type: 'Analyst', text: 'Netflix sync driving discovery' },
    hover_stats: { tiktok_velocity: '+240%', spotify_save_rate: '+180%', follower_growth: '+6.2k' },
    sign_state: 'Sign'
  },
  {
    id: '8',
    name: 'Destroy Lonely',
    genre: 'Hip-Hop',
    momentum_score: 25.1,
    price: 950,
    change: 9.4,
    image: 'https://picsum.photos/seed/lonely/400/400',
    imagePosition: 'center 16%',
    isSigned: true,
    baseline_streams: '800K',
    projected_streams: '1.2M',
    owned_by: 850,
    sparkline_data: generateSparkline(20, 40, 85),
    culturalGravity: 8.2,
    acceleration: 6.1,
    longevity: 7.8,
    lead_time_window: 15,
    potential_multiplier: 1.6,
    ownership_percentage: 0,
    sign_velocity: 18,
    sign_velocity_period: 'this cycle',
    intelligence_signal: { type: 'Analyst', text: 'Cult following expansion' },
    hover_stats: { tiktok_velocity: '+210%', spotify_save_rate: '+150%', follower_growth: '+12k' },
    sign_state: 'Signed',
    drafted_at: '8 days ago',
    contribution_logic: 'Strong cultural gravity + Early discovery',
    milestones: [
      { label: 'Signed', active: true },
      { label: 'Signal Spike', active: true },
      { label: 'Breakout', active: true },
      { label: 'Current', active: true }
    ]
  },
  {
    id: '9',
    name: 'Sexyy Red',
    genre: 'Hip-Hop',
    momentum_score: 42.8,
    price: 1500,
    change: 22.1,
    image: 'https://picsum.photos/seed/sexyy/400/400',
    imagePosition: 'center 18%',
    isSigned: true,
    baseline_streams: '2.1M',
    projected_streams: '4.5M',
    owned_by: 2100,
    sparkline_data: generateSparkline(20, 60, 100),
    culturalGravity: 25.4,
    acceleration: 18.2,
    longevity: 6.5,
    lead_time_window: 5,
    potential_multiplier: 1.2,
    ownership_percentage: 0,
    sign_velocity: 85,
    sign_velocity_period: 'today',
    intelligence_signal: { type: 'Press', text: 'Mainstream breakout confirmed' },
    hover_stats: { tiktok_velocity: '+850%', spotify_save_rate: '+420%', follower_growth: '+65k' },
    sign_state: 'Signed',
    drafted_at: '21 days ago',
    contribution_logic: 'Massive acceleration + Cultural Gravity breakout',
    milestones: [
      { label: 'Signed', active: true },
      { label: 'Signal Spike', active: true },
      { label: 'Breakout', active: true },
      { label: 'Current', active: true }
    ]
  }
];

export const MOCK_SIGNALS: Signal[] = [
  { id: '1', type: 'surge', category: 'Analyst', artistName: 'Nettspend', message: 'TikTok velocity +320%', time: '2m ago', ownership: 0 },
  { id: '2', type: 'surge', category: 'A&R', artistName: 'Ken Carson', message: 'Shazam +185%', time: '15m ago', ownership: 0 },
  { id: 'sg1', type: 'surge', category: 'Analyst', artistName: 'Stove God Cooks', message: 'Shazam +310%', time: '18m ago', ownership: 0 },
  { id: '3', type: 'surge', category: 'Press', artistName: 'Bas', message: 'Spotify saves +210%', time: '45m ago', ownership: 0 },
  { id: '4', type: 'drop', category: 'Analyst', artistName: 'Flo Milli', message: 'Momentum -14.2', time: '1h ago', ownership: 0 }
];

export const MOCK_LEADERBOARD: LabelLeaderboardEntry[] = [
  { rank: 1, labelName: 'Midnight Syndicate', points: 14250, delta: 1240, movement: 'up', movementValue: 12, avatar: 'https://picsum.photos/seed/l1/100/100', discoveryScore: 94, tier: 'Diamond', trend: '+12%' },
  { rank: 2, labelName: 'Velvet Circuit', points: 13980, delta: 850, movement: 'neutral', movementValue: 0, avatar: 'https://picsum.photos/seed/l2/100/100', discoveryScore: 88, tier: 'Platinum', trend: '+8%' },
  { rank: 3, labelName: 'Chrome Season', points: 13420, delta: -210, movement: 'down', movementValue: 4, avatar: 'https://picsum.photos/seed/l3/100/100', discoveryScore: 82, tier: 'Platinum', trend: '-2%' },
  { rank: 4, labelName: 'First Print', points: 12890, delta: 450, movement: 'up', movementValue: 3, avatar: 'https://picsum.photos/seed/l4/100/100', discoveryScore: 76, tier: 'Gold', trend: '+5%' },
  { rank: 5, labelName: 'Cinder Records', points: 12450, delta: 120, movement: 'neutral', movementValue: 0, avatar: 'https://picsum.photos/seed/l5/100/100', discoveryScore: 72, tier: 'Gold', trend: '+1%' },
  { rank: 6, labelName: 'Neon Imprint', points: 11900, delta: 670, movement: 'up', movementValue: 8, avatar: 'https://picsum.photos/seed/l6/100/100', discoveryScore: 68, tier: 'Silver', trend: '+9%' },
  { rank: 7, labelName: 'Static Sound', points: 11200, delta: -400, movement: 'down', movementValue: 2, avatar: 'https://picsum.photos/seed/l7/100/100', discoveryScore: 64, tier: 'Silver', trend: '-4%' }
];

export const USER_STATS = {
  labelName: 'Midnight Syndicate',
  rank: 1,
  totalPoints: 14250,
  weeklyDelta: 1240,
  rosterCount: 5,
  availableBudget: 2400,
  discoveryScore: 94,
  avgLeadTime: 12
};

export interface StaffMember {
  id: string;
  role: 'A&R' | 'Data Analyst' | 'Press Correspondent' | 'Tour Intelligence';
  title: string;
  description: string;
  status: string;
  signalsCount: number;
  tier: 'Standard' | 'Advanced' | 'Legendary';
  isActive: boolean;
}

export interface ActivityEvent {
  id: string;
  artistId: string;
  artistName: string;
  artistImage: string;
  type: 'momentum' | 'playlist' | 'tour' | 'release' | 'media';
  message: string;
  timestamp: string;
  source: 'A&R' | 'Analyst' | 'Press' | 'Tour';
  value?: string;
  isPositive?: boolean;
}

export interface CalendarEvent {
  id: string;
  artistId: string;
  artistName: string;
  date: string;
  title: string;
  type: 'release' | 'tour' | 'festival' | 'media' | 'advanced';
  isAdvanced?: boolean;
  insight?: string;
}

export const MOCK_STAFF: StaffMember[] = [
  {
    id: 's1',
    role: 'A&R',
    title: 'A&R Intelligence',
    description: 'Tour demand & underground buzz monitoring',
    status: 'Scanning Underground Circuits',
    signalsCount: 5,
    tier: 'Standard',
    isActive: true
  },
  {
    id: 's2',
    role: 'Data Analyst',
    title: 'Data Analyst',
    description: 'Trajectory modeling & growth anomalies',
    status: 'Trajectory Models Active',
    signalsCount: 3,
    tier: 'Standard',
    isActive: true
  },
  {
    id: 's3',
    role: 'Press Correspondent',
    title: 'Press Correspondent',
    description: 'Media intelligence & cultural moments',
    status: 'Monitoring Global Press',
    signalsCount: 2,
    tier: 'Standard',
    isActive: true
  },
  {
    id: 's4',
    role: 'Tour Intelligence',
    title: 'Tour Intelligence',
    description: 'Venue bookings & festival leaks',
    status: 'Advanced Data Locked',
    signalsCount: 0,
    tier: 'Advanced',
    isActive: false
  }
];

export const MOCK_ACTIVITY: ActivityEvent[] = [
  {
    id: 'ae0',
    artistId: '6',
    artistName: 'Stove God Cooks',
    artistImage: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400',
    type: 'media',
    message: 'Shazam +310% after Netflix sync placement',
    timestamp: '18 hours ago',
    source: 'Analyst',
    value: '+310%',
    isPositive: true
  },
  {
    id: 'ae1',
    artistId: '4',
    artistName: 'Nettspend',
    artistImage: 'https://picsum.photos/seed/nettspend/200/200',
    type: 'momentum',
    message: 'TikTok velocity +320%',
    timestamp: '2 hours ago',
    source: 'Analyst',
    value: '+320%',
    isPositive: true
  },
  {
    id: 'ae2',
    artistId: '2',
    artistName: 'Ken Carson',
    artistImage: 'https://picsum.photos/seed/ken/200/200',
    type: 'playlist',
    message: 'Added to RapCaviar',
    timestamp: '4 hours ago',
    source: 'A&R'
  },
  {
    id: 'ae3',
    artistId: '5',
    artistName: 'Bas',
    artistImage: 'https://picsum.photos/seed/bas/200/200',
    type: 'momentum',
    message: 'Spotify saves +210%',
    timestamp: '6 hours ago',
    source: 'Analyst',
    value: '+210%',
    isPositive: true
  },
  {
    id: 'ae4',
    artistId: '8',
    artistName: 'Destroy Lonely',
    artistImage: 'https://picsum.photos/seed/lonely/200/200',
    type: 'tour',
    message: 'Announced tour dates',
    timestamp: '1 day ago',
    source: 'Tour'
  },
  {
    id: 'ae5',
    artistId: '9',
    artistName: 'Sexyy Red',
    artistImage: 'https://picsum.photos/seed/sexyy/200/200',
    type: 'release',
    message: 'New single announced',
    timestamp: '2 days ago',
    source: 'Press'
  }
];

export const MOCK_CALENDAR: CalendarEvent[] = [
  {
    id: 'ce1',
    artistId: '4',
    artistName: 'Nettspend',
    date: 'Nov 12',
    title: 'New single release',
    type: 'release'
  },
  {
    id: 'ce2',
    artistId: '2',
    artistName: 'Ken Carson',
    date: 'Nov 16',
    title: 'Chicago tour date',
    type: 'tour'
  },
  {
    id: 'ce3',
    artistId: '9',
    artistName: 'Sexyy Red',
    date: 'Nov 20',
    title: 'Festival appearance',
    type: 'festival'
  },
  {
    id: 'ce4',
    artistId: '5',
    artistName: 'Bas',
    date: 'Nov 22',
    title: 'Predicted viral window',
    type: 'advanced',
    isAdvanced: true,
    insight: 'High engagement probability based on historical patterns'
  }
];
