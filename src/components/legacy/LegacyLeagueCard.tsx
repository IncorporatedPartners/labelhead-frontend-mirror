import React from 'react';
import { useNavigate } from 'react-router-dom';
import type { LegacyLeague } from '../../types/legacy';
import { FORMAT_DISPLAY } from '../../types/legacy';

interface LegacyLeagueCardProps {
  league: LegacyLeague;
}

const STATUS_LABELS: Record<string, string> = {
  OPEN: 'Open',
  ACTIVE: 'Active',
  COMPLETED: 'Completed',
};

export const LegacyLeagueCard: React.FC<LegacyLeagueCardProps> = ({ league }) => {
  const navigate = useNavigate();

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(`/legacy/leagues/${league.id}`)}
      onKeyDown={(e) => e.key === 'Enter' && navigate(`/legacy/leagues/${league.id}`)}
      className="relative flex cursor-pointer flex-col gap-3 rounded-xl bg-bg-card p-4 transition-colors duration-150 hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent active:scale-[0.98]"
      aria-label={`${league.name} league`}
    >
      {/* Joined indicator */}
      {league.user_is_member && (
        <span
          className="absolute right-4 top-4 font-sans text-[10px] font-[500] uppercase tracking-[0.1em]"
          style={{ color: 'rgba(242, 240, 235, 0.4)' }}
        >
          Joined
        </span>
      )}

      {/* League name */}
      <p className="font-sans text-[16px] font-[700] leading-snug text-text-heading pr-12">
        {league.name}
      </p>

      {/* Format + Status row */}
      <div className="flex items-center gap-3">
        <span
          className="font-sans text-[11px] font-[400]"
          style={{ color: 'rgba(242, 240, 235, 0.5)' }}
        >
          {FORMAT_DISPLAY[league.format]}
        </span>
        <span className="text-text-dim">·</span>
        <span
          className="font-sans text-[11px] font-[500]"
          style={{
            color: league.status === 'ACTIVE'
              ? 'var(--color-brand-accent)'
              : 'rgba(242, 240, 235, 0.5)',
          }}
        >
          {STATUS_LABELS[league.status] ?? league.status}
          {league.status === 'ACTIVE' && league.current_cycle
            ? ` — Cycle ${league.current_cycle}`
            : ''}
        </span>
      </div>

      {/* Member count */}
      <p className="font-sans text-[12px] text-text-muted">
        {league.member_count} / {league.max_competitors} labels
      </p>

      {/* Creator */}
      {league.creator_label_name && (
        <p
          className="font-sans text-[11px]"
          style={{ color: 'rgba(242, 240, 235, 0.3)' }}
        >
          Created by {league.creator_label_name}
        </p>
      )}
    </div>
  );
};
