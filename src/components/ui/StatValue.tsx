import React from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

/**
 * StatValue — the single state-aware display primitive (FE-03 PR-A, P0-2 fix).
 *
 * Render state comes from FETCH STATUS, never from the value:
 *   pending  → design-system skeleton (no generic spinner)
 *   failed   → explicit error glyph (+ optional retry), never a silent 0
 *   null     → "—" (nullability convention)
 *   loaded   → the value (a real 0 renders as 0)
 *
 * This kills the P0-2 class: placeholder numerics must never render as real zeros.
 * Migrate a display site by passing the hook's `loading`/`error` plus the (nullable)
 * value — do NOT derive state from the value.
 */
interface StatValueProps {
  loading?: boolean;
  /** true or a message → failed state. */
  error?: boolean | string | null;
  /** null/undefined → "—". A real 0 renders as 0. */
  value: number | string | null | undefined;
  /** Numeric formatter (e.g. v => `+${v.toFixed(1)}`). Ignored for string values. */
  format?: (v: number) => string;
  /** When provided, the failed state shows a retry control. */
  onRetry?: () => void;
  className?: string;
  /** Skeleton bar width (CSS length). Height tracks the line. */
  skeletonWidth?: string;
  /** Rendered for null (default "—"). */
  nullText?: string;
}

export const StatValue: React.FC<StatValueProps> = ({
  loading,
  error,
  value,
  format,
  onRetry,
  className,
  skeletonWidth = '2.5rem',
  nullText = '—',
}) => {
  if (loading) {
    return (
      <span
        className={`inline-block animate-pulse rounded bg-bg-elevated align-middle ${className ?? ''}`}
        style={{ width: skeletonWidth, height: '0.85em' }}
        aria-busy="true"
        aria-label="Loading"
      />
    );
  }

  if (error) {
    return (
      <span
        className={`inline-flex items-center gap-1 text-text-muted ${className ?? ''}`}
        title={typeof error === 'string' ? error : 'Failed to load'}
      >
        <AlertTriangle size={12} strokeWidth={2} aria-label="Failed to load" />
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            aria-label="Retry"
            className="inline-flex items-center text-text-muted transition-[transform,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:text-text-secondary active:scale-[0.9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent"
          >
            <RotateCw size={12} strokeWidth={2} />
          </button>
        )}
      </span>
    );
  }

  if (value == null) return <span className={className}>{nullText}</span>;

  const text = typeof value === 'number' ? (format ? format(value) : String(value)) : value;
  return <span className={className}>{text}</span>;
};
