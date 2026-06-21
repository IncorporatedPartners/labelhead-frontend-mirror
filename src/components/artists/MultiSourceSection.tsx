import React, { useState } from 'react';
import { motion } from 'motion/react';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useMultiSource } from '../../hooks/useMultiSource';

// Design tokens — mirror the C object used in ArtistProfilePage
const T = {
  border:  '#222222',
  tp:      '#F0F0F0',   // text-primary
  ts:      '#888888',   // text-secondary
  tm:      '#444444',   // text-muted
  cyan:    '#00E5FF',
  green:   '#00C48C',
  red:     '#FF4D4D',
  bg:      '#111111',
  bgDeep:  '#0C0C0C',
};

// ─── Helpers ────────────────────────────────────────────────────────────────

const fmt = (n: number | null | undefined): string => {
  if (n == null) return '—';
  const abs = Math.abs(n);
  if (abs >= 1_000_000) return `${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000)     return `${Math.round(abs / 1_000)}K`;
  return n.toLocaleString();
};

const fmtDelta = (n: number | null | undefined): { text: string; positive: boolean } | null => {
  if (n == null || n === 0) return null;
  const abs = Math.abs(n);
  const s = abs >= 1_000_000 ? `${(abs / 1_000_000).toFixed(1)}M`
    : abs >= 1_000 ? `${Math.round(abs / 1_000)}K`
    : abs.toLocaleString();
  return { text: n > 0 ? `+${s}` : `−${s}`, positive: n > 0 };
};

const fmtDate = (dateStr: string, opts?: Intl.DateTimeFormatOptions): string => {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', opts ?? { month: 'short', year: '2-digit' });
};

const seriesDelta = (pts: { value: number | null }[]): number | null => {
  const valid = pts.filter(p => p.value != null);
  if (valid.length < 2) return null;
  return valid[valid.length - 1].value! - valid[0].value!;
};

// ─── Status badge ────────────────────────────────────────────────────────────

const StatusBadge: React.FC<{ live: boolean }> = ({ live }) => (
  <span style={{
    display:         'inline-flex',
    alignItems:      'center',
    gap:             4,
    fontSize:        9,
    fontWeight:      700,
    letterSpacing:   '0.1em',
    textTransform:   'uppercase',
    color:           live ? T.cyan : T.tm,
    background:      live ? `${T.cyan}14` : `${T.tm}18`,
    border:          `1px solid ${live ? T.cyan + '30' : T.tm + '30'}`,
    borderRadius:    4,
    padding:         '2px 6px',
    flexShrink:      0,
  }}>
    {live && (
      <span style={{
        width: 4, height: 4, borderRadius: '50%',
        background: T.cyan, flexShrink: 0,
      }} />
    )}
    {live ? 'Live' : 'Tracking'}
  </span>
);

// ─── Chart tooltip ───────────────────────────────────────────────────────────

const ChartTip: React.FC<{ active?: boolean; payload?: any[] }> = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const { date, value } = payload[0].payload;
  return (
    <div style={{
      background:   '#1C1C1C',
      border:       `1px solid ${T.border}`,
      borderRadius: 6,
      padding:      '6px 10px',
    }}>
      <div style={{ color: T.tm, fontSize: 9, marginBottom: 2 }}>
        {fmtDate(date, { month: 'short', day: 'numeric', year: '2-digit' })}
      </div>
      <div style={{
        color:              T.tp,
        fontSize:           13,
        fontWeight:         700,
        fontVariantNumeric: 'tabular-nums',
        fontFamily:         "'Cabinet Grotesk', sans-serif",
      }}>
        {value != null ? fmt(value) : '—'}
      </div>
    </div>
  );
};

// ─── Section divider ─────────────────────────────────────────────────────────

const Divider: React.FC = () => (
  <div style={{ borderTop: `1px solid ${T.border}` }} />
);

// ─── Main component ──────────────────────────────────────────────────────────

type TimeRange = '30d' | '90d' | '365d';

const RANGE_LABELS: Record<TimeRange, string> = { '30d': '30D', '90d': '90D', '365d': '1Y' };

interface Props {
  artistId: string | null;
}

export const MultiSourceSection: React.FC<Props> = ({ artistId }) => {
  const [timeRange, setTimeRange] = useState<TimeRange>('365d');
  const { data, isLoading } = useMultiSource(artistId, timeRange);

  // Loading skeleton — approximate section height
  if (isLoading) {
    return (
      <div
        className="rounded-lg p-4 animate-pulse"
        style={{ background: T.bg, border: `1px solid ${T.border}` }}
      >
        <div className="h-3 w-28 rounded mb-4" style={{ background: T.tm + '22' }} />
        <div className="h-[110px] rounded mb-3" style={{ background: T.tm + '18' }} />
        <div className="flex gap-3">
          <div className="h-8 flex-1 rounded" style={{ background: T.tm + '18' }} />
          <div className="h-8 flex-1 rounded" style={{ background: T.tm + '18' }} />
        </div>
      </div>
    );
  }

  // Nothing to render (artist not in identity pipeline)
  if (
    !data ||
    (data.sources.length === 0 && !data.lastfm.available && !data.scores.available)
  ) {
    return null;
  }

  const spotify         = data.sources.find(s => s.source === 'spotify');
  const pendingSources  = data.sources.filter(s => s.source !== 'spotify');
  const lf              = data.lastfm;
  const sc              = data.scores;

  const mlSeries        = spotify?.series?.monthly_listeners ?? [];
  const flSeries        = spotify?.series?.followers ?? [];
  const mlDeltaFmt      = fmtDelta(seriesDelta(mlSeries));
  const flDeltaFmt      = fmtDelta(seriesDelta(flSeries));
  const lfDeltaFmt      = fmtDelta(lf.listeners_delta);
  const flCurrent       = flSeries.length ? flSeries[flSeries.length - 1].value : null;
  const mlCurrent       = mlSeries.length ? mlSeries[mlSeries.length - 1].value : null;

  // X-axis: ~5 ticks across the 365d window (up to 120 downsampled points)
  const mlTickInterval  = Math.max(1, Math.floor(mlSeries.length / 5));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.25 }}
      className="rounded-lg overflow-hidden"
      style={{ background: T.bg, border: `1px solid ${T.border}` }}
    >
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-3">
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: T.ts }}>
            Signal Sources
          </div>
          <div style={{ fontSize: 10, color: T.tm, marginTop: 2 }}>
            Raw data inputs to the scoring pipeline
          </div>
        </div>
        {/* Window range toggle */}
        <div style={{
          display: 'flex', border: `1px solid ${T.border}`, borderRadius: 6,
          overflow: 'hidden', flexShrink: 0,
        }}>
          {(Object.keys(RANGE_LABELS) as TimeRange[]).map(r => (
            <button
              key={r}
              onClick={() => setTimeRange(r)}
              className="active:scale-[0.97] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-brand-accent"
              style={{
                background:    timeRange === r ? `${T.tp}14` : 'transparent',
                color:         timeRange === r ? T.tp : T.tm,
                border:        'none',
                borderLeft:    r !== '30d' ? `1px solid ${T.border}` : 'none',
                padding:       '3px 8px',
                fontSize:      9,
                fontWeight:    700,
                letterSpacing: '0.06em',
                cursor:        'pointer',
                transition:    'background 0.15s, color 0.15s',
              }}
              aria-pressed={timeRange === r}
              aria-label={`Show ${RANGE_LABELS[r]} of data`}
            >
              {RANGE_LABELS[r]}
            </button>
          ))}
        </div>
      </div>

      {/* ── Spotify ──────────────────────────────────────────────────────── */}
      {spotify && (
        <>
          <Divider />
          <div className="px-4 pt-3 pb-0 flex items-center gap-2">
            <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.ts }}>
              Spotify
            </span>
            <StatusBadge live={spotify.status === 'live'} />
          </div>

          {spotify.status === 'live' && mlSeries.length >= 2 ? (
            <>
              {/* Area chart — monthly listeners 365d */}
              <div style={{ height: 110, marginTop: 8 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={mlSeries} margin={{ top: 4, right: 16, bottom: 4, left: 16 }}>
                    <defs>
                      <linearGradient id="msml" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%"   stopColor="#F2F0EB" stopOpacity={0.13} />
                        <stop offset="100%" stopColor="#F2F0EB" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      tickFormatter={v => fmtDate(v, { month: 'short' })}
                      interval={mlTickInterval}
                      tick={{ fill: T.tm, fontSize: 9, fontFamily: "'Cabinet Grotesk', sans-serif" }}
                      axisLine={false}
                      tickLine={false}
                      dy={4}
                    />
                    <Tooltip
                      content={<ChartTip />}
                      cursor={{ stroke: T.tm, strokeWidth: 1, strokeDasharray: '3 3' }}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="rgba(242,240,235,0.6)"
                      strokeWidth={1.5}
                      fill="url(#msml)"
                      connectNulls={false}
                      dot={false}
                      activeDot={{ r: 3, fill: T.tp, strokeWidth: 0 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-2 gap-4 px-4 pb-4 pt-2">
                <div>
                  <div style={{ fontSize: 10, color: T.tm, marginBottom: 3 }}>Monthly Listeners</div>
                  <div className="flex items-baseline gap-1.5">
                    <span style={{ fontSize: 17, fontWeight: 700, color: T.tp, fontVariantNumeric: 'tabular-nums' }}>
                      {fmt(mlCurrent)}
                    </span>
                    {mlDeltaFmt && (
                      <span style={{ fontSize: 11, fontWeight: 600, color: mlDeltaFmt.positive ? T.green : T.red, fontVariantNumeric: 'tabular-nums' }}>
                        {mlDeltaFmt.text}
                      </span>
                    )}
                  </div>
                </div>
                {flCurrent != null && (
                  <div>
                    <div style={{ fontSize: 10, color: T.tm, marginBottom: 3 }}>Followers</div>
                    <div className="flex items-baseline gap-1.5">
                      <span style={{ fontSize: 17, fontWeight: 700, color: T.tp, fontVariantNumeric: 'tabular-nums' }}>
                        {fmt(flCurrent)}
                      </span>
                      {flDeltaFmt && (
                        <span style={{ fontSize: 11, fontWeight: 600, color: flDeltaFmt.positive ? T.green : T.red, fontVariantNumeric: 'tabular-nums' }}>
                          {flDeltaFmt.text}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            /* Tracking state — intentional, not broken */
            <div className="px-4 pb-4 pt-2">
              <p style={{ fontSize: 12, color: T.tm, lineHeight: 1.6, margin: 0 }}>
                {spotify.trackingNote
                  ?? `Series accruing since ${fmtDate(spotify.coverage?.from ?? '', { month: 'short', day: 'numeric', year: 'numeric' })}.`
                }
              </p>
              <p style={{ fontSize: 10, color: T.tm, opacity: 0.45, marginTop: 4 }}>
                Activates at 30+ days of data.
              </p>
            </div>
          )}
        </>
      )}

      {/* ── Last.fm ──────────────────────────────────────────────────────── */}
      {lf.available && (
        <>
          <Divider />
          <div className="flex items-center justify-between gap-4 flex-wrap px-4 py-3">
            <div className="flex items-center gap-2 shrink-0">
              <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.ts }}>
                Last.fm
              </span>
              <StatusBadge live />
            </div>
            <div className="flex gap-6 flex-wrap">
              <div>
                <div style={{ fontSize: 10, color: T.tm, marginBottom: 2 }}>Listeners</div>
                <div className="flex items-baseline gap-1.5">
                  <span style={{ fontSize: 14, fontWeight: 700, color: T.tp, fontVariantNumeric: 'tabular-nums' }}>
                    {fmt(lf.listeners)}
                  </span>
                  {lfDeltaFmt && (
                    <span style={{ fontSize: 10, fontWeight: 600, color: lfDeltaFmt.positive ? T.green : T.red, fontVariantNumeric: 'tabular-nums' }}>
                      {lfDeltaFmt.text}
                    </span>
                  )}
                </div>
              </div>
              {lf.playcount != null && lf.playcount > 0 && (
                <div>
                  <div style={{ fontSize: 10, color: T.tm, marginBottom: 2 }}>Playcount</div>
                  <span style={{ fontSize: 14, fontWeight: 700, color: T.ts, fontVariantNumeric: 'tabular-nums' }}>
                    {fmt(lf.playcount)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* ── LabelHead scores (Momentum only — Motion/Alpha excluded by contract) ── */}
      {/* scored_at null means the window row exists but the pipeline hasn't run yet — hide */}
      {sc.available && sc.momentum != null && sc.scored_at !== null && (
        <>
          <Divider />
          <div className="flex items-center gap-4 flex-wrap px-4 py-3">
            <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: T.tm }}>
              LabelHead Score
            </span>
            <div className="flex items-center gap-5 flex-wrap">
              <div>
                <span style={{ fontSize: 9, color: T.tm }}>Momentum </span>
                <span style={{ fontSize: 14, fontWeight: 700, color: T.tp, fontVariantNumeric: 'tabular-nums' }}>
                  {sc.momentum.toFixed(1)}
                </span>
              </div>
              {sc.components && (
                <>
                  {sc.components.acceleration != null && (
                    <div>
                      <span style={{ fontSize: 9, color: T.tm }}>Acc </span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: T.ts, fontVariantNumeric: 'tabular-nums' }}>
                        {sc.components.acceleration.toFixed(1)}
                      </span>
                    </div>
                  )}
                  {sc.components.cultural_gravity != null && (
                    <div>
                      <span style={{ fontSize: 9, color: T.tm }}>CG </span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: T.ts, fontVariantNumeric: 'tabular-nums' }}>
                        {sc.components.cultural_gravity.toFixed(1)}
                      </span>
                    </div>
                  )}
                  {sc.components.longevity != null && (
                    <div>
                      <span style={{ fontSize: 9, color: T.tm }}>Lon </span>
                      <span style={{ fontSize: 13, fontWeight: 600, color: T.ts, fontVariantNumeric: 'tabular-nums' }}>
                        {sc.components.longevity.toFixed(1)}
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}

      {/* ── Pending / tracking sources ───────────────────────────────────── */}
      {pendingSources.length > 0 && (
        <>
          <Divider />
          <div
            className="grid grid-cols-2 sm:grid-cols-4"
            style={{ background: T.border, gap: 1 }}
          >
            {pendingSources.map(src => (
              <div
                key={src.source}
                className="flex flex-col gap-1 px-3 py-3"
                style={{ background: T.bgDeep }}
              >
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span style={{
                    fontSize:      9,
                    fontWeight:    800,
                    letterSpacing: '0.12em',
                    textTransform: 'uppercase',
                    color:         T.tm,
                  }}>
                    {src.displayName}
                  </span>
                  <StatusBadge live={false} />
                </div>
                {src.coverage?.from && (
                  <p style={{ fontSize: 10, color: T.tm, lineHeight: 1.4, margin: 0 }}>
                    Since {fmtDate(src.coverage.from, { month: 'short', year: 'numeric' })}
                  </p>
                )}
                <p style={{ fontSize: 9, color: T.tm, opacity: 0.4, margin: 0, lineHeight: 1.4 }}>
                  30+ days to activate
                </p>
              </div>
            ))}
          </div>
        </>
      )}
    </motion.div>
  );
};
