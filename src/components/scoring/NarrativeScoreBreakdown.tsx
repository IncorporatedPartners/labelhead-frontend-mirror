import React from 'react';
import { motion } from 'motion/react';
import InfoTooltip from '../ui/InfoTooltip';

// Color constants matching ArtistProfilePage's ScoreRow
const C = {
  elev: '#1A1A1A',
  border: '#222222',
  green: '#00C48C',
};

interface NarrativeScoreBreakdownProps {
  contribution: number;
  maxValue?: number;
  /** Animation stagger index — set to 3 to follow Acceleration(0), Cultural Gravity(1), Longevity(2) */
  index?: number;
  /** 'shadow' means narrative is visible but not affecting live scoring */
  scoringMode?: string;
}

/**
 * Narrative contribution row matching the existing ScoreRow pattern.
 * Designed to slot directly below the Longevity row in the Scoring Breakdown section.
 */
export const NarrativeScoreBreakdown: React.FC<NarrativeScoreBreakdownProps> = ({
  contribution,
  maxValue = 10,
  index = 3,
  scoringMode,
}) => {
  const isEmpty = contribution <= 0;
  const pct = isEmpty ? 0 : Math.min(100, Math.max(0, (contribution / maxValue) * 100));

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.1 }}
      className="rounded-lg p-4 mb-2"
      style={{
        background: C.elev,
        border: `1px solid ${C.border}`,
        opacity: isEmpty ? 0.55 : 1,
      }}
    >
      <div className="grid grid-cols-1 gap-2 items-center md:grid-cols-[1fr_200px] md:gap-4">
        <div>
          <div className="text-[13px] font-bold uppercase tracking-[0.08em] text-text-primary mb-1 flex items-center gap-1.5">
            Narrative
            <InfoTooltip content="Short-horizon contribution from meaningful media and cultural events. Decays over time unless reinforced by downstream data." />
          </div>
          <div
            className="text-[28px] font-bold tabular-nums mb-1"
            style={{ color: isEmpty ? '#555555' : C.green }}
          >
            {isEmpty ? '0.0' : `+${contribution.toFixed(1)}`}
          </div>
          <div className="text-[11px] text-text-metadata">
            {isEmpty
              ? 'No narrative events this cycle'
              : scoringMode === 'shadow'
                ? 'Narrative detected — shadow mode, not in live scoring'
                : 'Contribution from media/cultural events this cycle'}
          </div>
        </div>
        <div>
          <div
            className="w-full h-1 rounded-full overflow-hidden mb-2"
            style={{ background: C.border }}
          >
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.6, delay: index * 0.1 }}
              className="h-full rounded-full"
              style={{ background: C.green }}
            />
          </div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-text-metadata">
            {contribution > 0 ? `+${contribution.toFixed(1)} this cycle` : 'No activity'}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
