import React from 'react';

interface SectionDividerProps {
  label?: string;
}

export const SectionDivider: React.FC<SectionDividerProps> = ({ label }) => {
  return (
    <div className="relative my-10 flex items-center">
      {/* Left line */}
      <div className="flex-1 border-t border-[#1A1A1A]" />

      {/* Optional label */}
      {label && (
        <span className="mx-4 text-[10px] font-[600] uppercase tracking-[0.12em] text-[#444444]">
          {label}
        </span>
      )}

      {/* Right line */}
      <div className="flex-1 border-t border-[#1A1A1A]" />
    </div>
  );
};
