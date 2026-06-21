import React from 'react';
import { STAFF_COLORS, getStaffMember } from '../../data/staffBriefing';
import { marketGlowTier1Class, staffAvatarStyle } from './designSystem';

interface BriefingIntroProps {
  introText: string;
  generatedAt?: string;
}

const formatTimestamp = (iso: string): string => {
  try {
    const date = new Date(iso);
    if (isNaN(date.getTime())) return '';
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffH = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffH < 1) return 'Just now';
    if (diffH < 24) return `${diffH}h ago`;
    const diffD = Math.floor(diffH / 24);
    if (diffD === 1) return 'Yesterday';
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
};

export const BriefingIntro: React.FC<BriefingIntroProps> = ({ introText, generatedAt }) => {
  const arStaff = getStaffMember('ar');
  const color = STAFF_COLORS.ar;
  const timestamp = generatedAt ? formatTimestamp(generatedAt) : null;

  return (
    <div
      className={`rounded-[18px] px-5 py-4 ${marketGlowTier1Class}`}
      style={{
        background: 'rgba(0,229,255,0.05)',
        boxShadow: 'inset 0 0 0 0.5px rgba(0,229,255,0.18)',
      }}
    >
      <div className="flex items-start gap-4">
        {/* Staff avatar */}
        <div
          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full overflow-hidden"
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

        {/* Briefing text + timestamp */}
        <div className="flex-1 min-w-0">
          <p className="text-[14px] leading-7 text-[#C3D8DB]">
            <span className="font-[700]" style={{ color }}>
              {arStaff?.name}, {arStaff?.role}
            </span>{' '}
            — {introText}
          </p>
          {timestamp && (
            <div className="mt-2 text-[11px]" style={{ color: 'rgba(234,234,234,0.28)' }}>
              {timestamp}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
