import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArtistDossierData } from '../data/artistDossierData';

interface ArtistIntelligenceDossierProps {
  artist: ArtistDossierData;
  isOpen: boolean;
  onClose: () => void;
  onDraftAction: () => void;
}

const C = {
  bg: '#141414', app: '#0D0D0D', elev: '#1A1A1A', border: '#222222', subtle: '#1A1A1A',
  tp: '#F0F0F0', ts: '#888888', tm: '#444444', cyan: '#00E5FF', amber: '#FFA800',
  green: '#00C48C', red: '#FF4D4D', purple: '#A78BFA',
};

const base: React.CSSProperties = { fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif', textRendering: 'optimizeLegibility', boxSizing: 'border-box' };
const tnum: React.CSSProperties = { fontVariantNumeric: 'tabular-nums', fontFeatureSettings: '"tnum" 1' };
const sectionLabel: React.CSSProperties = { ...base, color: C.ts, fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em' };

const ownColor = (n: number) => (n <= 15 ? C.green : n <= 40 ? C.amber : C.red);
const momentumColor = (n: number) => (n >= 0 ? C.cyan : C.red);
const statusTone = (s: ArtistDossierData['status']) =>
  s === 'early_discovery' ? { label: 'EARLY DISCOVERY', bg: 'rgba(0,196,140,0.12)', color: C.green } :
  s === 'crowded' ? { label: 'CROWDED', bg: 'rgba(255,77,77,0.12)', color: C.red } :
  { label: 'EMERGING', bg: 'rgba(0,229,255,0.12)', color: C.cyan };

const feedTone = {
  'ANALYST SIGNAL': { bg: 'rgba(167,139,250,0.12)', color: C.purple },
  PRESS: { bg: 'rgba(0,229,255,0.12)', color: C.cyan },
  'A&R SIGNAL': { bg: 'rgba(0,196,140,0.12)', color: C.green },
  TOUR: { bg: 'rgba(255,168,0,0.12)', color: C.amber },
};

const scoreRows = [
  { key: 'acceleration', label: 'ACCELERATION', color: C.cyan, subtitle: 'Rate of audience growth vs. prior 4 cycles' },
  { key: 'culturalGravity', label: 'CULTURAL GRAVITY', color: C.amber, subtitle: 'Narrative weight — sustained cultural pull across coverage' },
  { key: 'longevity', label: 'LONGEVITY', color: C.purple, subtitle: 'Sustained heat across consecutive scoring cycles' },
] as const;

const platformIcon = (platform: ArtistDossierData['externalLinks'][number]['platform']) => {
  switch (platform) {
    case 'Spotify':
      return <svg width="14" height="14" viewBox="0 0 14 14"><circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.2" fill="none" /><path d="M3.5 5.3C6.2 4.5 8.7 4.7 10.6 5.8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /><path d="M4 7.1C6 6.6 7.8 6.8 9.3 7.7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /><path d="M4.6 8.9C6 8.6 7.1 8.8 8.2 9.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>;
    case 'Apple Music':
      return <svg width="14" height="14" viewBox="0 0 14 14"><path d="M9.5 2.2V8.7A1.7 1.7 0 1 1 8.3 7.1V3.3L11.5 2.5V7A1.7 1.7 0 1 1 10.3 5.4V1.7L9.5 2.2Z" fill="currentColor" /></svg>;
    case 'Instagram':
      return <svg width="14" height="14" viewBox="0 0 14 14"><rect x="2.1" y="2.1" width="9.8" height="9.8" rx="2.4" stroke="currentColor" strokeWidth="1.2" fill="none" /><circle cx="7" cy="7" r="2.2" stroke="currentColor" strokeWidth="1.2" fill="none" /><circle cx="10.2" cy="3.9" r="0.7" fill="currentColor" /></svg>;
    case 'TikTok':
      return <svg width="14" height="14" viewBox="0 0 14 14"><path d="M8 2.2C8.4 3.4 9.2 4.1 10.6 4.3V5.8C9.7 5.8 8.9 5.5 8.1 4.9V8.7A2.4 2.4 0 1 1 5.7 6.3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>;
    default:
      return <svg width="14" height="14" viewBox="0 0 14 14"><rect x="1.8" y="3" width="10.4" height="8" rx="1.4" stroke="currentColor" strokeWidth="1.2" fill="none" /><path d="M5.5 5L8.8 7L5.5 9V5Z" fill="currentColor" /></svg>;
  }
};

const Sparkline = ({ values, color }: { values: number[]; color: string }) => {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const pts = values.map((v, i) => {
    const x = (i / (values.length - 1)) * 40;
    const y = 20 - ((v - min) / Math.max(1, max - min)) * 18 - 1;
    return `${x},${y}`;
  });
  return <svg width="40" height="20" viewBox="0 0 40 20"><polyline points={pts.join(' ')} fill="none" stroke={color} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
};

const Gauge = ({ value, color, size = 'desktop' }: { value: number; color: string; size?: 'desktop' | 'mobile' }) => {
  const v = Math.max(0, Math.min(100, value));
  const isMob = size === 'mobile';
  const radius = isMob ? 44 : 70;
  const svgW = isMob ? 120 : 190;
  const svgH = isMob ? 74 : 115;
  const centerX = svgW / 2;
  const centerY = isMob ? 62 : 98;
  const textY = isMob ? 48 : 76;
  const labelY = isMob ? 62 : 94;
  return (
    <div style={{ display: 'flex', justifyContent: 'center', marginBottom: isMob ? 12 : 18 }}>
      <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`}>
        <path
          d={`M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${centerX + radius} ${centerY}`}
          stroke="#2C2C2C"
          strokeWidth={isMob ? 7 : 9}
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={`M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${centerX + radius} ${centerY}`}
          stroke={color}
          strokeWidth={isMob ? 7 : 9}
          strokeLinecap="round"
          fill="none"
          pathLength="100"
          strokeDasharray={`${v} 100`}
        />
        <text x={centerX} y={textY} textAnchor="middle" fill={color} style={{ ...base, ...tnum, fontWeight: 700, fontSize: isMob ? 22 : 26 }}>{value}%</text>
        <text x={centerX} y={labelY} textAnchor="middle" fill={C.ts} style={{ ...base, fontWeight: 600, fontSize: isMob ? 9 : 10, letterSpacing: '0.1em' }}>OWNERSHIP</text>
      </svg>
    </div>
  );
};

const TooltipBox = ({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) => {
  if (!active || !payload?.length) return null;
  return <div style={{ ...base, ...tnum, background: '#111111', border: `1px solid ${C.border}`, borderRadius: 999, padding: '6px 10px', color: C.tp, fontSize: 11, fontWeight: 600 }}>{label} · {payload[0].value}</div>;
};

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth < 768);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const handler = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return isMobile;
}

export const ArtistIntelligenceDossier: React.FC<ArtistIntelligenceDossierProps> = ({ artist, isOpen, onClose, onDraftAction }) => {
  const [mounted, setMounted] = useState(false);
  const isMobile = useIsMobile();
  const sheetRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef(0);
  const touchCurrentY = useRef(0);
  const isDragging = useRef(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    setMounted(false);
    const frame = window.requestAnimationFrame(() => setMounted(true));
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
      window.cancelAnimationFrame(frame);
    };
  }, [isOpen, onClose]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
    touchCurrentY.current = e.touches[0].clientY;
    isDragging.current = true;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDragging.current) return;
    touchCurrentY.current = e.touches[0].clientY;
    const delta = touchCurrentY.current - touchStartY.current;
    if (delta > 0 && sheetRef.current) {
      sheetRef.current.style.transform = `translateY(${delta}px)`;
      sheetRef.current.style.transition = 'none';
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (!isDragging.current) return;
    isDragging.current = false;
    const delta = touchCurrentY.current - touchStartY.current;
    if (sheetRef.current) {
      if (delta > 100) {
        sheetRef.current.style.transition = 'transform 200ms ease-out';
        sheetRef.current.style.transform = 'translateY(100%)';
        setTimeout(onClose, 200);
      } else {
        sheetRef.current.style.transition = 'transform 200ms ease-out';
        sheetRef.current.style.transform = 'translateY(0)';
      }
    }
  }, [onClose]);

  if (!isOpen) return null;

  const own = ownColor(artist.ownershipPct);
  const status = statusTone(artist.status);
  const mom = momentumColor(artist.momentum);
  const pointsData = artist.pointsHistory.map((w) => ({ week: w.week, points: w.points }));
  const footerButton =
    artist.signStatus === 'queued' ? { bg: 'rgba(0,229,255,0.08)', border: `1px solid ${C.cyan}`, color: C.cyan, label: 'IN QUEUE' } :
    artist.signStatus === 'rostered' ? { bg: 'rgba(0,196,140,0.1)', border: `1px solid ${C.green}`, color: C.green, label: 'ON ROSTER' } :
    artist.signStatus === 'locked' ? { bg: 'transparent', border: `1px solid ${C.subtle}`, color: C.tm, label: 'LOCKED' } :
    { bg: C.cyan, border: `1px solid ${C.cyan}`, color: C.app, label: 'SIGN ARTIST' };

  // ── Sidebar sections (shared between desktop sidebar and mobile inline) ──
  const sidebarContent = (mobile: boolean) => (
    <>
      <section>
        <div style={{ ...sectionLabel, marginBottom: 14 }}>Market Position</div>
        <div style={{ background: C.elev, border: `1px solid ${C.border}`, borderRadius: 6, padding: 16 }}>
          <Gauge value={artist.ownershipPct} color={own} size={mobile ? 'mobile' : 'desktop'} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div><div style={{ ...sectionLabel, fontSize: 10, marginBottom: 4 }}>Baseline</div><div style={{ ...tnum, color: C.tp, fontSize: 16, fontWeight: 600 }}>{artist.baseline}</div></div>
            <div><div style={{ ...sectionLabel, fontSize: 10, marginBottom: 4 }}>Projected</div><div style={{ ...tnum, color: C.cyan, fontSize: 16, fontWeight: 600 }}>{artist.projected}</div></div>
          </div>
          <div style={{ color: C.amber, fontSize: 11, fontWeight: 600 }}>↑ {artist.signVelocity}</div>
        </div>
      </section>

      <section>
        <div style={{ ...sectionLabel, marginBottom: 14 }}>Points Generated</div>
        <div style={{ background: C.elev, border: `1px solid ${C.border}`, borderRadius: 6, padding: 16 }}>
          <div style={{ ...tnum, color: C.tp, fontSize: 24, fontWeight: 700, marginBottom: 8 }}>{artist.signStatus === 'rostered' ? `${artist.pointsHistory.reduce((sum, week) => sum + week.points, 0)} PTS` : '— PTS'}</div>
          <div style={{ height: 80, marginBottom: 10 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pointsData}>
                <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fill: C.tm, fontSize: 10, fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif' }} />
                <Bar dataKey="points" radius={[3, 3, 0, 0]} fill={C.cyan} background={{ fill: C.subtle, radius: 3 }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {artist.pointsHistory.map((week) => (
            <div key={week.week} style={{ display: 'grid', gridTemplateColumns: '42px 1fr 40px', gap: 10, alignItems: 'center', minHeight: mobile ? 44 : undefined, marginBottom: mobile ? 0 : 6, color: C.ts, fontSize: 12, fontWeight: 500 }}>
              <span>{week.week}</span><span style={{ ...tnum, color: C.tp }}>{week.points}</span><span style={{ color: week.delta.startsWith('+') ? C.green : C.tm, textAlign: 'right' }}>{week.delta}</span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div style={{ ...sectionLabel, marginBottom: 14 }}>Also Being Scouted By</div>
        <div style={{ background: C.elev, border: `1px solid ${C.border}`, borderRadius: 6, padding: 16 }}>
          {artist.comparableLabels.map((label, index) => (
            <div key={label.name} style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 10, alignItems: 'center', padding: index === artist.comparableLabels.length - 1 ? '0' : '0 0 10px', marginBottom: index === artist.comparableLabels.length - 1 ? 0 : 10, borderBottom: index === artist.comparableLabels.length - 1 ? 'none' : `1px solid ${C.border}` }}>
              <span style={{ color: C.tp, fontSize: 12, fontWeight: 600 }}>{label.name}</span>
              <span style={{ color: C.ts, fontSize: 12, fontWeight: 500 }}>#{label.rank}</span>
              <span style={{ ...tnum, color: C.ts, fontSize: 12, fontWeight: 500 }}>{label.points} pts</span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div style={{ ...sectionLabel, marginBottom: 14 }}>Artist Profiles</div>
        {artist.externalLinks.map((link) => (
          <a key={link.platform} href={link.href} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '10px 14px', background: C.elev, border: `1px solid ${C.border}`, borderRadius: 6, marginBottom: 6, color: C.ts, textDecoration: 'none', fontSize: 12, fontWeight: 600 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}><span>{platformIcon(link.platform)}</span>{link.platform}</span><span style={{ color: C.tm }}>→</span>
          </a>
        ))}
      </section>
    </>
  );

  // ── Main content sections ──
  const mainContent = (mobile: boolean) => (
    <>
      {!mobile && (
        <button type="button" onClick={onClose} style={{ ...base, marginBottom: 16, background: 'transparent', border: 0, color: C.ts, fontSize: 12, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', padding: 0, cursor: 'pointer' }}>← Back To Market</button>
      )}

      <section style={{ marginBottom: 24 }}>
        <div style={{ position: 'relative', height: mobile ? 220 : 220, borderRadius: mobile ? 0 : 8, overflow: 'hidden', marginBottom: 16, marginLeft: mobile ? -16 : 0, marginRight: mobile ? -16 : 0 }}>
          <img src={artist.imageUrl} alt={artist.name} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 24%', display: 'block' }} />
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(20,20,20,0.12) 0%, rgba(20,20,20,0.08) 48%, #141414 100%)' }} />
          <div style={{ position: 'absolute', left: 20, right: 20, bottom: 20 }}>
            <div style={{ display: 'inline-flex', borderRadius: 4, padding: '4px 9px', background: status.bg, color: status.color, fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>{status.label}</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ color: C.tp, fontSize: mobile ? 26 : 32, fontWeight: 700, lineHeight: 1.02, marginBottom: 8 }}>{artist.name}</div>
                <div style={{ color: C.ts, fontSize: 13, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{artist.genre} · {artist.origin}</div>
              </div>
              <div style={{ border: `1px solid ${C.tm}`, borderRadius: 4, padding: '3px 8px', color: C.ts, fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', flexShrink: 0 }}>{artist.careerStage}</div>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: mobile ? 'repeat(2, minmax(0, 1fr))' : 'repeat(4, minmax(0, 1fr))', gap: 12 }}>
          {[
            { label: 'Momentum', value: artist.momentum.toFixed(1), color: mom },
            { label: 'Artist Pool Rank', value: `#${artist.artistPoolRank} OF 236`, color: C.tp },
            { label: 'Percentile', value: artist.percentile, color: C.tp },
            { label: 'Lead Time', value: `${artist.leadTimeDays}D WINDOW`, color: C.cyan },
          ].map((s) => (
            <div key={s.label} style={{ background: C.elev, border: `1px solid ${C.border}`, borderRadius: 6, padding: '10px 16px', minWidth: 0 }}>
              <div style={{ ...base, ...tnum, color: s.color, fontSize: mobile ? 16 : 18, fontWeight: 700, marginBottom: 4 }}>{s.value}</div>
              <div style={{ ...sectionLabel, fontWeight: 500, fontSize: 10 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* On mobile, insert sidebar content here (single column) */}
      {mobile && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24, marginBottom: 24 }}>
          {sidebarContent(true)}
        </div>
      )}

      <section style={{ marginBottom: 24 }}>
        <div style={{ ...sectionLabel, marginBottom: 12 }}>Momentum Trajectory — Last 8 Cycles</div>
        <div style={{ height: 160, background: C.elev, border: `1px solid ${C.border}`, borderRadius: 8, padding: '12px 10px 4px' }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={artist.momentumTrajectory}>
              <defs>
                <linearGradient id="dossierMomentumFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={C.cyan} stopOpacity={0.22} />
                  <stop offset="100%" stopColor={C.cyan} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke={C.subtle} strokeDasharray="2 6" />
              <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fill: C.tm, fontSize: 10, fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif', fontWeight: 500 }} />
              <YAxis orientation="right" axisLine={false} tickLine={false} tick={{ fill: C.tm, fontSize: 10, fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif', fontWeight: 500 }} />
              <Tooltip content={<TooltipBox />} cursor={{ stroke: C.subtle }} />
              <Area type="monotone" dataKey="score" stroke="none" fill="url(#dossierMomentumFill)" />
              <Line type="monotone" dataKey="score" stroke={C.cyan} strokeWidth={2} dot={{ r: 3, fill: C.cyan, stroke: C.cyan }} activeDot={{ r: 5, fill: C.cyan, stroke: '#141414', strokeWidth: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: mobile ? '1fr 1fr 1fr' : 'repeat(3, minmax(0, 1fr))', gap: 12, marginTop: 12 }}>
          {[
            { label: 'Cycle Delta', value: artist.weeklyDelta, color: artist.momentum >= 0 ? C.green : C.red },
            { label: 'Peak Score', value: artist.peakScore, color: C.tp },
            { label: 'Trend', value: artist.trendLabel, color: artist.trendDirection === 'up' ? C.green : artist.trendDirection === 'down' ? C.red : C.ts },
          ].map((m) => (
            <div key={m.label} style={{ background: C.elev, border: `1px solid ${C.border}`, borderRadius: 6, padding: '10px 12px', minWidth: 0 }}>
              <div style={{ ...sectionLabel, fontSize: 10, marginBottom: 4 }}>{m.label}</div>
              <div style={{ ...base, ...tnum, color: m.color, fontSize: 12, fontWeight: 600 }}>{m.value}</div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: 24 }}>
        <div style={{ ...sectionLabel, marginBottom: 12 }}>Scoring Breakdown</div>
        {scoreRows.map((row, index) => (
          <div key={row.key} style={{ background: C.elev, border: `1px solid ${C.border}`, borderRadius: 6, padding: 16, marginBottom: 8, display: mobile ? 'block' : 'grid', gridTemplateColumns: mobile ? undefined : 'minmax(0, 1fr) 220px', gap: 16, alignItems: 'center' }}>
            <div style={{ minWidth: 0, marginBottom: mobile ? 12 : 0 }}>
              <div style={{ color: C.tp, fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>{row.label}</div>
              <div style={{ ...tnum, color: row.color, fontSize: mobile ? 24 : 28, fontWeight: 700, marginBottom: 4 }}>{artist.scores[row.key]}</div>
              <div style={{ color: C.ts, fontSize: 11 }}>{row.subtitle}</div>
            </div>
            <div>
              <div style={{ width: '100%', height: 4, background: C.border, borderRadius: 2, overflow: 'hidden', marginBottom: 8 }}>
                <div style={{ width: mounted ? `${artist.scores[row.key]}%` : '0%', height: '100%', background: row.color, borderRadius: 2, transition: `width 600ms ease-out ${index * 100}ms` }} />
              </div>
              <div style={{ ...sectionLabel, fontSize: 11 }}>{artist.scores[row.key]}TH PERCENTILE</div>
            </div>
          </div>
        ))}
        <div style={{ background: C.elev, border: `1px solid ${C.border}`, borderRadius: 6, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
          <div>
            <div style={{ color: C.tp, fontSize: 13, fontWeight: 700, marginBottom: 4 }}>MOMENTUM SCORE</div>
            <div style={{ color: C.tm, fontSize: 10 }}>ACCEL (40%) + CULTURAL GRAVITY (35%) + LONGEVITY (25%)</div>
          </div>
          <div style={{ ...tnum, color: C.tp, fontSize: 22, fontWeight: 700 }}>{artist.scores.composite}</div>
        </div>
      </section>

      <section style={{ marginBottom: 24 }}>
        <div style={{ ...sectionLabel, marginBottom: 12 }}>Platform Signals — Last 7 Days</div>
        <div style={{ display: 'grid', gridTemplateColumns: mobile ? '1fr' : '1fr 1fr', gap: 12 }}>
          {artist.platformSignals.map((metric) => {
            const deltaColor = metric.delta >= 0 ? C.green : C.red;
            return (
              <div key={metric.platform} style={{ background: C.elev, border: `1px solid ${C.border}`, borderRadius: 6, padding: '14px 16px' }}>
                <div style={{ ...sectionLabel, marginBottom: 6 }}>{metric.platform}</div>
                <div style={{ ...tnum, color: C.tp, fontSize: 20, fontWeight: 700, marginBottom: 4 }}>{metric.value}</div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ ...tnum, color: deltaColor, fontSize: 12, fontWeight: 600 }}>{metric.delta >= 0 ? '↑' : '↓'} {Math.abs(metric.delta)}%</div>
                  <Sparkline values={metric.trend} color={deltaColor} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section style={{ marginBottom: 24 }}>
        <div style={{ ...sectionLabel, marginBottom: 12 }}>Recent Releases</div>
        <div style={{ background: C.elev, border: `1px solid ${C.border}`, borderRadius: 6, overflow: 'hidden' }}>
          {artist.recentReleases.map((track, index) => (
            <div key={track.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderBottom: index === artist.recentReleases.length - 1 ? 'none' : `1px solid ${C.border}` }}>
              <div style={{ ...tnum, color: C.tm, fontSize: 11, fontWeight: 500, width: 16 }}>{index + 1}</div>
              <img src={track.thumbnailUrl} alt={track.title} style={{ width: 36, height: 36, borderRadius: 4, objectFit: 'cover' }} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ color: C.tp, fontSize: 13, fontWeight: 600 }}>{track.title}</div>
                <div style={{ color: C.ts, fontSize: 11 }}>{track.releaseDate}</div>
              </div>
              {!mobile && <div style={{ ...tnum, color: C.ts, fontSize: 12, fontWeight: 600, flexShrink: 0 }}>{track.streams}</div>}
              <div style={{ borderRadius: 999, padding: '4px 8px', background: 'rgba(0,229,255,0.08)', border: '1px solid rgba(0,229,255,0.2)', color: C.cyan, fontSize: 10, fontWeight: 600, flexShrink: 0 }}>{track.momentumContribution}</div>
            </div>
          ))}
          <div style={{ padding: '12px 16px' }}>
            <a href={artist.spotifyUrl} target="_blank" rel="noreferrer" style={{ color: C.cyan, textDecoration: 'none', fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em' }}>View On Spotify →</a>
          </div>
        </div>
      </section>

      <section style={{ marginBottom: 24 }}>
        <div style={{ ...sectionLabel, marginBottom: 12 }}>Intelligence Feed</div>
        <div style={{ background: C.elev, border: `1px solid ${C.border}`, borderRadius: 6, padding: '0 16px', maxHeight: 320, overflowY: 'auto' }}>
          {artist.intelligenceFeed.map((item, index) => (
            <div key={`${item.source}-${index}`} style={{ display: mobile ? 'flex' : 'grid', flexDirection: mobile ? 'column' : undefined, gridTemplateColumns: mobile ? undefined : '126px minmax(0, 1fr) 64px', gap: mobile ? 6 : 12, alignItems: mobile ? 'flex-start' : 'start', padding: '14px 0', borderBottom: index === artist.intelligenceFeed.length - 1 ? 'none' : `1px solid ${C.subtle}` }}>
              <div><div style={{ display: 'inline-flex', padding: '4px 8px', borderRadius: 999, background: feedTone[item.source].bg, color: feedTone[item.source].color, fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{item.source}</div></div>
              <div style={{ minWidth: 0 }}>
                <div style={{ color: C.tp, fontSize: 13, fontWeight: 600, marginBottom: 4 }}>{item.headline}</div>
                <div style={{ color: C.ts, fontSize: 12, whiteSpace: mobile ? 'normal' : 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.detail}</div>
              </div>
              {!mobile && <div style={{ color: C.tm, fontSize: 11, textAlign: 'right' }}>{item.timestamp}</div>}
            </div>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: 32 }}>
        <div style={{ ...sectionLabel, marginBottom: 12 }}>LabelHead Analysis</div>
        <div style={{ background: C.elev, border: `1px solid ${C.border}`, borderRadius: 6, padding: mobile ? 16 : 20 }}>
          <div style={{ display: 'inline-flex', padding: '3px 8px', borderRadius: 4, background: 'rgba(0,229,255,0.08)', border: '1px solid rgba(0,229,255,0.2)', color: C.cyan, fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: 14 }}>Scout Report</div>
          <div style={{ color: C.ts, fontSize: 14, lineHeight: 1.7, marginBottom: 14 }}>{artist.scoutReport}</div>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
            <div style={{ color: artist.confidence === 'HIGH' ? C.green : artist.confidence === 'MEDIUM' ? C.amber : C.red, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Confidence: {artist.confidence}</div>
            <div style={{ color: C.tm, fontSize: 11 }}>{artist.updatedAt}</div>
          </div>
        </div>
      </section>
    </>
  );

  // ── MOBILE: Full-screen bottom sheet ──
  if (isMobile) {
    return (
      <div
        style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.82)',
          opacity: mounted ? 1 : 0,
          transition: 'opacity 200ms ease-out',
        }}
        onClick={onClose}
      >
        <div
          ref={sheetRef}
          role="dialog"
          aria-modal="true"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          style={{
            ...base,
            position: 'fixed',
            left: 0, right: 0, bottom: 0,
            top: 0,
            background: C.bg,
            borderRadius: '12px 12px 0 0',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            transform: mounted ? 'translateY(0)' : 'translateY(100%)',
            transition: 'transform 300ms cubic-bezier(0.32, 0.72, 0, 1)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Drag handle + close button */}
          <div style={{ position: 'relative', flexShrink: 0, padding: '10px 16px 4px', zIndex: 2 }}>
            <div style={{ width: 32, height: 4, borderRadius: 2, background: 'rgba(255,255,255,0.2)', margin: '0 auto 8px' }} />
            <button
              type="button"
              onClick={onClose}
              style={{
                ...base, position: 'absolute', top: 10, right: 12,
                width: 32, height: 32, borderRadius: 16,
                background: 'rgba(255,255,255,0.08)', border: 'none',
                color: C.ts, fontSize: 16, fontWeight: 400,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          </div>

          {/* Scrollable content */}
          <div style={{ flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: '0 16px 16px' }}>
            {mainContent(true)}
          </div>

          {/* Sticky footer */}
          <footer style={{
            flexShrink: 0,
            background: C.app, borderTop: `1px solid ${C.border}`,
            padding: '12px 16px',
            paddingBottom: 'max(12px, env(safe-area-inset-bottom))',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
          }}>
            <div style={{ display: 'flex', gap: 6, minWidth: 0, overflowX: 'auto', scrollbarWidth: 'none', flex: 1 }}>
              {[
                { label: `${artist.ownershipPct}%`, color: own, bg: 'rgba(255,255,255,0.03)', border: C.border },
                { label: `${artist.multiplier}×`, color: C.cyan, bg: 'rgba(0,229,255,0.08)', border: 'rgba(0,229,255,0.2)' },
              ].map((pill) => <div key={pill.label} style={{ padding: '5px 8px', borderRadius: 999, background: pill.bg, border: `1px solid ${pill.border}`, color: pill.color, fontSize: 10, fontWeight: 600, whiteSpace: 'nowrap' }}>{pill.label}</div>)}
            </div>
            <button type="button" onClick={artist.signStatus === 'locked' ? undefined : onDraftAction} disabled={artist.signStatus === 'locked'} style={{ ...base, ...footerButton, minWidth: 140, height: 44, borderRadius: 4, fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', cursor: artist.signStatus === 'locked' ? 'not-allowed' : 'pointer', flexShrink: 0 }}>{footerButton.label}</button>
          </footer>
        </div>
      </div>
    );
  }

  // ── DESKTOP: Modal/panel layout (unchanged) ──
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        style={{
          ...base,
          width: 'min(1100px, calc(100vw - 48px))',
          height: 'min(88vh, calc(100vh - 48px))',
          background: C.bg,
          border: `1px solid ${C.border}`,
          borderRadius: 8,
          boxShadow: '0 24px 80px rgba(0,0,0,0.85), 0 0 0 1px rgba(0,229,255,0.06)',
          display: 'grid',
          gridTemplateRows: 'minmax(0,1fr) 64px',
          overflow: 'hidden',
          opacity: mounted ? 1 : 0,
          transform: mounted ? 'translateY(0)' : 'translateY(12px)',
          transition: 'opacity 280ms ease-out, transform 280ms ease-out',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 300px', minHeight: 0 }}>
          <div style={{ minHeight: 0, minWidth: 0, overflowY: 'auto', padding: 24 }}>
            {mainContent(false)}
          </div>

          <aside style={{ background: '#111111', borderLeft: `1px solid ${C.subtle}`, padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 24, minHeight: 0, minWidth: 0, overflowY: 'auto' }}>
            {sidebarContent(false)}
          </aside>
        </div>

        <footer style={{ background: C.app, borderTop: `1px solid ${C.border}`, padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, minWidth: 0 }}>
          <div style={{ display: 'flex', gap: 8, minWidth: 0, overflowX: 'auto', scrollbarWidth: 'none' }}>
            {[
              { label: `${artist.ownershipPct}% OWNERSHIP`, color: own, bg: 'rgba(255,255,255,0.03)', border: C.border },
              { label: `${artist.multiplier} MULTIPLIER`, color: C.cyan, bg: 'rgba(0,229,255,0.08)', border: 'rgba(0,229,255,0.2)' },
              { label: `${artist.leadTimeDays}D WINDOW`, color: C.cyan, bg: 'rgba(0,229,255,0.08)', border: 'rgba(0,229,255,0.2)' },
            ].map((pill) => <div key={pill.label} style={{ padding: '6px 10px', borderRadius: 999, background: pill.bg, border: `1px solid ${pill.border}`, color: pill.color, fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', whiteSpace: 'nowrap' }}>{pill.label}</div>)}
          </div>
          <button type="button" onClick={artist.signStatus === 'locked' ? undefined : onDraftAction} disabled={artist.signStatus === 'locked'} style={{ ...base, ...footerButton, width: 180, minWidth: 180, height: 40, borderRadius: 4, fontSize: 13, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', cursor: artist.signStatus === 'locked' ? 'not-allowed' : 'pointer', flexShrink: 0 }}>{footerButton.label}</button>
        </footer>
      </div>
    </div>
  );
};
