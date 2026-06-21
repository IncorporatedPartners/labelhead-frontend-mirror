import React from 'react';
import { Lock } from 'lucide-react';
import { type StaffId, STAFF_COLORS } from '../../data/staffBriefing';
import { marketGlowTier1Class, marketSectionLabelClass } from './designSystem';

interface LockedSectionProps {
  staffId: StaffId;
  staffLabel: string;
  price: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  onHireClick: () => void;
}

export const LockedSection: React.FC<LockedSectionProps> = ({
  staffId,
  staffLabel,
  price,
  title,
  subtitle,
  children,
  onHireClick,
}) => {
  const color = STAFF_COLORS[staffId];

  return (
    <div
      className={`relative overflow-hidden rounded-[24px] bg-[#141414] ${marketGlowTier1Class}`}
      style={{ boxShadow: 'inset 0 0 0 0.5px #222222', minHeight: 320 }}
    >
      {/* Blurred preview content */}
      <div className="pointer-events-none select-none blur-[3px]" style={{ maxHeight: 320, overflow: 'hidden' }}>
        {children}
      </div>

      {/* Overlay with hire CTA */}
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-[rgba(11,11,15,0.72)] px-6 text-center backdrop-blur-sm">
        <div className="mb-4 flex items-center gap-2" style={{ color }}>
          <Lock className="h-4 w-4" />
          <span className={marketSectionLabelClass} style={{ color }}>
            {staffLabel}
          </span>
        </div>

        <h3 className="text-[20px] font-[700] tracking-[-0.02em] text-[#F0F0F0]">
          {title}
        </h3>
        <p className="mt-3 max-w-[320px] text-[13px] leading-6 text-[#888888]">
          {subtitle}
        </p>

        <button
          type="button"
          onClick={onHireClick}
          className="mt-6 rounded-lg px-5 py-3 text-[11px] font-[700] uppercase tracking-[0.1em] text-[#0D0D0D] transition-all duration-150 hover:brightness-110"
          style={{ background: color }}
        >
          Hire · {price}
        </button>
      </div>
    </div>
  );
};
