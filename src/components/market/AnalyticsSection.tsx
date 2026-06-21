import React from 'react';
import { TrendingDown, TrendingUp } from 'lucide-react';
import {
  STAFF_COLORS,
  getStaffMember,
  type AnalyticsBriefing,
} from '../../data/staffBriefing';
import { marketGlowTier1Class, marketSectionLabelClass, staffAvatarStyle } from './designSystem';
import { StatValue } from '../ui/StatValue';

interface AnalyticsSectionProps {
  analytics: AnalyticsBriefing;
  // FE-03 P0-2: fetch status from useMarcusBriefing — drives StatValue, never the value.
  loading?: boolean;
  error?: boolean | string | null;
}

const STANCE_STYLES = {
  BULLISH: { bg: 'rgba(0,229,255,0.1)', border: 'rgba(0,229,255,0.22)', color: '#00E5FF' },
  CAUTIOUS: { bg: 'rgba(250,199,117,0.12)', border: 'rgba(250,199,117,0.22)', color: '#FAC775' },
  FLAG: { bg: 'rgba(255,77,77,0.12)', border: 'rgba(255,77,77,0.22)', color: '#FF4D4D' },
  NEUTRAL: { bg: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.12)', color: '#B4B4B4' },
};

export const AnalyticsSection: React.FC<AnalyticsSectionProps> = ({ analytics, loading, error }) => {
  const anStaff = getStaffMember('an');
  const color = STAFF_COLORS.an;

  return (
    <section className="space-y-6">
      {/* Section header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full"
            style={staffAvatarStyle(color)}
          >
            <span className="text-[13px] font-[700]" style={{ color }}>
              M
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className={marketSectionLabelClass} style={{ color }}>
                Analytics
              </span>
              <span className="text-[10px] text-[#555555]">•</span>
              <span className="text-[11px] font-[600] uppercase tracking-[0.08em] text-[#888888]">
                Label Performance
              </span>
            </div>
            <div className="mt-1 text-[12px] text-[#666666]">
              {anStaff?.name} • Cycle breakdown
            </div>
          </div>
        </div>
        <span className="text-[11px] font-[600] uppercase tracking-[0.08em] text-[#555555]">
          Updated 4h ago
        </span>
      </div>

      {/* Stats grid */}
      <div className="grid gap-4 md:grid-cols-3">
        <div
          className={`rounded-[18px] bg-[#111111] px-5 py-5 ${marketGlowTier1Class}`}
          style={{ boxShadow: 'inset 0 0 0 0.5px #222222' }}
        >
          <div className={marketSectionLabelClass}>Label Rank</div>
          <div className="mt-3 text-[30px] font-[700] tabular-nums text-[#00E5FF]">
            <StatValue loading={loading} error={error} value={analytics.labelRank} format={(v) => `#${v}`} skeletonWidth="3rem" />
          </div>
        </div>
        <div
          className={`rounded-[18px] bg-[#111111] px-5 py-5 ${marketGlowTier1Class}`}
          style={{ boxShadow: 'inset 0 0 0 0.5px #222222' }}
        >
          <div className={marketSectionLabelClass}>Season Points</div>
          <div className="mt-3 flex items-center gap-3">
            <span className="text-[30px] font-[700] tabular-nums text-[#F0F0F0]">
              <StatValue loading={loading} error={error} value={analytics.seasonPoints} format={(v) => v.toLocaleString()} skeletonWidth="4rem" />
            </span>
            {/* Delta chip only when a real delta is loaded — never a placeholder/zero arrow. */}
            {!loading && !error && analytics.weeklyDelta != null && (
              <span
                className={`inline-flex items-center gap-1 text-[13px] font-[700] tabular-nums ${analytics.weeklyDelta > 0 ? 'text-[#00E5FF]' : 'text-[#FF4D4D]'}`}
              >
                {analytics.weeklyDelta > 0 ? (
                  <TrendingUp className="h-3.5 w-3.5" />
                ) : (
                  <TrendingDown className="h-3.5 w-3.5" />
                )}
                {analytics.weeklyDelta > 0 ? '+' : ''}
                {analytics.weeklyDelta}
              </span>
            )}
          </div>
        </div>
        <div
          className={`rounded-[18px] bg-[#111111] px-5 py-5 ${marketGlowTier1Class}`}
          style={{ boxShadow: 'inset 0 0 0 0.5px #222222' }}
        >
          <div className={marketSectionLabelClass}>Avg Multiplier</div>
          <div className="mt-3 flex items-center gap-3">
            <span className="text-[30px] font-[700] tabular-nums text-[#F0F0F0]">
              <StatValue loading={loading} error={error} value={analytics.avgMultiplier} format={(v) => `${v.toFixed(2)}x`} skeletonWidth="3.5rem" />
            </span>
            {/* multiplierDelta has no data source (always 0) — suppress the stray "+0.00". */}
            {analytics.multiplierDelta !== 0 && (
              <span
                className={`text-[13px] font-[700] tabular-nums ${analytics.multiplierDelta > 0 ? 'text-[#00E5FF]' : 'text-[#FF4D4D]'}`}
              >
                {analytics.multiplierDelta > 0 ? '+' : ''}
                {analytics.multiplierDelta.toFixed(2)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Staff note */}
      {analytics.staffNote && (
        <div
          className={`rounded-[18px] bg-[#141414] px-5 py-4 ${marketGlowTier1Class}`}
          style={{ boxShadow: 'inset 0 0 0 0.5px rgba(250,199,117,0.16)' }}
        >
          <div className="flex items-center gap-2">
            <span
              className="rounded-full px-2.5 py-1 text-[9px] font-[700] uppercase tracking-[0.08em]"
              style={{
                background: STANCE_STYLES[analytics.staffNote.stance].bg,
                boxShadow: `inset 0 0 0 0.5px ${STANCE_STYLES[analytics.staffNote.stance].border}`,
                color: STANCE_STYLES[analytics.staffNote.stance].color,
              }}
            >
              {analytics.staffNote.stance}
            </span>
            <span className="text-[12px] text-[#888888]">
              on {analytics.staffNote.artistName}
            </span>
          </div>
          <p className="mt-3 text-[13px] leading-7 text-[#A6A6A6]">
            {analytics.staffNote.text}
          </p>
        </div>
      )}

      {/* Narrative brief */}
      <div
        className={`rounded-[18px] bg-[#141414] px-5 py-5 ${marketGlowTier1Class}`}
        style={{ boxShadow: 'inset 0 0 0 0.5px rgba(250,199,117,0.16)' }}
      >
        <div className={marketSectionLabelClass} style={{ color }}>
          Marcus Webb Brief
        </div>
        <div className="mt-4 space-y-4">
          {analytics.narrativeBrief.length > 0 ? (
            analytics.narrativeBrief.map((paragraph, i) => (
              <p key={i} className="text-[14px] leading-7 text-[#A6A6A6]">
                {paragraph}
              </p>
            ))
          ) : (
            <p className="text-[14px] leading-7 text-[#666666]">
              {loading ? 'Loading brief…' : error ? 'Brief unavailable.' : 'No brief this cycle.'}
            </p>
          )}
        </div>
      </div>
    </section>
  );
};
