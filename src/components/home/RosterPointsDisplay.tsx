import React, { useEffect, useRef, useState } from 'react';
import type { RosterWindowScore } from '../../types/window';
import { StatValue } from '../ui/StatValue';

interface RosterPointsDisplayProps {
  currentWindowScore: RosterWindowScore | undefined;
  allWindowScores: RosterWindowScore[];
  /** Fallback projected score from roster momentum when no scored window exists yet */
  projectedWindowScore?: number;
  // FE-03 P0-2: fetch status from the roster context. While the roster/window data
  // is still resolving, the projection basis is empty and the computed points would
  // read "+0.0" — a placeholder, not a real zero. Gate the numerics on this instead.
  loading?: boolean;
  error?: boolean | string | null;
}

function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

const RosterPointsDisplay: React.FC<RosterPointsDisplayProps> = ({
  currentWindowScore,
  allWindowScores,
  projectedWindowScore = 0,
  loading = false,
  error = null,
}) => {
  const rawWindowPoints = currentWindowScore?.total_points ?? 0;
  const isProjected = rawWindowPoints === 0 && projectedWindowScore > 0;
  const windowPoints = isProjected ? Math.round(projectedWindowScore * 10) / 10 : rawWindowPoints;

  // Cycle total = sum of all window total_points
  const targetCycleTotal = allWindowScores.reduce(
    (sum, ws) => sum + ws.total_points,
    0,
  );

  const [displayedCycleTotal, setDisplayedCycleTotal] = useState(targetCycleTotal);
  const prevCycleTotal = useRef(targetCycleTotal);
  const animRef = useRef<number | null>(null);

  // Count-up animation when cycle total changes
  useEffect(() => {
    const from = prevCycleTotal.current;
    const to = targetCycleTotal;
    prevCycleTotal.current = to;

    if (Math.abs(from - to) < 0.05) {
      setDisplayedCycleTotal(to);
      return;
    }

    const duration = 800;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(elapsed / duration, 1);
      const eased = easeOutQuart(t);
      setDisplayedCycleTotal(from + (to - from) * eased);
      if (t < 1) {
        animRef.current = requestAnimationFrame(animate);
      }
    };

    animRef.current = requestAnimationFrame(animate);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [targetCycleTotal]);

  return (
    <div>
      {/* Window points */}
      <div
        className={`text-[32px] font-[700] tabular-nums ${
          windowPoints > 0
            ? 'text-brand-accent'
            : windowPoints < 0
              ? 'text-brand-negative'
              : 'text-text-muted'
        }`}
      >
        {/* StatValue gates on fetch status: skeleton while loading, error glyph on
            failure — never the placeholder "+0.0". A real/projected value (incl. a
            genuine 0 for an empty roster) renders normally. */}
        <StatValue
          loading={loading}
          error={error}
          value={windowPoints}
          format={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`}
          skeletonWidth="4.5rem"
        />
      </div>
      <div
        className="text-[11px] font-[600] uppercase tracking-[0.08em] text-text-metadata"
        style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
      >
        {/* FE-03 currency ruling: a projection is a Momentum sum → "Projected Momentum";
            a scored window is server Motion-derived → "pts". */}
        {isProjected ? 'projected momentum' : 'pts this window'}
      </div>

      {/* Cycle total */}
      <div className="mt-3">
        <div
          className={`text-[20px] font-[700] tabular-nums ${
            displayedCycleTotal > 0
              ? 'text-text-heading'
              : displayedCycleTotal < 0
                ? 'text-brand-negative'
                : 'text-text-muted'
          }`}
          style={{ opacity: 0.7 }}
        >
          <StatValue
            loading={loading}
            error={error}
            value={displayedCycleTotal}
            format={(v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`}
            skeletonWidth="3rem"
          />
        </div>
        <div
          className="text-[11px] font-[600] uppercase tracking-[0.08em] text-text-metadata"
          style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
        >
          pts this cycle
        </div>
      </div>
    </div>
  );
};

export default RosterPointsDisplay;
