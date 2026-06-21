import React from 'react';
import { Users, BarChart3, Newspaper, Map, Lock, Zap, Star } from 'lucide-react';
import { StaffMember } from '../data/mockData';

interface StaffCardProps {
  staff: StaffMember;
  onClick?: () => void;
  userTier?: string | null;
}

export const StaffCard: React.FC<StaffCardProps> = ({ staff, onClick, userTier }) => {
  const getIcon = () => {
    switch (staff.role) {
      case 'A&R': return Users;
      case 'Data Analyst': return BarChart3;
      case 'Press Correspondent': return Newspaper;
      case 'Tour Intelligence': return Map;
      default: return Users;
    }
  };

  const Icon = getIcon();
  const isFounding = userTier === 'founding';
  const isLocked = !isFounding && staff.tier !== 'Standard' && !staff.isActive;

  return (
    <div
      onClick={!isLocked ? onClick : undefined}
      className={`relative p-4 rounded-xl border transition-all group ${
        isLocked
          ? 'bg-bg-card/50 border-white/5 cursor-not-allowed opacity-60'
          : 'bg-bg-card border-white/5 hover:border-brand-ui/30 cursor-pointer hover:bg-bg-elevated'
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`p-2 rounded-lg ${isLocked ? 'bg-zinc-800 text-zinc-500' : 'bg-brand-ui/10 text-brand-ui'}`}>
          <Icon className="w-5 h-5" />
        </div>
        {staff.tier !== 'Standard' && (
          <div className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-widest border ${
            staff.tier === 'Legendary'
              ? 'bg-amber-400/10 text-amber-400 border-amber-400/20'
              : 'bg-brand-data/10 text-brand-data border-brand-data/20'
          }`}>
            {staff.tier === 'Legendary' ? <Star className="w-2.5 h-2.5" /> : <Zap className="w-2.5 h-2.5" />}
            {staff.tier}
          </div>
        )}
      </div>

      {isFounding && (
        <div style={{
          fontSize: 9, color: '#00E5FF',
          textTransform: 'uppercase', letterSpacing: '0.1em',
          border: '1px solid rgba(0,229,255,0.25)', padding: '2px 8px',
          borderRadius: 3, display: 'inline-block', marginBottom: 8
        }}>
          FOUNDING SEASON — COMPLIMENTARY
        </div>
      )}

      <div>
        <h3 className="text-[13px] font-bold text-text-primary mb-1">{staff.title}</h3>
        <p className="text-[11px] text-text-metadata leading-tight mb-3">{staff.description}</p>
      </div>

      <div className="flex items-center justify-between mt-auto pt-3 border-t border-white/5">
        <div className="flex flex-col">
          <span className={`text-[9px] uppercase tracking-wider font-bold ${isLocked ? 'text-zinc-600' : 'text-brand-ui'}`}>
            {isLocked ? 'Intelligence Locked' : staff.status}
          </span>
          {!isLocked && staff.signalsCount > 0 && (
            <span className="text-[9px] text-text-metadata">
              {staff.signalsCount} signals today
            </span>
          )}
        </div>
        {isLocked && <Lock className="w-3 h-3 text-zinc-600" />}
      </div>

      <p style={{ fontSize: 11, color: '#3a3a3a', marginTop: 8, marginBottom: 0 }}>
        Premium add-on from Season 2
      </p>

      {!isLocked && (
        <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-brand-ui shadow-[0_0_8px_rgba(30,211,198,0.6)] animate-pulse" />
      )}
    </div>
  );
};
