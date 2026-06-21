import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Clock,
  RefreshCw,
  Pause,
  Play,
  Shield,
  Eye,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/Header';
import { useMediaSources } from '../../hooks/useNarrative';
import { fetchApi } from '../../lib/api';
import { stateToBackendPatch } from '../../lib/narrativeAdapter';
import type {
  MediaSource,
  SourceState,
  ValidationStatus,
  RecommendationState,
} from '../../types/narrative';

// ── Design constants matching LabelHead system ──
const C = {
  elev: '#1A1A1A',
  border: '#222222',
  cyan: '#00E5FF',
  green: '#00C48C',
  amber: '#FFA800',
  red: '#FF4D4D',
  ts: '#888888',
};

const STATE_CONFIG: Record<SourceState, { label: string; color: string; bg: string }> = {
  active: { label: 'Active', color: C.green, bg: 'rgba(0,196,140,0.08)' },
  'scoring-enabled': { label: 'Scoring', color: C.cyan, bg: 'rgba(0,229,255,0.08)' },
  'intelligence-only': { label: 'Intel Only', color: C.amber, bg: 'rgba(255,168,0,0.08)' },
  suspended: { label: 'Suspended', color: C.red, bg: 'rgba(255,77,77,0.08)' },
};

const VALIDATION_ICON: Record<ValidationStatus, React.ReactNode> = {
  valid: <CheckCircle className="h-3.5 w-3.5 text-[#00C48C]" />,
  invalid: <XCircle className="h-3.5 w-3.5 text-[#FF4D4D]" />,
  pending: <Clock className="h-3.5 w-3.5 text-[#FFA800]" />,
  unknown: <AlertTriangle className="h-3.5 w-3.5 text-[#888888]" />,
};

const REC_CONFIG: Record<RecommendationState, { label: string; color: string }> = {
  promoted: { label: 'Promoted', color: C.green },
  standard: { label: 'Standard', color: C.ts },
  probation: { label: 'Probation', color: C.amber },
  blocked: { label: 'Blocked', color: C.red },
};

function timeAgo(iso: string | null): string {
  if (!iso) return 'Never';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// ── Source row ──
const SourceRow: React.FC<{
  source: MediaSource;
  onValidate: (id: string) => void;
  onToggleState: (id: string, newState: SourceState) => void;
  actionError: string | null;
}> = ({ source, onValidate, onToggleState, actionError }) => {
  const stateConf = STATE_CONFIG[source.state];
  const recConf = REC_CONFIG[source.recommendation_state];
  const isFailing = source.consecutive_failures > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-lg p-4 mb-2"
      style={{ background: C.elev, border: `1px solid ${C.border}` }}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[14px] font-[700] text-text-primary">{source.name}</span>
            <span
              className="rounded px-1.5 py-0.5 text-[8px] font-[700] uppercase tracking-[0.06em]"
              style={{ background: stateConf.bg, color: stateConf.color, border: `1px solid ${stateConf.color}22` }}
            >
              {stateConf.label}
            </span>
            <span
              className="text-[9px] font-[600] uppercase tracking-[0.06em]"
              style={{ color: recConf.color }}
            >
              {recConf.label}
            </span>
          </div>

          <div className="flex items-center gap-3 text-[10px] text-text-metadata">
            <span className="uppercase tracking-[0.08em] font-[600]">{source.source_class}</span>
            <span className="flex items-center gap-1">
              {VALIDATION_ICON[source.validation_status]}
              {source.validation_status}
            </span>
            <span>Last fetch: {timeAgo(source.last_successful_fetch)}</span>
            {isFailing && (
              <span className="flex items-center gap-1 text-[#FF4D4D]">
                <AlertTriangle className="h-3 w-3" />
                {source.consecutive_failures} failures
              </span>
            )}
          </div>

          {source.last_validation_result && (
            <div className="mt-1.5 text-[10px] text-text-dim truncate">
              {source.last_validation_result}
            </div>
          )}

          {actionError && (
            <div className="mt-1.5 text-[10px] text-[#FF4D4D]">
              Action failed: {actionError}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => onValidate(source.id)}
            className="flex h-7 items-center gap-1 rounded-md px-2 text-[9px] font-[700] uppercase tracking-[0.08em] transition-colors border border-border-default bg-bg-elevated text-text-metadata hover:border-brand-ui/30 hover:text-brand-ui"
            title="Validate feed"
          >
            <RefreshCw className="h-3 w-3" />
            Validate
          </button>

          {source.state === 'suspended' ? (
            <button
              onClick={() => onToggleState(source.id, 'active')}
              className="flex h-7 items-center gap-1 rounded-md px-2 text-[9px] font-[700] uppercase tracking-[0.08em] transition-colors border border-[#00C48C]/20 bg-[#00C48C]/8 text-[#00C48C] hover:bg-[#00C48C]/15"
            >
              <Play className="h-3 w-3" />
              Activate
            </button>
          ) : (
            <button
              onClick={() => onToggleState(source.id, 'suspended')}
              className="flex h-7 items-center gap-1 rounded-md px-2 text-[9px] font-[700] uppercase tracking-[0.08em] transition-colors border border-[#FF4D4D]/20 bg-[#FF4D4D]/8 text-[#FF4D4D] hover:bg-[#FF4D4D]/15"
            >
              <Pause className="h-3 w-3" />
              Suspend
            </button>
          )}

          {source.state !== 'scoring-enabled' && source.state !== 'suspended' && (
            <button
              onClick={() => onToggleState(source.id, 'scoring-enabled')}
              className="flex h-7 items-center gap-1 rounded-md px-2 text-[9px] font-[700] uppercase tracking-[0.08em] transition-colors border border-[#00E5FF]/20 bg-[#00E5FF]/8 text-[#00E5FF] hover:bg-[#00E5FF]/15"
            >
              <Shield className="h-3 w-3" />
              Score
            </button>
          )}

          {source.state !== 'intelligence-only' && source.state !== 'suspended' && (
            <button
              onClick={() => onToggleState(source.id, 'intelligence-only')}
              className="flex h-7 items-center gap-1 rounded-md px-2 text-[9px] font-[700] uppercase tracking-[0.08em] transition-colors border border-[#FFA800]/20 bg-[#FFA800]/8 text-[#FFA800] hover:bg-[#FFA800]/15"
            >
              <Eye className="h-3 w-3" />
              Intel
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};

// ── Page ──

export const MediaSourcesPage: React.FC = () => {
  const { data: sources, fetchState, isLoading, mutate } = useMediaSources();
  const [filterState, setFilterState] = useState<SourceState | 'all'>('all');
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    if (filterState === 'all') return sources;
    return sources.filter((s) => s.state === filterState);
  }, [sources, filterState]);

  const counts = useMemo(() => ({
    total: sources.length,
    active: sources.filter(s => s.state === 'active').length,
    scoring: sources.filter(s => s.state === 'scoring-enabled').length,
    intel: sources.filter(s => s.state === 'intelligence-only').length,
    suspended: sources.filter(s => s.state === 'suspended').length,
    failing: sources.filter(s => s.consecutive_failures > 0).length,
  }), [sources]);

  const handleValidate = async (sourceId: string) => {
    setActionErrors(prev => { const n = { ...prev }; delete n[sourceId]; return n; });
    try {
      // Canonical: POST /api/admin/media-sources/:id/validate
      await fetchApi(`/api/admin/media-sources/${sourceId}/validate`, {
        method: 'POST',
      });
      mutate();
    } catch (e) {
      setActionErrors(prev => ({ ...prev, [sourceId]: (e as Error).message || 'Validation failed' }));
    }
  };

  const handleToggleState = async (sourceId: string, newState: SourceState) => {
    setActionErrors(prev => { const n = { ...prev }; delete n[sourceId]; return n; });
    try {
      // Canonical: PATCH /api/admin/media-sources/:id/state
      const patch = stateToBackendPatch(newState);
      await fetchApi(`/api/admin/media-sources/${sourceId}/state`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      mutate();
    } catch (e) {
      setActionErrors(prev => ({ ...prev, [sourceId]: (e as Error).message || 'Update failed' }));
    }
  };

  const filterButtons: { key: SourceState | 'all'; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: counts.total },
    { key: 'active', label: 'Active', count: counts.active },
    { key: 'scoring-enabled', label: 'Scoring', count: counts.scoring },
    { key: 'intelligence-only', label: 'Intel', count: counts.intel },
    { key: 'suspended', label: 'Suspended', count: counts.suspended },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-bg-base text-text-secondary">
      <Header />

      <main className="flex-1 px-4 pb-24 md:px-6 md:pb-12 lg:px-8">
        <div className="mx-auto max-w-[1000px]">
          <div className="py-6 flex items-center gap-4">
            <Link
              to="/home"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-default bg-bg-elevated text-text-metadata hover:text-text-primary transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-[22px] font-[800] text-text-primary tracking-tight">
                Media Source Governance
              </h1>
              <p className="text-[12px] text-text-metadata mt-0.5">
                Manage narrative signal sources, validation, and scoring eligibility
              </p>
            </div>
          </div>

          {/* Auth error */}
          {fetchState === 'unauthorized' && (
            <div
              className="rounded-lg px-4 py-6 mb-6 text-center"
              style={{ background: '#1A1A1A', border: '1px solid rgba(255,77,77,0.2)' }}
            >
              <div className="text-[14px] font-[700] text-[#FF4D4D] mb-1">Admin data unavailable</div>
              <div className="text-[12px] text-text-metadata">
                This endpoint requires founding-tier access or an admin key.
              </div>
            </div>
          )}

          {/* API error */}
          {fetchState === 'error' && (
            <div
              className="rounded-lg px-4 py-6 mb-6 text-center"
              style={{ background: '#1A1A1A', border: '1px solid rgba(255,77,77,0.2)' }}
            >
              <div className="text-[14px] font-[700] text-[#FF4D4D] mb-1">Failed to load sources</div>
              <div className="text-[12px] text-text-metadata">
                Check server logs or try refreshing.
              </div>
            </div>
          )}

          {/* Health Summary */}
          {fetchState === 'ok' && sources.length > 0 && (
            <div
              className="grid grid-cols-3 md:grid-cols-6 gap-2 mb-6 rounded-xl p-4"
              style={{ background: '#1A1A1A', border: '1px solid #222222' }}
            >
              {[
                { label: 'Total', value: counts.total, color: C.ts },
                { label: 'Active', value: counts.active, color: C.green },
                { label: 'Scoring', value: counts.scoring, color: C.cyan },
                { label: 'Intel Only', value: counts.intel, color: C.amber },
                { label: 'Suspended', value: counts.suspended, color: C.red },
                { label: 'Failing', value: counts.failing, color: counts.failing > 0 ? C.red : C.ts },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <div className="text-[20px] font-[800] tabular-nums" style={{ color: stat.color }}>
                    {stat.value}
                  </div>
                  <div className="text-[9px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Filter bar */}
          {fetchState === 'ok' && (
            <div className="flex items-center gap-1.5 mb-4 overflow-x-auto scrollbar-hide">
              {filterButtons.map((btn) => (
                <button
                  key={btn.key}
                  onClick={() => setFilterState(btn.key)}
                  className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-[10px] font-[700] uppercase tracking-[0.08em] transition-colors whitespace-nowrap"
                  style={{
                    background: filterState === btn.key ? 'rgba(0,229,255,0.08)' : 'transparent',
                    border: `1px solid ${filterState === btn.key ? 'rgba(0,229,255,0.22)' : '#222222'}`,
                    color: filterState === btn.key ? C.cyan : C.ts,
                  }}
                >
                  {btn.label}
                  <span className="tabular-nums">{btn.count}</span>
                </button>
              ))}
            </div>
          )}

          {/* Sources list */}
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="rounded-lg p-4 animate-pulse"
                  style={{ background: '#1A1A1A', border: '1px solid #222222' }}
                >
                  <div className="h-4 w-48 rounded bg-white/5 mb-2" />
                  <div className="h-3 w-32 rounded bg-white/5" />
                </div>
              ))}
            </div>
          ) : fetchState === 'ok' && filtered.length === 0 ? (
            <div
              className="rounded-lg px-4 py-8 text-center"
              style={{ background: '#1A1A1A', border: '1px solid #222222' }}
            >
              <div className="text-[13px] text-text-metadata">
                {sources.length === 0 ? 'No media sources configured' : 'No sources match filter'}
              </div>
            </div>
          ) : fetchState === 'ok' ? (
            filtered.map((source) => (
              <SourceRow
                key={source.id}
                source={source}
                onValidate={handleValidate}
                onToggleState={handleToggleState}
                actionError={actionErrors[source.id] || null}
              />
            ))
          ) : null}
        </div>
      </main>
    </div>
  );
};
