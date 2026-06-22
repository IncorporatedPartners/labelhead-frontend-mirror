import React, { useState, useEffect, useMemo } from 'react';
import { X, Search } from 'lucide-react';
import { useRoster } from '../../context/RosterContext';
import { useArtistsWithMetrics } from '../../hooks/useArtistsWithMetrics';
import { useCurrentWindow, usePendingChanges, submitRosterChange, cancelRosterChange } from '../../hooks/useWindowScoring';
import { useToast } from '../../context/ToastContext';
import { ArtistImage } from '../ArtistImage';
import { useBulkMomentum } from '../../hooks/useBulkMomentum';
import type { ArtistWithMetrics } from '../../lib/api';

interface RosterChangePanelProps {
  isOpen: boolean;
  onClose: () => void;
}

const TIER_FILTERS = ['All', 'Major', 'Rising', 'Inflection', 'Sleeper', 'Watch'] as const;

const RosterChangePanel: React.FC<RosterChangePanelProps> = ({ isOpen, onClose }) => {
  const { roster, rosterArtists } = useRoster();
  const { artists: liveArtists } = useArtistsWithMetrics();
  // Canonical Momentum for the draft pool (corrected composite by DB id).
  const liveIds = useMemo(() => (liveArtists ?? []).map((a) => a.id), [liveArtists]);
  const { momentumById } = useBulkMomentum(liveIds);
  const { data: currentWindow } = useCurrentWindow();
  const { data: pendingChanges } = usePendingChanges(roster?.id);
  const { showToast } = useToast();

  const [releasingArtistId, setReleasingArtistId] = useState<string | null>(null);
  const [selectedAddArtist, setSelectedAddArtist] = useState<ArtistWithMetrics | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTier, setActiveTier] = useState<typeof TIER_FILTERS[number]>('All');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset state when panel closes
  useEffect(() => {
    if (!isOpen) {
      setReleasingArtistId(null);
      setSelectedAddArtist(null);
      setSearchQuery('');
      setActiveTier('All');
    }
  }, [isOpen]);

  // Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  // Filter artists for draft pool
  const filteredArtists = useMemo(() => {
    if (!liveArtists) return [];
    let result = [...liveArtists];

    // Exclude artists already on roster
    const rosterArtistIds = new Set(rosterArtists.map((a) => a.id));
    result = result.filter((a) => !rosterArtistIds.has(a.id));

    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((a) => a.name.toLowerCase().includes(q));
    }

    // Sort by corrected Momentum descending; honest-empty (unscored) sorts last.
    result.sort((a, b) => {
      const mA = momentumById.get(a.id) ?? -Infinity;
      const mB = momentumById.get(b.id) ?? -Infinity;
      return mB - mA;
    });

    return result.slice(0, 50);
  }, [liveArtists, rosterArtists, searchQuery, activeTier, momentumById]);

  const handleConfirm = async () => {
    if (!roster?.id || !releasingArtistId || !selectedAddArtist) return;
    setIsSubmitting(true);
    try {
      const slotIndex = rosterArtists.find((a) => a.id === releasingArtistId)?.slot ?? 0;
      await submitRosterChange(roster.id, releasingArtistId, selectedAddArtist.id, slotIndex);
      showToast('Roster change queued. Takes effect after this Daily.', 'success');
      onClose();
    } catch {
      showToast('Failed to queue roster change.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelPending = async (changeId: string) => {
    if (!roster?.id) return;
    try {
      await cancelRosterChange(roster.id, changeId);
      showToast('Roster change cancelled.', 'info');
    } catch {
      showToast('Failed to cancel roster change.', 'error');
    }
  };

  const closesAtTime = currentWindow?.closes_at
    ? new Date(currentWindow.closes_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 top-14 z-40 transition-opacity duration-300"
          style={{ background: 'rgba(11,11,15,0.65)' }}
          onClick={onClose}
        />
      )}

      {/* Panel */}
      <div
        className="fixed right-0 top-14 z-50 flex h-[calc(100vh-56px)] w-full max-w-[420px] flex-col border-l border-border-default bg-bg-section"
        style={{
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
          <h2
            className="text-[18px] font-[700] text-text-heading"
            style={{ fontFamily: "var(--font-sans)" }}
          >
            Manage Roster
          </h2>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-[rgba(255,255,255,0.06)] hover:text-text-heading"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Section 1: Current Roster */}
          <div className="border-b border-border-subtle px-5 py-4">
            <div
              className="mb-3 text-[10px] font-[600] uppercase tracking-[0.12em] text-text-metadata"
              style={{ fontFamily: "var(--font-sans)" }}
            >
              Current Roster
            </div>
            <div className="space-y-2">
              {rosterArtists.map((artist) => {
                const hasPending = pendingChanges?.some(
                  (c) => c.drop_artist_id === artist.id,
                );
                return (
                  <div
                    key={artist.id}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${
                      releasingArtistId === artist.id
                        ? 'border-brand-negative bg-[rgba(255,77,77,0.08)]'
                        : 'border-border-default bg-bg-card'
                    }`}
                  >
                    <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-border-default">
                      <ArtistImage
                        artistName={artist.name}
                        fallbackImage={artist.image_lg || artist.image_md || artist.image_sm || undefined}
                        size="sm"
                        alt={artist.name}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13px] font-[600] text-text-heading">
                        {artist.name}
                      </div>
                    </div>
                    {hasPending ? (
                      <span className="text-[10px] font-[500] uppercase tracking-[0.06em] text-text-metadata">
                        Pending
                      </span>
                    ) : (
                      <button
                        onClick={() =>
                          setReleasingArtistId(
                            releasingArtistId === artist.id ? null : artist.id,
                          )
                        }
                        className={`rounded-full border px-3 py-1 text-[10px] font-[600] uppercase tracking-[0.06em] transition-colors ${
                          releasingArtistId === artist.id
                            ? 'border-brand-negative bg-brand-negative text-white'
                            : 'border-border-default text-text-muted hover:border-brand-negative hover:text-brand-negative'
                        }`}
                      >
                        Release
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Draft Pool */}
          {releasingArtistId && (
            <div className="px-5 py-4">
              <div
                className="mb-3 text-[10px] font-[600] uppercase tracking-[0.12em] text-text-metadata"
                style={{ fontFamily: "var(--font-sans)" }}
              >
                Sign Replacement
              </div>

              {/* Search */}
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-metadata" />
                <input
                  type="text"
                  placeholder="Search artists..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-lg border border-border-default bg-bg-card py-2 pl-9 pr-3 text-[13px] text-text-heading placeholder:text-text-metadata focus:border-brand-accent focus:outline-none"
                />
              </div>

              {/* Filter chips */}
              <div className="mb-3 flex flex-wrap gap-1.5">
                {TIER_FILTERS.map((tier) => (
                  <button
                    key={tier}
                    onClick={() => setActiveTier(tier)}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-[600] uppercase tracking-[0.06em] transition-colors ${
                      activeTier === tier
                        ? 'bg-brand-accent text-black'
                        : 'border border-border-default bg-bg-card text-text-metadata hover:text-text-heading'
                    }`}
                  >
                    {tier}
                  </button>
                ))}
              </div>

              {/* Artist list */}
              <div className="max-h-[300px] space-y-1 overflow-y-auto">
                {filteredArtists.map((artist) => {
                  const momentum = momentumById.get(artist.id); // honest-empty when unscored
                  return (
                    <button
                      key={artist.id}
                      onClick={() => setSelectedAddArtist(artist)}
                      className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                        selectedAddArtist?.id === artist.id
                          ? 'border-brand-accent bg-[rgba(0,229,255,0.08)]'
                          : 'border-transparent hover:bg-[rgba(255,255,255,0.03)]'
                      }`}
                    >
                      <div className="h-8 w-8 shrink-0 overflow-hidden rounded-lg border border-border-default">
                        <ArtistImage
                          artistName={artist.name}
                          fallbackImage={artist.imageUrl || undefined}
                          size="sm"
                          alt={artist.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-[600] text-text-heading">
                          {artist.name}
                        </div>
                      </div>
                      <div className="shrink-0 text-[13px] font-[700] tabular-nums text-brand-accent">
                        {momentum == null ? '—' : momentum.toFixed(1)}
                      </div>
                      {artist.ownership != null && (
                        <div className="shrink-0 text-[11px] tabular-nums text-text-metadata">
                          {artist.ownership}%
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Confirmation bar */}
        {releasingArtistId && selectedAddArtist && (
          <div className="border-t border-border-subtle px-5 py-4">
            <div className="mb-3 text-[12px] text-text-metadata">
              Drop{' '}
              <span className="font-[600] text-text-heading">
                {rosterArtists.find((a) => a.id === releasingArtistId)?.name}
              </span>{' '}
              → Sign{' '}
              <span className="font-[600] text-text-heading">
                {selectedAddArtist.name}
              </span>
              .{' '}
              {closesAtTime && (
                <span>Takes effect after this Daily locks at {closesAtTime}.</span>
              )}
            </div>
            {pendingChanges && pendingChanges.length > 0 && (
              <div className="mb-3 rounded-lg border border-brand-warning bg-[rgba(255,168,0,0.08)] px-3 py-2 text-[11px] text-brand-warning">
                You already have a change queued. Confirming will replace it.
              </div>
            )}
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setReleasingArtistId(null);
                  setSelectedAddArtist(null);
                }}
                className="flex-1 rounded-lg border border-border-default px-4 py-2 text-[12px] font-[600] text-text-muted transition-colors hover:text-text-heading"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                disabled={isSubmitting}
                className="flex-1 rounded-lg bg-brand-accent px-4 py-2 text-[12px] font-[700] text-black transition-colors hover:bg-brand-accent/90 disabled:opacity-50"
              >
                {isSubmitting ? 'Queuing...' : 'Confirm Change'}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default RosterChangePanel;
