import React from 'react';
import { Plus, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  STAFF_MEMBERS,
  STAFF_COLORS,
  TOP_ARTISTS,
  type StaffMember,
  type StaffId,
  type ArtistSignal,
  type TopArtist,
} from '../../data/staffBriefing';
import { formatOwnership, ownershipColor } from '../../utils/format';
import {
  marketGlowTier1Class,
  marketGlowTier3Class,
  marketSectionLabelClass,
  staffAvatarStyle,
} from './designSystem';

interface MarketSidebarProps {
  watchlist: ArtistSignal[];
  topArtists?: TopArtist[];
  totalArtists?: number;
  onStaffClick: (staffId: StaffId) => void;
  onArtistClick?: (artist: TopArtist) => void;
}

const StaffRow: React.FC<{
  staff: StaffMember;
  onClick: () => void;
}> = ({ staff, onClick }) => {
  const color = STAFF_COLORS[staff.id];

  return (
    <div
      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 cursor-pointer ${marketGlowTier3Class}`}
      style={{ opacity: staff.isActive ? 1 : 0.5 }}
      onClick={onClick}
      {...(staff.id === 'ar' ? { 'data-tour': 'jordan-ellis-card' } : {})}
    >
      {/* Staff avatar */}
      <div
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full overflow-hidden"
        style={staff.isActive ? staffAvatarStyle(color) : { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
      >
        {staff.headshotUrl ? (
          <img
            src={staff.headshotUrl}
            alt={staff.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <span
            className="text-[10px] font-[700]"
            style={{ color: staff.isActive ? color : 'rgba(234,234,234,0.22)' }}
          >
            {staff.name.charAt(0)}
          </span>
        )}
      </div>

      {/* Staff info */}
      <div className="flex-1" style={{ minWidth: 0, overflow: 'hidden' }}>
        <div
          className="block overflow-hidden text-ellipsis whitespace-nowrap text-[12px] font-[500]"
          style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#EAEAEA' }}
        >
          {staff.name}
        </div>
        <div
          className="mt-0.5 block overflow-hidden text-ellipsis whitespace-nowrap text-[10px]"
          style={{
            fontFamily: "'Cabinet Grotesk', sans-serif",
            color: staff.isActive ? 'rgba(234,234,234,0.45)' : 'rgba(234,234,234,0.22)',
          }}
        >
          {staff.role}
        </div>
      </div>

      {/* Status indicator */}
      {staff.isActive ? (
        <div className="relative h-2 w-2 shrink-0">
          <div className="h-2 w-2 rounded-full bg-[#00E5C8]" />
          <div className="absolute inset-0 animate-ping rounded-full bg-[#00E5C8] opacity-30" />
        </div>
      ) : (
        <Plus className="h-3.5 w-3.5 shrink-0" style={{ color: 'rgba(234,234,234,0.22)' }} />
      )}
    </div>
  );
};

const TopArtistRow: React.FC<{
  artist: TopArtist;
  onClick?: () => void;
}> = ({ artist, onClick }) => {
  return (
    <div
      className={`flex items-center gap-2.5 rounded-xl px-3 py-2 cursor-pointer ${marketGlowTier3Class}`}
      onClick={onClick}
    >
      {/* Artist photo - 36px using ArtistImage for live data */}
      <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full" style={{ border: '1px solid rgba(255,255,255,0.07)' }}>
        <img
          src={artist.imageUrl}
          alt={artist.name}
          className="h-full w-full object-cover"
          style={{ objectPosition: artist.imageFocus || 'center' }}
        />
      </div>

      {/* Artist info */}
      <div className="flex-1" style={{ minWidth: 0, overflow: 'hidden' }}>
        <div
          className="block overflow-hidden text-ellipsis whitespace-nowrap text-[12px] font-[500]"
          style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#EAEAEA' }}
        >
          {artist.name}
        </div>
        <div
          className="mt-0.5 flex items-center gap-1.5 text-[10px]"
          style={{ fontFamily: "'Cabinet Grotesk', sans-serif" }}
        >
          <span style={{ color: 'rgba(234,234,234,0.45)' }}>{artist.genre}</span>
          <span style={{ color: 'rgba(234,234,234,0.22)' }}>•</span>
          <span style={{ color: artist.ownership > 0 ? ownershipColor(artist.ownership) : 'rgba(234,234,234,0.22)' }}>{artist.ownership > 0 ? `${formatOwnership(artist.ownership)} owned` : '— owned'}</span>
        </div>
      </div>

      {/* Momentum score */}
      <span
        className="shrink-0 text-[12px] font-[600]"
        style={{
          color: artist.momentumScore > 0 ? '#00E5C8' : '#FF4757',
        }}
      >
        +{(artist.momentumScore ?? 0).toFixed(1)}
      </span>
    </div>
  );
};

const SignalRow: React.FC<{ artist: ArtistSignal; compact?: boolean }> = ({ artist, compact }) => {
  return (
    <div className={`rounded-xl px-3 ${compact ? 'py-2.5' : 'py-3'} ${marketGlowTier3Class}`}>
      <div className="flex items-start gap-2.5">
        <div
          className="mt-1 h-2 w-2 shrink-0 rounded-full"
          style={{
            background: artist.momentumScore > 0 ? '#00E5C8' : '#FF4757',
            boxShadow: artist.momentumScore > 0
              ? '0 0 8px rgba(0,229,200,0.4)'
              : '0 0 8px rgba(255,71,87,0.25)',
          }}
        />
        <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
          <div
            className="block overflow-hidden text-ellipsis whitespace-nowrap text-[12px] font-[500]"
            style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#EAEAEA' }}
          >
            {artist.name}
          </div>
          <div
            className="mt-0.5 text-[9px] uppercase tracking-[0.08em]"
            style={{ color: ownershipColor(artist.ownership) }}
          >
            {/* P3-4: `artist.ownership` is the league-wide ownership rate (share of labels
                rostering this artist), not the viewer's stake — label it unambiguously as
                "owned", never a bare "Ownership" that could read as "you own". */}
            {formatOwnership(artist.ownership)} owned
          </div>
        </div>
        <span
          className="shrink-0 text-[12px] font-[600]"
          style={{
            color: artist.momentumScore > 0 ? '#00E5C8' : '#FF4757',
          }}
        >
          {(artist.momentumScore ?? 0).toFixed(1)}
        </span>
      </div>
    </div>
  );
};

export const MarketSidebar: React.FC<MarketSidebarProps> = ({
  watchlist,
  topArtists,
  totalArtists,
  onStaffClick,
  onArtistClick,
}) => {
  // Use passed live artists or fall back to mock
  const displayArtists = topArtists && topArtists.length > 0 ? topArtists : TOP_ARTISTS;
  const artistCount = totalArtists ?? 847;
  return (
    <aside
      className="hidden h-full w-[260px] shrink-0 overflow-y-auto px-4 py-5 xl:block"
      style={{
        background: '#0B0B0F',
        borderRight: '1px solid rgba(255,255,255,0.07)',
      }}
    >
      <div className="space-y-4">
        {/* Your Staff section */}
        <section
          data-tour="staff-section"
          className={`rounded-[14px] px-3 py-3 ${marketGlowTier1Class}`}
          style={{
            background: '#111118',
            border: '1px solid rgba(255,255,255,0.07)',
          }}
        >
          <h3 className={marketSectionLabelClass}>Your Staff</h3>
          <div className="mt-3 space-y-1">
            {STAFF_MEMBERS.map((staff) => (
              <StaffRow
                key={staff.id}
                staff={staff}
                onClick={() => onStaffClick(staff.id)}
              />
            ))}
          </div>
        </section>

        {/* Top Artists section - replaces Momentum Radar */}
        <section
          className={`rounded-[14px] px-3 py-3 ${marketGlowTier1Class}`}
          style={{
            background: '#111118',
            border: '1px solid rgba(255,255,255,0.07)',
          }}
        >
          <div className="flex items-center justify-between">
            <h3 className={marketSectionLabelClass}>Top Artists</h3>
            <Link
              to="/artists"
              className="flex items-center gap-1 text-[10px] font-[500] uppercase tracking-[0.06em] transition-colors hover:text-[#00E5C8]"
              style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.45)' }}
            >
              View All
              <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="mt-3 space-y-1">
            {displayArtists.map((artist) => (
              <TopArtistRow
                key={artist.id}
                artist={artist}
                onClick={() => onArtistClick?.(artist)}
              />
            ))}
          </div>
          <Link
            to="/artists"
            className="mt-3 block text-center text-[11px] transition-colors hover:text-[#00E5C8]"
            style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.35)' }}
          >
            + {artistCount - displayArtists.length} more artists →
          </Link>
        </section>

        {/* Watchlist section */}
        <section
          className={`rounded-[14px] px-3 py-3 ${marketGlowTier1Class}`}
          style={{
            background: '#111118',
            border: '1px solid rgba(255,255,255,0.07)',
          }}
        >
          <h3 className={marketSectionLabelClass}>Watchlist</h3>
          {watchlist.length === 0 ? (
            <div
              className={`mt-3 rounded-xl px-3 py-4 text-[11px] ${marketGlowTier1Class}`}
              style={{
                fontFamily: "'Cabinet Grotesk', sans-serif",
                background: '#111118',
                border: '1px solid rgba(255,255,255,0.07)',
                color: 'rgba(234,234,234,0.22)',
              }}
            >
              No artists saved yet.
            </div>
          ) : (
            <div className="mt-3 space-y-1">
              {watchlist.map((artist) => (
                <SignalRow key={artist.id} artist={artist} compact />
              ))}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
};
