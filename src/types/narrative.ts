// Narrative/Media Scoring — shared type definitions
// These match the expected API contract for the narrative scoring layer

export type NarrativeEventStatus = 'active' | 'decaying' | 'confirmed' | 'inactive';
export type ConfidenceBand = 'low' | 'medium' | 'high';
export type EventType = 'interview' | 'major_interview' | 'feature' | 'review' | 'controversy' | 'collaboration' | 'award' | 'viral' | 'viral_moment' | 'release_adjacent' | 'release_event' | 'cultural_moment' | 'tour_announcement' | 'beef' | 'legal';

export interface NarrativeSupportingSource {
  id: string;
  source: string;       // e.g. "GQ", "Pitchfork", "Complex"
  title: string;
  url: string;
  published_at: string; // ISO UTC
}

export interface NarrativeEvent {
  id: string;
  artist_id: string;
  label: string;         // e.g. "GQ interview drives narrative shift"
  event_type: EventType;
  summary: string;       // 1-2 sentence event summary
  status: NarrativeEventStatus;
  confidence: ConfidenceBand;
  contribution: number;  // points contributed to this cycle's score
  primary_source: NarrativeSupportingSource;
  supporting_sources: NarrativeSupportingSource[];
  supporting_source_count: number; // from backend supportingSourceCount
  started_at: string;    // ISO UTC
  last_reinforced_at: string | null;
  operator_override?: {
    action: 'marked_significant' | 'extended' | 'suppressed' | 'reclustered';
    reason: string;
    by: string;
    at: string;
  };
}

export interface NarrativeContribution {
  artist_id: string;
  current_contribution: number;   // total narrative points this cycle
  confidence_band: ConfidenceBand;
  status: NarrativeEventStatus;   // aggregate status (highest priority active event)
  active_events: NarrativeEvent[];
  weekly_history: NarrativeWeekPoint[];
  // Passthrough from backend for truthful display
  _summary?: string;
  _thresholdStatus?: string;      // 'met' | 'not_met' | 'capped'
  _scoringMode?: string;          // 'live' | 'shadow'
  _availability?: string;         // 'ok' | 'unavailable'
  _supportingArticles?: Array<{ id: string; source: string; title: string; url: string; publishedAt: string }>;
  _overrideState?: { isOverridden: boolean; latestAction: string | null; latestReason: string | null };
}

export interface NarrativeWeekPoint {
  window_id: string;
  window_number: number;
  contribution: number;
}

// Admin: media source governance

export type SourceState = 'active' | 'scoring-enabled' | 'intelligence-only' | 'suspended';
export type ValidationStatus = 'valid' | 'invalid' | 'pending' | 'unknown';
export type RecommendationState = 'promoted' | 'standard' | 'probation' | 'blocked';

export interface MediaSource {
  id: string;
  name: string;
  source_class: string;  // e.g. "tier-1", "tier-2", "blog"
  state: SourceState;
  validation_status: ValidationStatus;
  last_successful_fetch: string | null;
  consecutive_failures: number;
  last_validation_result: string | null;
  recommendation_state: RecommendationState;
  feed_url: string;
  created_at: string;
}

// Admin: event override

export type OverrideAction = 'marked_significant' | 'extended' | 'suppressed' | 'reclustered';

export interface EventOverride {
  id: string;
  event_id: string;
  action: OverrideAction;
  reason: string;
  operator: string;
  created_at: string;
}

export interface NarrativeEventAdmin extends NarrativeEvent {
  artist_name: string;
  overrides: EventOverride[];
}
