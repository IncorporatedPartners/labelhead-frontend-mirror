import { useEffect, useState } from 'react';

interface TickerEvent {
  label: string;
  handle: string;
  artist: string;
  timestamp: string;
  eventType?: 'signed' | 'dropped';
}

export default function SigningTicker() {
  const [events, setEvents] = useState<TickerEvent[]>([]);
  // Pause the scroll on hover/focus — lets a reader catch a specific entry instead of
  // chasing moving text. A small, universally positive reduction in cognitive load for
  // a fixed, always-on element that competes with page content for attention.
  const [paused, setPaused] = useState(false);

  const fetchTicker = () => {
    fetch(`${import.meta.env.VITE_API_URL}/api/draft-ticker`)
      .then(r => r.json())
      .then(d => {
        const fetched = (d.events || []).map((e: TickerEvent) => ({
          ...e,
          eventType: e.eventType || 'signed',
        }));
        setEvents(fetched);
      })
      .catch((error) => {
        console.error('[SigningTicker] fetch failed:', error);
      });
  };

  useEffect(() => {
    fetchTicker();
    const interval = setInterval(fetchTicker, 60_000);
    return () => clearInterval(interval);
  }, []);

  // Expose for immediate local additions (signed or dropped)
  useEffect(() => {
    const addLocalSign = (label: string, artistName: string, eventType: 'signed' | 'dropped' = 'signed') => {
      setEvents(prev => [{
        label,
        handle: '',
        artist: artistName,
        timestamp: new Date().toISOString(),
        eventType,
      }, ...prev].slice(0, 30));
    };
    (window as unknown as Record<string, unknown>).__addSignToTicker = addLocalSign;
    return () => {
      delete (window as unknown as Record<string, unknown>).__addSignToTicker;
    };
  }, []);

  if (events.length === 0) return null;

  const doubled = [...events, ...events];

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      style={{
        position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 90,
        height: 24, background: '#0A0A0A',
        borderTop: '1px solid rgba(255,255,255,0.04)',
        overflow: 'hidden',
        display: 'flex', alignItems: 'center',
        opacity: 0.7,
      }}
    >
      <div style={{
        flexShrink: 0, padding: '0 12px',
        borderRight: '1px solid rgba(255,255,255,0.05)',
        fontSize: 8, color: 'rgba(0,229,255,0.6)',
        textTransform: 'uppercase', letterSpacing: '0.14em',
        height: '100%', display: 'flex', alignItems: 'center',
      }}>
        LIVE
      </div>

      <div style={{ flex: 1, overflow: 'hidden', height: '100%', display: 'flex', alignItems: 'center' }}>
        <div style={{
          display: 'flex', gap: 0, whiteSpace: 'nowrap',
          animation: `signingTicker ${events.length * 10}s linear infinite`,
          animationPlayState: paused ? 'paused' : 'running',
          willChange: 'transform',
        }}>
          {doubled.map((event, i) => {
            const isDropped = event.eventType === 'dropped';
            return (
              <div key={i} style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '0 28px', borderRight: '1px solid rgba(255,255,255,0.03)',
              }}>
                <span style={{
                  fontSize: 7, textTransform: 'uppercase',
                  color: isDropped ? 'rgba(239,68,68,0.6)' : 'rgba(0,229,255,0.5)',
                  letterSpacing: '0.1em',
                }}>
                  {isDropped ? 'RELEASED' : 'SIGNED'}
                </span>
                <span style={{ fontSize: 11, fontWeight: 500, color: 'rgba(242,240,235,0.7)' }}>
                  {event.artist}
                </span>
                <span style={{ fontSize: 8, color: 'rgba(255,255,255,0.2)' }}>
                  {isDropped ? '←' : '→'}
                </span>
                <span style={{ fontSize: 8, color: 'rgba(255,255,255,0.25)', textTransform: 'uppercase' }}>
                  {event.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
