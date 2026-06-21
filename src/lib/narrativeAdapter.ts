// Adapter layer: maps canonical backend payloads → stable frontend types.
// Components consume frontend types only; this file absorbs backend contract drift.

import type {
  NarrativeContribution,
  NarrativeEvent,
  NarrativeEventStatus,
  ConfidenceBand,
  MediaSource,
  SourceState,
  ValidationStatus,
  RecommendationState,
  NarrativeEventAdmin,
  EventOverride,
  OverrideAction,
} from '../types/narrative';

// ─── Backend shape: GET /api/artists/:artistId/narrative (canonical) ───

interface BackendActiveEvent {
  id: string;
  label: string;
  type: string;
  status: string;
  contribution: number;
  summary: string | null;
  primarySource: string | null;
  supportingSourceCount: number;
  startedAt: string | null;
}

interface BackendSupportingArticle {
  id: string;
  source: string;
  title: string;
  url: string;
  publishedAt: string;
}

interface BackendOverrideState {
  isOverridden: boolean;
  latestEventId: string | null;
  latestAction: string | null;
  latestReason: string | null;
  latestCreatedAt: string | null;
}

interface BackendWeeklyHistoryPoint {
  weekNumber: number;
  contribution: number;
}

export interface BackendArtistNarrative {
  artistId: string;
  availability: string;          // 'ok' | 'unavailable'
  narrativeEnabled: boolean;
  scoringMode: string;           // 'live' | 'shadow'
  currentContribution: number;
  confidenceBand: string;
  status: string;
  summary: string;
  activeEvents: BackendActiveEvent[];
  supportingArticles: BackendSupportingArticle[];
  weeklyHistory: BackendWeeklyHistoryPoint[];
  thresholdStatus: string;       // 'met' | 'not_met' | 'capped'
  overrideState: BackendOverrideState;
}

function mapEventStatus(raw: string): NarrativeEventStatus {
  if (raw === 'active') return 'active';
  if (raw === 'decaying') return 'decaying';
  if (raw === 'confirmed' || raw === 'corroborated') return 'confirmed';
  return 'inactive';
}

function mapConfidence(raw: string | undefined | null): ConfidenceBand {
  if (raw === 'high') return 'high';
  if (raw === 'medium') return 'medium';
  return 'low';
}

/** Map canonical /api/artists/:id/narrative → frontend NarrativeContribution */
export function mapArtistNarrative(raw: BackendArtistNarrative): NarrativeContribution {
  const activeEvents: NarrativeEvent[] = (raw.activeEvents || []).map((e) => ({
    id: e.id,
    artist_id: raw.artistId,
    label: e.label || 'Narrative event',
    event_type: (e.type || 'cultural_moment') as NarrativeEvent['event_type'],
    summary: e.summary || '',
    status: mapEventStatus(e.status),
    confidence: mapConfidence(raw.confidenceBand),
    contribution: e.contribution || 0,
    primary_source: {
      id: `src-${e.id}`,
      source: e.primarySource || 'Unknown',
      title: e.label || '',
      url: '',
      published_at: e.startedAt || new Date().toISOString(),
    },
    supporting_sources: [],
    supporting_source_count: e.supportingSourceCount || 0,
    started_at: e.startedAt || new Date().toISOString(),
    last_reinforced_at: null,
  }));

  return {
    artist_id: raw.artistId,
    current_contribution: raw.currentContribution || 0,
    confidence_band: mapConfidence(raw.confidenceBand),
    status: mapEventStatus(raw.status),
    active_events: activeEvents,
    weekly_history: (raw.weeklyHistory || []).map((h) => ({
      window_id: `w-${h.weekNumber}`,
      window_number: h.weekNumber,
      contribution: h.contribution,
    })),
    // Passthrough fields for UI truth
    _summary: raw.summary,
    _thresholdStatus: raw.thresholdStatus,
    _scoringMode: raw.scoringMode,
    _availability: raw.availability,
    _supportingArticles: raw.supportingArticles || [],
    _overrideState: raw.overrideState,
  };
}

// ─── Backend shape: GET /api/admin/media-sources ───

interface BackendMediaSource {
  id: string;
  name: string;
  base_url: string | null;
  rss_url: string | null;
  source_class: string;
  authority_score: number;
  relevance_score: number;
  amplification_score: number;
  active: boolean;
  scoring_enabled: boolean;
  validation_status: string;
  last_validated_at: string | null;
  last_fetch_at: string | null;
  last_successful_fetch_at: string | null;
  consecutive_failures: number;
  temporarily_suspended_until: string | null;
  scoring_recommendation?: string;
  notes: string | null;
  created_at: string;
}

function mapSourceState(raw: BackendMediaSource): SourceState {
  if (!raw.active || raw.temporarily_suspended_until) return 'suspended';
  if (raw.scoring_enabled) return 'scoring-enabled';
  return 'intelligence-only';
}

function mapValidationStatus(raw: string | undefined | null): ValidationStatus {
  if (raw === 'valid') return 'valid';
  if (raw === 'invalid' || raw === 'degraded') return 'invalid';
  return 'unknown';
}

function mapRecommendation(raw: string | undefined | null): RecommendationState {
  if (raw === 'scoring_enabled') return 'promoted';
  if (raw === 'intelligence_only') return 'standard';
  if (raw === 'disabled') return 'blocked';
  return 'standard';
}

export function mapMediaSource(raw: BackendMediaSource): MediaSource {
  return {
    id: raw.id,
    name: raw.name,
    source_class: raw.source_class,
    state: mapSourceState(raw),
    validation_status: mapValidationStatus(raw.validation_status),
    last_successful_fetch: raw.last_successful_fetch_at || raw.last_fetch_at || null,
    consecutive_failures: raw.consecutive_failures || 0,
    last_validation_result: raw.notes || null,
    recommendation_state: mapRecommendation(raw.scoring_recommendation),
    feed_url: raw.rss_url || raw.base_url || '',
    created_at: raw.created_at,
  };
}

/** Map frontend state toggle → backend PATCH body for /api/admin/media-sources/:id/state */
export function stateToBackendPatch(newState: SourceState): Record<string, unknown> {
  switch (newState) {
    case 'suspended':
      return { active: false };
    case 'active':
      return { active: true, scoring_enabled: false };
    case 'scoring-enabled':
      return { active: true, scoring_enabled: true };
    case 'intelligence-only':
      return { active: true, scoring_enabled: false };
  }
}

// ─── Backend shape: GET /api/admin/narrative-events ───

interface BackendAdminEvent {
  id: string;
  artistId?: string;
  artist_id?: string;
  artistName?: string;
  artist_name?: string;
  eventType?: string;
  event_type?: string;
  label?: string;
  event_label?: string;
  summary?: string;
  event_summary?: string;
  status: string;
  currentContribution?: number;
  current_contribution_score?: number;
  startedAt?: string;
  started_at?: string;
  overrideState?: BackendOverrideState;
  override_state?: BackendOverrideState;
}

export function mapAdminEvent(raw: BackendAdminEvent): NarrativeEventAdmin {
  const ovState = raw.overrideState || raw.override_state;
  const overrides: EventOverride[] = [];
  let operatorOverride: NarrativeEvent['operator_override'] | undefined;

  if (ovState?.isOverridden && ovState.latestAction) {
    operatorOverride = {
      action: ovState.latestAction as OverrideAction,
      reason: ovState.latestReason || '',
      by: 'operator',
      at: ovState.latestCreatedAt || '',
    };
    overrides.push({
      id: ovState.latestEventId || raw.id,
      event_id: raw.id,
      action: ovState.latestAction as OverrideAction,
      reason: ovState.latestReason || '',
      operator: 'operator',
      created_at: ovState.latestCreatedAt || '',
    });
  }

  const contribution = raw.currentContribution ?? raw.current_contribution_score ?? 0;

  return {
    id: raw.id,
    artist_id: raw.artistId || raw.artist_id || '',
    artist_name: raw.artistName || raw.artist_name || 'Unknown',
    label: raw.label || raw.event_label || 'Narrative event',
    event_type: (raw.eventType || raw.event_type || 'cultural_moment') as NarrativeEvent['event_type'],
    summary: raw.summary || raw.event_summary || '',
    status: mapEventStatus(raw.status),
    confidence: 'medium',
    contribution: Number(contribution),
    primary_source: { id: '', source: '', title: '', url: '', published_at: '' },
    supporting_sources: [],
    supporting_source_count: 0,
    started_at: raw.startedAt || raw.started_at || '',
    last_reinforced_at: null,
    operator_override: operatorOverride,
    overrides,
  };
}
