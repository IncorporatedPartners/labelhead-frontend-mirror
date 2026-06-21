import React from 'react';
import {
  ScatterChart, Scatter, XAxis, YAxis, ZAxis, CartesianGrid, ReferenceArea, ResponsiveContainer, Tooltip,
} from 'recharts';
import type { PoolPoint } from '../../fixtures/competition';

/**
 * T3 — Draft pool scatter (the default pool view). Momentum × ownership. The
 * upper-left quadrant — high Momentum, low ownership — IS the game, shaded so it's
 * legible in two seconds. Source-agnostic: fed from the live /api/artists directory
 * (momentum + ownershipPct→fraction) in production, or the fixture pool for the demo.
 */

// The game lives here: momentum ≥ this, ownership ≤ this.
const HOT_MOMENTUM = 9;
const LOW_OWNERSHIP = 0.12;

const isUpperLeft = (a: PoolPoint) => a.momentum >= HOT_MOMENTUM && a.ownership <= LOW_OWNERSHIP;

interface Datum {
  x: number; // ownership 0–1
  y: number; // momentum 0–15
  z: number;
  point: PoolPoint;
}

const Dot: React.FC<any> = (props) => {
  const { cx, cy, payload } = props;
  if (cx == null || cy == null) return null;
  const hot = isUpperLeft(payload.point);
  return (
    <circle
      cx={cx}
      cy={cy}
      r={hot ? 7 : 5}
      fill={hot ? 'var(--color-brand-accent)' : 'var(--color-text-muted)'}
      fillOpacity={hot ? 0.95 : 0.55}
      stroke={hot ? 'var(--color-brand-accent)' : 'transparent'}
      strokeWidth={hot ? 1.5 : 0}
    />
  );
};

const PoolTooltip: React.FC<any> = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const a: PoolPoint = payload[0].payload.point;
  return (
    <div className="rounded-[10px] border border-border-default bg-bg-elevated px-3 py-2 shadow-xl">
      <div className="text-[13px] font-[700] text-text-heading">{a.name}</div>
      <div className="mt-1 space-y-0.5 text-[11px] text-text-secondary">
        <div>Momentum <span className="font-[600] tabular-nums text-text-heading">{a.momentum.toFixed(1)}</span></div>
        <div>Ownership <span className="font-[600] tabular-nums text-text-heading">{Math.round(a.ownership * 100)}%</span></div>
        {a.arAlpha != null && (
          <div>A&amp;R Alpha <span className="font-[600] tabular-nums text-brand-accent">{a.arAlpha.toFixed(2)}×</span></div>
        )}
      </div>
    </div>
  );
};

interface Props {
  points: PoolPoint[];
  onSelect?: (a: PoolPoint) => void;
  selectedId?: string | null;
}

export const DraftPoolScatter: React.FC<Props> = ({ points, onSelect }) => {
  const data: Datum[] = points.map((a) => ({
    x: a.ownership,
    y: a.momentum,
    z: isUpperLeft(a) ? 2 : 1,
    point: a,
  }));

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-[700] uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
          High Momentum · Low ownership = the game
        </span>
        <span className="text-[11px] text-text-muted">Momentum ↑ · Ownership →</span>
      </div>
      <div className="h-[360px] w-full sm:h-[440px]">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 12, right: 16, bottom: 28, left: 4 }}>
            <CartesianGrid stroke="var(--color-border-subtle)" strokeDasharray="2 4" />
            <ReferenceArea
              x1={0}
              x2={LOW_OWNERSHIP}
              y1={HOT_MOMENTUM}
              y2={15}
              {...({
                fill: 'var(--color-brand-accent)',
                fillOpacity: 0.08,
                stroke: 'var(--color-brand-accent)',
                strokeOpacity: 0.3,
                strokeDasharray: '4 4',
              } as Record<string, unknown>)}
            />
            <XAxis
              type="number" dataKey="x" domain={[0, 1]}
              tickFormatter={(v) => `${Math.round(v * 100)}%`}
              tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
              stroke="var(--color-border-default)"
              label={{ value: 'Ownership', position: 'insideBottom', offset: -14, fill: 'var(--color-text-metadata)', fontSize: 11 }}
            />
            <YAxis
              type="number" dataKey="y" domain={[0, 15]}
              tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
              stroke="var(--color-border-default)"
              label={{ value: 'Momentum', angle: -90, position: 'insideLeft', fill: 'var(--color-text-metadata)', fontSize: 11 }}
            />
            <ZAxis type="number" dataKey="z" range={[40, 120]} />
            <Tooltip content={<PoolTooltip />} cursor={{ stroke: 'var(--color-border-hover)', strokeDasharray: '3 3' }} />
            <Scatter
              data={data}
              shape={<Dot />}
              onClick={(d: any) => onSelect?.(d.point)}
              style={{ cursor: onSelect ? 'pointer' : 'default' }}
            />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
