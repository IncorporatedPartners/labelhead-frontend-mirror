// Supabase Database Types
// Auto-generated types based on SCHEMA.sql

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          handle: string;
          display_name: string | null;
          avatar_url: string | null;
          cover_url: string | null;
          invited_by: string | null;
          invite_code_used: string | null;
          tier: 'free' | 'pro' | 'founding';
          referral_codes_remaining: number;
          handle_changed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          handle: string;
          display_name?: string | null;
          avatar_url?: string | null;
          cover_url?: string | null;
          invited_by?: string | null;
          invite_code_used?: string | null;
          tier?: 'free' | 'pro' | 'founding';
          referral_codes_remaining?: number;
          handle_changed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          handle?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          cover_url?: string | null;
          invited_by?: string | null;
          invite_code_used?: string | null;
          tier?: 'free' | 'pro' | 'founding';
          referral_codes_remaining?: number;
          handle_changed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      invites: {
        Row: {
          id: string;
          code: string;
          created_by: string | null;
          redeemed_by: string | null;
          redeemed_at: string | null;
          is_active: boolean;
          source: 'admin' | 'referral' | 'bonus';
          expires_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          created_by?: string | null;
          redeemed_by?: string | null;
          redeemed_at?: string | null;
          is_active?: boolean;
          source?: 'admin' | 'referral' | 'bonus';
          expires_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          created_by?: string | null;
          redeemed_by?: string | null;
          redeemed_at?: string | null;
          is_active?: boolean;
          source?: 'admin' | 'referral' | 'bonus';
          expires_at?: string | null;
          created_at?: string;
        };
      };
      artists: {
        Row: {
          id: string;
          spotify_id: string;
          name: string;
          image_lg: string | null;
          image_md: string | null;
          image_sm: string | null;
          image_url: string | null;
          image_synced_at: string | null;
          genres: string[];
          popularity: number | null;
          followers: number | null;
          is_in_draft_pool: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          spotify_id: string;
          name: string;
          image_lg?: string | null;
          image_md?: string | null;
          image_sm?: string | null;
          image_url?: string | null;
          image_synced_at?: string | null;
          genres?: string[];
          popularity?: number | null;
          followers?: number | null;
          is_in_draft_pool?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          spotify_id?: string;
          name?: string;
          image_lg?: string | null;
          image_md?: string | null;
          image_sm?: string | null;
          image_url?: string | null;
          image_synced_at?: string | null;
          genres?: string[];
          popularity?: number | null;
          followers?: number | null;
          is_in_draft_pool?: boolean;
          created_at?: string;
          updated_at?: string;
        };
      };
      rosters: {
        Row: {
          id: string;
          user_id: string;
          week_id: string;
          artist_slot_1: string | null;
          artist_slot_2: string | null;
          artist_slot_3: string | null;
          artist_slot_4: string | null;
          artist_slot_5: string | null;
          is_locked: boolean;
          locked_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          week_id: string;
          artist_slot_1?: string | null;
          artist_slot_2?: string | null;
          artist_slot_3?: string | null;
          artist_slot_4?: string | null;
          artist_slot_5?: string | null;
          is_locked?: boolean;
          locked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          week_id?: string;
          artist_slot_1?: string | null;
          artist_slot_2?: string | null;
          artist_slot_3?: string | null;
          artist_slot_4?: string | null;
          artist_slot_5?: string | null;
          is_locked?: boolean;
          locked_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      scores: {
        Row: {
          id: string;
          artist_id: string;
          week_id: string;
          popularity_start: number | null;
          popularity_end: number | null;
          acceleration: number | null;
          surprise: number | null;
          longevity: number | null;
          composite: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          artist_id: string;
          week_id: string;
          popularity_start?: number | null;
          popularity_end?: number | null;
          acceleration?: number | null;
          surprise?: number | null;
          longevity?: number | null;
          composite?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          artist_id?: string;
          week_id?: string;
          popularity_start?: number | null;
          popularity_end?: number | null;
          acceleration?: number | null;
          surprise?: number | null;
          longevity?: number | null;
          composite?: number | null;
          created_at?: string;
        };
      };
      leaderboard_cache: {
        Row: {
          id: string;
          user_id: string;
          week_id: string;
          total_points: number | null;
          rank: number | null;
          delta: number | null;
          discovery_score: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          week_id: string;
          total_points?: number | null;
          rank?: number | null;
          delta?: number | null;
          discovery_score?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          week_id?: string;
          total_points?: number | null;
          rank?: number | null;
          delta?: number | null;
          discovery_score?: number | null;
          created_at?: string;
        };
      };
      waitlist: {
        Row: {
          id: string;
          email: string;
          source: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          source?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          source?: string;
          created_at?: string;
        };
      };
      prize_claims: {
        Row: {
          id: string;
          user_id: string;
          competition_type: 'window' | 'cycle' | 'season';
          competition_id: string;
          competition_label: string | null;
          prize_amount: number;
          rank_at_close: number;
          score_at_close: number | null;
          status: 'pending_claim' | 'claimed' | 'processing' | 'paid' | 'failed';
          payment_method: 'venmo' | 'cashapp' | 'zelle' | 'check' | 'wire' | null;
          payment_handle: string | null;
          legal_name: string | null;
          mailing_address: string | null;
          tax_id_last4: string | null;
          claim_reference: string | null;
          admin_notes: string | null;
          paid_at: string | null;
          won_at: string;
          claimed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          competition_type: 'window' | 'cycle' | 'season';
          competition_id: string;
          competition_label?: string | null;
          prize_amount: number;
          rank_at_close?: number;
          score_at_close?: number | null;
          status?: 'pending_claim' | 'claimed' | 'processing' | 'paid' | 'failed';
          payment_method?: 'venmo' | 'cashapp' | 'zelle' | 'check' | 'wire' | null;
          payment_handle?: string | null;
          legal_name?: string | null;
          mailing_address?: string | null;
          tax_id_last4?: string | null;
          claim_reference?: string | null;
          admin_notes?: string | null;
          paid_at?: string | null;
          won_at?: string;
          claimed_at?: string | null;
        };
        Update: {
          status?: 'pending_claim' | 'claimed' | 'processing' | 'paid' | 'failed';
          payment_method?: 'venmo' | 'cashapp' | 'zelle' | 'check' | 'wire' | null;
          payment_handle?: string | null;
          legal_name?: string | null;
          mailing_address?: string | null;
          tax_id_last4?: string | null;
          claimed_at?: string | null;
          admin_notes?: string | null;
          paid_at?: string | null;
        };
      };
      user_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          staff_id: 'ar' | 'an' | 'pr' | 'mi' | 'tf' | 'ap';
          status: 'active' | 'cancelled' | 'expired';
          started_at: string;
          expires_at: string | null;
          stripe_subscription_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          staff_id: 'ar' | 'an' | 'pr' | 'mi' | 'tf' | 'ap';
          status?: 'active' | 'cancelled' | 'expired';
          started_at?: string;
          expires_at?: string | null;
          stripe_subscription_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          staff_id?: 'ar' | 'an' | 'pr' | 'mi' | 'tf' | 'ap';
          status?: 'active' | 'cancelled' | 'expired';
          started_at?: string;
          expires_at?: string | null;
          stripe_subscription_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
    Functions: {
      generate_invite_code: {
        Args: Record<string, never>;
        Returns: string;
      };
      create_user_referral_codes: {
        Args: { p_user_id: string; p_count?: number };
        Returns: string[];
      };
      can_change_handle: {
        Args: { p_user_id: string };
        Returns: boolean;
      };
      update_user_handle: {
        Args: { p_user_id: string; p_new_handle: string };
        Returns: boolean;
      };
      award_bonus_invite: {
        Args: { p_user_id: string; p_reason?: string };
        Returns: string | null;
      };
      get_week_id: {
        Args: { d?: string };
        Returns: string;
      };
      get_artist_ownership: {
        Args: { p_artist_id: string; p_week_id: string };
        Returns: number;
      };
    };
  };
}

// Convenience types
export type User = Database['public']['Tables']['users']['Row'];
export type UserInsert = Database['public']['Tables']['users']['Insert'];
export type Invite = Database['public']['Tables']['invites']['Row'];
export type Artist = Database['public']['Tables']['artists']['Row'];
export type Roster = Database['public']['Tables']['rosters']['Row'];
export type Score = Database['public']['Tables']['scores']['Row'];
export type LeaderboardEntry = Database['public']['Tables']['leaderboard_cache']['Row'];
export type UserSubscription = Database['public']['Tables']['user_subscriptions']['Row'];
export type StaffIdType = 'ar' | 'an' | 'pr' | 'mi' | 'tf' | 'ap';
