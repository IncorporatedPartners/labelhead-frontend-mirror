import React, { useState } from 'react';
import { ExternalLink, Lock, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { NarrativeEvent } from '../../types/narrative';
import { useNarrativeContribution } from '../../hooks/useNarrative';
import { SPECIALISTS, STAFF_DISCLOSURE, STAFF_DISCLOSURE_EXPANDED } from '../../data/staffPass';
import InfoTooltip from '../ui/InfoTooltip';
import { SpecialistFace } from '../staff/SpecialistFace';
import { useStaffEntitlement } from '../../hooks/useStaffEntitlement';

const C = {
  border: 'rgba(255,255,255,0.07)',
  elev: '#141414',
  ts: '#888888',
  tm: '#444444',
  tp: '#EAEAEA',
  cyan: '#00E5FF',
};

const EVENT_TYPE_LABEL: Record<string, string> = {
  interview: 'Interview',
  major_interview: 'Major Interview',
  feature: 'Feature',
  review: 'Review',
  controversy: 'Controversy',
  collaboration: 'Collab',
  award: 'Award',
  viral: 'Viral',
  viral_moment: 'Viral',
  release_adjacent: 'Release Adjacent',
  release_event: 'Release',
  cultural_moment: 'Cultural Moment',
  tour_announcement: 'Tour',
  beef: 'Beef',
  legal: 'Legal',
};

function formatEventDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '';
  const d = new Date(isoDate);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

// Jordan (Head of A&R) interprets this artist's narrative events
const JORDAN = SPECIALISTS.find((s) => s.id === 'ar')!;

export interface ScoutTake {
  eventId: string;
  take: string;
}

// ── Scout's Take slot ──────────────────────────────────────────────────────

/**
 * Collapsed slot below each significant event card.
 * Free: greyed Jordan face + lock + "Staff Pass" gate text.
 * Entitled + take: expandable one-liner from Jordan.
 * Entitled + no take: slot absent entirely (§3: no empty greyed frame for subscribers).
 */
const ScoutTakeSlot: React.FC<{ scoutTake?: string }> = ({ scoutTake }) => {
  const { hasStaffPass } = useStaffEntitlement();
  const [expanded, setExpanded] = useState(false);

  if (hasStaffPass) {
    if (!scoutTake) return null;
    return (
      <div className="mt-2.5 pt-2.5" style={{ borderTop: `1px solid ${C.border}` }}>
        <button
          className="flex w-full items-center gap-2 text-left focus-visible:ring-2 focus-visible:ring-brand-accent active:scale-[0.97]"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-label="Toggle Jordan's scout take"
        >
          <SpecialistFace specialist={JORDAN} entitled size={20} showIdentity={false} />
          <span className="flex-1 text-[11px] font-[500]" style={{ color: C.ts }}>
            Jordan's take
          </span>
          {expanded
            ? <ChevronUp size={12} style={{ color: C.ts }} aria-hidden="true" />
            : <ChevronDown size={12} style={{ color: C.ts }} aria-hidden="true" />
          }
        </button>
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="overflow-hidden"
            >
              <p className="mt-2 text-[12px] leading-snug" style={{ color: C.tp }}>
                {scoutTake}
              </p>
              {STAFF_DISCLOSURE && (
                <div className="mt-1.5 flex items-center gap-1">
                  <p className="text-[10px]" style={{ color: C.ts, margin: 0 }}>
                    {STAFF_DISCLOSURE}
                  </p>
                  <InfoTooltip content={STAFF_DISCLOSURE_EXPANDED} maxWidth={300} />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Free: locked teaser — always shown so the product surface is discoverable
  return (
    <div className="mt-2.5 pt-2.5" style={{ borderTop: `1px solid ${C.border}` }}>
      <div className="flex items-center gap-2">
        <SpecialistFace specialist={JORDAN} entitled={false} size={20} showIdentity={false} />
        <span className="flex-1 text-[11px]" style={{ color: C.tm }}>
          Jordan's read on this —{' '}
          <span className="font-[600]" style={{ color: C.ts }}>Staff Pass</span>
        </span>
        <Lock size={10} style={{ color: C.tm }} strokeWidth={2} aria-hidden="true" />
      </div>
    </div>
  );
};

// ── Event card ─────────────────────────────────────────────────────────────

const NarrativeEventCard: React.FC<{ event: NarrativeEvent; scoutTake?: string }> = ({
  event,
  scoutTake,
}) => {
  const displayDate = formatEventDate(event.last_reinforced_at ?? event.started_at);
  const typeLabel =
    EVENT_TYPE_LABEL[event.event_type] ?? event.event_type.replace(/_/g, ' ');
  const src = event.primary_source;
  const hasNamedSource = !!(src?.source && src.source !== 'Unknown');
  // Scout slot only on active/confirmed events — decaying/inactive have already peaked
  const isSignificant = event.status === 'active' || event.status === 'confirmed';

  return (
    <div
      className="rounded-lg p-3"
      style={{ background: C.elev, border: `1px solid ${C.border}` }}
    >
      {/* Headline — constitutional: NEVER shows contribution score */}
      <p className="text-[13px] font-[600] leading-snug" style={{ color: C.tp }}>
        {event.label}
      </p>

      {/* Date + event type badge */}
      <div className="mt-1.5 flex flex-wrap items-center gap-2">
        {displayDate && (
          <span className="text-[11px] tabular-nums" style={{ color: C.ts }}>
            {displayDate}
          </span>
        )}
        <span
          className="rounded px-1.5 py-0.5 text-[8px] font-[700] uppercase tracking-[0.08em]"
          style={{
            color: C.ts,
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.07)',
          }}
        >
          {typeLabel}
        </span>
      </div>

      {/* Source provenance receipt — §5 pattern */}
      {hasNamedSource && (
        <div className="mt-2 flex items-center gap-1">
          <span className="text-[10px]" style={{ color: C.tm }}>via</span>
          {src.url ? (
            <a
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-[10px] font-[600] transition-opacity hover:opacity-70"
              style={{ color: C.cyan }}
            >
              {src.source}
              <ExternalLink size={9} strokeWidth={2} aria-hidden="true" />
            </a>
          ) : (
            <span className="text-[10px] font-[600]" style={{ color: C.ts }}>
              {src.source}
            </span>
          )}
        </div>
      )}

      {/* Scout's Take — only on significant (active/confirmed) events */}
      {isSignificant && <ScoutTakeSlot scoutTake={scoutTake} />}
    </div>
  );
};

// ── Feed ───────────────────────────────────────────────────────────────────

export interface NarrativeFeedProps {
  artistId: string | undefined;
  /** Pre-joined scout takes keyed by eventId. Populated once BE-19 per-event reads ship. */
  scoutTakes?: ScoutTake[];
}

export const NarrativeFeed: React.FC<NarrativeFeedProps> = ({ artistId, scoutTakes }) => {
  const { data, fetchState } = useNarrativeContribution(artistId);

  // artistId not yet resolved — render nothing until we know who we're fetching for
  if (!artistId) return null;

  // Initial load — brief loading state. Not a perpetual spinner: resolves to ok/unavailable/error.
  if (fetchState === 'loading') {
    return (
      <div
        className="rounded-lg py-5 text-center"
        style={{ border: `1px solid ${C.border}` }}
      >
        <span className="text-[12px]" style={{ color: C.ts }}>
          Loading narrative events…
        </span>
      </div>
    );
  }

  // Unavailable or error — silent; no error surface on the public artist page
  if (fetchState === 'unavailable' || fetchState === 'error') return null;

  const events = data?.active_events ?? [];

  // Dedup by (type|label|started_at), keep highest-contribution copy — mirrors NarrativePanel
  const seen = new Set<string>();
  const deduped = events.filter((e) => {
    const key = `${e.event_type}|${e.label}|${e.started_at}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // Most-recent-first: sort by last_reinforced_at, fall back to started_at
  const sorted = [...deduped].sort((a, b) => {
    const aMs = new Date(a.last_reinforced_at ?? a.started_at).getTime();
    const bMs = new Date(b.last_reinforced_at ?? b.started_at).getTime();
    return bMs - aMs;
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.28 }}
    >
      {/* Section header */}
      <div className="mb-3 flex items-center gap-2">
        <span
          className="text-[11px] font-[700] uppercase tracking-[0.1em]"
          style={{ color: C.ts }}
        >
          Narrative Events
        </span>
        {sorted.length > 0 && (
          <span
            className="rounded-full px-1.5 py-0.5 text-[9px] font-[700] tabular-nums"
            style={{
              color: C.ts,
              background: 'rgba(255,255,255,0.05)',
              border: `1px solid ${C.border}`,
            }}
          >
            {sorted.length}
          </span>
        )}
      </div>

      {/* Honest empty state */}
      {sorted.length === 0 ? (
        <div
          className="rounded-lg px-4 py-6 text-center"
          style={{ background: C.elev, border: `1px solid ${C.border}` }}
        >
          <span className="text-[12px]" style={{ color: C.ts }}>
            No narrative events this cycle.
          </span>
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map((event) => (
            <NarrativeEventCard
              key={event.id}
              event={event}
              scoutTake={scoutTakes?.find((t) => t.eventId === event.id)?.take}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
};
