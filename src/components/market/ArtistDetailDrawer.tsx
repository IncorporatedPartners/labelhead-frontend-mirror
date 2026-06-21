import React, { useEffect, useCallback } from 'react';
import { X, Calendar, Youtube } from 'lucide-react';
import { type ArtistSignal, type StaffDisagreement, getStaffMember, STAFF_COLORS } from '../../data/staffBriefing';
import { formatOwnership, ownershipColor } from '../../utils/format';
import { staffAvatarStyle } from './designSystem';
import { useArtistContext } from '../../hooks/useStaffBriefing';

interface StaffSubscriptions {
  ar: boolean;
  an: boolean;
}

interface ArtistDetailDrawerProps {
  artist: ArtistSignal | null;
  onClose: () => void;
  onDraft: (artistId: string) => void;
  disagreement?: StaffDisagreement;
  staffSubscriptions?: StaffSubscriptions;
}

const TAG_LABELS: Record<string, string> = {
  EMERGING: 'EMERGING',
  EARLY_DISCOVERY: 'EARLY DISC.',
  CROWDED: 'CROWDED',
  ANALYST_SIGNAL: 'SIGNAL',
};

const formatMillions = (value: number) => `${(value / 1000000).toFixed(1)}M`;

const STANCE_STYLES: Record<string, { bg: string; border: string; color: string }> = {
  BULLISH: { bg: 'rgba(0,229,200,0.1)', border: 'rgba(0,229,200,0.22)', color: '#00E5C8' },
  CAUTIOUS: { bg: 'rgba(250,199,117,0.12)', border: 'rgba(250,199,117,0.22)', color: '#FAC775' },
  FLAG: { bg: 'rgba(255,71,87,0.12)', border: 'rgba(255,71,87,0.22)', color: '#FF4757' },
  NEUTRAL: { bg: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.12)', color: '#B4B4B4' },
};

export const ArtistDetailDrawer: React.FC<ArtistDetailDrawerProps> = ({
  artist,
  onClose,
  onDraft,
  disagreement,
  staffSubscriptions = { ar: true, an: true },
}) => {
  const isAnalyticsLocked = !staffSubscriptions.an;
  const isARLocked = !staffSubscriptions.ar;
  const isOpen = artist !== null;
  const isCrowded = artist?.tag === 'CROWDED';
  const isSigned = artist?.signStatus === 'signed';
  const isInQueue = artist?.signStatus === 'in_queue';

  // Handle Escape key
  const handleEscape = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    },
    [isOpen, onClose]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [handleEscape]);

  // Prevent body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const arStaff = getStaffMember('ar');
  const anStaff = getStaffMember('an');

  // Fetch artist context (bio, touring, YouTube) when drawer opens
  const { data: artistContext } = useArtistContext(artist?.id || null);

  // Format YouTube subscribers as compact notation
  const formatYouTubeSubs = (count: number): string => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(0)}K`;
    return count.toString();
  };

  return (
    <>
      {/* Backdrop - fixed to cover viewport */}
      <div
        className={`fixed inset-0 top-14 z-40 transition-opacity duration-300 ${isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`}
        style={{ background: 'rgba(11,11,15,0.65)' }}
        onClick={onClose}
      />

      {/* Drawer - uses fixed positioning to always appear in viewport */}
      <div
        className="fixed right-0 top-14 z-50 overflow-y-auto"
        style={{
          width: '400px',
          height: 'calc(100vh - 56px)', // Account for header height
          background: '#0B0B0F',
          borderLeft: '1px solid rgba(255,255,255,0.07)',
          transform: isOpen ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.28s cubic-bezier(0.4,0,0.2,1)',
        }}
      >
        {artist && (
          <>
            {/* Close button */}
            <button
              type="button"
              onClick={onClose}
              className="absolute right-4 top-4 z-30 flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]"
              style={{ color: 'rgba(234,234,234,0.45)' }}
            >
              <X className="h-5 w-5" />
            </button>

            {/* Artist photo with gradient */}
            <div className="relative h-[200px] w-full">
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `url(${artist.imageUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: artist.imageFocus,
                  filter: isCrowded ? 'saturate(0.35)' : 'none',
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background: 'linear-gradient(to bottom, transparent 50%, #0B0B0F 100%)',
                }}
              />
              {/* Artist name overlaid */}
              <div className="absolute bottom-4 left-4 right-4">
                <div className="flex items-center gap-2">
                  <h2
                    className="text-[22px] font-[700]"
                    style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#EAEAEA' }}
                  >
                    {artist.name}
                  </h2>
                  {/* Touring badge */}
                  {artistContext?.touring?.upcomingShows > 0 && (
                    <span
                      className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-[600] uppercase"
                      style={{
                        background: 'rgba(0,229,255,0.12)',
                        border: '1px solid rgba(0,229,255,0.28)',
                        color: '#00E5FF',
                      }}
                    >
                      <Calendar className="h-3 w-3" />
                      {artistContext.touring.upcomingShows} shows
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Wikipedia bio */}
            {artistContext?.bio && (
              <div className="px-4 pb-2">
                <p
                  className="text-[12px] leading-relaxed"
                  style={{
                    fontFamily: "'Cabinet Grotesk', sans-serif",
                    color: 'rgba(234,234,234,0.35)',
                  }}
                >
                  {artistContext.bio.length > 150
                    ? `${artistContext.bio.slice(0, 150)}...`
                    : artistContext.bio}
                </p>
              </div>
            )}

            {/* Momentum + tag row */}
            <div className="flex items-center justify-between px-4 py-4">
              <div>
                <div
                  className="text-[32px] font-[700] tabular-nums"
                  style={{
                    fontFamily: "'Cabinet Grotesk', sans-serif",
                    color: '#00E5C8',
                  }}
                >
                  {(artist.momentumScore ?? 0).toFixed(1)}
                </div>
                <div
                  className="text-[9px] uppercase tracking-[0.1em]"
                  style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.22)' }}
                >
                  Momentum
                </div>
              </div>

              <span
                className="rounded px-2 py-1 text-[9px] font-[700] uppercase tracking-[0.08em]"
                style={{
                  fontFamily: "'Cabinet Grotesk', sans-serif",
                  background: isCrowded ? 'rgba(255,71,87,0.12)' : 'rgba(0,229,200,0.08)',
                  border: `1px solid ${isCrowded ? 'rgba(255,71,87,0.2)' : 'rgba(0,229,200,0.28)'}`,
                  color: isCrowded ? '#FF4757' : '#00E5C8',
                }}
              >
                {TAG_LABELS[artist.tag]}
              </span>
            </div>

            {/* Stats grid 2x2 */}
            <div className="grid grid-cols-2 gap-2 px-4 pb-4">
              {isAnalyticsLocked ? (
                // Locked state for Analytics
                <div
                  className="col-span-2 flex items-center justify-center rounded-md px-3 py-4"
                  style={{ background: '#17171F', border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <div className="flex items-center gap-2">
                    <svg className="h-4 w-4" style={{ color: '#FAC775' }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <span
                      className="text-[10px] font-[600] uppercase tracking-[0.08em]"
                      style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#FAC775' }}
                    >
                      Analytics Locked
                    </span>
                  </div>
                </div>
              ) : (
                // Unlocked stats
                [
                  { label: 'Baseline', value: formatMillions(artist.baseline), color: '#EAEAEA' },
                  { label: 'Projected', value: formatMillions(artist.projected), color: '#00E5C8' },
                  { label: 'Ownership', value: formatOwnership(artist.ownership), color: ownershipColor(artist.ownership) },
                  { label: 'Multiplier', value: `${(artist.multiplier ?? 1).toFixed(1)}x`, color: '#EAEAEA' },
                  // YouTube subscribers if available
                  ...(artistContext?.youtube?.subscribers > 0
                    ? [{ label: 'YouTube', value: formatYouTubeSubs(artistContext.youtube.subscribers), color: '#FF0000', icon: 'youtube' }]
                    : []),
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-md px-3 py-2.5"
                    style={{ background: '#17171F', border: '1px solid rgba(255,255,255,0.07)' }}
                  >
                    <div
                      className="flex items-center gap-1 text-[9px] uppercase tracking-[0.1em]"
                      style={{ color: 'rgba(234,234,234,0.22)' }}
                    >
                      {'icon' in stat && stat.icon === 'youtube' && (
                        <Youtube className="h-3 w-3" style={{ color: '#FF0000' }} />
                      )}
                      {stat.label}
                    </div>
                    <div
                      className="mt-1 text-[15px] font-[600]"
                      style={{ color: stat.color }}
                    >
                      {stat.value}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Signal block */}
            <div className="px-4 pb-4">
              <div
                className="text-[9px] uppercase tracking-[0.1em]"
                style={{ color: 'rgba(234,234,234,0.22)' }}
              >
                Signal
              </div>
              <p
                className="mt-2 text-[13px] italic"
                style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.45)' }}
              >
                {artist.signalQuote || artist.signalSource}
              </p>
              <div
                className="mt-2 text-[12px] font-[600]"
                style={{ color: '#00E5C8' }}
              >
                {artist.windowDays}d window
              </div>
            </div>

            {/* Staff read or disagreement */}
            <div className="px-4 pb-4">
              {isARLocked ? (
                // Locked state for A&R
                <div
                  className="flex items-center justify-center rounded-lg p-4"
                  style={{ background: '#111118', border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <div className="flex items-center gap-2">
                    <svg className="h-4 w-4" style={{ color: STAFF_COLORS.ar }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                    <span
                      className="text-[10px] font-[600] uppercase tracking-[0.08em]"
                      style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: STAFF_COLORS.ar }}
                    >
                      A&R Intel Locked
                    </span>
                  </div>
                </div>
              ) : disagreement ? (
                <div
                  className="rounded-lg p-3"
                  style={{ background: '#111118', border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <div
                    className="mb-3 text-[9px] uppercase tracking-[0.1em]"
                    style={{ color: 'rgba(234,234,234,0.22)' }}
                  >
                    Staff Disagreement
                  </div>

                  {/* A&R position */}
                  <div className="mb-3">
                    <div className="flex items-center gap-2">
                      <div
                        className="flex h-6 w-6 items-center justify-center rounded-full"
                        style={staffAvatarStyle(STAFF_COLORS.ar)}
                      >
                        <span className="text-[9px] font-[700]" style={{ color: STAFF_COLORS.ar }}>
                          J
                        </span>
                      </div>
                      <span
                        className="text-[11px] font-[600]"
                        style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#EAEAEA' }}
                      >
                        {arStaff?.name}
                      </span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[8px] font-[700] uppercase"
                        style={{
                          background: STANCE_STYLES[disagreement.arPosition.stance].bg,
                          border: `1px solid ${STANCE_STYLES[disagreement.arPosition.stance].border}`,
                          color: STANCE_STYLES[disagreement.arPosition.stance].color,
                        }}
                      >
                        {disagreement.arPosition.stance}
                      </span>
                    </div>
                    <p
                      className="mt-2 pl-8 text-[12px]"
                      style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.45)' }}
                    >
                      "{disagreement.arPosition.text}"
                    </p>
                  </div>

                  {/* Analytics position */}
                  <div>
                    <div className="flex items-center gap-2">
                      <div
                        className="flex h-6 w-6 items-center justify-center rounded-full"
                        style={staffAvatarStyle(STAFF_COLORS.an)}
                      >
                        <span className="text-[9px] font-[700]" style={{ color: STAFF_COLORS.an }}>
                          M
                        </span>
                      </div>
                      <span
                        className="text-[11px] font-[600]"
                        style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#EAEAEA' }}
                      >
                        {anStaff?.name}
                      </span>
                      <span
                        className="rounded-full px-2 py-0.5 text-[8px] font-[700] uppercase"
                        style={{
                          background: STANCE_STYLES[disagreement.anPosition.stance].bg,
                          border: `1px solid ${STANCE_STYLES[disagreement.anPosition.stance].border}`,
                          color: STANCE_STYLES[disagreement.anPosition.stance].color,
                        }}
                      >
                        {disagreement.anPosition.stance}
                      </span>
                    </div>
                    <p
                      className="mt-2 pl-8 text-[12px]"
                      style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.45)' }}
                    >
                      "{disagreement.anPosition.text}"
                    </p>
                  </div>
                </div>
              ) : (
                <div>
                  <div
                    className="text-[9px] uppercase tracking-[0.1em]"
                    style={{ color: 'rgba(234,234,234,0.22)' }}
                  >
                    Staff Read
                  </div>
                  <div className="mt-2 flex items-start gap-2">
                    <div
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                      style={staffAvatarStyle(STAFF_COLORS.ar)}
                    >
                      <span className="text-[9px] font-[700]" style={{ color: STAFF_COLORS.ar }}>
                        J
                      </span>
                    </div>
                    <p
                      className="text-[12px]"
                      style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.45)' }}
                    >
                      {artist.signalSource}. Window closes in {artist.windowDays} days.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Sign CTA */}
            <div className="p-4">
              {isSigned ? (
                <div
                  className="flex w-full items-center justify-center gap-2 rounded-lg py-3"
                  style={{
                    background: 'rgba(0,229,200,0.08)',
                    border: '1px solid rgba(0,229,200,0.28)',
                  }}
                >
                  <span
                    className="text-[12px] font-[600]"
                    style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#00E5C8' }}
                  >
                    ✓ On your roster
                  </span>
                </div>
              ) : isInQueue ? (
                <div
                  className="flex w-full items-center justify-center rounded-lg py-3"
                  style={{
                    background: 'rgba(250,199,117,0.08)',
                    border: '1px solid rgba(250,199,117,0.28)',
                  }}
                >
                  <span
                    className="text-[12px] font-[600]"
                    style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#FAC775' }}
                  >
                    In signing queue
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => onDraft(artist.id)}
                  className="w-full rounded-lg py-3 text-[12px] font-[700] uppercase tracking-[0.1em] transition-all duration-200 hover:brightness-110"
                  style={{
                    fontFamily: "'Cabinet Grotesk', sans-serif",
                    background: '#00E5C8',
                    color: '#0B0B0F',
                  }}
                >
                  Sign This Artist
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </>
  );
};
