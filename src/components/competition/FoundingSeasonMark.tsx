import React from 'react';

/**
 * T7 — "Est. Founding Season 2026". A permanent, unremovable mark on every founding
 * imprint: label page header and standings rows. The date is the flex — terse, no
 * decoration. Rendered in graphite so it reads as a maker's mark, not a badge.
 */
export const FoundingSeasonMark: React.FC<{ year?: number; className?: string; compact?: boolean }> = ({
  year = 2026,
  className,
  compact = false,
}) => (
  <span
    className={`inline-flex items-center whitespace-nowrap font-[600] uppercase tracking-[0.12em] ${
      compact ? 'text-[9px]' : 'text-[10px]'
    } ${className ?? ''}`}
    style={{ color: 'var(--color-brand-graphite)' }}
    title={`Founding imprint — established Founding Season ${year}`}
  >
    Est. Founding Season {year}
  </span>
);
