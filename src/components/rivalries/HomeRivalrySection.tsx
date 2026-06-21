import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock3, Newspaper, Radar } from 'lucide-react';
import { ArtistImage } from '../ArtistImage';
import {
  RivalryMomentumSurface,
  RivalrySignalMixBar,
} from './RivalryDataViz';
import { useRivalryIntelligence } from '../../hooks/useRivalryIntelligence';
import type {
  RivalryMarketStance,
  RivalrySnapshot,
  RivalrySnapshotArtist,
} from '../../lib/api';
import { getArtistProfileUrl } from '../../utils/artistLinks';

const numberFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const clampLines = (lines: number): React.CSSProperties => ({
  display: '-webkit-box',
  WebkitLineClamp: lines,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
});

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const formatSigned = (value: number) => {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? '+' : ''}${rounded}`;
};

const formatCompactListeners = (value: number) =>
  value > 0 ? numberFormatter.format(value) : '0';

const formatCompactDelta = (value: number) => {
  const absolute = Math.abs(value);
  const formatted =
    absolute >= 1000 ? numberFormatter.format(absolute) : `${Math.round(absolute)}`;

  if (value === 0) return '0';
  return `${value > 0 ? '+' : '-'}${formatted}`;
};

const hashString = (value: string) => {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const seededNoise = (seed: number, step: number) => {
  const raw = Math.sin((seed + step * 37.17) * 0.00031) * 43758.5453;
  return raw - Math.floor(raw);
};

const buildMiniTrendSeries = (
  rivalry: RivalrySnapshot,
  artist: RivalrySnapshotArtist,
  emphasis: 'leader' | 'challenger',
) => {
  const seed = hashString(`${rivalry.id}:${artist.id}`);
  const start =
    artist.signalScore -
    artist.narrativeDelta * 0.28 -
    clamp(artist.listenersDelta / 900, -7, 10) -
    (emphasis === 'leader' ? 4 : 7);
  const baseline = clamp(start, 8, 88);
  const end = clamp(artist.signalScore, 8, 99);

  return Array.from({ length: 7 }, (_, index) => {
    const progress = index / 6;
    const wave = Math.sin(progress * Math.PI * 1.8 + seed * 0.0002) * 2.1;
    const noise = (seededNoise(seed, index) - 0.5) * 2.4;
    const drift = baseline + (end - baseline) * progress;
    const lateLift =
      progress > 0.55
        ? (rivalry.support.narrativeEvents + rivalry.support.sharedStories * 0.4) *
          (progress - 0.55) *
          (emphasis === 'leader' ? 1.1 : 0.75)
        : 0;

    return clamp(drift + wave + noise + lateLift, 8, 99);
  });
};

const MARKET_META: Record<
  RivalryMarketStance,
  { color: string; border: string; background: string }
> = {
  add: {
    color: '#00C48C',
    border: 'rgba(0,196,140,0.26)',
    background: 'rgba(0,196,140,0.1)',
  },
  watch: {
    color: '#FFA800',
    border: 'rgba(255,168,0,0.24)',
    background: 'rgba(255,168,0,0.1)',
  },
  fade: {
    color: '#FF4D4D',
    border: 'rgba(255,77,77,0.24)',
    background: 'rgba(255,77,77,0.1)',
  },
};

const CLASSIFICATION_META = {
  conflict: {
    label: 'Conflict',
    color: '#FF5C5C',
    border: 'rgba(255,92,92,0.24)',
    background: 'rgba(255,92,92,0.1)',
  },
  competition: {
    label: 'Competition',
    color: '#FFB020',
    border: 'rgba(255,176,32,0.24)',
    background: 'rgba(255,176,32,0.1)',
  },
  narrative: {
    label: 'Narrative',
    color: '#00E5FF',
    border: 'rgba(0,229,255,0.24)',
    background: 'rgba(0,229,255,0.1)',
  },
} as const;

const STATUS_META = {
  live: {
    label: 'Live now',
    color: '#00C48C',
    border: 'rgba(0,196,140,0.24)',
    background: 'rgba(0,196,140,0.1)',
  },
  watch: {
    label: 'Watch',
    color: '#FFB020',
    border: 'rgba(255,176,32,0.24)',
    background: 'rgba(255,176,32,0.1)',
  },
  cooling: {
    label: 'Cooling',
    color: '#A0A0A0',
    border: 'rgba(160,160,160,0.2)',
    background: 'rgba(160,160,160,0.08)',
  },
} as const;

const EvidenceKicker: React.FC<{
  source: string;
  typeLabel: string | null;
}> = ({ source, typeLabel }) => (
  <div className="text-[11px] uppercase tracking-[0.08em] text-text-metadata">
    {typeLabel ? `${source} / ${typeLabel}` : source}
  </div>
);

const Chip: React.FC<{
  label: string;
  color: string;
  border: string;
  background: string;
}> = ({ label, color, border, background }) => (
  <span
    className="inline-flex items-center rounded-full border px-3 py-1 text-[10px] font-[700] uppercase tracking-[0.08em]"
    style={{ color, borderColor: border, background }}
  >
    {label}
  </span>
);

const StripMetric: React.FC<{
  label: string;
  value: string;
}> = ({ label, value }) => (
  <div>
    <div className="text-[10px] uppercase tracking-[0.08em] text-text-metadata">{label}</div>
    <div className="mt-1 text-[13px] font-[700] leading-none text-text-heading">{value}</div>
  </div>
);

const ArtistSummaryStrip: React.FC<{
  artist: RivalrySnapshotArtist;
}> = ({ artist }) => {
  const isLeader = artist.position === 'leader';

  return (
    <Link
      to={getArtistProfileUrl(artist.name)}
      className="group rounded-[22px] border border-white/8 bg-black/18 p-4 transition-[transform,border-color,background] duration-300 hover:-translate-y-[1px] hover:border-border-hover hover:bg-black/28"
    >
      <div className="flex items-start gap-3">
        <ArtistImage
          artistName={artist.name}
          fallbackImage={artist.imageUrl || undefined}
          size="sm"
          alt={artist.name}
          className="h-11 w-11 rounded-[16px] border border-border-default object-cover"
        />

        <div className="min-w-0 flex-1">
          <div className="text-[18px] font-[700] leading-[1.12] text-text-heading">
            {artist.name}
          </div>
          <div
            className={`mt-1 text-[10px] font-[700] uppercase tracking-[0.08em] ${
              isLeader ? 'text-brand-accent' : 'text-text-secondary'
            }`}
          >
            {isLeader ? 'Current edge' : 'Pressure side'}
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div
            className={`text-[24px] font-[700] leading-none ${
              isLeader ? 'text-brand-accent' : 'text-text-heading'
            }`}
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {formatSigned(artist.signalScore)}
          </div>
          <div className="mt-1 text-[11px] text-text-metadata">
            {formatCompactDelta(artist.listenersDelta)} listeners
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <StripMetric label="Narrative" value={formatSigned(artist.narrativeDelta)} />
        <StripMetric label="Own" value={`${artist.ownershipPct.toFixed(1)}%`} />
        <StripMetric label="Base" value={formatCompactListeners(artist.listeners)} />
      </div>
    </Link>
  );
};

const SupportingMiniTrend: React.FC<{
  rivalry: RivalrySnapshot;
}> = ({ rivalry }) => {
  const artists = [...rivalry.artists].sort((left, right) => right.signalScore - left.signalScore);

  if (artists.length < 2) return null;

  const lead = artists[0];
  const chase = artists[1];
  const leadValues = buildMiniTrendSeries(rivalry, lead, 'leader');
  const chaseValues = buildMiniTrendSeries(rivalry, chase, 'challenger');
  const width = 108;
  const height = 36;
  const minValue = Math.min(...leadValues, ...chaseValues);
  const maxValue = Math.max(...leadValues, ...chaseValues);
  const range = maxValue - minValue || 1;

  const toPoints = (values: number[]) =>
    values
      .map((value, index) => {
        const x = (index / Math.max(values.length - 1, 1)) * width;
        const y = height - ((value - minValue) / range) * (height - 4) - 2;
        return `${x},${y}`;
      })
      .join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-[36px] w-full overflow-visible">
      <line
        x1="0"
        y1={height - 2}
        x2={width}
        y2={height - 2}
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="1"
      />
      <polyline
        points={toPoints(chaseValues)}
        fill="none"
        stroke="rgba(255,255,255,0.42)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points={toPoints(leadValues)}
        fill="none"
        stroke="#00E5FF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const SupportingRivalryNote: React.FC<{
  rivalry: RivalrySnapshot;
}> = ({ rivalry }) => {
  const artists = [...rivalry.artists].sort((left, right) => right.signalScore - left.signalScore);
  const lead = artists[0];
  const chase = artists[1];
  const classification = CLASSIFICATION_META[rivalry.classification];

  return (
    <div className="rounded-[22px] border border-white/8 bg-black/18 p-4">
      <div className="flex items-center gap-2">
        <Chip {...classification} />
        <div className="ml-auto flex items-center gap-2 text-[11px] text-text-metadata">
          <Clock3 className="h-3.5 w-3.5" />
          <span>{rivalry.freshnessLabel}</span>
        </div>
      </div>

      <div className="mt-3 grid items-center gap-3 grid-cols-[minmax(0,1fr)_104px]">
        <div className="min-w-0">
          <div className="text-[18px] font-[700] leading-[1.12] text-text-heading">
            {lead.name} vs {chase.name}
          </div>
          <div className="mt-1 text-[12px] leading-[1.6] text-text-secondary" style={clampLines(2)}>
            {rivalry.marketCall.label} because {rivalry.leader.reason}.
          </div>
        </div>

        <div className="shrink-0">
          <SupportingMiniTrend rivalry={rivalry} />
        </div>
      </div>
    </div>
  );
};

const LoadingState: React.FC = () => (
  <div className="rounded-[34px] border border-border-default bg-bg-card p-6 md:p-8">
    <div className="h-6 w-44 rounded-full bg-bg-elevated" />
    <div className="mt-2 h-4 w-[28rem] max-w-full rounded-full bg-bg-elevated" />
    <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1.55fr)_360px]">
      <div className="rounded-[30px] bg-bg-elevated p-6">
        <div className="h-8 w-52 rounded-[16px] bg-black/20" />
        <div className="mt-3 h-4 w-80 max-w-full rounded-full bg-black/20" />
        <div className="mt-5 h-48 rounded-[24px] bg-black/20" />
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="h-28 rounded-[22px] bg-black/20" />
          <div className="h-28 rounded-[22px] bg-black/20" />
        </div>
        <div className="mt-4 h-36 rounded-[24px] bg-black/20" />
      </div>
      <div className="rounded-[30px] bg-bg-elevated p-5">
        <div className="h-4 w-28 rounded-full bg-black/20" />
        <div className="mt-3 h-16 rounded-[20px] bg-black/20" />
        <div className="mt-3 h-28 rounded-[20px] bg-black/20" />
        <div className="mt-3 h-28 rounded-[20px] bg-black/20" />
      </div>
    </div>
  </div>
);

export const HomeRivalrySection: React.FC = () => {
  const { data, featuredRivalries, isLoading, isEmpty } = useRivalryIntelligence();

  if (isLoading) {
    return (
      <section className="mt-10 md:mt-[72px]">
        <LoadingState />
      </section>
    );
  }

  if (isEmpty || featuredRivalries.length === 0) {
    return (
      <section className="mt-10 md:mt-[72px]">
        <div className="rounded-[34px] border border-border-default bg-bg-card p-6 md:p-8">
          <div className="flex items-center gap-2">
            <Radar className="h-4 w-4 text-brand-accent" />
            <div className="text-[11px] font-[700] uppercase tracking-[0.1em] text-text-metadata">
              Rivalry Intelligence
            </div>
          </div>
          <div className="mt-4 max-w-[760px] text-[28px] font-[700] leading-[1.02] tracking-[-0.04em] text-text-heading">
            Nothing worth publishing yet. When two artists collide, you'll read it here first.
          </div>
          <div className="mt-4 max-w-[700px] text-[15px] leading-[1.8] text-text-secondary">
            We only run rivalries when the story is real. No filler matchups, no forced narratives. Check back when the culture gives us something.
          </div>
        </div>
      </section>
    );
  }

  const featured = featuredRivalries[0];
  const supporting = featuredRivalries.slice(1, 3);
  const artists = [...featured.artists].sort((left, right) => right.signalScore - left.signalScore);
  const lead = artists[0];
  const chase = artists[1];
  const classification = CLASSIFICATION_META[featured.classification];
  const status = STATUS_META[featured.status];
  const market = MARKET_META[featured.marketCall.stance];
  const leadEvidence = featured.evidence[0];
  const updatedAt = data?.generatedAt
    ? new Date(data.generatedAt).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;

  return (
    <section className="mt-10 md:mt-[72px]">
      <div className="relative overflow-hidden rounded-[34px] border border-border-default bg-bg-card p-6 shadow-[0_28px_120px_rgba(0,0,0,0.34)] md:p-8">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(0,229,255,0.08),transparent_28%),radial-gradient(circle_at_85%_12%,rgba(255,77,77,0.08),transparent_22%)]" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.18),transparent)]" />

        <div className="relative flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-[820px]">
            <div className="flex items-center gap-2">
              <Radar className="h-4 w-4 text-brand-accent" />
              <h2 className="text-[22px] font-[700] tracking-[-0.02em] text-text-heading">
                Rivalry Intelligence
              </h2>
            </div>
            <p className="mt-1 max-w-[760px] text-[13px] text-text-metadata">
              The culture was built on rivalries. Find out who's gaining, who's fading, and why it matters for your roster.
            </p>
            <div className="mt-1 text-[10px] font-[600] text-brand-accent">
              Flagged by Narrative Engine | Market Intelligence
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[12px] text-text-metadata">
            <span>{data?.summary.totalRivalries ?? 0} published signals</span>
            <span>{data?.summary.liveCount ?? 0} live</span>
            <span>{data?.summary.watchCount ?? 0} watch</span>
            <Link
              to="/rivalries"
              className="inline-flex items-center gap-2 rounded-full border border-brand-accent/20 bg-brand-accent/10 px-4 py-2 font-[700] uppercase tracking-[0.08em] text-brand-accent"
            >
              View All
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="relative mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1.55fr)_360px]">
          <article className="self-start overflow-hidden rounded-[30px] border border-white/8 bg-[linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))] p-5 md:p-6">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-90"
              style={{
                background: `linear-gradient(180deg, ${classification.background}, rgba(0,0,0,0))`,
              }}
            />

            <div className="relative flex flex-wrap items-center gap-2">
              <Chip {...classification} />
              <Chip {...status} />
              <div className="ml-auto flex items-center gap-2 text-[11px] text-text-metadata">
                <Clock3 className="h-3.5 w-3.5" />
                <span>{featured.freshnessLabel}</span>
              </div>
            </div>

            <div className="relative mt-5 grid items-start gap-6 xl:grid-cols-[minmax(0,1.25fr)_320px]">
              <div className="min-w-0">
                <div className="text-[11px] font-[700] uppercase tracking-[0.1em] text-text-metadata">
                  Featured matchup
                </div>
                <h3 className="mt-3 text-[24px] font-[700] leading-[1.04] tracking-[-0.03em] text-text-heading md:text-[30px]">
                  {lead.name} vs {chase.name}
                </h3>
                <p className="mt-3 max-w-[44rem] text-[15px] leading-[1.75] text-text-secondary">
                  {featured.whyNow}
                </p>

                <div className="mt-5">
                  <RivalryMomentumSurface rivalry={featured} compact />
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {artists.map((artist) => (
                    <ArtistSummaryStrip key={artist.id} artist={artist} />
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="rounded-[22px] border border-white/8 bg-black/18 p-4">
                  <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">
                    Why this matters now
                  </div>
                  <div className="mt-3 text-[18px] font-[600] leading-[1.45] text-text-heading">
                    {featured.momentumTakeaway}
                  </div>
                </div>

                <div
                  className="rounded-[22px] border p-4"
                  style={{ borderColor: market.border, background: market.background }}
                >
                  <div
                    className="text-[10px] font-[700] uppercase tracking-[0.08em]"
                    style={{ color: market.color }}
                  >
                    Market edge
                  </div>
                  <div className="mt-3 text-[26px] font-[700] leading-[1.02] text-text-heading" style={clampLines(2)}>
                    {featured.marketCall.label}
                  </div>
                  <p className="mt-2 text-[14px] leading-[1.7] text-text-secondary">
                    {featured.marketCall.reason}
                  </p>
                </div>

                <div className="rounded-[22px] border border-white/8 bg-black/18 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">
                      Signal mix
                    </div>
                    <div className="text-[11px] text-text-metadata">
                      {featured.support.corroboratingSources} sources
                    </div>
                  </div>
                  <div className="mt-3">
                    <RivalrySignalMixBar support={featured.support} compact />
                  </div>
                  <div className="mt-3 text-[12px] leading-[1.65] text-text-secondary">
                    Freshest signal {featured.freshnessLabel}. {featured.leader.artistName} owns the edge because {featured.leader.reason}.
                  </div>
                </div>
              </div>
            </div>

            {leadEvidence ? (
              <a
                href={leadEvidence.url || undefined}
                target={leadEvidence.url ? '_blank' : undefined}
                rel={leadEvidence.url ? 'noreferrer' : undefined}
                className="relative mt-4 block rounded-[24px] border border-white/8 bg-black/18 p-5 transition-[transform,border-color,background] duration-300 hover:-translate-y-[1px] hover:border-border-hover hover:bg-black/28"
              >
                <div className="flex items-center gap-2 text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">
                  <Newspaper className="h-3.5 w-3.5 text-brand-accent" />
                  Fresh evidence
                </div>
                <div className="mt-3 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0">
                    <EvidenceKicker source={leadEvidence.source} typeLabel={leadEvidence.typeLabel} />
                    <div className="mt-2 text-[20px] font-[600] leading-[1.35] text-text-heading" style={clampLines(3)}>
                      {leadEvidence.headline}
                    </div>
                  </div>
                  <div className="shrink-0 text-[11px] text-text-metadata">
                    {featured.freshnessLabel}
                  </div>
                </div>
              </a>
            ) : null}
          </article>

          <aside className="self-start rounded-[30px] border border-white/8 bg-black/14 p-5">
            <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">
              Supporting signals
            </div>
            <div className="mt-2 text-[16px] font-[600] leading-[1.45] text-text-heading">
              More matchups worth watching this week.
            </div>

            <div className="mt-4 space-y-3">
              {supporting.map((rivalry) => (
                <SupportingRivalryNote key={rivalry.id} rivalry={rivalry} />
              ))}
            </div>

            <div className="mt-4 border-t border-white/8 pt-4">
              <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">
                Desk note
              </div>
              <div className="mt-2 text-[13px] leading-[1.7] text-text-secondary">
                We only publish when the narrative is real. No filler matchups, no forced pairs.
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 text-[11px] text-text-metadata">
                <span>{updatedAt ? `Updated ${updatedAt}` : 'Updating...'}</span>
                <Link
                  to="/rivalries"
                  className="inline-flex items-center gap-2 font-[700] uppercase tracking-[0.08em] text-brand-accent"
                >
                  Open desk
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
};
