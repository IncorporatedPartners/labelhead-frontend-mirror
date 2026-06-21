import React, { useState, useRef, useEffect, useCallback } from 'react';
import { HelpCircle, X } from 'lucide-react';
import { useIsMobile } from '../hooks/useIsMobile';

type MetricKey = 'acceleration' | 'culturalGravity' | 'longevity';

const METRIC_CONTENT: Record<MetricKey, { label: string; body: string }> = {
  acceleration: {
    label: 'Acceleration',
    body: "How fast this artist is growing right now. Measured against their 4-week baseline.",
  },
  culturalGravity: {
    label: 'Cultural Gravity',
    body: "The narrative weight pulling toward this artist — sustained cultural pull across coverage and conversation, independent of ownership.",
  },
  longevity: {
    label: 'Longevity',
    body: 'Have they stayed hot across multiple weeks, or did they peak and drop? Sustained heat scores higher.',
  },
};

interface MetricTooltipProps {
  metric: MetricKey;
}

export const MetricTooltip: React.FC<MetricTooltipProps> = ({ metric }) => {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  const content = METRIC_CONTENT[metric];

  const close = useCallback(() => setOpen(false), []);

  // Close desktop tooltip on outside click
  useEffect(() => {
    if (!open || isMobile) return;

    const handler = (e: MouseEvent) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node) &&
        tooltipRef.current &&
        !tooltipRef.current.contains(e.target as Node)
      ) {
        close();
      }
    };

    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open, isMobile, close]);

  return (
    <>
      {/* Trigger — 44×44px tap target */}
      <button
        ref={triggerRef}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(!open);
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 44,
          height: 44,
          margin: '-12px -14px',
          padding: 0,
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          position: 'relative',
          zIndex: 1,
        }}
        aria-label={`What is ${content.label}?`}
      >
        <HelpCircle
          style={{
            width: 12,
            height: 12,
            color: 'var(--color-text-dim, #666)',
            transition: 'color 150ms',
          }}
        />
      </button>

      {/* Desktop: floating tooltip above trigger */}
      {open && !isMobile && (
        <div
          ref={tooltipRef}
          style={{
            position: 'absolute',
            bottom: '100%',
            left: '50%',
            transform: 'translateX(-50%)',
            marginBottom: 8,
            background: '#111111',
            border: '1px solid rgba(0,229,255,0.2)',
            borderRadius: 10,
            padding: 14,
            width: 240,
            zIndex: 50,
            opacity: 1,
            animation: 'metricTooltipIn 150ms ease-out',
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: '#00E5FF',
              marginBottom: 6,
            }}
          >
            {content.label}
          </div>
          <p
            style={{
              fontSize: 12,
              color: 'rgba(242,240,235,0.7)',
              lineHeight: 1.6,
              margin: 0,
            }}
          >
            {content.body}
          </p>
        </div>
      )}

      {/* Mobile: half-sheet from bottom */}
      {open && isMobile && (
        <>
          {/* Backdrop */}
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(10,10,10,0.6)',
              zIndex: 9990,
            }}
            onClick={(e) => {
              e.stopPropagation();
              close();
            }}
          />

          {/* Sheet */}
          <div
            style={{
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              zIndex: 9991,
              background: '#111111',
              borderTop: '2px solid rgba(0,229,255,0.3)',
              borderRadius: '16px 16px 0 0',
              padding: '20px 20px 32px',
              maxHeight: '50vh',
              overflowY: 'auto',
              animation: 'metricSheetIn 280ms cubic-bezier(0.32, 0.72, 0, 1)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              onClick={(e) => {
                e.stopPropagation();
                close();
              }}
              style={{
                position: 'absolute',
                top: 14,
                right: 14,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 4,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-label="Close"
            >
              <X style={{ width: 18, height: 18, color: 'rgba(242,240,235,0.4)' }} />
            </button>

            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: '#00E5FF',
                marginBottom: 10,
              }}
            >
              {content.label}
            </div>
            <p
              style={{
                fontSize: 14,
                color: 'rgba(242,240,235,0.7)',
                lineHeight: 1.7,
                margin: 0,
              }}
            >
              {content.body}
            </p>
          </div>
        </>
      )}

      {/* Animations */}
      <style>{`
        @keyframes metricTooltipIn {
          from { opacity: 0; transform: translateX(-50%) translateY(4px); }
          to { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
        @keyframes metricSheetIn {
          from { transform: translateY(100%); }
          to { transform: translateY(0); }
        }
      `}</style>
    </>
  );
};
