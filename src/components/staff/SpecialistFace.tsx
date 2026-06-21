import React from 'react';
import { Lock } from 'lucide-react';
import type { Specialist } from '../../data/staffPass';

/**
 * SpecialistFace — the shared greyed/lit specialist identity (FE-05-R1 §3).
 *
 * Three visual states driven by entitlement × launchStatus:
 *   not entitled          → greyscale + lock badge (storefront)
 *   entitled + live       → full color + color ring (HQ active)
 *   entitled + coming_soon → color visible but dimmed, no ring, "COMING SOON" badge (HQ roadmap)
 *
 * The coming_soon badge also appears in the storefront (entitled=false) so a free user sees
 * which specialists ship on day one vs which are roadmap — honesty before the sale.
 */
interface SpecialistFaceProps {
  specialist: Specialist;
  /** Backend-owned entitlement (from useStaffEntitlement). */
  entitled: boolean;
  /** Photo diameter in px. */
  size?: number;
  /** Show name + role beneath the face. */
  showIdentity?: boolean;
  /** Show the one-line teaser (storefront). */
  showTeaser?: boolean;
  onClick?: () => void;
  className?: string;
}

export const SpecialistFace: React.FC<SpecialistFaceProps> = ({
  specialist,
  entitled,
  size = 56,
  showIdentity = true,
  showTeaser = false,
  onClick,
  className,
}) => {
  const isComingSoon = specialist.launchStatus === 'coming_soon';
  const interactive = !!onClick;

  // Photo visual state
  let photoFilter = 'none';
  let photoOpacity = 1;
  let photoRing = `0 0 0 2px ${specialist.color}`;

  if (!entitled) {
    photoFilter = 'grayscale(1)';
    photoOpacity = 0.45;
    photoRing = '0 0 0 1px rgba(255,255,255,0.08)';
  } else if (isComingSoon) {
    photoOpacity = 0.55;
    photoRing = '0 0 0 1px rgba(255,255,255,0.12)';
  }

  const nameColor = entitled
    ? isComingSoon ? 'rgba(234,234,234,0.55)' : '#EAEAEA'
    : 'rgba(234,234,234,0.6)';

  const roleColor = entitled
    ? isComingSoon ? 'rgba(234,234,234,0.25)' : specialist.color
    : 'rgba(234,234,234,0.3)';

  return (
    <div
      className={`flex flex-col items-center text-center ${interactive ? 'cursor-pointer' : ''} ${className ?? ''}`}
      onClick={onClick}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={interactive ? (e) => { if (e.key === 'Enter' || e.key === ' ') onClick!(); } : undefined}
      aria-label={
        interactive
          ? `${specialist.name} — ${specialist.role}${!entitled ? ' (locked — Staff Pass)' : isComingSoon ? ' (coming soon)' : ''}`
          : undefined
      }
    >
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <img
          src={specialist.photoUrl}
          alt={specialist.name}
          className="h-full w-full rounded-full object-cover transition-[filter,opacity] duration-300"
          style={{ filter: photoFilter, opacity: photoOpacity, boxShadow: photoRing }}
          referrerPolicy="no-referrer"
        />
        {!entitled && (
          <div
            className="absolute -bottom-0.5 -right-0.5 flex items-center justify-center rounded-full"
            style={{ width: size * 0.32, height: size * 0.32, background: '#0B0B0F', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.12)' }}
          >
            <Lock size={size * 0.16} strokeWidth={2.5} style={{ color: 'rgba(234,234,234,0.5)' }} />
          </div>
        )}
      </div>

      {showIdentity && (
        <>
          <div
            className="mt-2 text-[13px] font-[700]"
            style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: nameColor }}
          >
            {specialist.name}
          </div>
          <div className="mt-0.5 text-[10px] font-[600] uppercase tracking-[0.12em]" style={{ color: roleColor }}>
            {specialist.role}
          </div>
          {isComingSoon && (
            <div
              className="mt-1.5 inline-block px-2 py-0.5 text-[9px] font-[700] uppercase tracking-[0.1em]"
              style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(234,234,234,0.4)', borderRadius: 2 }}
            >
              Coming soon
            </div>
          )}
        </>
      )}

      {showTeaser && !isComingSoon && (
        <p className="mt-2 max-w-[220px] text-[12px] leading-[1.5]" style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.55)' }}>
          {specialist.teaser}
        </p>
      )}

      {showTeaser && isComingSoon && (
        <p className="mt-2 max-w-[220px] text-[12px] leading-[1.5]" style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.3)' }}>
          Included in your pass when it launches.
        </p>
      )}
    </div>
  );
};
