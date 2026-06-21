import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SettlementLedger } from '../components/competition/SettlementLedger';
import { FoundingSeasonMark } from '../components/competition/FoundingSeasonMark';
import { fetchCurrentRoster } from '../lib/api';
import { getSettlement } from '../lib/competitionApi';
import { formatCycleLabel } from '../utils/cycleFormat';
import type { SettlementResponse } from '../types/competition';

/**
 * Settlement results — LIVE (FE-02). Resolves the user's roster via GET
 * /api/rosters/current (authed), then reads the §6.4 P&L for the target cycle
 * (?cycle=2026-Wxx, default = the roster's current weekId). The firstCycle/empty
 * state (rank/rankDelta/componentDeltas null) renders honestly via SettlementLedger
 * (F2) — never fabricated zeros.
 */
type State =
  | { kind: 'loading' }
  | { kind: 'auth' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; data: SettlementResponse };

export const SettlementPage: React.FC = () => {
  const [params] = useSearchParams();
  const cycleOverride = params.get('cycle');
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const current = await fetchCurrentRoster(); // 401 → caught below
        const cycleId = cycleOverride || current.weekId;
        if (!cycleId) {
          if (!cancelled) setState({ kind: 'error', message: 'No cycle to settle yet.' });
          return;
        }
        const data = await getSettlement(current.rosterId, cycleId);
        if (!cancelled) setState({ kind: 'ready', data });
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Failed to load settlement';
        if (!cancelled) setState(/auth|401|Authentication/i.test(msg) ? { kind: 'auth' } : { kind: 'error', message: msg });
      }
    })();
    return () => { cancelled = true; };
  }, [cycleOverride]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <header className="mb-6">
        <div className="flex items-center gap-3">
          <FoundingSeasonMark />
        </div>
        <h1 className="mt-2 text-[26px] font-[700] leading-tight text-text-heading sm:text-[32px]">
          {state.kind === 'ready' ? `${formatCycleLabel(state.data.cycleId)} settlement` : 'Settlement'}
        </h1>
        <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-text-secondary">
          Per-pick P&amp;L. Read the vs-field-median column first — it tells you which Calls beat the
          median holder and which to amend Monday.
        </p>
      </header>

      {state.kind === 'loading' && <div className="text-[13px] text-text-muted">Loading your settlement…</div>}

      {state.kind === 'auth' && (
        <div className="rounded-[18px] border border-border-default bg-bg-card p-6 text-center">
          <p className="text-[14px] text-text-secondary">Sign in to view your settlement ledger.</p>
          <Link
            to="/login"
            className="mt-3 inline-block rounded-full bg-brand-accent px-4 py-2 text-[13px] font-[700] text-bg-base active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          >
            Sign in
          </Link>
        </div>
      )}

      {state.kind === 'error' && (
        <div className="rounded-[14px] border border-border-default bg-bg-section/60 p-4 text-[13px] text-text-secondary">
          Couldn&apos;t load settlement: {state.message}
        </div>
      )}

      {state.kind === 'ready' && <SettlementLedger data={state.data} />}
    </main>
  );
};
