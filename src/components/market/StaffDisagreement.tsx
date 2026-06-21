import React from 'react';
import { Zap } from 'lucide-react';
import {
  STAFF_COLORS,
  getStaffMember,
  type StaffDisagreement as DisagreementType,
  type Stance,
} from '../../data/staffBriefing';
import { marketGlowTier1Class, marketSectionLabelClass, staffAvatarStyle } from './designSystem';

interface StaffDisagreementProps {
  disagreement: DisagreementType;
}

const STANCE_STYLES: Record<Stance, { bg: string; border: string; color: string }> = {
  BULLISH: { bg: 'rgba(0,229,255,0.1)', border: 'rgba(0,229,255,0.22)', color: '#00E5FF' },
  CAUTIOUS: { bg: 'rgba(250,199,117,0.12)', border: 'rgba(250,199,117,0.22)', color: '#FAC775' },
  FLAG: { bg: 'rgba(255,77,77,0.12)', border: 'rgba(255,77,77,0.22)', color: '#FF4D4D' },
  NEUTRAL: { bg: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.12)', color: '#B4B4B4' },
};

export const StaffDisagreementCard: React.FC<StaffDisagreementProps> = ({ disagreement }) => {
  const arStaff = getStaffMember('ar');
  const anStaff = getStaffMember('an');
  const arColor = STAFF_COLORS.ar;
  const anColor = STAFF_COLORS.an;

  const arStyles = STANCE_STYLES[disagreement.arPosition.stance];
  const anStyles = STANCE_STYLES[disagreement.anPosition.stance];

  return (
    <div
      className={`relative overflow-hidden rounded-[18px] bg-[rgba(255,255,255,0.025)] ${marketGlowTier1Class}`}
      style={{
        boxShadow: 'inset 0 0 0 0.5px rgba(255,255,255,0.09)',
      }}
    >
      {/* Left accent bar */}
      <div className="absolute bottom-0 left-0 top-0 w-[2px] bg-[#00E5FF]" />

      {/* Header */}
      <div
        className="flex items-center gap-2 px-5 py-3"
        style={{ boxShadow: 'inset 0 -0.5px 0 0 #1A1A1A' }}
      >
        <Zap className="h-3.5 w-3.5 text-[#FAC775]" />
        <span className={marketSectionLabelClass}>
          Staff Disagreement · {disagreement.artistName}
        </span>
      </div>

      {/* Staff positions */}
      {[
        { staff: arStaff, color: arColor, position: disagreement.arPosition, styles: arStyles, initial: 'J' },
        { staff: anStaff, color: anColor, position: disagreement.anPosition, styles: anStyles, initial: 'M' },
      ].map((entry, index) => (
        <div
          key={entry.initial}
          className="px-5 py-4"
          style={index === 0 ? { boxShadow: 'inset 0 -0.5px 0 0 #1A1A1A' } : undefined}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
              style={staffAvatarStyle(entry.color)}
            >
              <span className="text-[11px] font-[700]" style={{ color: entry.color }}>
                {entry.initial}
              </span>
            </div>
            <div className="text-[13px] font-[700] text-[#F0F0F0]">{entry.staff?.name}</div>
            <span
              className="rounded-full px-2.5 py-1 text-[9px] font-[700] uppercase tracking-[0.08em]"
              style={{
                background: entry.styles.bg,
                boxShadow: `inset 0 0 0 0.5px ${entry.styles.border}`,
                color: entry.styles.color,
              }}
            >
              {entry.position.stance}
            </span>
          </div>
          <p className="pl-11 pt-3 text-[13px] leading-6 text-[#A6A6A6]">
            "{entry.position.text}"
          </p>
        </div>
      ))}
    </div>
  );
};
