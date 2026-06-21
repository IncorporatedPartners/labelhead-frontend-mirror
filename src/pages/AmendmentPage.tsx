import React, { useEffect, useMemo, useState } from 'react';
import { Lock, ArrowUpRight, Check, X, ChevronRight } from 'lucide-react';
import { useRoster } from '../context/RosterContext';
import { fetchAllArtists, type ApiArtist } from '../lib/api';
import { postRosterConfirm } from '../lib/competitionApi';

/**
 * T5 — Roster amendment flow, LIVE (FE-02). The roster comes from RosterContext
 * (GET /api/rosters/current → flat-column projection); movers come from the live
 * /api/artists directory; the swap (drop the chosen flex artist, sign the mover) and
 * the explicit confirm go through the proven §6.2 / §6.3 server-authoritative path.
 * Mobile-first; ≤3 taps + 1 scroll. Errors surface verbatim from the server.
 */
export const AmendmentPage: React.FC = () => {
  const { roster, rosterArtists, isLocked, loading, replaceArtist, refreshRoster } = useRoster();
  const [movers, setMovers] = useState<ApiArtist[]>([]);
  const [pendingMover, setPendingMover] = useState<ApiArtist | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const rosteredIds = useMemo(() => new Set(rosterArtists.map((a) => a.id)), [rosterArtists]);

  useEffect(() => {
    let cancelled = false;
    fetchAllArtists()
      .then((res) => {
        if (cancelled) return;
        const top = res.artists
          .filter((a) => a.signable && !rosteredIds.has(a.id))
          .sort((a, b) => (b.momentumScore ?? b.momentum ?? 0) - (a.momentumScore ?? a.momentum ?? 0))
          .slice(0, 4);
        setMovers(top);
      })
      .catch(() => setMovers([]));
    return () => { cancelled = true; };
  }, [rosteredIds]);

  const flexSlots = rosterArtists.filter((a) => a.slot >= 4); // Founding: slots 4–5 are flex

  // ONE atomic §6.2 replace (never drop+add): the backend swaps in a single
  // transaction. replaceArtist re-reads from the server on every outcome, so a 4xx
  // (e.g. "Roster is full") surfaces as a visible error with no stranded UI state.
  const applySwap = async (flexArtist: { id: string; name: string; slot: number }) => {
    if (!pendingMover) return;
    setBusy(true);
    setError(null);
    setResult(null);
    const pickType = flexArtist.slot <= 3 ? 'core' : 'flex';
    const res = await replaceArtist(flexArtist.id, pendingMover.id, pickType);
    if (res.success) {
      setResult(
        res.batchPending
          ? `${pendingMover.name} in · ${flexArtist.name} out — held in the opening batch, settles at batch close.`
          : `${pendingMover.name} in · ${flexArtist.name} out — captured.`,
      );
    } else {
      setError(res.error || 'Swap failed');
    }
    setBusy(false);
    setPendingMover(null);
  };

  const confirmNoChange = async () => {
    if (!roster) return;
    setBusy(true);
    setError(null);
    try {
      await postRosterConfirm(roster.id);
      setConfirmed(true);
      setResult(null);
      await refreshRoster();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Confirm failed');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return <main className="mx-auto max-w-md px-4 py-6 text-[13px] text-text-muted">Loading your roster…</main>;
  }
  if (!roster) {
    return <main className="mx-auto max-w-md px-4 py-6 text-[13px] text-text-secondary">Sign in to amend your roster.</main>;
  }

  return (
    <main className="mx-auto max-w-md px-4 py-6">
      <header className="mb-4">
        <h1 className="text-[22px] font-[700] leading-tight text-text-heading">Amend roster</h1>
        <p className="mt-1 text-[13px] text-text-secondary">Overnight movers → your flex → swap → confirm.</p>
      </header>

      {result && (
        <div className="mb-4 rounded-[14px] border p-3" style={{ borderColor: 'color-mix(in srgb, var(--color-brand-positive) 40%, var(--color-border-default))' }}>
          <div className="flex items-center gap-2 text-[13px] font-[700] text-text-heading">
            <Check size={15} style={{ color: 'var(--color-brand-positive)' }} /> {result}
          </div>
        </div>
      )}
      {confirmed && !result && (
        <div className="mb-4 rounded-[14px] border border-border-default bg-bg-section/60 p-3 text-[12px] text-text-secondary">
          <Check size={14} className="mr-1 inline" style={{ color: 'var(--color-brand-positive)' }} />
          Roster confirmed for this Cycle. You stay in the field.
        </div>
      )}
      {error && (
        <div className="mb-4 rounded-[14px] border p-3 text-[12px] text-text-secondary" style={{ borderColor: 'color-mix(in srgb, var(--color-brand-negative) 40%, var(--color-border-default))' }}>
          {error}
        </div>
      )}

      {isLocked && (
        <div className="mb-4 rounded-[14px] border border-border-default bg-bg-section/60 p-3 text-[12px] text-text-secondary">
          Roster is locked for this window.
        </div>
      )}

      {/* Slot-picker (tap 2) */}
      {pendingMover && (
        <div className="mb-4 rounded-[16px] border border-brand-accent/40 bg-bg-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[12px] font-[700] uppercase tracking-[0.1em] text-brand-accent">Replace which flex slot?</p>
            <button type="button" onClick={() => setPendingMover(null)} aria-label="Cancel swap" className="text-text-muted active:scale-[0.9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent">
              <X size={16} />
            </button>
          </div>
          <p className="mb-3 text-[13px] text-text-secondary">Bringing in <span className="font-[700] text-text-heading">{pendingMover.name}</span></p>
          <div className="space-y-2">
            {flexSlots.length === 0 && <p className="text-[12px] text-text-muted">No flex slots on your roster yet.</p>}
            {flexSlots.map((slot) => (
              <button
                key={slot.id}
                type="button"
                disabled={busy}
                onClick={() => applySwap({ id: slot.id, name: slot.name, slot: slot.slot })}
                className="flex w-full items-center justify-between rounded-[12px] border border-border-default bg-bg-elevated px-4 py-3 text-left transition-[transform,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] hover:border-border-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent disabled:opacity-60"
              >
                <span className="text-[14px] font-[600] text-text-heading">{slot.name}</span>
                <ChevronRight size={15} className="text-text-muted" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Movers (tap 1) */}
      <section className="mb-5" aria-label="Overnight movers">
        <h2 className="mb-2 text-[11px] font-[700] uppercase tracking-[0.12em] text-text-metadata">Top movers</h2>
        <div className="space-y-2">
          {movers.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={isLocked || busy}
              onClick={() => setPendingMover(m)}
              className="flex w-full items-center justify-between rounded-[14px] border border-border-default bg-bg-card px-4 py-3 text-left transition-[transform,border-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] hover:border-border-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent disabled:opacity-60"
            >
              <div className="min-w-0">
                <div className="text-[15px] font-[700] text-text-heading">{m.name}</div>
                <div className="text-[11px] text-text-muted">{Math.round((m.ownershipPct ?? 0))}% owned</div>
              </div>
              <span className="flex shrink-0 items-center gap-1 text-[13px] font-[700] tabular-nums" style={{ color: 'var(--color-brand-positive)' }}>
                <ArrowUpRight size={14} /> {(m.momentumScore ?? m.momentum ?? 0).toFixed(1)}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Current roster */}
      <section className="mb-6" aria-label="Your roster">
        <h2 className="mb-2 text-[11px] font-[700] uppercase tracking-[0.12em] text-text-metadata">Your roster · 3 core · 2 flex</h2>
        <div className="space-y-2">
          {rosterArtists.map((a) => (
            <div
              key={a.id}
              className={`flex items-center justify-between rounded-[14px] border px-4 py-3 ${
                a.slot <= 3 ? 'border-brand-accent/30 bg-bg-card' : 'border-border-default bg-bg-section/40'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {a.slot <= 3 ? <Lock size={13} className="text-brand-accent" /> : <span className="text-[9px] font-[700] uppercase tracking-[0.1em] text-text-muted">Flex</span>}
                <span className="text-[15px] font-[700] text-text-heading">{a.name}</span>
              </div>
            </div>
          ))}
          {rosterArtists.length === 0 && <p className="text-[12px] text-text-muted">No artists signed yet.</p>}
        </div>
        <p className="mt-2 text-[11px] text-text-muted">
          <Lock size={10} className="mr-1 inline text-brand-accent" /> Core locks weekly — conviction. Flex moves daily — market awareness.
        </p>
      </section>

      <button
        type="button"
        disabled={busy}
        onClick={confirmNoChange}
        className="w-full rounded-full bg-brand-accent px-4 py-3.5 text-[14px] font-[700] text-bg-base transition-[transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-base focus-visible:ring-brand-accent disabled:opacity-60"
      >
        Confirm roster
      </button>
      <p className="mt-2 text-center text-[11px] text-text-muted">
        No changes? Confirm anyway — three unconfirmed Cycles and your roster ages out of the field.
      </p>
    </main>
  );
};
