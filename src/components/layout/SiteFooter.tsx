import React from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Youtube } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useTourContext } from '../../context/TourContext';
import { APP_BUILD_VERSION } from '../../lib/appVersion';

const TikTokIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.34 6.34 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.18 8.18 0 004.78 1.52V6.76a4.85 4.85 0 01-1.01-.07z"/>
  </svg>
);

const XIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const hoverClass = 'rounded-md px-1 py-0.5 transition-colors duration-300 hover:text-brand-accent';

export const SiteFooter: React.FC = () => {
  const { profile } = useAuth();
  const { resolvedTheme } = useTheme();
  const { startTour } = useTourContext();
  const isLight = resolvedTheme === 'light';

  const columns = [
    {
      heading: 'Explore LabelHead',
      links: [
        { label: 'Market Intelligence', href: '/market' },
        { label: 'Leaderboard', href: '/leaderboard' },
        { label: 'Rosters', href: '/roster' },
        { label: 'Artists', href: '/artists' },
      ],
    },
    {
      heading: 'Competition',
      links: [
        { label: 'Official Rules', href: '/rules' },
        { label: 'Standings', href: '/standings' },
        { label: 'Draft Pool', href: '/pool' },
        { label: 'Your Roster', href: '/roster' },
      ],
    },
    {
      heading: 'Trust & Methodology',
      links: [
        { label: 'Integrity Policy', href: '/integrity' },
        { label: 'Methodology', href: '/methodology' },
        { label: 'Partner Integrity Rule', href: '/integrity#partner-integrity-rule' },
        { label: 'What We Do Not Touch', href: '/methodology#what-we-do-not-touch' },
      ],
    },
    {
      heading: 'Account',
      links: [
        { label: 'Profile', href: profile?.handle ? `/profile/${profile.handle}` : '/login' },
        { label: 'Settings', href: '#' },
        { label: 'Membership', href: '/settings' },
        { label: 'Support', href: 'mailto:support@labelhead.co' },
      ],
    },
  ];

  return (
    <footer className="mt-16 rounded-[24px] border border-border-default bg-bg-card px-7 py-6 mx-4 mb-6 md:mx-8">
      <div className="grid gap-10 border-b border-border-subtle pb-8 md:grid-cols-2 xl:grid-cols-4">
        {columns.map((column) => (
          <div key={column.heading}>
            <div className="text-[14px] font-[600] text-text-metadata">{column.heading}</div>
            <div className="mt-5 space-y-4">
              {column.links.map((link) => {
                const isExternal = link.href.startsWith('mailto:');
                if (isExternal) {
                  return (
                    <a key={link.label} href={link.href} className={`block text-[14px] font-[600] text-text-heading ${hoverClass}`}>
                      {link.label}
                    </a>
                  );
                }
                return (
                  <Link key={link.label} to={link.href} className={`block text-[14px] font-[600] text-text-heading ${hoverClass}`}>
                    {link.label}
                  </Link>
                );
              })}
              {column.heading === 'Explore LabelHead' && (
                <button
                  onClick={startTour}
                  className={`block w-full text-left text-[14px] font-[600] text-text-heading ${hoverClass}`}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  Take the Tour
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-[760px]">
          <img
            src="/brand/labelhead-logo-lockup-cropped.png"
            srcSet="/brand/labelhead-logo-lockup-cropped@2x.png 2x"
            alt="LabelHead"
            className="h-6 mb-3 opacity-60"
            style={{ mixBlendMode: isLight ? 'multiply' : 'screen', filter: isLight ? 'invert(1)' : 'none' }}
          />
          <div style={{ fontSize: 14, color: 'var(--color-text-muted)', lineHeight: 1.6 }}>
            The first competition that rewards knowing who's about to blow. Sign real artists. Build your roster. Secure the bag.
          </div>
          <div style={{ marginTop: 20 }}>
            <div style={{ fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.14em', color: 'var(--color-border-hover)', marginBottom: 10 }}>
              Coming Soon
            </div>
            <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
              {[
                { Icon: Instagram, label: 'Instagram' },
                { Icon: XIcon, label: 'X' },
                { Icon: TikTokIcon, label: 'TikTok' },
                { Icon: Youtube, label: 'YouTube' },
              ].map(({ Icon, label }) => (
                <a
                  key={label}
                  href="#"
                  aria-label={label}
                  onClick={e => e.preventDefault()}
                  style={{ color: 'var(--color-border-hover)', cursor: 'not-allowed', display: 'flex', alignItems: 'center', transition: 'color 0.15s' }}
                >
                  <Icon size={17} />
                </a>
              ))}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px] text-text-metadata">
          <Link to="/integrity" className={hoverClass}>Integrity Policy</Link>
          <Link to="/methodology" className={hoverClass}>Methodology</Link>
          <Link to="/rules" className={hoverClass}>Official Rules</Link>
          <a href="#" className={hoverClass}>Cookie Settings</a>
          <a href="#" className={hoverClass}>Accessibility</a>
          <span className="text-text-dim">Version {APP_BUILD_VERSION}</span>
        </div>
      </div>
    </footer>
  );
};
