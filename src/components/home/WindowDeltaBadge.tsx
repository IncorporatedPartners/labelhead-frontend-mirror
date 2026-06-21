import React from 'react';
import InfoTooltip from '../ui/InfoTooltip';

interface WindowDeltaBadgeProps {
  compositeScore: number;
  previousScore: number | null;
  releaseAdjusted: boolean;
}

const WindowDeltaBadge: React.FC<WindowDeltaBadgeProps> = ({
  compositeScore,
  previousScore,
  releaseAdjusted,
}) => {
  // Don't render if we don't have a previous score to compare
  if (previousScore === null) return null;

  const diff = compositeScore - previousScore;
  const arrow = diff > 0.5 ? '↑' : diff < -0.5 ? '↓' : '→';

  return (
    <div className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5"
      style={{
        background: 'rgba(0,229,255,0.08)',
        border: '1px solid rgba(0,229,255,0.18)',
      }}
    >
      <span className="text-[13px] font-[700] tabular-nums text-text-heading">
        {releaseAdjusted ? '~' : ''}
        {compositeScore >= 0 ? '+' : ''}
        {compositeScore.toFixed(1)}
      </span>
      <span className="text-[11px] text-text-metadata">{arrow}</span>
      {releaseAdjusted && (
        <InfoTooltip content="Release adjustment applied" />
      )}
    </div>
  );
};

export default WindowDeltaBadge;
