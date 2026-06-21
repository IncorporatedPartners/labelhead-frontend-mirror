import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ChevronDown,
  ExternalLink,
  Clock,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Shuffle,
  Flag,
  Timer,
  MessageSquare,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Header } from '../../components/Header';
import { useNarrativeEventsAdmin } from '../../hooks/useNarrative';
import { fetchApi } from '../../lib/api';
import type {
  NarrativeEventAdmin,
  NarrativeEventStatus,
  OverrideAction,
  EventOverride,
} from '../../types/narrative';

// ── Design constants ──
const C = {
  elev: '#1A1A1A',
  border: '#222222',
  cyan: '#00E5FF',
  green: '#00C48C',
  amber: '#FFA800',
  red: '#FF4D4D',
  purple: '#A78BFA',
  ts: '#888888',
};

const STATUS_CHIP: Record<NarrativeEventStatus, { label: string; color: string; bg: string; border: string }> = {
  active: { label: 'Active', color: C.cyan, bg: 'rgba(0,229,255,0.08)', border: 'rgba(0,229,255,0.22)' },
  decaying: { label: 'Decaying', color: C.ts, bg: 'rgba(255,255,255,0.04)', border: 'rgba(255,255,255,0.08)' },
  confirmed: { label: 'Confirmed', color: C.green, bg: 'rgba(0,196,140,0.08)', border: 'rgba(0,196,140,0.22)' },
  inactive: { label: 'Inactive', color: '#444444', bg: 'rgba(255,255,255,0.02)', border: 'rgba(255,255,255,0.05)' },
};

const OVERRIDE_CONFIG: Record<OverrideAction, { label: string; icon: React.ReactNode; color: string }> = {
  marked_significant: { label: 'Mark Significant', icon: <Flag className="h-3 w-3" />, color: C.cyan },
  extended: { label: 'Extend Window', icon: <Timer className="h-3 w-3" />, color: C.amber },
  suppressed: { label: 'Suppress', icon: <XCircle className="h-3 w-3" />, color: C.red },
  reclustered: { label: 'Recluster', icon: <Shuffle className="h-3 w-3" />, color: C.purple },
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// ── Override form ──
const OverrideForm: React.FC<{
  eventId: string;
  onSubmit: (eventId: string, action: OverrideAction, reason: string) => void;
  onCancel: () => void;
}> = ({ eventId, onSubmit, onCancel }) => {
  const [action, setAction] = useState<OverrideAction>('marked_significant');
  const [reason, setReason] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    onSubmit(eventId, action, reason.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="mt-3 pt-3 border-t border-border-subtle">
      <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-amber-500 mb-2">
        Operator Override
      </div>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {(Object.keys(OVERRIDE_CONFIG) as OverrideAction[]).map((key) => {
          const conf = OVERRIDE_CONFIG[key];
          const isSelected = action === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setAction(key)}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[9px] font-[700] uppercase tracking-[0.06em] transition-colors"
              style={{
                background: isSelected ? `${conf.color}15` : 'transparent',
                border: `1px solid ${isSelected ? `${conf.color}40` : C.border}`,
                color: isSelected ? conf.color : C.ts,
              }}
            >
              {conf.icon}
              {conf.label}
            </button>
          );
        })}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Required: reason for override"
          className="flex-1 rounded-md px-3 py-2 text-[12px] bg-bg-input border border-border-default text-text-primary placeholder-text-dim focus:border-brand-ui/40 focus:outline-none"
        />
        <button
          type="submit"
          disabled={!reason.trim()}
          className="rounded-md px-3 py-2 text-[10px] font-[700] uppercase tracking-[0.08em] bg-amber-500/90 text-black hover:bg-amber-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Apply
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md px-3 py-2 text-[10px] font-[700] uppercase tracking-[0.08em] border border-border-default text-text-metadata hover:text-text-primary transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

// ── Override history ──
const OverrideHistory: React.FC<{ overrides: EventOverride[] }> = ({ overrides }) => {
  if (overrides.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-border-subtle">
      <div className="text-[9px] font-[700] uppercase tracking-[0.08em] text-text-metadata mb-2">
        Override History
      </div>
      {overrides.map((o) => {
        const conf = OVERRIDE_CONFIG[o.action];
        return (
          <div key={o.id} className="flex items-start gap-2 mb-1.5 text-[10px]">
            <span style={{ color: conf.color }}>{conf.icon}</span>
            <div className="flex-1">
              <span className="font-[600] text-text-primary">{conf.label}</span>
              <span className="text-text-metadata ml-1.5">{o.reason}</span>
              <span className="text-text-dim ml-1.5">by {o.operator} · {timeAgo(o.created_at)}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ── Event card ──
const AdminEventCard: React.FC<{
  event: NarrativeEventAdmin;
  onOverride: (eventId: string, action: OverrideAction, reason: string) => void;
}> = ({ event, onOverride }) => {
  const [expanded, setExpanded] = useState(false);
  const [showOverrideForm, setShowOverrideForm] = useState(false);
  const statusConf = STATUS_CHIP[event.status];
  const hasOverride = !!event.operator_override;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-lg p-4 mb-2"
      style={{
        background: C.elev,
        border: `1px solid ${hasOverride ? 'rgba(255,168,0,0.22)' : C.border}`,
      }}
    >
      {/* Header row */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-start justify-between gap-3 text-left"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="text-[13px] font-[700] text-text-primary">{event.artist_name}</span>
            <span
              className="rounded px-1.5 py-0.5 text-[8px] font-[700] uppercase tracking-[0.06em]"
              style={{ background: statusConf.bg, border: `1px solid ${statusConf.border}`, color: statusConf.color }}
            >
              {statusConf.label}
            </span>
            {hasOverride && (
              <span className="rounded px-1.5 py-0.5 text-[8px] font-[700] uppercase tracking-[0.06em] bg-amber-500/10 border border-amber-500/22 text-amber-500">
                Override
              </span>
            )}
          </div>
          <div className="text-[12px] text-text-secondary">{event.label}</div>
          <div className="flex items-center gap-3 mt-1 text-[10px] text-text-metadata">
            <span>{event.event_type}</span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {timeAgo(event.started_at)}
            </span>
            <span>{event.supporting_sources.length + 1} sources</span>
            <span className="capitalize">{event.confidence} confidence</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className="text-[16px] font-[800] tabular-nums"
            style={{ color: event.status === 'active' ? C.cyan : event.status === 'confirmed' ? C.green : C.ts }}
          >
            +{event.contribution.toFixed(1)}
          </span>
          <ChevronDown
            className="h-4 w-4 text-text-metadata transition-transform"
            style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
          />
        </div>
      </button>

      {/* Expanded section */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="pt-3 mt-3 border-t border-border-subtle">
              {/* Summary */}
              <p className="text-[12px] text-text-secondary leading-relaxed mb-3">
                {event.summary}
              </p>

              {/* Primary source */}
              <a
                href={event.primary_source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-md px-2.5 py-2 mb-2 transition-colors hover:bg-white/[0.03]"
                style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${C.border}` }}
              >
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
                    {event.primary_source.source} — Primary
                  </div>
                  <div className="text-[12px] font-[500] text-text-primary truncate">
                    {event.primary_source.title}
                  </div>
                </div>
                <ExternalLink className="h-3 w-3 text-text-metadata shrink-0" />
              </a>

              {/* Supporting sources */}
              {event.supporting_sources.length > 0 && (
                <div className="space-y-1 mb-3">
                  {event.supporting_sources.map((src) => (
                    <a
                      key={src.id}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded px-2 py-1.5 text-[10px] text-text-metadata hover:text-text-secondary transition-colors"
                    >
                      <span className="font-[600] uppercase tracking-[0.06em] shrink-0 w-16">{src.source}</span>
                      <span className="truncate flex-1">{src.title}</span>
                      <span className="text-text-dim shrink-0">{timeAgo(src.published_at)}</span>
                      <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                    </a>
                  ))}
                </div>
              )}

              {/* Current override indicator */}
              {event.operator_override && (
                <div
                  className="rounded px-2.5 py-2 mb-3 text-[10px]"
                  style={{ background: 'rgba(255,168,0,0.06)', border: '1px solid rgba(255,168,0,0.15)' }}
                >
                  <span className="font-[700] uppercase tracking-[0.08em] text-amber-500">
                    Current Override:
                  </span>
                  <span className="text-text-secondary ml-2">
                    {event.operator_override.action.replace(/_/g, ' ')} — "{event.operator_override.reason}"
                  </span>
                  <span className="text-text-dim ml-1.5">
                    by {event.operator_override.by} · {timeAgo(event.operator_override.at)}
                  </span>
                </div>
              )}

              {/* Override history */}
              <OverrideHistory overrides={event.overrides} />

              {/* Override action */}
              {showOverrideForm ? (
                <OverrideForm
                  eventId={event.id}
                  onSubmit={(eid, action, reason) => {
                    onOverride(eid, action, reason);
                    setShowOverrideForm(false);
                  }}
                  onCancel={() => setShowOverrideForm(false)}
                />
              ) : (
                <button
                  onClick={() => setShowOverrideForm(true)}
                  className="mt-3 flex items-center gap-1.5 rounded-md px-3 py-2 text-[10px] font-[700] uppercase tracking-[0.08em] transition-colors border border-amber-500/20 bg-amber-500/5 text-amber-500 hover:bg-amber-500/10"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  Apply Override
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ── Page ──

export const NarrativeEventsPage: React.FC = () => {
  const { data: events, fetchState, isLoading, mutate } = useNarrativeEventsAdmin();
  const [filterStatus, setFilterStatus] = useState<NarrativeEventStatus | 'all'>('all');
  const [overrideError, setOverrideError] = useState<string | null>(null);

  const filtered = React.useMemo(() => {
    if (!events) return [];
    if (filterStatus === 'all') return events;
    return events.filter((e) => e.status === filterStatus);
  }, [events, filterStatus]);

  const handleOverride = async (eventId: string, action: OverrideAction, reason: string) => {
    setOverrideError(null);
    try {
      // Canonical: POST /api/admin/narrative-events/:id/override with { actionType, reason }
      await fetchApi(`/api/admin/narrative-events/${eventId}/override`, {
        method: 'POST',
        body: JSON.stringify({ actionType: action, reason }),
      });
      mutate();
    } catch (e) {
      setOverrideError((e as Error).message || 'Override failed');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg-base text-text-secondary">
      <Header />

      <main className="flex-1 px-4 pb-24 md:px-6 md:pb-12 lg:px-8">
        <div className="mx-auto max-w-[1000px]">
          {/* Back + Title */}
          <div className="py-6 flex items-center gap-4">
            <Link
              to="/home"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-default bg-bg-elevated text-text-metadata hover:text-text-primary transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-[22px] font-[800] text-text-primary tracking-tight">
                Narrative Event Inspector
              </h1>
              <p className="text-[12px] text-text-metadata mt-0.5">
                Review events, sources, and apply operational overrides
              </p>
            </div>
          </div>

          {/* Auth/error banners */}
          {fetchState === 'unauthorized' && (
            <div className="rounded-lg px-4 py-6 mb-6 text-center" style={{ background: '#1A1A1A', border: '1px solid rgba(255,77,77,0.2)' }}>
              <div className="text-[14px] font-[700] text-[#FF4D4D] mb-1">Admin data unavailable</div>
              <div className="text-[12px] text-text-metadata">This endpoint requires admin access.</div>
            </div>
          )}
          {fetchState === 'error' && (
            <div className="rounded-lg px-4 py-6 mb-6 text-center" style={{ background: '#1A1A1A', border: '1px solid rgba(255,77,77,0.2)' }}>
              <div className="text-[14px] font-[700] text-[#FF4D4D] mb-1">Failed to load events</div>
              <div className="text-[12px] text-text-metadata">Check server logs or try refreshing.</div>
            </div>
          )}
          {overrideError && (
            <div className="rounded-lg px-4 py-3 mb-4" style={{ background: 'rgba(255,77,77,0.06)', border: '1px solid rgba(255,77,77,0.2)' }}>
              <div className="text-[11px] text-[#FF4D4D]">Override failed: {overrideError}</div>
            </div>
          )}

          {/* Filter */}
          <div className="flex items-center gap-1.5 mb-4 overflow-x-auto scrollbar-hide">
            {(['all', 'active', 'decaying', 'confirmed', 'inactive'] as const).map((key) => {
              const isAll = key === 'all';
              const count = isAll ? (events?.length ?? 0) : (events?.filter(e => e.status === key).length ?? 0);
              return (
                <button
                  key={key}
                  onClick={() => setFilterStatus(key)}
                  className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-[10px] font-[700] uppercase tracking-[0.08em] transition-colors whitespace-nowrap"
                  style={{
                    background: filterStatus === key ? 'rgba(0,229,255,0.08)' : 'transparent',
                    border: `1px solid ${filterStatus === key ? 'rgba(0,229,255,0.22)' : C.border}`,
                    color: filterStatus === key ? C.cyan : C.ts,
                  }}
                >
                  {isAll ? 'All' : key}
                  <span className="tabular-nums">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Events list */}
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="rounded-lg p-4 animate-pulse"
                  style={{ background: C.elev, border: `1px solid ${C.border}` }}
                >
                  <div className="h-4 w-48 rounded bg-white/5 mb-2" />
                  <div className="h-3 w-64 rounded bg-white/5 mb-1" />
                  <div className="h-3 w-32 rounded bg-white/5" />
                </div>
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div
              className="rounded-lg px-4 py-8 text-center"
              style={{ background: C.elev, border: `1px solid ${C.border}` }}
            >
              <div className="text-[13px] text-text-metadata">
                {events?.length === 0 ? 'No narrative events detected' : 'No events match filter'}
              </div>
            </div>
          ) : (
            filtered.map((event) => (
              <AdminEventCard
                key={event.id}
                event={event}
                onOverride={handleOverride}
              />
            ))
          )}
        </div>
      </main>
    </div>
  );
};
