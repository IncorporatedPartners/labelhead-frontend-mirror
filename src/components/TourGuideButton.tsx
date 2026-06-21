import React from 'react';
import { Compass } from 'lucide-react';
import { useTourContext } from '../context/TourContext';

/**
 * Lightweight "Guide" button placed next to page headlines.
 * Restarts the onboarding tour on click.
 */
export const TourGuideButton: React.FC = () => {
  const { startTour } = useTourContext();

  return (
    <button
      onClick={startTour}
      className="flex items-center gap-1.5 text-text-metadata transition-opacity duration-150 opacity-50 hover:opacity-100 active:scale-[0.97]"
      style={{ background: 'none', border: 'none', cursor: 'pointer' }}
      aria-label="Restart onboarding guide"
    >
      <Compass className="h-[14px] w-[14px]" />
      <span className="text-[11px] font-[500] uppercase tracking-[0.08em]">
        Guide
      </span>
    </button>
  );
};
