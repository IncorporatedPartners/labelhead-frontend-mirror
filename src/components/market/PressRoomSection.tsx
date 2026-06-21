import React from 'react';
import { STAFF_COLORS, getStaffMember, type PressArticle } from '../../data/staffBriefing';
import { marketGlowTier3Class, marketSectionLabelClass, staffAvatarStyle } from './designSystem';

interface PressRoomSectionProps {
  articles: PressArticle[];
}

export const PressRoomSection: React.FC<PressRoomSectionProps> = ({ articles }) => {
  const prStaff = getStaffMember('pr');
  const color = STAFF_COLORS.pr;

  return (
    <section className="space-y-6">
      {/* Section header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full"
            style={staffAvatarStyle(color)}
          >
            <span className="text-[13px] font-[700]" style={{ color }}>
              P
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className={marketSectionLabelClass} style={{ color }}>
                Press Room
              </span>
              <span className="text-[10px] text-[#555555]">•</span>
              <span className="text-[11px] font-[600] uppercase tracking-[0.08em] text-[#888888]">
                {articles.length} New Articles
              </span>
            </div>
            <div className="mt-1 text-[12px] text-[#666666]">
              Filtered to your roster and watchlist
            </div>
          </div>
        </div>
        <span className="text-[11px] font-[600] uppercase tracking-[0.08em] text-[#555555]">
          Updated 1h ago
        </span>
      </div>

      {/* Articles grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {articles.map((article) => (
          <div
            key={article.id}
            className={`rounded-[18px] bg-[#141414] px-4 py-4 ${marketGlowTier3Class}`}
            style={{
              boxShadow: `inset 0 0 0 0.5px ${article.rosterRelevant ? 'rgba(29,158,117,0.22)' : '#222222'}`,
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="text-[10px] font-[700] uppercase tracking-[0.1em]"
                style={{ color }}
              >
                {article.source}
              </span>
              {article.rosterRelevant && (
                <span
                  className="rounded-full bg-[rgba(29,158,117,0.1)] px-2 py-1 text-[9px] font-[700] uppercase tracking-[0.08em]"
                  style={{
                    boxShadow: 'inset 0 0 0 0.5px rgba(29,158,117,0.22)',
                    color,
                  }}
                >
                  On Your Roster
                </span>
              )}
            </div>

            <h4 className="mt-3 text-[14px] font-[700] leading-6 text-[#F0F0F0]">
              {article.headline}
            </h4>
            <div className="mt-4 text-[11px] font-[600] uppercase tracking-[0.08em] text-[#666666]">
              {article.publishedAt}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
