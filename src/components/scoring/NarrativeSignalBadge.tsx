import React from 'react';
import type { NarrativeEventStatus, ConfidenceBand } from '../../types/narrative';

interface NarrativeSignalBadgeProps {
  currentContribution: number;
  status: NarrativeEventStatus;
  confidenceBand: ConfidenceBand;
  compact?: boolean;
}

const STATUS_CONFIG: Record<NarrativeEventStatus, {
  label: string;
  color: string;
  bgAlpha: string;
  borderAlpha: string;
  dotPulse: boolean;
}> = {
  active: {
    label: 'NARRATIVE SPIKE',
    color: '#00C48C',
    bgAlpha: '0.08',
    borderAlpha: '0.22',
    dotPulse: true,
  },
  decaying: {
    label: 'PRESS FADING',
    color: '#888888',
    bgAlpha: '0.05',
    borderAlpha: '0.12',
    dotPulse: false,
  },
  confirmed: {
    label: 'CONFIRMED',
    color: '#00C48C',
    bgAlpha: '0.08',
    borderAlpha: '0.22',
    dotPulse: false,
  },
  inactive: {
    label: '',
    color: 'transparent',
    bgAlpha: '0',
    borderAlpha: '0',
    dotPulse: false,
  },
};

const CONFIDENCE_OPACITY: Record<ConfidenceBand, number> = {
  low: 0.5,
  medium: 0.75,
  high: 1,
};

/**
 * Compact indicator for artist cards showing a meaningful narrative event
 * is currently influencing the score. Renders nothing when inactive or zero.
 */
export const NarrativeSignalBadge: React.FC<NarrativeSignalBadgeProps> = ({
  currentContribution,
  status,
  confidenceBand,
  compact = false,
}) => {
  // Render nothing when inactive or zero contribution
  if (status === 'inactive' || currentContribution <= 0) return null;

  const config = STATUS_CONFIG[status];
  const opacity = CONFIDENCE_OPACITY[confidenceBand];

  const hexToRgba = (hex: string, alpha: string) => {
    const h = hex.replace('#', '');
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  };

  if (compact) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[8px] font-[700] uppercase tracking-[0.06em]"
        style={{
          background: hexToRgba(config.color, config.bgAlpha),
          border: `1px solid ${hexToRgba(config.color, config.borderAlpha)}`,
          color: config.color,
          opacity,
        }}
      >
        {config.dotPulse && (
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{
              background: config.color,
              animation: 'narrativeDotPulse 2s ease-in-out infinite',
            }}
          />
        )}
        +{currentContribution.toFixed(1)}
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[9px] font-[700] uppercase tracking-[0.08em]"
      style={{
        background: hexToRgba(config.color, config.bgAlpha),
        border: `1px solid ${hexToRgba(config.color, config.borderAlpha)}`,
        color: config.color,
        opacity,
      }}
    >
      {config.dotPulse && (
        <span
          className="inline-block h-1.5 w-1.5 rounded-full"
          style={{
            background: config.color,
            animation: 'narrativeDotPulse 2s ease-in-out infinite',
          }}
        />
      )}
      {config.label}
      <span className="ml-0.5 tabular-nums font-[800]">+{currentContribution.toFixed(1)}</span>
      <style>{`
        @keyframes narrativeDotPulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
    </span>
  );
};
