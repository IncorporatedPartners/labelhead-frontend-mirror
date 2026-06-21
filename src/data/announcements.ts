// Announcement types for hero carousel
export type AnnouncementType =
  | 'founding_season'
  | 'prize_pool'
  | 'sponsor'
  | 'feature'
  | 'leaderboard'
  | 'milestone';

export interface Announcement {
  id: string;
  type: AnnouncementType;
  title: string;
  subtitle?: string;
  description?: string;
  // Dynamic values for template interpolation
  values?: Record<string, string | number>;
  // Visual customization
  accentColor?: string; // Hex color for accents
  backgroundImage?: string; // Optional background image URL
  backgroundGradient?: string; // CSS gradient for background
  icon?: 'trophy' | 'crown' | 'sparkles' | 'rocket' | 'star' | 'gift';
  // CTA
  ctaText?: string;
  ctaLink?: string;
  // Timing
  startsAt?: string; // ISO date
  endsAt?: string; // ISO date
  priority?: number; // Higher = shown first
  active: boolean;
}

// Announcement color palette matching LabelHead design system
export const ANNOUNCEMENT_COLORS = {
  founding_season: {
    accent: '#00E5FF',
    glow: 'rgba(0,229,255,0.15)',
    border: 'rgba(0,229,255,0.25)',
  },
  prize_pool: {
    accent: '#FAC775',
    glow: 'rgba(250,199,117,0.15)',
    border: 'rgba(250,199,117,0.25)',
  },
  sponsor: {
    accent: '#A78BFA',
    glow: 'rgba(167,139,250,0.15)',
    border: 'rgba(167,139,250,0.25)',
  },
  feature: {
    accent: '#34D399',
    glow: 'rgba(52,211,153,0.15)',
    border: 'rgba(52,211,153,0.25)',
  },
  leaderboard: {
    accent: '#F472B6',
    glow: 'rgba(244,114,182,0.15)',
    border: 'rgba(244,114,182,0.25)',
  },
  milestone: {
    accent: '#FB923C',
    glow: 'rgba(251,146,60,0.15)',
    border: 'rgba(251,146,60,0.25)',
  },
};

// Icon SVG paths for announcements
export const ANNOUNCEMENT_ICONS = {
  trophy: 'M6.5 3.5H4L2 9l3.5 1.5L7 12.5l1.5-2L12 9l-2-5.5h-2.5l-1 2z',
  crown: 'M2 17h20l-2-8-4 3-4-6-4 6-4-3-2 8z',
  sparkles: 'M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z',
  rocket: 'M12 2L8 8l-3 2 1 5 3-1 3 6 3-6 3 1 1-5-3-2-4-6z',
  star: 'M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z',
  gift: 'M20 7h-3.5c.3-.6.5-1.3.5-2 0-2.2-1.8-4-4-4-1.7 0-3.2 1.1-3.8 2.6L9 4C8.4 2.8 7 2 5.5 2 3.6 2 2 3.6 2 5.5c0 .7.2 1.4.5 2H0v4h2v9h16v-9h2V7h-2zm-6.5 0h-3V5.5c0-.8.7-1.5 1.5-1.5s1.5.7 1.5 1.5V7z',
};

// Helper to get current active announcements
export const getActiveAnnouncements = (announcements: Announcement[]): Announcement[] => {
  const now = new Date();
  return announcements
    .filter(a => {
      if (!a.active) return false;
      if (a.startsAt && new Date(a.startsAt) > now) return false;
      if (a.endsAt && new Date(a.endsAt) < now) return false;
      return true;
    })
    .sort((a, b) => (b.priority || 0) - (a.priority || 0));
};

// Sample announcements for Founding Season
export const FOUNDING_SEASON_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'founding-season-2026',
    type: 'founding_season',
    title: 'Founding Season',
    subtitle: 'Begins March 2026',
    description: 'The inaugural season of LabelHead. Build your roster, discover breakout artists, and compete for glory.',
    values: {
      season: 'Founding',
      startDate: 'March 2026',
    },
    icon: 'crown',
    accentColor: '#00E5FF',
    backgroundGradient: 'linear-gradient(135deg, #0D1117 0%, #161B22 50%, #0D1117 100%)',
    ctaText: 'Learn More',
    ctaLink: '/about',
    priority: 100,
    active: true,
  },
  {
    id: 'prize-pool-founding',
    type: 'prize_pool',
    title: 'Prize Pool',
    subtitle: '$10,000',
    description: 'Top performers share the founding season prize pool. Points convert to real rewards.',
    values: {
      amount: 10000,
      currency: 'USD',
    },
    icon: 'trophy',
    accentColor: '#FAC775',
    backgroundGradient: 'linear-gradient(135deg, #1A1207 0%, #2D1F0D 50%, #1A1207 100%)',
    ctaText: 'View Rules',
    ctaLink: '/rules',
    priority: 90,
    active: false, // Disabled until prize pool is confirmed
  },
  {
    id: 'title-sponsor',
    type: 'sponsor',
    title: 'Presented By',
    subtitle: 'Sponsor Name',
    description: 'LabelHead Founding Season is proudly supported by our title sponsor.',
    icon: 'star',
    accentColor: '#A78BFA',
    backgroundGradient: 'linear-gradient(135deg, #1A0F2E 0%, #2D1B4E 50%, #1A0F2E 100%)',
    priority: 80,
    active: false, // Enable when sponsor is confirmed
  },
  {
    id: 'cycle-signing-open',
    type: 'feature',
    title: 'Cycle Signing Window',
    subtitle: '5D 11H Remaining',
    description: 'Signing window is open. Add artists to your roster before the lock.',
    icon: 'rocket',
    accentColor: '#34D399',
    backgroundGradient: 'linear-gradient(135deg, #0A1F1A 0%, #0D2E26 50%, #0A1F1A 100%)',
    ctaText: 'Sign Now',
    ctaLink: '/artists',
    priority: 70,
    active: true,
  },
];

// Export a function to fetch announcements (can be replaced with API call)
export const fetchAnnouncements = async (): Promise<Announcement[]> => {
  // In production, this would fetch from an API
  // For now, return the static announcements
  return getActiveAnnouncements(FOUNDING_SEASON_ANNOUNCEMENTS);
};
