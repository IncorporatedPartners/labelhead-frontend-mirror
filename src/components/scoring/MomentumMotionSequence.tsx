import React from 'react';
import InfoTooltip from '../ui/InfoTooltip';

/**
 * Renders the canonical three-layer scoring sequence from the v3 scoring contract §5:
 *
 *   Momentum Score   (the artist's real cultural momentum)
 *   A&R Alpha ×      (per-pick competitive modifier)
 *   Motion Score     (Momentum × A&R Alpha — leaderboard currency)
 *
 * Presented as a conversion sequence, never as two peer scores.
 * "Momentum measures the artist. Motion measures the label."
 *
 * The `basis` prop distinguishes the two A&R Alpha contexts (contract §4.1):
 *  - 'forward'  — draft-pool / pre-pick estimate ("if you pick now").
 *  - 'realized' — the realized A&R Alpha of an existing roster pick.
 */
export type ArAlphaBasisMode = 'forward' | 'realized';

interface MomentumMotionSequenceProps {
  momentumScore: number;
  arAlpha: number | null;
  motionScore: number | null;
  basis?: ArAlphaBasisMode;
  /** When true, render the master phrase beneath the sequence. */
  showTagline?: boolean;
  className?: string;
}

const fmtScore = (v: number) => v.toFixed(1);
const fmtAlpha = (v: number) => `${v.toFixed(2)}×`;

/** Short qualitative read on the A&R Alpha multiplier. */
const alphaSummary = (alpha: number): string => {
  if (alpha >= 1.25) return 'Early, low-ownership conviction';
  if (alpha >= 1.0) return 'Ahead of the market';
  if (alpha >= 0.75) return 'Near market consensus';
  return 'Widely owned';
};

export const MomentumMotionSequence: React.FC<MomentumMotionSequenceProps> = ({
  momentumScore,
  arAlpha,
  motionScore,
  basis = 'forward',
  showTagline = true,
  className,
}) => {
  const hasCompetitionLayer = arAlpha != null && motionScore != null;
  const alphaLabel = basis === 'forward' ? 'A&R Alpha (if you pick now)' : 'A&R Alpha';

  return (
    <div className={className}>
      <div className="flex flex-col gap-2">
        {/* Momentum — the artist */}
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
            Momentum Score{' '}
            <InfoTooltip content="The artist's real cultural momentum — Acceleration (40%) + Cultural Gravity (35%) + Longevity (25%). External data only; competition-agnostic." />
          </span>
          <span className="text-[15px] font-[700] tabular-nums text-text-heading">
            {fmtScore(momentumScore)}
          </span>
        </div>

        {hasCompetitionLayer && (
          <>
            {/* A&R Alpha — the competitive modifier */}
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                {alphaLabel}{' '}
                <InfoTooltip
                  content={
                    basis === 'forward'
                      ? 'A forward-looking estimate: the A&R Alpha a pick made right now would earn, given current ownership saturation. Not the realized value of an existing pick.'
                      : 'The realized A&R Alpha for this pick — captured from ownership saturation at the moment it was made. 1.0 is neutral; lower ownership earns a higher multiplier.'
                  }
                />
              </span>
              <span className="text-[15px] font-[700] tabular-nums text-brand-accent">
                {fmtAlpha(arAlpha)}
              </span>
            </div>
            <div className="text-[10px] text-text-muted">{alphaSummary(arAlpha)}</div>

            {/* Motion — the label */}
            <div className="mt-1 flex items-center justify-between border-t border-border-subtle pt-2">
              <span className="text-[11px] font-[700] uppercase tracking-[0.1em] text-text-heading">
                Motion Score{' '}
                <InfoTooltip content="Momentum Score × A&R Alpha. The leaderboard currency — what this pick is worth to your roster this Cycle." />
              </span>
              <span className="text-[18px] font-[800] tabular-nums text-text-heading">
                {fmtScore(motionScore)}
              </span>
            </div>
          </>
        )}
      </div>

      {showTagline && (
        <p className="mt-3 text-[11px] leading-relaxed text-text-muted">
          Momentum measures the artist. Motion measures the label.
        </p>
      )}
    </div>
  );
};
