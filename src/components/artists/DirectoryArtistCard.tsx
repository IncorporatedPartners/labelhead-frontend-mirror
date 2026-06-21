import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, Bookmark, TrendingUp, TrendingDown, Zap, Activity, RefreshCw, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';
import { type DirectoryArtist, STATUS_TAGS } from '../../data/artistConstants';
import { useTheme } from '../../context/ThemeContext';
import { ArtistImage } from '../ArtistImage';
import InfoTooltip from '../ui/InfoTooltip';
import { OwnerAvatarStack, type OwnerInfo } from './OwnerAvatarStack';
import { NarrativeSignalBadge } from '../scoring/NarrativeSignalBadge';
import type { NarrativeEventStatus, ConfidenceBand } from '../../types/narrative';

interface RosterArtist {
  name: string;
  slug: string;
  momentum?: number;
}

interface DirectoryArtistCardProps {
  artist: DirectoryArtist;
  onSign?: (artist: DirectoryArtist) => void;
  onWatchlist?: (artist: DirectoryArtist) => void;
  isWatchlisted?: boolean;
  isRosterFull?: boolean;
  suggestedSwap?: RosterArtist | null;
  onSwap?: (artist: DirectoryArtist, swapWith: RosterArtist) => void;
  /** Owners who have drafted this artist (from useArtistOwners) */
  owners?: OwnerInfo[];
  isSigning?: boolean;
  /** Whether this artist is currently on the user's active roster */
  isOnRoster?: boolean;
  /** Whether this is the first card in the grid (for onboarding tour) */
  isFirstCard?: boolean;
  /** Narrative signal data (from useNarrativeContribution) */
  narrativeContribution?: number;
  narrativeStatus?: NarrativeEventStatus;
  narrativeConfidence?: ConfidenceBand;
}

const formatListeners = (num: number): string => {
  if (num >= 1000000) {
    return `${(num / 1000000).toFixed(1)}M`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(0)}K`;
  }
  return num.toString();
};

// Mini sparkline component
const Sparkline: React.FC<{ data: number[]; color: string }> = ({ data, color }) => {
  const width = 60;
  const height = 20;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;

  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((val - min) / range) * height;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg width={width} height={height} className="overflow-visible">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="drop-shadow-sm"
      />
    </svg>
  );
};

const StatusBadge: React.FC<{ tag: string; isLight?: boolean }> = ({ tag, isLight = false }) => {
  const tagConfig = STATUS_TAGS[tag as keyof typeof STATUS_TAGS];
  if (!tagConfig) return null;

  // Light mode needs stronger backgrounds and darker text for visibility on white cards
  const colors: Record<string, { bg: string; text: string; border: string }> = isLight ? {
    'breakout-window': { bg: 'rgba(30,211,198,0.14)', text: '#0D7D75', border: 'rgba(30,211,198,0.35)' },
    'rising': { bg: 'rgba(39,166,255,0.14)', text: '#1A6DB8', border: 'rgba(39,166,255,0.35)' },
    'rivalry-active': { bg: 'rgba(255,168,0,0.14)', text: '#A36800', border: 'rgba(255,168,0,0.35)' },
    'sleeping-giant': { bg: 'rgba(0,196,140,0.14)', text: '#0A7A5A', border: 'rgba(0,196,140,0.35)' },
    'high-acceleration': { bg: 'rgba(168,85,247,0.14)', text: '#6B3FA0', border: 'rgba(168,85,247,0.35)' },
    'portal-available': { bg: 'rgba(0,0,0,0.05)', text: '#717171', border: 'rgba(0,0,0,0.12)' },
  } : {
    'breakout-window': { bg: 'rgba(30,211,198,0.12)', text: '#1ED3C6', border: 'rgba(30,211,198,0.28)' },
    'rising': { bg: 'rgba(39,166,255,0.12)', text: '#27A6FF', border: 'rgba(39,166,255,0.28)' },
    'rivalry-active': { bg: 'rgba(255,168,0,0.12)', text: '#FFA800', border: 'rgba(255,168,0,0.28)' },
    'sleeping-giant': { bg: 'rgba(0,196,140,0.12)', text: '#00C48C', border: 'rgba(0,196,140,0.28)' },
    'high-acceleration': { bg: 'rgba(168,85,247,0.12)', text: '#A855F7', border: 'rgba(168,85,247,0.28)' },
    'portal-available': { bg: 'rgba(255,255,255,0.08)', text: '#888888', border: 'rgba(255,255,255,0.15)' },
  };

  const style = colors[tag] || colors['portal-available'];

  return (
    <span
      className="px-1.5 py-0.5 rounded text-[8px] font-[700] uppercase tracking-[0.08em] whitespace-nowrap"
      style={{ background: style.bg, color: style.text, border: `1px solid ${style.border}` }}
    >
      {tagConfig.label}
    </span>
  );
};

export const DirectoryArtistCard: React.FC<DirectoryArtistCardProps> = ({
  artist,
  onSign,
  onWatchlist,
  isWatchlisted = false,
  isRosterFull = false,
  suggestedSwap = null,
  onSwap,
  owners = [],
  isSigning = false,
  isOnRoster = false,
  isFirstCard = false,
  narrativeContribution = 0,
  narrativeStatus = 'inactive' as NarrativeEventStatus,
  narrativeConfidence = 'medium' as ConfidenceBand,
}) => {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === 'light';
  const momentumColor = artist.momentum > 0 ? '#27A6FF' : 'var(--color-brand-negative)';
  const TrendIcon = artist.momentum > 0 ? TrendingUp : TrendingDown;

  // Determine signing window quality — use real owner count, not fake directory ownership
  const realOwnership = owners.length > 0;
  const signQuality = !realOwnership && artist.momentum > 5 ? 'excellent'
    : !realOwnership && artist.momentum > 0 ? 'good'
    : 'standard';

  const handleSign = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onSign?.(artist);
  };

  const handleWatchlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onWatchlist?.(artist);
  };

  const handleSwap = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (suggestedSwap) {
      onSwap?.(artist, suggestedSwap);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      {...(isFirstCard ? { 'data-tour': 'artist-card-first' } : {})}
    >
      <Link
        to={`/artists/${artist.slug}`}
        className={`
          group block rounded-[18px] overflow-hidden
          transition-[transform,box-shadow,border-color] duration-300 hover:-translate-y-[3px] hover:border-border-hover
          ${isOnRoster
            ? `border-2 border-amber-500/40 bg-gradient-to-br from-amber-500/[0.12] via-amber-600/[0.06] to-transparent ${isLight ? 'hover:shadow-[0_12px_32px_rgba(217,169,42,0.15),0_0_0_1px_rgba(217,169,42,0.12)]' : 'hover:shadow-[0_14px_40px_rgba(245,185,50,0.12),0_0_0_1px_rgba(245,185,50,0.08)]'}`
            : `bg-bg-card border border-border-default ${isLight
                ? 'hover:shadow-[0_12px_32px_rgba(0,0,0,0.1),0_0_0_1px_rgba(0,0,0,0.04)]'
                : signQuality === 'excellent' ? 'hover:shadow-[0_14px_40px_rgba(30,211,198,0.15),0_0_0_1px_rgba(30,211,198,0.08)]'
                : signQuality === 'good' ? 'hover:shadow-[0_14px_40px_rgba(39,166,255,0.12)]'
                : 'hover:shadow-[0_14px_40px_rgba(0,229,255,0.06)]'}`}
        `}
      >
        <div className="p-4 relative">
          {/* In Roster Badge */}
          {isOnRoster && (
            <div className="absolute top-2 right-2 z-10">
              <div className="flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-500/40 px-2 py-0.5">
                <span className="text-[8px] font-[700] uppercase tracking-[0.08em] text-amber-400">
                  In Roster
                </span>
              </div>
            </div>
          )}
          {/* Sign Quality Indicator - appears on hover for excellent opportunities */}
          {signQuality === 'excellent' && !isOnRoster && (
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="flex items-center gap-1 rounded-full bg-brand-ui/15 border border-brand-ui/25 px-2 py-0.5">
                <Zap className="h-3 w-3 text-brand-ui" />
                <span className="text-[8px] font-[700] uppercase tracking-[0.08em] text-brand-ui">
                  Hot Window
                </span>
              </div>
            </div>
          )}

          {/* Top Section: Image + Info */}
          <div className="flex items-start gap-4">
            {/* Artist Image with hover glow */}
            <div className="relative">
              <div
                className={`
                  h-16 w-16 shrink-0 rounded-xl overflow-hidden border border-border-default
                  transition-[transform,box-shadow,border-color] duration-300 group-hover:scale-[1.03] group-hover:border-border-hover
                  ${signQuality === 'excellent' ? 'group-hover:shadow-[0_0_20px_rgba(30,211,198,0.2)]' : ''}
                `}
              >
                <ArtistImage
                  artistName={artist.name}
                  fallbackImage={artist.image}
                  size="sm"
                  alt={artist.name}
                  className="h-full w-full object-cover"
                />
              </div>
              {/* Ownership indicator ring — only show when owners are known */}
              {owners.length > 0 && (
                <div
                  className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full border-2 border-bg-card flex items-center justify-center text-[8px] font-[800]"
                  style={{ backgroundColor: 'var(--color-brand-ui)' }}
                >
                  <span className="text-black">{owners.length}</span>
                </div>
              )}
            </div>

            {/* Artist Info */}
            <div className="flex-1 min-w-0">
              <h3 className="text-[15px] font-[700] text-text-primary group-hover:text-brand-ui transition-colors">
                {artist.name}
              </h3>
              <div className="mt-0.5 text-[11px] text-text-metadata">
                {artist.genre} <span className="text-border-hover">·</span> {artist.region}
              </div>

              {/* Status Badges + Narrative Signal */}
              {(artist.statusTags.length > 0 || narrativeContribution > 0) && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {artist.statusTags.slice(0, 2).map((tag) => (
                    <StatusBadge key={tag} tag={tag} isLight={isLight} />
                  ))}
                  <NarrativeSignalBadge
                    currentContribution={narrativeContribution}
                    status={narrativeStatus}
                    confidenceBand={narrativeConfidence}
                    compact
                  />
                </div>
              )}
            </div>

            {/* Momentum Score with Sparkline */}
            <div className="text-right shrink-0">
              <div
                className="flex items-center gap-1 text-[18px] font-[800] tabular-nums"
                style={{ color: momentumColor }}
              >
                <TrendIcon className="h-4 w-4" />
                {artist.momentum.toFixed(1)}
              </div>
              <div className="mt-0.5 text-[9px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                Momentum <InfoTooltip content="The artist's real cultural momentum: Acceleration, Cultural Gravity, and Longevity. Higher = faster growth." />
              </div>
              {/* Sparkline appears on hover */}
              <div className="mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                <Sparkline data={artist.sparklineData.map((v) => ({ value: v }))} color={momentumColor} />
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="my-3 h-px bg-border-subtle" />

          {/* Stats Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Monthly Listeners */}
              <div>
                <div className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
                  Listeners
                </div>
                <div className="text-[13px] font-[700] tabular-nums text-text-primary">
                  {formatListeners(artist.monthlyListeners)}
                </div>
              </div>

              {/* Ownership — avatar stack when real owners exist, otherwise dash */}
              <div className="group-hover:hidden">
                {owners.length > 0 ? (
                  <div>
                    <div className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata mb-1">
                      Signed By
                    </div>
                    <OwnerAvatarStack owners={owners} maxVisible={5} size={22} />
                  </div>
                ) : (
                  <div>
                    <div className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
                      Ownership
                    </div>
                    <div className="text-[13px] font-[700] tabular-nums text-text-dim">
                      —
                    </div>
                  </div>
                )}
              </div>

              {/* Acceleration */}
              <div>
                <div className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
                  Accel
                </div>
                <div className="text-[13px] font-[700] tabular-nums text-text-primary">
                  {artist.acceleration > 0 ? '+' : ''}{artist.acceleration.toFixed(1)}
                </div>
              </div>

              {/* Cultural Gravity - appears on hover */}
              <div className="hidden group-hover:block">
                <div className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
                  Gravity
                </div>
                <div className="text-[13px] font-[700] tabular-nums text-text-primary">
                  {artist.culturalGravity.toFixed(1)}
                </div>
              </div>

              {/* Longevity - appears on hover */}
              <div className="hidden group-hover:block">
                <div className="text-[10px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
                  Longevity
                </div>
                <div className="text-[13px] font-[700] tabular-nums text-text-primary">
                  {artist.longevity}
                </div>
              </div>
            </div>

            {/* Action Buttons - always slightly visible, full on hover */}
            <div className="flex items-center gap-2 opacity-40 group-hover:opacity-100 transition-opacity">
              <button
                onClick={handleWatchlist}
                className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors active:scale-[0.97] ${
                  isWatchlisted
                    ? 'border-brand-ui/40 bg-brand-ui/10 text-brand-ui'
                    : 'border-border-default bg-bg-elevated text-text-metadata hover:border-brand-ui/30 hover:text-brand-ui hover:bg-brand-ui/5'
                }`}
                title={isWatchlisted ? 'Remove from Watchlist' : 'Add to Watchlist'}
                aria-label={isWatchlisted ? 'Remove from watchlist' : 'Add to watchlist'}
              >
                <Bookmark className="h-4 w-4" fill={isWatchlisted ? 'currentColor' : 'none'} />
              </button>
              {isRosterFull && suggestedSwap ? (
                <button
                  onClick={handleSwap}
                  className="flex h-8 items-center gap-1.5 rounded-lg px-3 text-[10px] font-[700] uppercase tracking-[0.1em] transition-colors active:scale-[0.97] bg-amber-500/90 text-black hover:bg-amber-500 hover:brightness-110"
                  title={`Swap for ${suggestedSwap.name}`}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Swap
                </button>
              ) : (
                <button
                  onClick={handleSign}
                  disabled={isSigning}
                  data-tour={isFirstCard ? 'add-to-roster-btn' : undefined}
                  className={`
                    flex h-8 items-center gap-1.5 rounded-lg px-3 text-[10px] font-[700] uppercase tracking-[0.1em] transition-colors active:scale-[0.97]
                    ${isSigning
                      ? 'bg-brand-ui/50 text-black/50 cursor-wait'
                      : signQuality === 'excellent'
                        ? 'bg-brand-ui text-black hover:brightness-110'
                        : 'bg-brand-ui/90 text-black hover:bg-brand-ui'}
                  `}
                >
                  {isSigning ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  {isSigning ? 'Signing...' : 'Sign'}
                </button>
              )}
            </div>
          </div>

          {/* Hover-revealed trading context */}
          <div className="mt-3 pt-3 border-t border-border-subtle hidden group-hover:flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
            <div className="flex items-center gap-3">
              {isRosterFull && suggestedSwap ? (
                <div className="flex items-center gap-1.5 text-[10px]">
                  <RefreshCw className="h-3 w-3 text-amber-500" />
                  <span className="text-amber-500 font-[600]">
                    Swap for {suggestedSwap.name}?
                  </span>
                  {suggestedSwap.momentum !== undefined && suggestedSwap.momentum < artist.momentum && (
                    <span className="text-text-metadata">
                      (+{(artist.momentum - suggestedSwap.momentum).toFixed(1)} momentum)
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-[10px] text-text-metadata">
                  <Activity className="h-3 w-3" />
                  <span>
                    {artist.signable ? (
                      <span className="text-brand-ui font-[600]">Available to Sign</span>
                    ) : (
                      <span className="text-text-metadata">Already Signed</span>
                    )}
                  </span>
                </div>
              )}
              {artist.rivalryActive && (
                <div className="flex items-center gap-1 text-[10px] text-amber-500">
                  <span className="font-[600]">Rivalry Active</span>
                </div>
              )}
            </div>
            <span className="text-[9px] uppercase tracking-[0.1em] text-text-metadata">
              Click to view profile →
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
};
