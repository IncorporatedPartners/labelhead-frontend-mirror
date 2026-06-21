import React from 'react';
import { TrendingUp, Users, Gem, Target, Zap } from 'lucide-react';

interface GridSectionBreakProps {
  label: string;
  subtext?: string;
  icon?: 'trending' | 'users' | 'gem' | 'target' | 'zap';
  accentColor?: string;
}

const icons = {
  trending: TrendingUp,
  users: Users,
  gem: Gem,
  target: Target,
  zap: Zap,
};

export const GridSectionBreak: React.FC<GridSectionBreakProps> = ({
  label,
  subtext,
  icon = 'trending',
  accentColor = '#27A6FF',
}) => {
  const Icon = icons[icon];

  return (
    <div className="col-span-full my-8 flex items-center gap-4">
      {/* Left accent line */}
      <div
        className="h-px flex-1"
        style={{
          background: `linear-gradient(to right, transparent, ${accentColor}30)`,
        }}
      />

      {/* Center content */}
      <div className="flex items-center gap-3 px-4">
        <div
          className="flex h-8 w-8 items-center justify-center rounded-lg"
          style={{
            background: `${accentColor}15`,
            border: `1px solid ${accentColor}30`,
          }}
        >
          <Icon className="h-4 w-4" style={{ color: accentColor }} />
        </div>
        <div>
          <div
            className="text-[11px] font-bold uppercase tracking-[0.12em]"
            style={{ color: accentColor }}
          >
            {label}
          </div>
          {subtext && (
            <div className="text-[10px] text-text-metadata mt-0.5">
              {subtext}
            </div>
          )}
        </div>
      </div>

      {/* Right accent line */}
      <div
        className="h-px flex-1"
        style={{
          background: `linear-gradient(to left, transparent, ${accentColor}30)`,
        }}
      />
    </div>
  );
};

// Helper to generate section break content based on position and filter context
export const getSectionBreakContent = (
  index: number,
  filters: {
    genre?: string | null;
    region?: string | null;
    ownership?: string | null;
  }
): { label: string; subtext: string; icon: GridSectionBreakProps['icon']; accentColor: string } => {
  const sections = [
    {
      label: 'Momentum Picks',
      subtext: 'Artists gaining traction this cycle',
      icon: 'trending' as const,
      accentColor: '#27A6FF',
    },
    {
      label: 'Unsigned Hype Opportunities',
      subtext: 'High potential, low ownership',
      icon: 'gem' as const,
      accentColor: '#00C48C',
    },
    {
      label: 'Late Pick Targets',
      subtext: 'Value picks for deeper rosters',
      icon: 'target' as const,
      accentColor: '#A855F7',
    },
    {
      label: 'High Ownership Cluster',
      subtext: 'Popular picks — consider differentiation',
      icon: 'users' as const,
      accentColor: '#FFA800',
    },
    {
      label: 'Breakout Candidates',
      subtext: 'Strong acceleration signals',
      icon: 'zap' as const,
      accentColor: '#1ED3C6',
    },
  ];

  // Use region-specific labels if region filter is active
  if (filters.region) {
    const regionSections = [
      {
        label: `${filters.region} Signals`,
        subtext: `Trending artists from ${filters.region}`,
        icon: 'trending' as const,
        accentColor: '#27A6FF',
      },
      {
        label: `${filters.region} Sleepers`,
        subtext: 'Under-the-radar picks',
        icon: 'gem' as const,
        accentColor: '#00C48C',
      },
    ];
    return regionSections[index % regionSections.length];
  }

  // Use genre-specific labels if genre filter is active
  if (filters.genre) {
    const genreSections = [
      {
        label: `${filters.genre} Leaders`,
        subtext: 'Top performers in genre',
        icon: 'trending' as const,
        accentColor: '#27A6FF',
      },
      {
        label: `${filters.genre} Rising`,
        subtext: 'Emerging talent to watch',
        icon: 'zap' as const,
        accentColor: '#1ED3C6',
      },
    ];
    return genreSections[index % genreSections.length];
  }

  return sections[index % sections.length];
};
