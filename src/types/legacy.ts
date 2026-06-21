export type RarityTier = 'LEGENDARY' | 'ICONIC' | 'CLASSIC' | 'UNCOMMON' | 'COMMON';
export type LeagueFormat = 'HYBRID' | 'FULL_LEGACY';
export type LeagueStatus = 'OPEN' | 'ACTIVE' | 'COMPLETED';

export interface LegacyScore {
  cycle_number: number;
  normalized_score: number;
}

export interface LegacyArtist {
  id: string;
  artist_name: string;
  era_year: number;
  display_label: string;
  rarity_tier: RarityTier;
  current_score?: number | null;
  score_history?: LegacyScore[];
  // Additional fields returned by the API
  is_active?: boolean;
  spotify_artist_id?: string | null;
  catalog_window_start?: string | null;
  catalog_window_end?: string | null;
  created_at?: string;
}

export interface LegacyLeague {
  id: string;
  name: string;
  description?: string;
  format: LeagueFormat;
  status: LeagueStatus;
  max_competitors: number;
  member_count: number;
  current_cycle?: number;
  is_public: boolean;
  creator_label_name?: string;
  created_at: string;
  user_is_member?: boolean;
}

export interface LegacyRosterSlot {
  slot_number: number;
  type: 'legacy' | 'current';
  artist_id: string | null;
  artist_name?: string;
  era_year?: number;
  display_label?: string;
}

export interface LegacyStandingsEntry {
  rank: number;
  label_name: string;
  cycle_score: number;
  total_score: number;
}

export interface LegacyLeagueDetail extends LegacyLeague {
  roster: LegacyRosterSlot[] | null;
  standings: LegacyStandingsEntry[];
}

export const RARITY_DISPLAY: Record<RarityTier, string> = {
  LEGENDARY: 'Legendary',
  ICONIC: 'Iconic',
  CLASSIC: 'Classic',
  UNCOMMON: 'Uncommon',
  COMMON: 'Common',
};

export const FORMAT_DISPLAY: Record<LeagueFormat, string> = {
  HYBRID: 'Hybrid',
  FULL_LEGACY: 'Full Legacy',
};

export const RARITY_ORDER: Record<RarityTier, number> = {
  LEGENDARY: 0,
  ICONIC: 1,
  CLASSIC: 2,
  UNCOMMON: 3,
  COMMON: 4,
};

export const RARITY_COLORS: Record<RarityTier, string> = {
  LEGENDARY: '#F59E0B',
  ICONIC: '#A855F7',
  CLASSIC: '#3B82F6',
  UNCOMMON: '#10B981',
  COMMON: '#71717A',
};
