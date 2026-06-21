import React, { useState, useRef, useEffect } from 'react';

interface InfoTooltipProps {
  content: string;
  position?: 'top' | 'bottom' | 'left' | 'right';
  maxWidth?: number;
}

export default function InfoTooltip({ content, position = 'top', maxWidth = 240 }: InfoTooltipProps) {
  const [visible, setVisible] = useState(false);
  const [actualPosition, setActualPosition] = useState(position);
  const tooltipRef = useRef<HTMLSpanElement>(null);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (visible && tooltipRef.current && containerRef.current) {
      const rect = tooltipRef.current.getBoundingClientRect();
      // If tooltip goes off-screen top, flip to bottom
      if (position === 'top' && rect.top < 4) {
        setActualPosition('bottom');
      } else if (position === 'bottom' && rect.bottom > window.innerHeight - 4) {
        setActualPosition('top');
      } else {
        setActualPosition(position);
      }
    }
  }, [visible, position]);

  const getTooltipStyle = (): React.CSSProperties => {
    const base: React.CSSProperties = {
      position: 'absolute',
      background: '#1a1a1a',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: 8,
      padding: '8px 12px',
      fontSize: 12,
      lineHeight: 1.5,
      color: '#888',
      maxWidth,
      width: 'max-content',
      zIndex: 1000,
      pointerEvents: 'none',
      fontFamily: "'Cabinet Grotesk', Inter, ui-sans-serif, system-ui, sans-serif",
      fontWeight: 400,
      boxShadow: '0 4px 16px rgba(0,0,0,0.6)',
      letterSpacing: '0.005em',
      textTransform: 'none',
    };

    switch (actualPosition) {
      case 'top':
        return { ...base, bottom: 'calc(100% + 6px)', left: '50%', transform: 'translateX(-50%)' };
      case 'bottom':
        return { ...base, top: 'calc(100% + 6px)', left: '50%', transform: 'translateX(-50%)' };
      case 'left':
        return { ...base, right: 'calc(100% + 6px)', top: '50%', transform: 'translateY(-50%)' };
      case 'right':
        return { ...base, left: 'calc(100% + 6px)', top: '50%', transform: 'translateY(-50%)' };
    }
  };

  return (
    <span
      ref={containerRef}
      style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', cursor: 'help', verticalAlign: 'middle' }}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      <svg
        width="13"
        height="13"
        viewBox="0 0 13 13"
        fill="none"
        style={{
          marginLeft: 3,
          flexShrink: 0,
          opacity: visible ? 1 : 0.4,
          transition: 'opacity 0.15s',
        }}
      >
        <circle
          cx="6.5"
          cy="6.5"
          r="5.5"
          stroke={visible ? '#00E5FF' : '#555'}
          strokeWidth="1"
          fill="none"
        />
        <text
          x="6.5"
          y="9.5"
          textAnchor="middle"
          fill={visible ? '#00E5FF' : '#555'}
          style={{
            fontSize: '8.5px',
            fontFamily: "'Cabinet Grotesk', Inter, ui-sans-serif, system-ui, sans-serif",
            fontWeight: 600,
          }}
        >
          i
        </text>
      </svg>

      {visible && (
        <span ref={tooltipRef} style={getTooltipStyle()}>
          {content}
        </span>
      )}
    </span>
  );
}
