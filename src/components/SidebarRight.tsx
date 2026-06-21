import React from 'react';
import { Clock, ListChecks, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useMyAnalytics } from '../hooks/useUserScores';
import { formatTimeUntilLock } from '../lib/constants';
import { StatValue } from './ui/StatValue';

export const SidebarRight: React.FC = () => {
  const { profile } = useAuth();
  const { rank, totalScore, loading: scoreLoading, error: scoreError } = useMyAnalytics();

  // User's label name from profile
  const labelName = profile?.display_name || profile?.handle || 'Your Label';

  // Empty queue - real queue data not yet implemented
  const queuedArtists: never[] = [];

  // Empty signals - real signals data not yet implemented
  const signals: never[] = [];

  return (
    <aside className="flex h-full w-[320px] flex-col gap-8 overflow-y-auto rounded-[24px] border border-[#222222] bg-[#141414] p-6 custom-scrollbar">
      <div className="flex items-center justify-between rounded-xl border border-[#00E5FF]/20 bg-[#00E5FF]/5 p-4 transition-all duration-300 hover:border-[#2A2A2A] hover:shadow-[0_10px_28px_rgba(0,229,255,0.045)]">
        <div className="flex items-center gap-2 text-[10px] font-[700] uppercase tracking-[0.14em] text-[#00E5FF]">
          <Clock className="h-3.5 w-3.5" />
          Roster Lock
        </div>
        <div className="text-[13px] font-[700] tabular-nums text-[#00E5FF]">{formatTimeUntilLock()}</div>
      </div>

      <section>
        <h3 className="mb-[14px] text-[9px] uppercase tracking-[3px] text-[#666666]">Label Summary</h3>
        <div className="rounded-xl border border-[#222222] bg-[#111111] p-5 transition-all duration-300 hover:border-[#2A2A2A] hover:shadow-[0_10px_28px_rgba(0,229,255,0.045)]">
          <div className="mb-1 text-[10px] uppercase tracking-[0.14em] text-[#555555]">Label</div>
          <div className="mb-4 truncate text-[15px] font-[600] text-[#F0F0F0]">{labelName}</div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="mb-1 text-[9px] uppercase tracking-[3px] text-[#666666]">Rank</div>
              <div className="text-[24px] font-[700] leading-none tabular-nums text-[#F0F0F0]">
                <StatValue loading={scoreLoading} error={scoreError} value={rank} format={(v) => `#${v}`} skeletonWidth="2rem" />
              </div>
            </div>
            <div className="text-right">
              <div className="mb-1 text-[9px] uppercase tracking-[3px] text-[#666666]">Points</div>
              <div className="text-[24px] font-[700] leading-none tabular-nums text-[#F0F0F0]">
                <StatValue loading={scoreLoading} error={scoreError} value={totalScore} format={(v) => v.toLocaleString()} skeletonWidth="3rem" />
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-white/5 pt-3">
            <span className="text-[10px] uppercase tracking-[0.14em] text-[#555555]">Today</span>
            <span className="text-[13px] font-[700] tabular-nums text-[#00E5FF]">
              <StatValue loading={scoreLoading} error={scoreError} value={totalScore} format={(v) => `+${v}`} skeletonWidth="2.5rem" />
            </span>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-[14px] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ListChecks className="h-3.5 w-3.5 text-[#666666]" />
            <h3 className="text-[9px] uppercase tracking-[3px] text-[#666666]">Signing Queue</h3>
          </div>
          <span className="rounded bg-[#1A1A1A] px-1.5 py-0.5 text-[9px] font-[600] tabular-nums text-[#666666]">{queuedArtists.length}</span>
        </div>
        <div className="flex flex-col gap-3">
          {queuedArtists.length === 0 && (
            <div className="rounded-xl border border-dashed border-white/5 py-6 text-center text-[10px] uppercase tracking-[0.14em] text-[#444444]">
              No artists queued.
            </div>
          )}
        </div>
      </section>

      <section className="mt-auto">
        <div className="mb-[14px] flex items-center gap-2">
          <Zap className="h-3.5 w-3.5 text-[#00E5FF]" />
          <h3 className="text-[9px] uppercase tracking-[3px] text-[#666666]">Signals</h3>
        </div>

        <div className="flex flex-col gap-4">
          {signals.length === 0 && (
            <div style={{
              fontSize: 9,
              color: '#444',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              padding: '12px 0',
              textAlign: 'center',
            }}>
              Signals load after first scoring cycle.
            </div>
          )}
        </div>
      </section>
    </aside>
  );
};
