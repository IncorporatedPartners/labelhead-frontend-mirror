import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Users, TrendingUp, TrendingDown, ChevronRight, Zap, AlertTriangle, Lock, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { useRoster } from '../../context/RosterContext';
import { useAuth } from '../../context/AuthContext';
import type { DirectoryArtist } from '../../data/artistConstants';
import { DIRECTORY_ARTISTS } from '../../data/artistConstants';
import { getOwnershipColor } from '../../utils/ownership';
import { getArtistProfileUrl } from '../../utils/artistLinks';
import { CompareModal } from './CompareModal';

interface RosterSidebarProps {
  onCompareArtist?: () => void;
  artists?: DirectoryArtist[];
}

const formatTimeRemaining = (lockTime: Date): string => {
  const now = new Date();
  const diff = lockTime.getTime() - now.getTime();

  if (diff <= 0) return 'Locked';

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  if (days > 0) return `${days}D ${hours}H`;
  if (hours > 0) return `${hours}H ${minutes}M`;
  return `${minutes}M`;
};

const EmptySlot: React.FC<{ slot: number }> = ({ slot }) => (
  <Link
    to="/artists"
    className="group flex items-center gap-3 rounded-xl border border-dashed border-border-default bg-bg-base/50 p-3 transition-[border-color] duration-200 hover:border-border-hover"
  >
    <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-dashed border-border-hover bg-bg-card transition-colors duration-200 group-hover:border-brand-accent group-hover:bg-brand-accent/10">
      <Plus className="h-4 w-4 text-text-metadata transition-colors duration-200 group-hover:text-brand-accent" />
    </div>
    <div className="flex-1">
      <div className="text-[11px] font-[500] text-text-metadata transition-colors duration-200 group-hover:text-text-secondary">Sign Artist</div>
      <div className="text-[10px] text-text-metadata/60">Slot {slot}</div>
    </div>
  </Link>
);

const RosterSlot: React.FC<{
  artist: {
    id: string;
    name: string;
    image_lg?: string | null;
    image_md?: string | null;
    genres?: string[];
    popularity?: number | null;
    followers?: number | null;
  };
  slot: number;
  momentum?: number;
  ownership?: number;
  statusTag?: string;
}> = ({ artist, slot, momentum = 0, ownership = 0, statusTag }) => {
  const TrendIcon = momentum >= 0 ? TrendingUp : TrendingDown;
  const momentumColor = momentum >= 0 ? '#27A6FF' : '#FF4757';
  const ownershipColor = getOwnershipColor(ownership);
  const imageUrl = artist.image_md || artist.image_lg || null;

  return (
    <Link
      to={getArtistProfileUrl(artist.name)}
      className="group flex items-center gap-3 rounded-xl border border-border-default bg-bg-card p-3 transition-all duration-200 hover:border-border-hover hover:bg-bg-elevated"
    >
      <div
        className="h-10 w-10 shrink-0 rounded-lg bg-cover bg-center bg-bg-card border border-border-default"
        style={{ backgroundImage: imageUrl ? `url(${imageUrl})` : undefined }}
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-[600] text-text-primary truncate group-hover:text-brand-ui transition-colors">
            {artist.name}
          </span>
          {statusTag && (
            <span className="shrink-0 rounded px-1 py-0.5 text-[8px] font-[700] uppercase bg-brand-ui/10 text-brand-ui border border-brand-ui/20">
              {statusTag}
            </span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-3 text-[10px]">
          <span className="flex items-center gap-1" style={{ color: momentumColor }}>
            <TrendIcon className="h-3 w-3" />
            {momentum.toFixed(1)}
          </span>
          <span style={{ color: ownershipColor }}>
            {ownership}% owned
          </span>
        </div>
      </div>
    </Link>
  );
};

const normalizeArtistName = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

const artistMatchesName = (
  artist: Pick<DirectoryArtist, 'name' | 'aliases'>,
  artistName: string
) => {
  const targetKey = normalizeArtistName(artistName);
  return (
    normalizeArtistName(artist.name) === targetKey ||
    (artist.aliases ?? []).some((alias) => normalizeArtistName(alias) === targetKey)
  );
};

export const RosterSidebar: React.FC<RosterSidebarProps> = ({
  onCompareArtist,
  artists: mergedArtists,
}) => {
  const [showCompare, setShowCompare] = useState(false);
  const { profile } = useAuth();
  const { rosterArtists, isLocked, lockTime, loading } = useRoster();

  const labelName = profile?.display_name || profile?.handle || 'Your Label';
  const rosterCount = rosterArtists.length;
  const maxRoster = 5;
  const sourceArtists = mergedArtists && mergedArtists.length > 0 ? mergedArtists : DIRECTORY_ARTISTS;

  const findArtistMatch = (artistName: string) =>
    sourceArtists.find((artist) => artistMatchesName(artist, artistName));

  const getArtistOwnership = (artist: typeof rosterArtists[0]) => {
    return findArtistMatch(artist.name)?.ownershipPct ?? 0;
  };

  const getArtistMomentum = (artist: typeof rosterArtists[0]) => {
    return findArtistMatch(artist.name)?.momentum ?? 0;
  };

  // Calculate projected points using real momentum
  const projectedPoints = rosterArtists.reduce((sum, artist) => {
    return sum + getArtistMomentum(artist);
  }, 0);

  // Get real metrics for roster display
  const getRealMetrics = (artist: typeof rosterArtists[0]) => {
    const momentum = getArtistMomentum(artist);
    const ownership = getArtistOwnership(artist);
    const statusTag = momentum > 10 ? 'Breakout' : momentum > 5 ? 'Rising' : undefined;
    return { momentum, ownership, statusTag };
  };

  return (
    <div className="w-[300px] shrink-0">
      <div className="sticky top-[72px] space-y-4">
        {/* Label Context Card */}
        <div className="rounded-[18px] border border-border-default bg-bg-card p-5">
          {/* Label Header */}
          <div className="mb-4">
            <div className="text-[10px] font-[600] uppercase tracking-[0.12em] text-text-metadata mb-1">
              Your Label
            </div>
            <h3 className="text-[18px] font-[700] text-text-primary tracking-tight">
              {labelName}
            </h3>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            {/* Roster Count */}
            <div className="rounded-lg bg-bg-elevated border border-border-subtle p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Users className="h-3.5 w-3.5 text-text-metadata" />
                <span className="text-[9px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                  Roster
                </span>
              </div>
              <div className="text-[20px] font-[800] tabular-nums text-text-primary">
                {rosterCount}<span className="text-text-metadata font-[500]">/{maxRoster}</span>
              </div>
            </div>

            {/* Lock Countdown */}
            <div className="rounded-lg bg-bg-elevated border border-border-subtle p-3">
              <div className="flex items-center gap-1.5 mb-1">
                {isLocked ? (
                  <Lock className="h-3.5 w-3.5 text-amber-500" />
                ) : (
                  <Clock className="h-3.5 w-3.5 text-text-metadata" />
                )}
                <span className="text-[9px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                  {isLocked ? 'Status' : 'Window closes in'}
                </span>
              </div>
              <div className={`text-[20px] font-[800] tabular-nums ${isLocked ? 'text-amber-500' : 'text-text-primary'}`}>
                {isLocked ? 'Locked' : formatTimeRemaining(lockTime)}
              </div>
            </div>
          </div>

          {/* Projected Momentum — FE-03 currency ruling: this is a client Momentum sum,
              not Motion. "Points" is reserved for server Motion-derived values. */}
          <div className="rounded-lg bg-gradient-to-r from-brand-ui/5 to-brand-data/5 border border-brand-ui/10 p-3">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5 mb-1">
                  <Zap className="h-3.5 w-3.5 text-brand-ui" />
                  <span className="text-[9px] font-[600] uppercase tracking-[0.1em] text-text-metadata">
                    Projected Momentum
                  </span>
                </div>
                <div className="text-[24px] font-[800] tabular-nums text-brand-ui">
                  +{projectedPoints.toFixed(1)}
                </div>
              </div>
              {rosterCount < maxRoster && !isLocked && (
                <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 px-2 py-1">
                  <span className="text-[9px] font-[600] uppercase text-amber-500">
                    {maxRoster - rosterCount} slots open
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Current Roster */}
        <div className="rounded-[18px] border border-border-default bg-bg-card p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-[600] uppercase tracking-[0.12em] text-text-metadata">
              Current Roster
            </span>
            <Link
              to="/roster"
              className="flex items-center gap-1 text-[10px] font-[600] uppercase tracking-[0.08em] text-brand-ui hover:underline"
            >
              View Full
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>

          {loading ? (
            <div className="py-8 text-center text-[12px] text-text-metadata">Loading roster...</div>
          ) : rosterCount === 0 ? (
            <div className="rounded-xl border border-dashed border-border-default bg-bg-base/50 p-4">
              <div className="text-center">
                <div className="text-[12px] font-[600] text-text-secondary mb-2">
                  Your roster is empty
                </div>
                <p className="text-[11px] text-text-metadata mb-3">
                  Sign 5 artists before roster lock.
                </p>
                <div className="text-[10px] text-text-metadata/70 text-left space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-brand-ui">•</span>
                    <span>Browse unsigned hype artists</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-brand-ui">•</span>
                    <span>Look for breakout windows</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-brand-ui">•</span>
                    <span>Check regional signals</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Filled slots */}
              {rosterArtists.map((artist) => {
                const metrics = getRealMetrics(artist);
                return (
                  <RosterSlot
                    key={artist.id}
                    artist={artist}
                    slot={artist.slot}
                    momentum={metrics.momentum}
                    ownership={metrics.ownership}
                    statusTag={metrics.statusTag}
                  />
                );
              })}
              {/* Empty slots */}
              {Array.from({ length: maxRoster - rosterCount }).map((_, i) => (
                <EmptySlot key={`empty-${i}`} slot={rosterCount + i + 1} />
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div className="rounded-[18px] border border-border-default bg-bg-card p-4 space-y-2">
          <Link
            to="/roster"
            className="flex items-center justify-between w-full rounded-lg border border-border-default bg-bg-elevated px-4 py-2.5 text-[11px] font-[600] uppercase tracking-[0.08em] text-text-secondary hover:border-border-hover hover:text-text-primary transition-all"
          >
            <span>View Full Roster</span>
            <ChevronRight className="h-4 w-4" />
          </Link>

          <button
            onClick={() => {
              setShowCompare(true);
              onCompareArtist?.();
            }}
            className="flex items-center justify-between w-full rounded-lg border border-border-default bg-bg-elevated px-4 py-2.5 text-[11px] font-[600] uppercase tracking-[0.08em] text-text-secondary hover:border-border-hover hover:text-text-primary transition-all active:scale-[0.97]"
          >
            <span>Compare Artists</span>
            <ChevronRight className="h-4 w-4" />
          </button>

          <Link
            to="/market"
            className="flex items-center justify-between w-full rounded-lg border border-border-default bg-bg-elevated px-4 py-2.5 text-[11px] font-[600] uppercase tracking-[0.08em] text-text-secondary hover:border-border-hover hover:text-text-primary transition-all"
          >
            <span>Open Staff Briefing</span>
            <ChevronRight className="h-4 w-4" />
          </Link>

          {/* Scenario Lab Placeholder */}
          <div className="flex items-center justify-between w-full rounded-lg border border-dashed border-border-default bg-bg-base/50 px-4 py-2.5">
            <span className="text-[11px] font-[600] uppercase tracking-[0.08em] text-text-metadata">
              Scenario Lab
            </span>
            <span className="rounded px-1.5 py-0.5 text-[8px] font-[700] uppercase bg-text-metadata/10 text-text-metadata border border-text-metadata/20">
              Coming Soon
            </span>
          </div>
        </div>
      </div>

      <CompareModal
        isOpen={showCompare}
        onClose={() => setShowCompare(false)}
      />
    </div>
  );
};

// Mobile floating button component
export const RosterFloatingButton: React.FC<{ onClick: () => void }> = ({ onClick }) => {
  const { rosterArtists } = useRoster();
  const rosterCount = rosterArtists.length;

  return (
    <motion.button
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      onClick={onClick}
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-bg-card border border-border-default px-4 py-3 shadow-lg hover:border-brand-ui/30 transition-all lg:hidden"
    >
      <Users className="h-4 w-4 text-brand-ui" />
      <span className="text-[12px] font-[700] text-text-primary">
        Your Roster
      </span>
      <span className="rounded-full bg-brand-ui px-2 py-0.5 text-[10px] font-[700] text-black">
        {rosterCount}/5
      </span>
    </motion.button>
  );
};
