import React, { useState, useMemo, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Header } from '../../components/Header';
import { LegacyScoreHistory } from '../../components/legacy/LegacyScoreHistory';
import { useLegacyLeagueDetail } from '../../hooks/useLegacyLeagues';
import { useLegacyArtists } from '../../hooks/useLegacyArtists';
import { useAuth } from '../../context/AuthContext';
import { fetchApiResponse } from '../../lib/api';
import type { LegacyArtist, LegacyRosterSlot } from '../../types/legacy';
import { FORMAT_DISPLAY } from '../../types/legacy';
import { useArtistSearch } from '../../hooks/useArtistSearch';

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Open for Entries',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
};

const Skeleton: React.FC = () => (
  <div className="space-y-6 py-4">
    <div className="h-8 w-1/2 rounded-xl bg-bg-elevated" />
    <div className="h-4 w-1/3 rounded-lg bg-bg-elevated" />
    <div className="h-[200px] rounded-xl bg-bg-elevated" />
  </div>
);

// ── Legacy slot search ──────────────────────────────────────────────────────

interface LegacySlotSearchProps {
  legacyArtists: LegacyArtist[];
  value: LegacyArtist | null;
  onChange: (artist: LegacyArtist | null) => void;
  disabled?: boolean;
}

const LegacySlotSearch: React.FC<LegacySlotSearchProps> = ({
  legacyArtists,
  value,
  onChange,
  disabled,
}) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    if (!query.trim()) return legacyArtists.slice(0, 8);
    const q = query.toLowerCase();
    return legacyArtists.filter((a) => a.artist_name.toLowerCase().includes(q)).slice(0, 8);
  }, [legacyArtists, query]);

  if (value) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-border-default bg-bg-elevated px-3 py-2">
        <div>
          <span className="text-[13px] font-[600] text-text-heading">{value.artist_name}</span>
          <span className="ml-2 text-[11px] text-text-metadata">
            {value.era_year} · {value.display_label}
          </span>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-[11px] text-text-muted hover:text-text-heading transition-colors active:scale-[0.97]"
          >
            Remove
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        disabled={disabled}
        placeholder="Search legacy era..."
        className="w-full rounded-lg border border-border-default bg-bg-input px-3 py-2 text-[12px] text-text-heading placeholder:text-text-dim focus:border-border-hover focus:outline-none disabled:opacity-50"
      />
      {open && filtered.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-border-default bg-bg-input shadow-xl">
          {filtered.map((a) => (
            <button
              key={a.id}
              type="button"
              onMouseDown={() => { onChange(a); setQuery(''); setOpen(false); }}
              className="w-full px-3 py-2.5 text-left hover:bg-border-subtle transition-colors"
            >
              <span className="text-[12px] font-[600] text-text-heading">{a.artist_name}</span>
              <span className="ml-2 text-[11px] text-text-metadata">
                {a.era_year} · {a.display_label}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ── Current-artist slot search ──────────────────────────────────────────────

interface CurrentSlotSearchProps {
  value: { id: string; name: string } | null;
  onChange: (artist: { id: string; name: string } | null) => void;
  disabled?: boolean;
}

const CurrentSlotSearch: React.FC<CurrentSlotSearchProps> = ({ value, onChange, disabled }) => {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const results = useArtistSearch(query, 6);

  if (value) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-border-default bg-bg-elevated px-3 py-2">
        <span className="text-[13px] font-[600] text-text-heading">{value.name}</span>
        {!disabled && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-[11px] text-text-muted hover:text-text-heading transition-colors active:scale-[0.97]"
          >
            Remove
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        disabled={disabled}
        placeholder="Search current artist..."
        className="w-full rounded-lg border border-border-default bg-bg-input px-3 py-2 text-[12px] text-text-heading placeholder:text-text-dim focus:border-border-hover focus:outline-none disabled:opacity-50"
      />
      {open && results.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-lg border border-border-default bg-bg-input shadow-xl">
          {results.map((a) => (
            <button
              key={a.id}
              type="button"
              onMouseDown={() => { onChange({ id: a.id, name: a.name }); setQuery(''); setOpen(false); }}
              className="w-full px-3 py-2.5 text-left hover:bg-border-subtle transition-colors"
            >
              <span className="text-[12px] font-[600] text-text-heading">{a.name}</span>
              {a.genre && (
                <span className="ml-2 text-[11px] text-text-metadata">{a.genre}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// ── Roster Builder ──────────────────────────────────────────────────────────

interface RosterBuilderProps {
  format: 'HYBRID' | 'FULL_LEGACY';
  leagueId: string;
  currentCycle?: number;
  legacyArtists: LegacyArtist[];
  existingRoster: LegacyRosterSlot[] | null;
  onLocked: () => void;
}

const RosterBuilder: React.FC<RosterBuilderProps> = ({
  format,
  leagueId,
  currentCycle,
  legacyArtists,
  existingRoster,
  onLocked,
}) => {
  type LegacySlotValue = LegacyArtist | null;
  type CurrentSlotValue = { id: string; name: string } | null;

  const totalSlots = 5;
  const legacySlotCount = format === 'FULL_LEGACY' ? 5 : 1;
  const currentSlotCount = format === 'HYBRID' ? 4 : 0;

  const [legacySlots, setLegacySlots] = useState<LegacySlotValue[]>(
    Array(legacySlotCount).fill(null)
  );
  const [currentSlots, setCurrentSlots] = useState<CurrentSlotValue[]>(
    Array(currentSlotCount).fill(null)
  );

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [locked, setLocked] = useState(!!existingRoster);

  useEffect(() => {
    if (existingRoster && existingRoster.length > 0) {
      setLocked(true);
    }
  }, [existingRoster]);

  const allFilled = useMemo(() => {
    return (
      legacySlots.every(Boolean) &&
      currentSlots.every(Boolean)
    );
  }, [legacySlots, currentSlots]);

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError(null);

    const slots: Array<{ slot_number: number; type: string; artist_id: string }> = [];

    if (format === 'HYBRID') {
      currentSlots.forEach((a, i) => {
        if (a) slots.push({ slot_number: i + 1, type: 'current', artist_id: a.id });
      });
      if (legacySlots[0]) {
        slots.push({ slot_number: 5, type: 'legacy', artist_id: legacySlots[0].id });
      }
    } else {
      legacySlots.forEach((a, i) => {
        if (a) slots.push({ slot_number: i + 1, type: 'legacy', artist_id: a.id });
      });
    }

    try {
      const res = await fetchApiResponse(`/api/legacy/leagues/${leagueId}/roster`, {
        method: 'POST',
        body: JSON.stringify({ slots }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(err.error || `HTTP ${res.status}`);
      }

      setLocked(true);
      onLocked();
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to lock roster. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (locked) {
    return (
      <div className="rounded-xl border border-border-default bg-bg-card p-5">
        <p className="text-[13px] text-text-secondary">
          Roster locked{currentCycle ? ` for Cycle ${currentCycle}` : ''}.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {format === 'HYBRID' ? (
        <>
          {currentSlots.map((val, i) => (
            <div key={i} className="flex items-start gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border-default bg-bg-card">
                <span className="text-[11px] font-[700] text-text-muted">{i + 1}</span>
              </div>
              <div className="flex-1 space-y-1">
                <p className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-dim">
                  Current Artist
                </p>
                <CurrentSlotSearch
                  value={val}
                  onChange={(a) => setCurrentSlots((s) => s.map((v, idx) => idx === i ? a : v))}
                />
              </div>
            </div>
          ))}
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-accent/40 bg-bg-card">
              <span className="text-[11px] font-[700] text-text-muted">5</span>
            </div>
            <div className="flex-1 space-y-1">
              <p className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-dim">
                Legacy Slot
              </p>
              <LegacySlotSearch
                legacyArtists={legacyArtists}
                value={legacySlots[0]}
                onChange={(a) => setLegacySlots([a])}
              />
            </div>
          </div>
        </>
      ) : (
        legacySlots.map((val, i) => (
          <div key={i} className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-accent/40 bg-bg-card">
              <span className="text-[11px] font-[700] text-text-muted">{i + 1}</span>
            </div>
            <div className="flex-1 space-y-1">
              <p className="text-[10px] font-[600] uppercase tracking-[0.1em] text-text-dim">
                Legacy Slot
              </p>
              <LegacySlotSearch
                legacyArtists={legacyArtists}
                value={val}
                onChange={(a) => setLegacySlots((s) => s.map((v, idx) => idx === i ? a : v))}
              />
            </div>
          </div>
        ))
      )}

      {submitError && (
        <p className="text-[12px] text-red-400">{submitError}</p>
      )}

      <button
        type="button"
        disabled={!allFilled || submitting}
        onClick={handleSubmit}
        className="w-full rounded-full bg-brand-accent py-3 text-[13px] font-[700] uppercase tracking-[0.1em] text-bg-base transition-opacity hover:opacity-90 active:scale-[0.97] disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
      >
        {submitting ? 'Locking...' : 'Lock Roster'}
      </button>
    </div>
  );
};

// ── Main page ───────────────────────────────────────────────────────────────

export const LegacyLeagueDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { league, isLoading, error, refetch } = useLegacyLeagueDetail(id ?? '');
  const { artists: legacyArtists } = useLegacyArtists();
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const handleJoin = async () => {
    setJoining(true);
    setJoinError(null);
    try {
      const res = await fetchApiResponse(`/api/legacy/leagues/${id}/join`, { method: 'POST' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      refetch();
    } catch (err: unknown) {
      setJoinError(err instanceof Error ? err.message : 'Unable to join. Try again.');
      setJoining(false);
    }
  };

  const isMember = league?.user_is_member ?? false;
  const canJoin = !!user && !isMember && league?.status === 'OPEN';

  return (
    <div className="min-h-screen bg-bg-base font-sans text-text-secondary">
      <Header />

      <main className="mx-auto max-w-[900px] px-5 py-10 md:px-8">
        <Link
          to="/legacy/leagues"
          className="mb-6 inline-block text-[11px] font-[500] uppercase tracking-[0.1em] text-text-metadata transition-colors hover:text-text-heading"
        >
          ← Active Leagues
        </Link>

        {error ? (
          <div className="py-12 text-center">
            <p className="text-[13px] text-text-muted">Unable to load. Try again.</p>
            <button onClick={refetch} className="mt-3 text-[12px] font-[500] text-text-metadata underline underline-offset-2 hover:text-text-heading active:scale-[0.97]">
              Retry
            </button>
          </div>
        ) : isLoading ? (
          <Skeleton />
        ) : !league ? (
          <p className="py-12 text-center text-[13px] text-text-muted">League not found.</p>
        ) : (
          <div className="space-y-10">
            {/* Header */}
            <div>
              <h1 className="font-sans text-[30px] font-[700] leading-tight text-text-heading md:text-[38px]">
                {league.name}
              </h1>
              {league.creator_label_name && (
                <p className="mt-1 font-sans text-[13px] text-text-metadata">
                  by {league.creator_label_name}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-4">
                <span
                  className="font-sans text-[12px] font-[500]"
                  style={{
                    color: league.status === 'ACTIVE'
                      ? 'var(--color-brand-accent)'
                      : 'var(--color-text-metadata)',
                  }}
                >
                  {STATUS_LABELS[league.status] ?? league.status}
                  {league.status === 'ACTIVE' && league.current_cycle
                    ? ` — Cycle ${league.current_cycle}`
                    : ''}
                </span>
                <span className="text-[12px] text-text-metadata">
                  {FORMAT_DISPLAY[league.format]}
                </span>
                <span
                  className="font-sans text-[12px] text-text-metadata"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {league.member_count} / {league.max_competitors} labels
                </span>
              </div>
            </div>

            {/* Join CTA */}
            {canJoin && (
              <div>
                {joinError && (
                  <p className="mb-2 text-[12px] text-red-400">{joinError}</p>
                )}
                <button
                  type="button"
                  disabled={joining}
                  onClick={handleJoin}
                  className="rounded-full bg-brand-accent px-8 py-3 text-[13px] font-[700] uppercase tracking-[0.1em] text-bg-base transition-opacity hover:opacity-90 active:scale-[0.97] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
                >
                  {joining ? 'Joining...' : 'Join This League'}
                </button>
              </div>
            )}

            {/* Roster builder — shown after joining */}
            {isMember && (
              <div>
                <h2 className="mb-4 font-sans text-[13px] font-[700] uppercase tracking-[0.1em] text-text-metadata">
                  Your Roster
                </h2>
                <RosterBuilder
                  format={league.format}
                  leagueId={league.id}
                  currentCycle={league.current_cycle}
                  legacyArtists={legacyArtists}
                  existingRoster={league.roster}
                  onLocked={refetch}
                />
              </div>
            )}

            {/* Standings */}
            <div>
              <h2 className="mb-4 font-sans text-[13px] font-[700] uppercase tracking-[0.1em] text-text-metadata">
                Standings
              </h2>
              {!league.standings || league.standings.length === 0 ? (
                <p className="text-[13px] text-text-muted">
                  Standings update after the first Cycle locks.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-border-default">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="border-b border-border-subtle">
                        {['Rank', 'Label', 'Cycle Score', 'Total Score'].map((h) => (
                          <th
                            key={h}
                            className="px-4 py-3 text-left text-[10px] font-[600] uppercase tracking-[0.1em] text-text-metadata first:pl-5 last:pr-5"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {league.standings.map((entry) => (
                        <tr
                          key={entry.rank}
                          className="border-b border-border-subtle last:border-0 hover:bg-bg-elevated/50 transition-colors"
                        >
                          <td
                            className="px-4 py-3 pl-5 text-[13px] font-[700] text-text-heading"
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {entry.rank}
                          </td>
                          <td className="px-4 py-3 text-[13px] text-text-heading">
                            {entry.label_name}
                          </td>
                          <td
                            className="px-4 py-3 text-[13px] text-text-secondary"
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {entry.cycle_score.toFixed(2)}
                          </td>
                          <td
                            className="px-4 py-3 pr-5 text-[13px] font-[600] text-text-heading"
                            style={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {entry.total_score.toFixed(2)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
