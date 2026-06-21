import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ExternalLink, Clock, Newspaper } from 'lucide-react';
import type {
  NarrativeContribution,
  NarrativeEvent,
  NarrativeEventStatus,
  ConfidenceBand,
} from '../../types/narrative';

// ── Color constants matching ArtistProfilePage ──
const C = {
  elev: '#1A1A1A',
  border: '#222222',
  cyan: '#00E5FF',
  green: '#00C48C',
  ts: '#888888',
  tm: '#444444',
  tp: '#EAEAEA', // text-primary — used for hover brighten (fixes undefined C.tp refs)
};

const STATUS_CHIP: Record<NarrativeEventStatus, { label: string; color: string; bg: string; border: string }> = {
  active: { label: 'Active', color: '#00C48C', bg: 'rgba(0,196,140,0.08)', border: 'rgba(0,196,140,0.22)' },
  decaying: { label: 'Decaying', color: '#888888', bg: 'rgba(255,255,255,0.04)', border: 'rgba(255,255,255,0.08)' },
  confirmed: { label: 'Confirmed', color: '#00C48C', bg: 'rgba(0,196,140,0.08)', border: 'rgba(0,196,140,0.22)' },
  inactive: { label: 'Inactive', color: '#444444', bg: 'rgba(255,255,255,0.02)', border: 'rgba(255,255,255,0.05)' },
};

const CONFIDENCE_LABEL: Record<ConfidenceBand, string> = {
  low: 'Low confidence',
  medium: 'Medium confidence',
  high: 'High confidence',
};

const EVENT_TYPE_LABEL: Record<string, string> = {
  interview: 'Interview',
  major_interview: 'Major Interview',
  feature: 'Feature',
  review: 'Review',
  controversy: 'Controversy',
  collaboration: 'Collaboration',
  award: 'Award',
  viral: 'Viral Moment',
  viral_moment: 'Viral Moment',
  release_adjacent: 'Release Adjacent',
  release_event: 'Release Event',
  cultural_moment: 'Cultural Moment',
  tour_announcement: 'Tour Announcement',
  beef: 'Beef',
  legal: 'Legal',
};

const THRESHOLD_CHIP: Record<string, { label: string; color: string; bg: string; border: string }> = {
  met: { label: 'Threshold Met', color: '#00C48C', bg: 'rgba(0,196,140,0.08)', border: 'rgba(0,196,140,0.18)' },
  capped: { label: 'Capped', color: '#FFA800', bg: 'rgba(255,168,0,0.08)', border: 'rgba(255,168,0,0.18)' },
  not_met: { label: 'Below Threshold', color: '#888888', bg: 'rgba(255,255,255,0.04)', border: 'rgba(255,255,255,0.08)' },
};

/**
 * One-line connector describing a narrative event as part of the artist's cultural attention.
 * P2-2: Cultural Gravity is a MAGNITUDE signal — this line may *describe* the coverage as part
 * of that attention but must never *claim causation* ("feeding Cultural Gravity"). P2-1: beef is
 * a display-layer tag and the Direct Beef Bonus is retired — no beef-moves-Momentum claim.
 */
const driverConnectorLine = (event: NarrativeEvent): string => {
  const typeLabel = (EVENT_TYPE_LABEL[event.event_type] || event.event_type.replace(/_/g, ' ')).toLowerCase();
  return `Confirmed ${typeLabel} coverage — part of this artist's cultural attention this cycle.`;
};

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

// ── Sub-components ──

const StatusChip: React.FC<{ status: NarrativeEventStatus }> = ({ status }) => {
  const s = STATUS_CHIP[status];
  return (
    <span
      className="rounded px-1.5 py-0.5 text-[8px] font-[700] uppercase tracking-[0.08em]"
      style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.color }}
    >
      {s.label}
    </span>
  );
};

const MetadataChip: React.FC<{ label: string; color: string; bg: string; border: string }> = ({ label, color, bg, border }) => (
  <span
    className="rounded px-1.5 py-0.5 text-[8px] font-[600] uppercase tracking-[0.06em]"
    style={{ background: bg, border: `1px solid ${border}`, color }}
  >
    {label}
  </span>
);

const EventCard: React.FC<{ event: NarrativeEvent }> = ({ event }) => {
  const [expanded, setExpanded] = useState(false);
  // P1-5 counter semantics: prefer the authoritative server count. The fallback only adds
  // the primary source when it's a real, named source — not an unconditional +1 that
  // over-counts when the primary is Unknown/absent.
  const hasPrimary = !!event.primary_source?.source && event.primary_source.source !== 'Unknown';
  const sourceCount = event.supporting_source_count > 0
    ? event.supporting_source_count
    : event.supporting_sources.length + (hasPrimary ? 1 : 0);

  return (
    <div
      className="rounded-lg p-3 mb-2"
      style={{ background: C.elev, border: `1px solid ${C.border}` }}
    >
      {/* Event header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-start justify-between gap-2 text-left"
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <StatusChip status={event.status} />
            <span className="text-[9px] font-[600] uppercase tracking-[0.06em] text-text-metadata">
              {EVENT_TYPE_LABEL[event.event_type] || event.event_type.replace(/_/g, ' ')}
            </span>
            {event.primary_source.source && event.primary_source.source !== 'Unknown' && (
              <span className="text-[9px] text-text-dim">
                via {event.primary_source.source}
              </span>
            )}
          </div>
          <div className="text-[13px] font-[600] text-text-primary leading-snug">
            {event.label}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="text-[14px] font-[800] tabular-nums"
            style={{ color: event.status === 'active' ? C.green : event.status === 'confirmed' ? C.green : C.ts }}
          >
            +{event.contribution.toFixed(1)}
          </span>
          <ChevronDown
            className="h-4 w-4 text-text-metadata transition-transform"
            style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
          />
        </div>
      </button>

      {/* Expanded detail */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="pt-3 mt-3 border-t border-border-subtle">
              {/* Summary */}
              {event.summary && (
                <p className="text-[12px] text-text-secondary leading-relaxed mb-3">
                  {event.summary}
                </p>
              )}

              {/* Metadata row */}
              <div className="flex items-center gap-3 mb-3 text-[10px] text-text-metadata">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {timeAgo(event.started_at)}
                </span>
                <span className="flex items-center gap-1">
                  <Newspaper className="h-3 w-3" />
                  {sourceCount} {sourceCount === 1 ? 'source' : 'sources'}
                </span>
              </div>

              {/* Operator override indicator */}
              {event.operator_override && (
                <div
                  className="rounded px-2.5 py-2 text-[10px]"
                  style={{ background: 'rgba(255,168,0,0.06)', border: '1px solid rgba(255,168,0,0.15)' }}
                >
                  <span className="font-[700] uppercase tracking-[0.08em] text-amber-500">
                    Operator Override
                  </span>
                  <span className="text-text-metadata ml-2">
                    {event.operator_override.action.replace(/_/g, ' ')} — {event.operator_override.reason}
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// ── Supporting articles section ──
const SupportingArticles: React.FC<{
  articles: Array<{ id: string; source: string; title: string; url: string; publishedAt: string }>;
}> = ({ articles }) => {
  if (articles.length === 0) return null;

  return (
    <div className="mt-2">
      <div className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata mb-2">
        Supporting Articles
      </div>
      <div className="space-y-1">
        {articles.map((article) => (
          <a
            key={article.id}
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded px-2.5 py-2 text-[11px] transition-colors hover:bg-white/[0.03]"
            style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${C.border}` }}
          >
            <span className="font-[600] uppercase text-[9px] tracking-[0.06em] text-text-metadata shrink-0 w-20">
              {article.source}
            </span>
            <span className="truncate flex-1 text-text-primary font-[500]">{article.title}</span>
            <span className="text-text-dim shrink-0 text-[10px]">{timeAgo(article.publishedAt)}</span>
            <ExternalLink className="h-2.5 w-2.5 text-text-metadata shrink-0" />
          </a>
        ))}
      </div>
    </div>
  );
};

// ── Mini sparkline for weekly history ──
const MiniNarrativeHistory: React.FC<{ data: { contribution: number }[] }> = ({ data }) => {
  if (data.length < 2) return null;
  const w = 120;
  const h = 28;
  const max = Math.max(...data.map(d => d.contribution), 1);

  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - (d.contribution / max) * h;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline
        points={points}
        fill="none"
        stroke={C.green}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.6}
      />
    </svg>
  );
};

// ── Main Panel ──

type FetchState = 'loading' | 'ok' | 'unavailable' | 'error';

interface NarrativePanelProps {
  contribution: NarrativeContribution | null;
  fetchState: FetchState;
}

/**
 * Artist detail narrative panel. Foregrounds events, not raw article counts.
 * Shows: contribution value, active events, supporting articles, and short history.
 * Renders honest degraded states when API is unavailable or erroring.
 */
export const NarrativePanel: React.FC<NarrativePanelProps> = ({ contribution, fetchState }) => {
  // Collapsed-by-default disclosure state — declared unconditionally up front (rules of hooks),
  // even though they're only consumed in the "has data" render path below.
  const [eventsExpanded, setEventsExpanded] = useState(false);
  const [sourcesExpanded, setSourcesExpanded] = useState(false);

  // Loading state
  if (fetchState === 'loading') {
    return (
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-text-metadata mb-3">
          Narrative Activity
        </div>
        <div
          className="rounded-lg p-4 animate-pulse"
          style={{ background: C.elev, border: `1px solid ${C.border}` }}
        >
          <div className="h-4 w-32 rounded bg-white/5 mb-2" />
          <div className="h-3 w-48 rounded bg-white/5" />
        </div>
      </motion.section>
    );
  }

  // Endpoint not deployed — render nothing
  if (fetchState === 'unavailable') {
    return null;
  }

  // Real error — be honest
  if (fetchState === 'error') {
    return (
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-text-metadata mb-3">
          Narrative Activity
        </div>
        <div
          className="rounded-lg px-4 py-3"
          style={{ background: C.elev, border: `1px solid ${C.border}` }}
        >
          <div className="text-[12px] text-text-dim">
            Narrative data unavailable
          </div>
        </div>
      </motion.section>
    );
  }

  // No data or inactive with no events — show persistent empty state
  if (!contribution || (contribution.status === 'inactive' && contribution.active_events.length === 0) ||
      (contribution.active_events.length === 0 && contribution.current_contribution <= 0)) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-text-metadata mb-3">
          Narrative Events
        </div>
        <div
          className="rounded-lg px-4 py-3"
          style={{ background: C.elev, border: `1px solid ${C.border}` }}
        >
          <div className="text-[12px]" style={{ color: '#555555' }}>
            No editorial coverage detected this cycle
          </div>
        </div>
      </motion.section>
    );
  }

  const statusChip = STATUS_CHIP[contribution.status];
  const thresholdConf = contribution._thresholdStatus
    ? THRESHOLD_CHIP[contribution._thresholdStatus]
    : null;
  const articles = contribution._supportingArticles || [];

  // Highest-contribution event leads as "Top driver" — the rest collapse behind disclosure.
  // P1-4 (defensive): logical dedup. The API can return the same logical event more than once
  // (varying contributions); key on a content-derived identity (type|label|started_at) and
  // keep the highest-contribution instance. Sorting desc first means the first seen per key
  // is the highest, so we keep that one. Applies regardless of the backend-side audit outcome.
  const sortedEvents = (() => {
    const seen = new Set<string>();
    const out: NarrativeEvent[] = [];
    for (const e of [...contribution.active_events].sort((a, b) => b.contribution - a.contribution)) {
      const key = `${e.event_type}|${e.label}|${e.started_at}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(e);
    }
    return out;
  })();
  const topEvent = sortedEvents[0] ?? null;
  const remainingCount = Math.max(0, sortedEvents.length - 1);

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
    >
      {/* Header */}
      <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-text-metadata mb-3">
        Narrative Events
      </div>

      <div
        className="rounded-lg p-4 mb-3"
        style={{ background: C.elev, border: `1px solid ${C.border}` }}
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span
                className="text-[24px] font-[800] tabular-nums"
                style={{ color: statusChip.color }}
              >
                +{contribution.current_contribution.toFixed(1)}
              </span>
              <StatusChip status={contribution.status} />
              {contribution._scoringMode === 'shadow' && (
                <span className="rounded px-1.5 py-0.5 text-[8px] font-[700] uppercase tracking-[0.06em] bg-white/5 border border-white/10 text-text-dim">
                  Shadow Mode
                </span>
              )}
            </div>
            <div className="text-[11px] text-text-metadata">
              {contribution._scoringMode === 'shadow'
                ? 'Shadow Mode — not affecting scores'
                : 'Contribution this cycle'}
            </div>
            {/* Metadata badges */}
            <div className="flex items-center gap-1.5 mt-2">
              <MetadataChip
                label={CONFIDENCE_LABEL[contribution.confidence_band]}
                color={contribution.confidence_band === 'high' ? C.green : contribution.confidence_band === 'medium' ? C.green : C.ts}
                bg={contribution.confidence_band === 'high' ? 'rgba(0,196,140,0.06)' : 'rgba(255,255,255,0.03)'}
                border={contribution.confidence_band === 'high' ? 'rgba(0,196,140,0.15)' : 'rgba(255,255,255,0.06)'}
              />
              {thresholdConf && (
                <MetadataChip
                  label={thresholdConf.label}
                  color={thresholdConf.color}
                  bg={thresholdConf.bg}
                  border={thresholdConf.border}
                />
              )}
            </div>
          </div>

        </div>

        {/* Backend summary */}
        {contribution._summary && (
          <p className="text-[11px] text-text-metadata leading-relaxed mt-2 pt-2 border-t border-border-subtle">
            {contribution._summary}
          </p>
        )}
      </div>

      {/* Top driver — the single highest-contribution event, named up front so the reader
          gets the headline read without scanning a list. Mirrors the Momentum Drivers pattern. */}
      {topEvent && (
        <div
          className="rounded-lg p-3 mb-2"
          style={{ background: C.elev, border: `1px solid ${C.border}` }}
        >
          <div className="text-[10px] font-bold uppercase tracking-[0.1em] mb-1.5" style={{ color: C.ts }}>
            Top driver
          </div>
          <div className="flex items-start justify-between gap-3">
            <div className="text-[13px] font-[600] leading-snug text-text-primary">
              {topEvent.label}
            </div>
            <div className="text-[14px] font-[800] tabular-nums shrink-0" style={{ color: C.green }}>
              +{topEvent.contribution.toFixed(1)}
            </div>
          </div>
          <div className="mt-1.5 text-[11px] leading-snug" style={{ color: C.ts }}>
            {driverConnectorLine(topEvent)}
          </div>
          {remainingCount > 0 && (
            <div className="mt-2 text-[11px]" style={{ color: C.ts }}>
              Also detected — {remainingCount} more confirmed {remainingCount === 1 ? 'event' : 'events'}
            </div>
          )}
        </div>
      )}

      {/* View all events — collapsed by default; full evidence list + weekly history live here */}
      {sortedEvents.length > 0 && (
        <motion.button
          type="button"
          onClick={() => setEventsExpanded((v) => !v)}
          aria-expanded={eventsExpanded}
          aria-controls="narrative-events-detail"
          whileHover={{ background: 'rgba(255,255,255,0.06)', color: C.tp }}
          transition={{ duration: 0.15 }}
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          style={{ color: C.ts, background: 'rgba(255,255,255,0.03)', border: `1px solid ${C.border}` }}
        >
          {eventsExpanded ? 'Hide events' : sortedEvents.length === 1 ? 'View event' : `View all ${sortedEvents.length} events`}
          <motion.span
            animate={{ rotate: eventsExpanded ? 180 : 0 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="inline-flex"
          >
            <ChevronDown className="h-3 w-3" />
          </motion.span>
        </motion.button>
      )}

      <AnimatePresence initial={false}>
        {eventsExpanded && (
          <motion.div
            id="narrative-events-detail"
            key="narrative-events-detail"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-2.5">
              {contribution.weekly_history.length >= 2 && (
                <div className="mb-3 flex items-center justify-between rounded-lg px-3 py-2.5" style={{ background: C.elev, border: `1px solid ${C.border}` }}>
                  <span className="text-[10px] uppercase tracking-[0.08em]" style={{ color: C.ts }}>
                    Weekly contribution history
                  </span>
                  <MiniNarrativeHistory data={contribution.weekly_history} />
                </div>
              )}
              {sortedEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Supporting articles — behind disclosure; the page should ask for a verdict, not evidence inspection */}
      {articles.length > 0 && (
        <>
          <motion.button
            type="button"
            onClick={() => setSourcesExpanded((v) => !v)}
            aria-expanded={sourcesExpanded}
            aria-controls="narrative-source-trail"
            whileHover={{ background: 'rgba(255,255,255,0.06)', color: C.tp }}
            transition={{ duration: 0.15 }}
            className="mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
            style={{ color: C.ts, background: 'rgba(255,255,255,0.03)', border: `1px solid ${C.border}` }}
          >
            {sourcesExpanded ? 'Hide source trail' : 'View source trail'}
            <motion.span
              animate={{ rotate: sourcesExpanded ? 180 : 0 }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="inline-flex"
            >
              <ChevronDown className="h-3 w-3" />
            </motion.span>
          </motion.button>

          <AnimatePresence initial={false}>
            {sourcesExpanded && (
              <motion.div
                id="narrative-source-trail"
                key="narrative-source-trail"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
                className="overflow-hidden"
              >
                <SupportingArticles articles={articles} />
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </motion.section>
  );
};
