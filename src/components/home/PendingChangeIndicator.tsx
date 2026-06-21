import React from 'react';
import { X } from 'lucide-react';
import type { PendingRosterChange } from '../../types/window';

interface PendingChangeIndicatorProps {
  change: PendingRosterChange;
  type: 'dropping' | 'signing';
  onCancel: (changeId: string) => void;
}

const PendingChangeIndicator: React.FC<PendingChangeIndicatorProps> = ({
  change,
  type,
  onCancel,
}) => {
  if (type === 'dropping') {
    return (
      <div
        className="absolute inset-0 z-10 flex items-end rounded-[18px]"
        style={{ background: 'rgba(0,0,0,0.5)' }}
      >
        <div className="flex w-full items-center justify-between rounded-b-[18px] px-3 py-2"
          style={{ background: 'rgba(0,0,0,0.6)' }}
        >
          <span
            className="text-[10px] font-[500] uppercase tracking-[0.08em] text-text-metadata"
            style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
          >
            Dropping after this Daily
          </span>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onCancel(change.id);
            }}
            className="flex h-5 w-5 items-center justify-center rounded-full text-text-metadata transition-colors hover:bg-[rgba(255,255,255,0.1)] hover:text-text-heading"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      </div>
    );
  }

  // Signing variant
  return (
    <div
      className="flex items-center justify-between rounded-[18px] border border-border-default px-4 py-3"
      style={{ background: 'rgba(0,229,255,0.04)' }}
    >
      <div>
        <div className="text-[14px] font-[600] text-text-muted">
          {change.add_artist_name}
        </div>
        <span
          className="text-[10px] font-[500] uppercase tracking-[0.08em] text-text-metadata"
          style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
        >
          Signing after this Daily
        </span>
      </div>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onCancel(change.id);
        }}
        className="flex h-5 w-5 items-center justify-center rounded-full text-text-metadata transition-colors hover:bg-[rgba(255,255,255,0.1)] hover:text-text-heading"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
};

export default PendingChangeIndicator;
