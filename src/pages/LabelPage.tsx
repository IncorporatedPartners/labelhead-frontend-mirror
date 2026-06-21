import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CallRecord } from '../components/competition/CallRecord';
import { FoundingSeasonMark } from '../components/competition/FoundingSeasonMark';
import { fetchCurrentRoster } from '../lib/api';
import { getCallRecord } from '../lib/competitionApi';
import type { CallRecordResponse } from '../types/competition';

/**
 * The label page = the portfolio of Calls. LIVE (FE-02): resolve the user's roster via
 * GET /api/rosters/current, then fan GET /api/picks/:pickId/call (§6.5) over each active
 * slot's ledgerEntryId. Every signed artist renders as a Call Record (T1); the header
 * carries the permanent Founding Season mark (T7, unconditional per F3).
 */
type State =
  | { kind: 'loading' }
  | { kind: 'auth' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; calls: CallRecordResponse[] };

export const LabelPage: React.FC = () => {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const current = await fetchCurrentRoster();
        const pickIds = (current.slots ?? []).map((s) => s.ledgerEntryId).filter(Boolean);
        const calls = (await Promise.all(
          pickIds.map((id) => getCallRecord(id).catch(() => null)),
        )).filter((c): c is CallRecordResponse => c !== null);
        if (!cancelled) setState({ kind: 'ready', calls });
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Failed to load label';
        if (!cancelled) setState(/auth|401|Authentication/i.test(msg) ? { kind: 'auth' } : { kind: 'error', message: msg });
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const imprint = state.kind === 'ready' ? state.calls[0]?.imprintName ?? 'Your label' : 'Your label';

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <header className="border-b border-border-default pb-6">
        <div className="flex items-center gap-3">
          <FoundingSeasonMark />
        </div>
        <h1 className="mt-2 text-[30px] font-[700] leading-tight text-text-heading sm:text-[38px]">{imprint}</h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-text-secondary">
          The portfolio of Calls. Every signed artist, the ownership it was called at, and where it
          stands now. Each card travels on its own.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-[12px]">
          <Link to="/settlement" className="inline-flex items-center gap-1.5 rounded-full border border-border-default bg-bg-elevated px-3.5 py-2 font-[600] text-text-secondary transition-[transform,border-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-border-hover hover:text-text-heading active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent">
            Settlement ledger <ArrowRight size={13} strokeWidth={2} />
          </Link>
          <Link to="/standings" className="inline-flex items-center gap-1.5 rounded-full border border-border-default bg-bg-elevated px-3.5 py-2 font-[600] text-text-secondary transition-[transform,border-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-border-hover hover:text-text-heading active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent">
            The standings <ArrowRight size={13} strokeWidth={2} />
          </Link>
        </div>
      </header>

      {state.kind === 'loading' && <p className="mt-8 text-[13px] text-text-muted">Loading your Calls…</p>}

      {state.kind === 'auth' && (
        <div className="mt-8 rounded-[18px] border border-border-default bg-bg-card p-6 text-center">
          <p className="text-[14px] text-text-secondary">Sign in to see your portfolio of Calls.</p>
          <Link to="/login" className="mt-3 inline-block rounded-full bg-brand-accent px-4 py-2 text-[13px] font-[700] text-bg-base active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent">
            Sign in
          </Link>
        </div>
      )}

      {state.kind === 'error' && (
        <p className="mt-8 text-[13px] text-text-secondary">Couldn&apos;t load your Calls: {state.message}</p>
      )}

      {state.kind === 'ready' && (
        <section className="mt-8" aria-label="Portfolio of Calls">
          <h2 className="mb-4 text-[12px] font-[700] uppercase tracking-[0.14em] text-text-metadata">
            Signed artists · {state.calls.length} {state.calls.length === 1 ? 'Call' : 'Calls'}
          </h2>
          {state.calls.length === 0 ? (
            <div className="rounded-[18px] border border-border-default bg-bg-card p-6 text-[13px] text-text-muted">
              No Calls yet. Sign an artist from the <Link to="/pool" className="text-brand-accent">draft pool</Link> to start your portfolio.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {state.calls.map((call) => (
                <CallRecord key={call.artistId} record={call} />
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
};
