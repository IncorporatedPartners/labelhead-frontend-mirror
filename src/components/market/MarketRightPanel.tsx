import React from 'react';
import { type ArtistSignal } from '../../data/staffBriefing';
import { formatTimeUntilLock } from '../../lib/constants';
import {
  marketGlowTier1Class,
  marketGlowTier3Class,
  marketSectionLabelClass,
} from './designSystem';
import { StatValue } from '../ui/StatValue';

interface MarketRightPanelProps {
  labelName: string;
  // FE-03 P0-2: nullable — null renders "—" via StatValue, never a fake 0.
  labelRank: number | null;
  seasonPoints: number | null;
  weeklyDelta: number | null;
  // Fetch status from useMarcusBriefing — drives StatValue, never the value.
  loading?: boolean;
  error?: boolean | string | null;
  signingQueue: ArtistSignal[];
}

export const MarketRightPanel: React.FC<MarketRightPanelProps> = ({
  labelName,
  labelRank,
  seasonPoints,
  weeklyDelta,
  loading,
  error,
  signingQueue,
}) => {
  const lockCountdown = formatTimeUntilLock();

  return (
    <aside
      className="hidden h-full w-[260px] shrink-0 overflow-y-auto bg-[#0D0D0D] px-4 py-6 2xl:block"
      style={{ boxShadow: 'inset 0.5px 0 0 0 #1A1A1A' }}
    >
      <div className="space-y-4">
        {/* Label Summary - with proper 16px padding */}
        <section
          className={`rounded-[18px] bg-[#111111] p-4 ${marketGlowTier1Class}`}
          style={{ boxShadow: 'inset 0 0 0 0.5px #222222' }}
        >
          <h3 className={marketSectionLabelClass}>Label Summary</h3>
          <div className="mt-4">
            <div className="text-[18px] font-[700] tracking-[-0.02em] text-[#F0F0F0]">
              {labelName}
            </div>
            {/* Stats grid with proper 12px 14px padding on cells */}
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div
                className="rounded-lg"
                style={{ background: '#17171F', padding: '12px 14px' }}
              >
                <div className="text-[10px] font-[600] uppercase tracking-[0.1em] text-[#888888]">
                  Rank
                </div>
                <div className="mt-1 text-[26px] font-[700] tabular-nums text-[#00E5FF]">
                  <StatValue loading={loading} error={error} value={labelRank} format={(v) => `#${v}`} skeletonWidth="2.5rem" />
                </div>
              </div>
              <div
                className="rounded-lg overflow-hidden"
                style={{ background: '#17171F', padding: '12px 14px' }}
              >
                <div className="text-[10px] font-[600] uppercase tracking-[0.1em] text-[#888888]">
                  Season
                </div>
                <div className="mt-1 text-[20px] font-[700] tabular-nums text-[#F0F0F0]">
                  <StatValue loading={loading} error={error} value={seasonPoints} format={(v) => v.toLocaleString()} skeletonWidth="3rem" />
                </div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div
                className="rounded-lg"
                style={{ background: '#17171F', padding: '12px 14px' }}
              >
                <div className="text-[10px] font-[600] uppercase tracking-[0.1em] text-[#888888]">
                  Cycle Delta
                </div>
                <div
                  className={`mt-1 text-[16px] font-[700] tabular-nums ${(weeklyDelta ?? 0) >= 0 ? 'text-[#00E5FF]' : 'text-[#FF4D4D]'}`}
                >
                  <StatValue loading={loading} error={error} value={weeklyDelta} format={(v) => `${v >= 0 ? '+' : ''}${v}`} skeletonWidth="2.5rem" />
                </div>
              </div>
              <div
                className="rounded-lg"
                style={{ background: '#17171F', padding: '12px 14px' }}
              >
                <div className="text-[10px] font-[600] uppercase tracking-[0.1em] text-[#888888]">
                  Roster Lock
                </div>
                <div className="mt-1 text-[14px] font-[700] tabular-nums text-[#F0F0F0]">
                  {lockCountdown}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Signing Queue - with better name truncation */}
        <section
          className={`rounded-[18px] bg-[#111111] p-4 ${marketGlowTier1Class}`}
          style={{ boxShadow: 'inset 0 0 0 0.5px #222222' }}
        >
          <div className="flex items-center justify-between">
            <h3 className={marketSectionLabelClass}>Signing Queue</h3>
            <span
              className="rounded-full bg-[#111111] px-2 py-0.5 text-[10px] font-[700] text-[#888888]"
              style={{ boxShadow: 'inset 0 0 0 0.5px #1A1A1A' }}
            >
              {signingQueue.length}
            </span>
          </div>
          <div className="mt-4 space-y-2">
            {signingQueue.length === 0 ? (
              <div
                className={`rounded-xl px-4 py-5 text-[12px] text-[#666666] ${marketGlowTier1Class}`}
                style={{ background: '#17171F', border: '1px solid rgba(255,255,255,0.07)' }}
              >
                No artists queued.
              </div>
            ) : (
              signingQueue.map((artist) => (
                <div
                  key={artist.id}
                  className={`flex items-center gap-2.5 rounded-xl ${marketGlowTier3Class}`}
                  style={{ background: '#17171F', padding: '8px 10px' }}
                >
                  {/* Thumbnail - 36px */}
                  <div
                    className="h-9 w-9 shrink-0 rounded-md bg-cover bg-center"
                    style={{
                      backgroundImage: `url(${artist.imageUrl})`,
                      border: '1px solid rgba(255,255,255,0.07)',
                    }}
                  />
                  {/* Name + meta - flex 1, min-width 0 for proper truncation */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      className="overflow-hidden text-ellipsis whitespace-nowrap text-[12px] font-[500]"
                      style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#EAEAEA' }}
                    >
                      {artist.name}
                    </div>
                    <div
                      className="mt-0.5 text-[10px]"
                      style={{ color: 'rgba(234,234,234,0.35)' }}
                    >
                      Lead time {artist.windowDays}D
                    </div>
                  </div>
                  {/* Score */}
                  <div
                    className="shrink-0 text-[13px] font-[600]"
                    style={{ color: '#00E5C8' }}
                  >
                    +{(artist.momentumScore ?? 0).toFixed(1)}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

      </div>
    </aside>
  );
};
