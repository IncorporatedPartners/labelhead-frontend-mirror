import React from 'react';
import { X } from 'lucide-react';
import { type StaffId, STAFF_PROFILES, STAFF_COLORS, getStaffMember } from '../../data/staffBriefing';
import { staffAvatarStyle } from './designSystem';

interface StaffDetailModalProps {
  isOpen: boolean;
  staffId: StaffId | null;
  onClose: () => void;
  onHire?: (staffId: StaffId) => void;
  userTier?: string | null;
}

export const StaffDetailModal: React.FC<StaffDetailModalProps> = ({
  isOpen,
  staffId,
  onClose,
  onHire,
  userTier,
}) => {
  if (!isOpen || !staffId || staffId === 'all') return null;

  const profile = STAFF_PROFILES[staffId];
  const staffMember = getStaffMember(staffId);
  const color = STAFF_COLORS[staffId];
  const isActive = profile.active;

  // Get disagreement staff info if applicable
  const disagreesWithProfile = profile.disagreesWithId ? STAFF_PROFILES[profile.disagreesWithId] : null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{ background: 'rgba(11,11,15,0.8)' }}
        onClick={onClose}
      >
        {/* Modal */}
        <div
          className="relative max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-xl"
          style={{
            background: '#111118',
            border: '1px solid rgba(255,255,255,0.12)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 z-10 flex h-7 w-7 items-center justify-center rounded-full transition-colors hover:bg-[rgba(255,255,255,0.07)]"
            style={{ color: 'rgba(234,234,234,0.45)' }}
          >
            <X className="h-5 w-5" />
          </button>

          <div className="p-6">
            {/* Header: Avatar + Name + Role */}
            <div className="flex items-center gap-4">
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full overflow-hidden"
                style={staffAvatarStyle(color)}
              >
                {staffMember?.headshotUrl ? (
                  <img
                    src={staffMember.headshotUrl}
                    alt={profile.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-[16px] font-[700]" style={{ color }}>
                    {profile.name.charAt(0)}
                  </span>
                )}
              </div>
              <div>
                <div
                  className="text-[18px] font-[600]"
                  style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: '#EAEAEA' }}
                >
                  {profile.name}
                </div>
                <div
                  className="text-[12px]"
                  style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.45)' }}
                >
                  {profile.role}
                </div>
              </div>
            </div>

            {/* Founding badge */}
            {userTier === 'founding' && (
              <div style={{
                fontSize: 9, color: '#00E5FF',
                textTransform: 'uppercase', letterSpacing: '0.1em',
                border: '1px solid rgba(0,229,255,0.25)', padding: '2px 8px',
                borderRadius: 3, display: 'inline-block', marginTop: 12
              }}>
                FOUNDING SEASON — COMPLIMENTARY
              </div>
            )}

            {/* Status pill */}
            <div className="mt-4">
              <span
                className="inline-flex rounded-full px-3 py-1 text-[10px] font-[600] uppercase tracking-[0.08em]"
                style={{
                  background: isActive ? 'rgba(0,229,200,0.12)' : 'rgba(255,255,255,0.06)',
                  border: `1px solid ${isActive ? 'rgba(0,229,200,0.28)' : 'rgba(255,255,255,0.12)'}`,
                  color: isActive ? '#00E5C8' : 'rgba(234,234,234,0.45)',
                }}
              >
                {isActive ? 'Active' : 'Not Hired'}
              </span>
            </div>

            {/* Divider */}
            <div
              className="my-5"
              style={{ height: 1, background: 'rgba(255,255,255,0.07)' }}
            />

            {/* WHO THEY ARE */}
            <div className="mb-5">
              <div
                className="mb-2 text-[10px] font-[600] uppercase tracking-[0.1em]"
                style={{ color: 'rgba(234,234,234,0.22)' }}
              >
                Who They Are
              </div>
              <p
                className="text-[13px] leading-[1.65]"
                style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.7)' }}
              >
                {profile.whoTheyAre}
              </p>
            </div>

            {/* WHAT THEY DELIVER */}
            <div className="mb-5">
              <div
                className="mb-2 text-[10px] font-[600] uppercase tracking-[0.1em]"
                style={{ color: 'rgba(234,234,234,0.22)' }}
              >
                What They Deliver
              </div>
              <ul className="space-y-2">
                {profile.whatTheyDeliver.map((item, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-[12px] leading-[1.6]"
                    style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.7)' }}
                  >
                    <span style={{ color }} className="mt-0.5">•</span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* STRATEGIC EDGE */}
            <div className="mb-5">
              <div
                className="mb-2 text-[10px] font-[600] uppercase tracking-[0.1em]"
                style={{ color: 'rgba(234,234,234,0.22)' }}
              >
                Strategic Edge
              </div>
              <p
                className="text-[13px] leading-[1.65]"
                style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.7)' }}
              >
                {profile.strategicEdge}
              </p>
            </div>

            {/* What the pass buys — INFORMATION, never points (FE-05-R1 §1.4, constitutional).
                A subscription never adds points, score, multiplier, or standing. Machines score;
                humans interpret; the pass buys interpretation. */}
            {!isActive && (
              <div
                className="mb-5 rounded-lg p-4"
                style={{ background: 'rgba(0,229,200,0.06)', border: '1px solid rgba(0,229,200,0.15)' }}
              >
                <div
                  className="mb-2 text-[10px] font-[600] uppercase tracking-[0.1em]"
                  style={{ color: 'rgba(234,234,234,0.22)' }}
                >
                  What The Staff Pass Buys
                </div>
                <p
                  className="text-[13px] leading-[1.6]"
                  style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.7)' }}
                >
                  Better information, earlier. The engine scores the artists; {profile.name} helps
                  you read what those scores mean for your roster and which calls to make. A
                  subscription buys the analysis behind your decisions — never points, score, or
                  standing.
                </p>
              </div>
            )}

            {/* KNOWN TO DISAGREE WITH */}
            {profile.disagreesWithId && disagreesWithProfile && (
              <div className="mb-5">
                <div
                  className="mb-2 text-[10px] font-[600] uppercase tracking-[0.1em]"
                  style={{ color: 'rgba(234,234,234,0.22)' }}
                >
                  Known to Disagree With
                </div>
                <p
                  className="text-[13px] leading-[1.65]"
                  style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.7)' }}
                >
                  {profile.disagreesNote}
                </p>
              </div>
            )}

            {/* HIRE BUTTON — only for inactive staff */}
            {!isActive && (
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => onHire?.(staffId)}
                  className="w-full cursor-pointer border-none text-[12px] font-[700] uppercase tracking-[0.08em] transition-all duration-150 hover:brightness-110"
                  style={{
                    fontFamily: "'Cabinet Grotesk', sans-serif",
                    background: color,
                    color: '#0B0B0F',
                    borderRadius: 20,
                    padding: '12px 24px',
                  }}
                >
                  Hire {profile.name} · ${profile.price?.toFixed(2)} / {staffId === 'ap' ? 'wk' : 'mo'}
                </button>
              </div>
            )}

            {/* DISMISS link */}
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer border-none bg-transparent text-[11px] transition-colors hover:text-[#EAEAEA]"
                style={{ fontFamily: "'Cabinet Grotesk', sans-serif", color: 'rgba(234,234,234,0.45)' }}
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
