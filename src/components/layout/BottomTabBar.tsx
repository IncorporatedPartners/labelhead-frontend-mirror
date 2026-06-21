import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, ClipboardList, Music, Users, Trophy, Archive } from 'lucide-react';

const tabs = [
  { label: 'Home', icon: Home, path: '/home' },
  { label: 'Roster', icon: ClipboardList, path: '/roster' },
  { label: 'Artists', icon: Music, path: '/artists', tourAttr: 'draft-page-link' as const },
  { label: 'Staff', icon: Users, path: '/market' },
  { label: 'Board', icon: Trophy, path: '/leaderboard', tourAttr: 'leaderboard-link' as const },
  { label: 'Legacy', icon: Archive, path: '/legacy' },
];

export const BottomTabBar: React.FC = () => {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-[1000] flex items-end justify-around border-t border-border-subtle bg-bg-section md:hidden"
      style={{
        height: 'calc(60px + env(safe-area-inset-bottom, 0px))',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {tabs.map((tab) => (
        <NavLink
          key={tab.path}
          to={tab.path}
          data-tour={'tourAttr' in tab ? tab.tourAttr : undefined}
          className="flex flex-1 flex-col items-center justify-center gap-1 py-2"
          style={{ minHeight: 48 }}
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <div
                  style={{
                    width: 4,
                    height: 4,
                    borderRadius: '50%',
                    background: 'var(--color-brand-accent)',
                    marginBottom: 2,
                  }}
                />
              )}
              <tab.icon
                style={{
                  width: 22,
                  height: 22,
                  color: isActive ? 'var(--color-brand-accent)' : 'var(--color-text-muted)',
                  transition: 'color 0.15s',
                }}
              />
              <span
                style={{
                  fontSize: 9,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: isActive ? 'var(--color-brand-accent)' : 'var(--color-text-muted)',
                  transition: 'color 0.15s',
                }}
              >
                {tab.label}
              </span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
};
