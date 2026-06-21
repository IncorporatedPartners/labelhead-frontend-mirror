import React from 'react';
import { STAFF_MEMBERS, STAFF_COLORS, type StaffId } from '../../data/staffBriefing';
import { formatTimeUntilLock } from '../../lib/constants';
import { hexToRgba, marketGlowTier1Class, marketSectionLabelClass, staffAvatarStyle } from './designSystem';
import { TourGuideButton } from '../TourGuideButton';

interface MarketHeaderProps {
  activeStaffTab: StaffId;
  onTabChange: (staffId: StaffId) => void;
}

export const MarketHeader: React.FC<MarketHeaderProps> = ({
  activeStaffTab,
  onTabChange,
}) => {
  const lockCountdown = formatTimeUntilLock();
  const activeStaffCount = STAFF_MEMBERS.filter((s) => s.isActive).length;

  return (
    <div className="bg-[#0D0D0D]" style={{ boxShadow: 'inset 0 -0.5px 0 0 #1A1A1A' }}>
      <div className="px-4 pb-5 pt-6 md:px-8 md:pt-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className={marketSectionLabelClass}>Monday Briefing</div>
            <div className="mt-3 flex items-center gap-3">
              <h1 className="text-[24px] font-[700] tracking-[-0.03em] text-[#F0F0F0] md:text-[34px]">Your staff is ready.</h1>
              <TourGuideButton />
            </div>
            <p className="mt-3 max-w-[740px] text-[14px] leading-6 text-[#888888]">
              Roster locks in <span className="font-[700] tabular-nums text-[#00E5FF]">{lockCountdown}</span> — make it count.
            </p>
          </div>

          <div
            className={`inline-flex items-center rounded-full bg-[rgba(0,229,255,0.07)] px-4 py-2 text-[11px] font-[700] uppercase tracking-[0.1em] text-[#00E5FF] ${marketGlowTier1Class}`}
            style={{ boxShadow: 'inset 0 0 0 0.5px rgba(0,229,255,0.18)' }}
          >
            {activeStaffCount} Staff Active
          </div>
        </div>
      </div>

      <div
        className="sticky top-0 z-20 bg-[rgba(13,13,13,0.92)] px-3 backdrop-blur-xl md:px-6"
        style={{ boxShadow: 'inset 0 0.5px 0 0 #1A1A1A' }}
      >
        <div className="flex items-center gap-1 overflow-x-auto">
          {/* ALL STAFF tab - first and default */}
          <button
            type="button"
            onClick={() => onTabChange('all')}
            className="relative flex min-h-[44px] shrink-0 items-center gap-2.5 px-3 py-3 transition-all duration-200 hover:text-[#F0F0F0] md:px-4 md:py-4"
          >
            <div className="text-left">
              <div
                className="text-[11px] font-[700] uppercase tracking-[0.08em]"
                style={{ color: activeStaffTab === 'all' ? '#F0F0F0' : '#888888' }}
              >
                All Staff
              </div>
            </div>

            {activeStaffTab === 'all' && (
              <span
                className="absolute bottom-0 left-3 right-3 h-[2px] rounded-full"
                style={{ background: '#00E5C8', boxShadow: '0 0 18px rgba(0,229,200,0.35)' }}
              />
            )}
          </button>

          {/* Individual staff tabs */}
          {STAFF_MEMBERS.map((staff) => {
            const isActive = activeStaffTab === staff.id;
            const color = STAFF_COLORS[staff.id];

            return (
              <button
                key={staff.id}
                type="button"
                onClick={() => onTabChange(staff.id)}
                className="relative flex min-h-[44px] shrink-0 items-center gap-2.5 px-3 py-3 transition-all duration-200 hover:text-[#F0F0F0] md:px-4 md:py-4"
                style={{ opacity: staff.isActive ? 1 : 0.45 }}
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-full overflow-hidden" style={staffAvatarStyle(color)}>
                  {staff.headshotUrl ? (
                    <img
                      src={staff.headshotUrl}
                      alt={staff.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-[9px] font-[700] uppercase" style={{ color }}>
                      {staff.name.charAt(0)}
                    </span>
                  )}
                </div>

                <div className="text-left">
                  <div className="text-[11px] font-[700] uppercase tracking-[0.08em]" style={{ color: isActive ? '#F0F0F0' : '#888888' }}>
                    {staff.shortLabel}
                  </div>
                </div>

                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: staff.isActive ? '#00E5FF' : '#444444', boxShadow: staff.isActive ? '0 0 10px rgba(0,229,255,0.45)' : 'none' }}
                />

                {isActive && (
                  <span
                    className="absolute bottom-0 left-3 right-3 h-[1.5px] rounded-full"
                    style={{ background: color, boxShadow: `0 0 18px ${hexToRgba(color, 0.35)}` }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
