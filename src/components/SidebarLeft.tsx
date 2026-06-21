import React from 'react';
import { ChevronDown, Eye, Radar } from 'lucide-react';

export const SidebarLeft: React.FC = () => {
  // Empty arrays - real data not yet implemented
  const radarArtists: never[] = [];
  const watchlistArtists: never[] = [];

  return (
    <aside className="flex h-full w-[280px] flex-col gap-8 overflow-y-auto rounded-[24px] border border-[#222222] bg-[#141414] p-6 custom-scrollbar">
      <section>
        <h3 className="mb-[14px] text-[9px] uppercase tracking-[3px] text-[#666666]">Scout Filters</h3>
        <div className="flex flex-col gap-2">
          {['HIGH MOMENTUM', 'EARLY DISCOVERY', 'ANALYST PICKS'].map((filter) => (
            <button
              key={filter}
              className="flex w-full items-center justify-between rounded-xl border border-[#222222] bg-[#111111] px-3 py-2.5 text-[11px] font-[600] uppercase tracking-[0.1em] text-[#F0F0F0] transition-all duration-300 hover:border-[#2A2A2A] hover:shadow-[0_0_18px_rgba(0,229,255,0.08)]"
            >
              {filter}
              <ChevronDown className="h-3.5 w-3.5 text-[#555555]" />
            </button>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-[14px] flex items-center gap-2">
          <Radar className="h-3.5 w-3.5 text-[#00E5FF]" />
          <h3 className="text-[9px] uppercase tracking-[3px] text-[#00E5FF]">Momentum Radar</h3>
        </div>
        <div className="flex flex-col gap-3">
          {radarArtists.length === 0 && (
            <div style={{
              fontSize: 9,
              color: '#444',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              padding: '12px 0',
              textAlign: 'center',
            }}>
              LOADING RADAR...
            </div>
          )}
        </div>
      </section>

      <section className="mt-auto">
        <div className="mb-[14px] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Eye className="h-3.5 w-3.5 text-[#666666]" />
            <h3 className="text-[9px] uppercase tracking-[3px] text-[#666666]">Watchlist</h3>
          </div>
          <span className="rounded bg-[#1A1A1A] px-1.5 py-0.5 text-[9px] font-[600] tabular-nums text-[#666666]">{watchlistArtists.length}</span>
        </div>

        <div className="flex flex-col gap-2">
          {watchlistArtists.length === 0 && (
            <div style={{
              fontSize: 9,
              color: '#444',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              padding: '12px 0',
              textAlign: 'center',
            }}>
              Add artists from the market.
            </div>
          )}
        </div>
      </section>
    </aside>
  );
};
