import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  STAFF_COLORS,
  getStaffMember,
  type ArtistSignal,
  type StaffDisagreement,
} from '../../data/staffBriefing';
import { StaffDisagreementCard } from './StaffDisagreement';
import { marketSectionLabelClass, staffAvatarStyle } from './designSystem';

interface StaffSubscriptions {
  ar: boolean;
  an: boolean;
}

interface LosingGroundItem {
  artistName: string;
  momentum: string;
  message: string;
}

interface ARScoutSectionProps {
  intro: string;
  generatedAt?: string;
  /** Jordan's actual primary signal from the briefing API — takes precedence over momentum rank */
  jordanPick?: ArtistSignal | null;
  signals: ArtistSignal[];
  disagreements: StaffDisagreement[];
  onDraft: (artist: ArtistSignal) => void;
  onWatchlist: (artist: ArtistSignal) => void;
  staffSubscriptions?: StaffSubscriptions;
  losingGround?: LosingGroundItem[];
}

const TAG_LABELS: Record<string, string> = {
  EMERGING: 'EMERGING',
  EARLY_DISCOVERY: 'EARLY DISC.',
  CROWDED: 'CROWDED',
  ANALYST_SIGNAL: 'SIGNAL',
};

// Matches ArtistProfilePage slug resolution
const toArtistSlug = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').trim();

const formatTimestamp = (iso: string): string => {
  try {
    const date = new Date(iso);
    if (isNaN(date.getTime())) return '';
    const diffH = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60));
    if (diffH < 1) return 'Just now';
    if (diffH < 24) return `${diffH}h ago`;
    if (diffH < 48) return 'Yesterday';
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
};

// ─── Combined briefing + pick card ──────────────────────────────────────────
// Briefing text drives the height; artist photo fills the right column in full.

interface BriefingWithPickProps {
  intro: string;
  generatedAt?: string;
  heroArtist: ArtistSignal;
}

const BriefingWithPick: React.FC<BriefingWithPickProps> = ({
  intro,
  generatedAt,
  heroArtist,
}) => {
  const arStaff = getStaffMember('ar');
  const color = STAFF_COLORS.ar;
  const slug = toArtistSlug(heroArtist.name);
  const isCrowded = heroArtist.tag === 'CROWDED';
  const isSigned = heroArtist.signStatus === 'signed';
  const timestamp = generatedAt ? formatTimestamp(generatedAt) : null;

  return (
    <div
      data-tour="jordan-tip"
      className="flex min-h-[180px] overflow-hidden rounded-xl"
      style={{
        background: 'rgba(0,229,255,0.03)',
        boxShadow: 'inset 0 0 0 0.5px rgba(0,229,255,0.18)',
      }}
    >
      {/* Left: briefing text + attribution */}
      <div className="flex min-w-0 flex-1 items-start gap-4 px-5 py-4">
        {/* Staff avatar */}
        <div
          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full"
          style={staffAvatarStyle(color)}
        >
          {arStaff?.headshotUrl ? (
            <img
              src={arStaff.headshotUrl}
              alt={arStaff.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="text-[13px] font-[700]" style={{ color }}>
              {arStaff?.name?.charAt(0) || 'J'}
            </span>
          )}
        </div>

        {/* Text block */}
        <div className="min-w-0 flex-1">
          <p className="text-[14px] leading-7 text-[#C3D8DB]">
            <span className="font-[700]" style={{ color }}>
              {arStaff?.name}, {arStaff?.role}
            </span>{' '}
            — {intro}
          </p>
          {timestamp && (
            <div className="mt-2 text-[11px]" style={{ color: 'rgba(234,234,234,0.28)' }}>
              {timestamp}
            </div>
          )}
        </div>
      </div>

      {/* Right: artist pick — portrait image, height matches briefing column */}
      <Link
        to={`/artists/${slug}`}
        className="group relative w-[160px] shrink-0 overflow-hidden sm:w-[200px]"
        style={{
          textDecoration: 'none',
          borderLeft: '0.5px solid rgba(0,229,255,0.1)',
        }}
      >
        {/* Full-height photo */}
        {heroArtist.imageUrl ? (
          <img
            src={heroArtist.imageUrl}
            alt={heroArtist.name}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
            style={{
              objectPosition: heroArtist.imageFocus,
              filter: isCrowded ? 'saturate(0.35)' : 'none',
            }}
          />
        ) : (
          <div className="absolute inset-0" style={{ background: '#1A1A24' }} />
        )}

        {/* Gradient — heavier at bottom for text legibility */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(to bottom, rgba(11,11,15,0.06) 20%, rgba(11,11,15,0.88) 100%)',
          }}
        />

        {/* "Jordan's Pick" badge — top left */}
        <div
          className="absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-full px-2 py-0.5"
          style={{
            background: 'rgba(0,229,255,0.12)',
            border: '0.5px solid rgba(0,229,255,0.28)',
          }}
        >
          <div
            className="h-1 w-1 rounded-full"
            style={{ background: color, boxShadow: `0 0 4px ${color}` }}
          />
          <span
            className="text-[8px] font-[700] uppercase tracking-[0.08em]"
            style={{ color: '#00E5FF' }}
          >
            Pick
          </span>
        </div>

        {/* Tag badge — top right */}
        <div className="absolute right-2.5 top-2.5">
          <span
            className="rounded px-1.5 py-0.5 text-[8px] font-[700] uppercase tracking-[0.05em]"
            style={{
              background: isCrowded ? 'rgba(255,71,87,0.12)' : 'rgba(0,229,200,0.1)',
              border: `0.5px solid ${isCrowded ? 'rgba(255,71,87,0.3)' : 'rgba(0,229,200,0.3)'}`,
              color: isCrowded ? '#FF4757' : '#00E5C8',
            }}
          >
            {TAG_LABELS[heroArtist.tag]}
          </span>
        </div>

        {/* Bottom: name + momentum + profile CTA */}
        <div className="absolute bottom-0 left-0 right-0 px-3 pb-3">
          <div
            className="text-[13px] font-[700] leading-tight"
            style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#EAEAEA' }}
          >
            {heroArtist.name}
          </div>
          <div className="mt-1 flex items-center justify-between">
            <div
              className="text-[18px] font-[700] tabular-nums leading-none"
              style={{ color: heroArtist.momentumScore > 0 ? '#00E5C8' : '#FF4757' }}
            >
              {(heroArtist.momentumScore ?? 0).toFixed(1)}
            </div>
            <div
              className="flex items-center gap-0.5 opacity-60 transition-opacity duration-200 group-hover:opacity-100"
              style={{ color: 'rgba(234,234,234,0.6)' }}
            >
              <span className="text-[9px] uppercase tracking-[0.06em]">Profile</span>
              <ChevronRight className="h-3 w-3" />
            </div>
          </div>
          {isSigned && (
            <div
              className="mt-0.5 text-[9px] font-[600] uppercase tracking-[0.06em]"
              style={{ color: '#00E5C8' }}
            >
              ✓ On roster
            </div>
          )}
        </div>
      </Link>
    </div>
  );
};

// ─── Main section ────────────────────────────────────────────────────────────

export const ARScoutSection: React.FC<ARScoutSectionProps> = ({
  intro,
  generatedAt,
  jordanPick,
  signals,
  disagreements,
  losingGround = [],
}) => {
  // jordanPick is Jordan's actual briefing pick (may not be in the top-13 momentum slice).
  // Fall back to isHero signal or first signal only if Jordan's pick hasn't resolved yet.
  const heroArtist = jordanPick ?? signals.find((s) => s.isHero) ?? signals[0];

  return (
    <section className="relative space-y-5">
      {/* Combined briefing + artist pick */}
      {heroArtist ? (
        <BriefingWithPick
          intro={intro}
          generatedAt={generatedAt}
          heroArtist={heroArtist}
        />
      ) : (
        // Fallback if no hero yet — just the briefing text
        <div
          className="rounded-xl px-5 py-4"
          style={{
            background: 'rgba(0,229,255,0.03)',
            boxShadow: 'inset 0 0 0 0.5px rgba(0,229,255,0.18)',
          }}
        >
          <p className="text-[14px] leading-7 text-[#C3D8DB]">{intro}</p>
        </div>
      )}

      {/* Staff disagreements */}
      {disagreements.length > 0 && (
        <div className="space-y-3">
          {disagreements.map((d) => (
            <StaffDisagreementCard key={d.artistId} disagreement={d} />
          ))}
        </div>
      )}

      {/* Losing Ground */}
      {losingGround.length > 0 && (
        <div
          className="rounded-xl px-5 py-4"
          style={{
            background: '#111118',
            boxShadow: 'inset 0 0 0 0.5px rgba(255,77,77,0.15)',
          }}
        >
          <div className="mb-3 flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#FF4D4D]" />
            <span className={marketSectionLabelClass} style={{ color: '#FF4D4D' }}>
              Losing Ground
            </span>
          </div>
          <div className="space-y-2">
            {losingGround.slice(0, 5).map((item) => (
              <div
                key={item.artistName}
                className="flex items-center justify-between border-b py-1.5 last:border-0"
                style={{ borderColor: 'rgba(255,255,255,0.05)' }}
              >
                <div>
                  <div className="text-[13px] font-[600]" style={{ color: '#EAEAEA' }}>
                    {item.artistName}
                  </div>
                  <div className="text-[11px]" style={{ color: '#FF4D4D' }}>
                    {item.message}
                  </div>
                </div>
                <div
                  className="text-[13px] font-[700] tabular-nums"
                  style={{ color: '#FF4D4D' }}
                >
                  {item.momentum}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
