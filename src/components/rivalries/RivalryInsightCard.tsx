import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock3,
  ExternalLink,
  TrendingUp,
} from 'lucide-react';
import { ArtistImage } from '../ArtistImage';
import {
  RivalryMomentumSurface,
  RivalrySignalMixBar,
} from './RivalryDataViz';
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

const CLASSIFICATION_META = {
  conflict: {
    label: 'Conflict',
    color: '#FF4D4D',
    border: 'rgba(255,77,77,0.24)',
    background: 'rgba(255,77,77,0.1)',
    glow: 'rgba(255,77,77,0.18)',
  },
  competition: {
    label: 'Competition',
    color: '#FFA800',
    border: 'rgba(255,168,0,0.24)',
    background: 'rgba(255,168,0,0.12)',
    glow: 'rgba(255,168,0,0.16)',
  },
  narrative: {
    label: 'Narrative',
    color: '#00E5FF',
    border: 'rgba(0,229,255,0.2)',
    background: 'rgba(0,229,255,0.1)',
    glow: 'rgba(0,229,255,0.15)',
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
    color: '#FFA800',
    border: 'rgba(255,168,0,0.22)',
    background: 'rgba(255,168,0,0.1)',
  },
  cooling: {
    label: 'Cooling',
    color: '#888888',
    border: 'rgba(136,136,136,0.18)',
    background: 'rgba(136,136,136,0.08)',
  },
} as const;

const CONFIDENCE_META = {
  high: { label: 'High confidence', shortLabel: 'High confidence', color: '#F3F3F3' },
  medium: { label: 'Medium confidence', shortLabel: 'Medium confidence', color: '#D1D1D1' },
  low: { label: 'Low confidence', shortLabel: 'Low confidence', color: '#A0A0A0' },
} as const;

const MARKET_META: Record<
  RivalryMarketStance,
  { color: string; border: string; background: string }
> = {
  add: {
    color: '#00C48C',
    border: 'rgba(0,196,140,0.24)',
    background: 'rgba(0,196,140,0.1)',
  },
  watch: {
    color: '#FFA800',
    border: 'rgba(255,168,0,0.24)',
    background: 'rgba(255,168,0,0.12)',
  },
  fade: {
    color: '#FF4D4D',
    border: 'rgba(255,77,77,0.24)',
    background: 'rgba(255,77,77,0.1)',
  },
};

const clampLines = (lines: number): React.CSSProperties => ({
  display: '-webkit-box',
  WebkitLineClamp: lines,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
});

const formatSigned = (value: number, suffix = '') => {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? '+' : ''}${rounded}${suffix}`;
};

const formatCompactListeners = (value: number) => (value > 0 ? numberFormatter.format(value) : '0');

const formatEvidenceTime = (freshnessHours: number, publishedAt: string) => {
  if (Number.isFinite(freshnessHours) && freshnessHours < 24) {
    return `${Math.max(1, Math.round(freshnessHours))}h ago`;
  }

  const date = new Date(publishedAt);
  if (Number.isNaN(date.getTime())) return 'Recent';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const normalizeCopy = (value: string) => value.replace(/\s+/g, ' ').trim();

const shortenEvidenceSummary = (value: string, maxChars: number) => {
  if (!value) return '';

  let cleaned = normalizeCopy(value);
  const boilerplateIndex = cleaned.indexOf('The post ');
  if (boilerplateIndex > 0) {
    cleaned = cleaned.slice(0, boilerplateIndex).trim();
  }

  if (cleaned.length <= maxChars) return cleaned;
  return `${cleaned.slice(0, maxChars - 3).trimEnd()}...`;
};

const formatEvidenceMeta = (source: string, typeLabel: string | null) =>
  typeLabel ? `${source} / ${typeLabel}` : source;

const Chip: React.FC<{
  label: string;
  color: string;
  border: string;
  background: string;
}> = ({ label, color, border, background }) => (
  <span
    className="inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-[700] uppercase tracking-[0.08em]"
    style={{ color, borderColor: border, background }}
  >
    {label}
  </span>
);

const MetricPill: React.FC<{
  label: string;
  value: string;
  emphasis?: 'brand' | 'neutral';
}> = ({ label, value, emphasis = 'neutral' }) => (
  <div className="rounded-full border border-border-subtle bg-black/20 px-3 py-2">
    <div className="text-[10px] uppercase tracking-[0.08em] text-text-metadata">{label}</div>
    <div className={`mt-1 text-[13px] font-[700] ${emphasis === 'brand' ? 'text-brand-accent' : 'text-text-heading'}`}>
      {value}
    </div>
  </div>
);

const ArtistSignalPanel: React.FC<{
  artist: RivalrySnapshotArtist;
  maxSignalScore: number;
}> = ({ artist, maxSignalScore }) => {
  const signalWidth = Math.max(
    16,
    Math.round((Math.max(0, artist.signalScore) / Math.max(maxSignalScore, 1)) * 100),
  );
  const isLeader = artist.position === 'leader';

  return (
    <Link
      to={getArtistProfileUrl(artist.name)}
      className="group/panel relative overflow-hidden rounded-[22px] border border-border-subtle bg-bg-input p-4 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-[1px] hover:border-border-hover"
    >
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-16 opacity-80"
        style={{
          background: isLeader
            ? 'linear-gradient(180deg, rgba(0,229,255,0.08), rgba(0,229,255,0))'
            : 'linear-gradient(180deg, rgba(255,255,255,0.06), rgba(255,255,255,0))',
        }}
      />

      <div className="relative grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <div className="flex items-start gap-3">
          <ArtistImage
            artistName={artist.name}
            fallbackImage={artist.imageUrl || undefined}
            size="sm"
            alt={artist.name}
            className="h-12 w-12 rounded-[16px] border border-border-default object-cover"
          />
          <div className="flex-1">
            <div className="text-[18px] font-[700] leading-[1.12] text-text-heading">
              {artist.name}
            </div>
            <div className="mt-2 inline-flex items-center rounded-full border border-border-subtle bg-black/20 px-2.5 py-1 text-[10px] font-[700] uppercase tracking-[0.08em] text-text-secondary">
              {isLeader ? 'Current edge' : 'Pressure side'}
            </div>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <div className="text-[10px] uppercase tracking-[0.08em] text-text-metadata">Signal</div>
          <div className={`mt-1 text-[24px] font-[700] leading-none ${isLeader ? 'text-brand-accent' : 'text-text-heading'}`}>
            {formatSigned(artist.signalScore)}
          </div>
        </div>
      </div>

      <div className="relative mt-4 h-2 rounded-full bg-bg-elevated">
        <div
          className={`h-full rounded-full ${isLeader ? 'bg-brand-accent' : 'bg-white/25'}`}
          style={{ width: `${signalWidth}%` }}
        />
      </div>

      <div className="relative mt-4 flex flex-wrap gap-2">
        <MetricPill label="Listeners" value={formatSigned(artist.listenersDelta)} emphasis={isLeader ? 'brand' : 'neutral'} />
        <MetricPill label="Narrative" value={formatSigned(artist.narrativeDelta)} />
        <MetricPill label="Ownership" value={`${artist.ownershipPct.toFixed(1)}%`} />
      </div>

      <div className="relative mt-4 flex items-center justify-between gap-3 text-[11px] text-text-metadata">
        <span>{formatCompactListeners(artist.listeners)} monthly listeners</span>
        <span className={isLeader ? 'text-brand-accent' : 'text-text-secondary'}>
          {isLeader ? 'Leader' : 'Challenger'}
        </span>
      </div>
    </Link>
  );
};

const EvidenceRow: React.FC<{
  item: RivalrySnapshot['evidence'][number];
  compact: boolean;
}> = ({ item, compact }) => {
  const summary = compact ? '' : shortenEvidenceSummary(item.summary, 220);

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] uppercase tracking-[0.08em] text-text-metadata">
            {formatEvidenceMeta(item.source, item.typeLabel)}
          </div>
          <div className="mt-2 text-[15px] font-[600] leading-[1.45] text-text-heading" style={clampLines(compact ? 2 : 3)}>
            {item.headline}
          </div>
        </div>

        <div className="shrink-0 text-right text-[11px] text-text-metadata">
          <div>{formatEvidenceTime(item.freshnessHours, item.publishedAt)}</div>
          {item.url ? <ExternalLink className="ml-auto mt-2 h-3.5 w-3.5 text-text-dim" /> : null}
        </div>
      </div>

      {!compact && summary ? (
        <div className="mt-3 text-[13px] leading-[1.65] text-text-secondary" style={clampLines(4)}>
          {summary}
        </div>
      ) : null}
    </>
  );

  return item.url ? (
    <a
      href={item.url}
      target="_blank"
      rel="noreferrer"
      className="block rounded-[18px] border border-border-subtle bg-black/20 px-4 py-3 transition-[transform,border-color,background] duration-200 hover:-translate-y-[1px] hover:border-border-hover hover:bg-black/30"
    >
      {content}
    </a>
  ) : (
    <div className="rounded-[18px] border border-border-subtle bg-black/20 px-4 py-3">
      {content}
    </div>
  );
};

interface RivalryInsightCardProps {
  rivalry: RivalrySnapshot;
  mode?: 'home' | 'page';
}

export const RivalryInsightCard: React.FC<RivalryInsightCardProps> = ({
  rivalry,
  mode = 'page',
}) => {
  const classification = CLASSIFICATION_META[rivalry.classification];
  const status = STATUS_META[rivalry.status];
  const confidence = CONFIDENCE_META[rivalry.confidence];
  const market = MARKET_META[rivalry.marketCall.stance];
  const evidenceItems = rivalry.evidence.slice(0, mode === 'home' ? 1 : 2);
  const maxSignalScore = Math.max(...rivalry.artists.map((artist) => artist.signalScore), 1);
  const orderedArtists = [...rivalry.artists].sort((left, right) => right.signalScore - left.signalScore);

  return (
    <article className="group relative h-full overflow-hidden rounded-[28px] border border-border-default bg-bg-card p-5 shadow-[0_24px_80px_rgba(0,0,0,0.34)] transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-[2px] hover:border-border-hover md:p-6">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-24 opacity-90"
        style={{
          background: `radial-gradient(circle at top right, ${classification.glow} 0%, rgba(0,0,0,0) 58%)`,
        }}
      />

      <div className="relative flex flex-wrap items-center gap-2">
        <Chip {...classification} />
        <Chip {...status} />
        <span
          className="inline-flex items-center rounded-full border border-border-subtle bg-bg-input px-2.5 py-1 text-[10px] font-[700] uppercase tracking-[0.08em]"
          style={{ color: confidence.color }}
        >
          {confidence.shortLabel}
        </span>
        <div className="ml-auto flex items-center gap-2 text-[11px] text-text-metadata">
          <Clock3 className="h-3.5 w-3.5" />
          <span>{rivalry.freshnessLabel}</span>
        </div>
      </div>

      <div className="relative mt-5 flex items-start justify-between gap-4">
        <div className="min-w-0 max-w-[30rem]">
          <div className="text-[11px] font-[700] uppercase tracking-[0.1em] text-text-metadata">
            Rivalry intelligence
          </div>
          <h3 className="mt-3 text-[30px] font-[700] leading-[1.02] tracking-[-0.05em] text-text-heading">
            {orderedArtists[0]?.name} vs {orderedArtists[1]?.name}
          </h3>
          <p className="mt-3 max-w-[32rem] text-[14px] leading-[1.7] text-text-secondary" style={clampLines(mode === 'home' ? 2 : 3)}>
            {rivalry.whyNow}
          </p>
        </div>

        <div className="shrink-0 rounded-[22px] border border-border-subtle bg-bg-input px-4 py-4 text-right">
          <div className="text-[10px] uppercase tracking-[0.08em] text-text-metadata">Intensity</div>
          <div className="mt-2 text-[34px] font-[700] leading-none text-text-heading">{rivalry.intensityScore}</div>
        </div>
      </div>

      <div className="relative mt-6 grid gap-3 md:grid-cols-2">
        {orderedArtists.map((artist) => (
          <ArtistSignalPanel key={artist.id} artist={artist} maxSignalScore={maxSignalScore} />
        ))}
      </div>

      <div className="relative mt-5">
        <RivalryMomentumSurface rivalry={rivalry} compact={mode === 'home'} />
      </div>

      <div className="relative mt-5 grid gap-3 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,0.95fr)]">
        <div className="rounded-[22px] border border-border-subtle bg-bg-input p-4">
          <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">
            Why this matters
          </div>
          <div className="mt-3 flex items-start gap-3">
            <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-brand-accent" />
            <p className="text-[14px] leading-[1.7] text-text-heading" style={clampLines(mode === 'home' ? 3 : 4)}>
              {rivalry.momentumTakeaway}
            </p>
          </div>
          <div className="mt-4">
            <RivalrySignalMixBar support={rivalry.support} compact={mode === 'home'} />
          </div>
        </div>

        <div
          className="rounded-[22px] border p-4"
          style={{ borderColor: market.border, background: market.background }}
        >
          <div className="text-[10px] font-[700] uppercase tracking-[0.08em]" style={{ color: market.color }}>
            Market edge
          </div>
          <div className="mt-3 text-[22px] font-[700] leading-[1.1] text-text-heading">
            {rivalry.marketCall.label}
          </div>
          <p className="mt-3 text-[14px] leading-[1.7] text-text-secondary" style={clampLines(mode === 'home' ? 3 : 4)}>
            {rivalry.marketCall.reason}
          </p>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/8 pt-4 text-[11px] text-text-metadata">
            <span>{rivalry.support.corroboratingSources} corroborating sources</span>
            <span>{confidence.label}</span>
          </div>
        </div>
      </div>

      <div className="relative mt-5 rounded-[22px] border border-border-subtle bg-bg-input/60 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-[10px] font-[700] uppercase tracking-[0.08em] text-text-metadata">
            Fresh coverage
          </div>
          <div className="text-[11px] text-text-metadata">
            {evidenceItems.length} of {rivalry.support.corroboratingSources} sources
          </div>
        </div>

        <div className="mt-3 space-y-3">
          {evidenceItems.map((item) => (
            <EvidenceRow key={item.id} item={item} compact={mode === 'home'} />
          ))}
        </div>
      </div>

      <div className="relative mt-5 flex flex-col gap-3 border-t border-border-subtle pt-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="text-[12px] leading-[1.7] text-text-metadata">
          Latest signal landed {rivalry.freshnessLabel} and the current leader is{' '}
          <span className="font-[700] text-text-heading">{rivalry.leader.artistName}</span>.
        </div>

        {mode === 'home' ? (
          <Link
            to="/rivalries"
            className="inline-flex items-center gap-2 text-[11px] font-[700] uppercase tracking-[0.08em] text-brand-accent"
          >
            Open Rivalry Desk
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </div>
    </article>
  );
};
