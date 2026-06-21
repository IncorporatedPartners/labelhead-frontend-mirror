import React, { useState, useRef, useEffect } from 'react';
import { Search, Settings, UserCircle2, LogOut, ChevronDown, User, Ticket, TrendingUp, TrendingDown, X, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAuthGate } from '../context/AuthGateContext';
import { useRoster } from '../context/RosterContext';
import { useArtistSearch } from '../hooks/useArtistSearch';
import { ArtistImage } from './ArtistImage';
import { getOwnershipColor } from '../utils/ownership';
import { ThemeToggle } from './ThemeToggle';
import { useTheme } from '../context/ThemeContext';
import { useTourContext } from '../context/TourContext';

export const Header: React.FC = () => {
  const { profile, user, signOut } = useAuth();
  const { openAuthGate } = useAuthGate();
  const { resolvedTheme } = useTheme();
  const { startTour } = useTourContext();
  const { rosterArtists } = useRoster();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(e.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search across local directory + Supabase
  const suggestions = useArtistSearch(searchQuery, 6);

  // Reset selected index when suggestions change
  useEffect(() => {
    setSelectedIndex(-1);
  }, [suggestions]);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < suggestions.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      handleSuggestionClick(suggestions[selectedIndex].slug);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  // Handle suggestion click
  const handleSuggestionClick = (slug: string) => {
    setSearchQuery('');
    setShowSuggestions(false);
    navigate(`/artists/${slug}`);
  };

  const handleSignOut = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    console.log('[Header] Sign out clicked');

    // Start sign out process - don't wait for it
    signOut().catch(err => console.error('[Header] Sign out error:', err));

    // Navigate to home after logout — keep user on the platform
    setTimeout(() => {
      navigate('/home');
    }, 100);
  };

  // Use profile info, fall back to email, then finally 'Guest'
  const displayName = profile?.display_name || profile?.handle || user?.email?.split('@')[0] || 'Guest';

  return (
    <header className="sticky top-0 z-50 flex h-14 md:h-14 items-center justify-between border-b border-border-subtle bg-bg-section/95 pl-5 pr-5 md:px-6 backdrop-blur-md lg:px-8" style={{ height: undefined }} >
      {/* Mobile: 56px height, Desktop: 56px (h-14) */}
      <style>{`@media (max-width: 767px) { header.sticky { height: 56px !important; } }`}</style>
      <div className="flex min-w-0 items-center gap-6 lg:gap-10">
        <Link to="/home" className="group flex h-full w-auto shrink-0 items-center md:w-[164px] lg:w-[176px]">
          <span className="sr-only">LabelHead Home</span>
          <img
            src="/brand/labelhead-logo-lockup-cropped.png"
            alt="LabelHead"
            width={1896}
            height={307}
            className="hidden h-[18px] w-auto max-h-none shrink-0 object-contain align-middle transition-transform duration-200 group-hover:scale-[1.01] md:block lg:h-[22px]"
            style={resolvedTheme === 'light' ? { filter: 'brightness(0.15)' } : { mixBlendMode: 'screen' }}
          />
          <img
            src="/brand/labelhead-icon.svg"
            alt="LabelHead"
            className="block h-[32px] w-auto max-h-none shrink-0 object-contain align-middle transition-transform duration-200 group-hover:scale-[1.01] md:hidden"
            style={resolvedTheme === 'light' ? { filter: 'brightness(0.15)' } : undefined}
          />
        </Link>

        <nav className="hidden min-w-0 items-center gap-3 overflow-x-auto scrollbar-hide md:flex sm:gap-4 lg:gap-7">
          {[
            { name: 'HOME', path: '/home' },
            { name: 'COMPETITIONS', path: '/leaderboard' },
            { name: 'ROSTER', path: '/roster' },
            { name: 'ARTISTS', path: '/artists', tourAttr: 'draft-page-link' },
            { name: 'STAFF', path: '/market' },
            { name: 'LEADERBOARD', path: '/leaderboard', tourAttr: 'leaderboard-link' },
            { name: 'LEGACY', path: '/legacy' },
          ].map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              data-tour={item.tourAttr}
              className={({ isActive }) => `relative shrink-0 py-1 text-[12px] font-[600] uppercase tracking-[0.08em] transition-colors duration-150 ${
                isActive ? 'text-text-heading' : 'text-text-metadata hover:text-text-heading'
              }`}
            >
              {({ isActive }) => (
                <>
                  {item.name}
                  {isActive && (
                    <motion.div
                      layoutId="nav-underline"
                      className="absolute -bottom-[11px] left-0 right-0 h-[2px] bg-brand-accent"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}

          <button
            onClick={startTour}
            className="relative shrink-0 py-1 text-[12px] font-[600] uppercase tracking-[0.08em] transition-colors duration-150 text-text-metadata hover:text-text-heading active:scale-[0.97]"
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            TOUR
          </button>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-4 lg:gap-6">
        {/* Search with Autocomplete */}
        <div className="relative hidden items-center lg:flex">
          <Search className="absolute left-3 h-3.5 w-3.5 text-text-dim z-10" />
          <input
            ref={searchInputRef}
            type="text"
            placeholder="Search artists..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onKeyDown={handleKeyDown}
            className="w-64 rounded-lg border border-border-default bg-bg-input py-1.5 pl-9 pr-8 font-sans text-[11px] text-text-heading transition-colors placeholder:text-text-dim focus:border-border-hover focus:outline-none"
            autoComplete="off"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery('');
                setShowSuggestions(false);
              }}
              className="absolute right-3 text-text-muted hover:text-text-heading z-10 transition-colors active:scale-95"
              aria-label="Clear search"
            >
              <X className="h-3 w-3" />
            </button>
          )}

          {/* Autocomplete Dropdown */}
          <AnimatePresence>
            {showSuggestions && suggestions.length > 0 && (
              <motion.div
                ref={suggestionsRef}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="absolute top-full left-0 right-0 mt-1 rounded-lg border border-border-default bg-bg-input shadow-[0_12px_40px_rgba(0,0,0,0.5)] overflow-hidden z-50"
              >
                <div className="py-1">
                  {suggestions.map((artist, index) => {
                    const momentumColor = artist.momentum > 0 ? '#27A6FF' : '#FF4757';
                    const ownershipColor = getOwnershipColor(artist.ownershipPct);
                    const TrendIcon = artist.momentum > 0 ? TrendingUp : TrendingDown;

                    const isOnUserRoster = rosterArtists.some(ra => ra.name.toLowerCase() === artist.name.toLowerCase());

                    return (
                      <button
                        key={artist.id}
                        onClick={() => handleSuggestionClick(artist.slug)}
                        className={`
                          w-full px-3 py-2 flex items-center gap-3 text-left transition-colors
                          ${index === selectedIndex ? 'bg-brand-accent/10' : 'hover:bg-border-subtle'}
                        `}
                      >
                        {/* Artist Image */}
                        <div className={`h-7 w-7 shrink-0 rounded-md overflow-hidden ${isOnUserRoster ? 'border-2 border-amber-500/60 ring-1 ring-amber-500/20' : 'border border-border-default'}`}>
                          <ArtistImage
                            artistName={artist.name}
                            fallbackImage={artist.image}
                            size="sm"
                            alt={artist.name}
                            className="h-full w-full object-cover"
                          />
                        </div>

                        {/* Artist Info */}
                        <div className="flex-1 min-w-0">
                          <div className="text-[11px] font-semibold text-text-heading truncate">
                            {artist.name}
                          </div>
                          <div className="text-[9px] text-text-muted">
                            {artist.genre} · {artist.region}
                          </div>
                        </div>

                        {/* Momentum */}
                        <div className="flex items-center gap-1 shrink-0">
                          <TrendIcon className="h-2.5 w-2.5" style={{ color: momentumColor }} />
                          <span
                            className="text-[10px] font-semibold tabular-nums"
                            style={{ color: momentumColor }}
                          >
                            {artist.momentum.toFixed(1)}
                          </span>
                        </div>

                        {/* Ownership */}
                        <div
                          className="text-[9px] font-semibold tabular-nums shrink-0"
                          style={{ color: ownershipColor }}
                        >
                          {artist.ownershipPct}%
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Footer hint */}
                <div className="px-3 py-1.5 border-t border-border-subtle flex items-center justify-between">
                  <span className="text-[8px] text-text-muted uppercase tracking-[0.1em]">
                    {suggestions.length} result{suggestions.length !== 1 ? 's' : ''}
                  </span>
                  <span className="text-[8px] text-text-muted">
                    ↑↓ navigate · ↵ select
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* User Menu */}
        {user ? (
          <div className="relative" ref={dropdownRef}>
            {/* Mobile: compact gear icon */}
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="flex items-center justify-center w-10 h-10 rounded-full border border-border-default bg-bg-input lg:hidden hover:border-border-hover transition-colors active:scale-95"
              aria-label="Settings"
            >
              <Settings className="w-4 h-4 text-text-metadata" />
            </button>
            {/* Desktop: full user button */}
            <button
              onClick={() => setShowDropdown(!showDropdown)}
              className="hidden items-center gap-2 rounded-full border border-border-default bg-bg-input px-3 py-1.5 lg:flex hover:border-border-hover transition-colors active:scale-95"
            >
              {profile?.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt=""
                  className="h-5 w-5 rounded-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                    (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                  }}
                />
              ) : null}
              <UserCircle2 className={`h-5 w-5 text-brand-accent ${profile?.avatar_url ? 'hidden' : ''}`} />
              <span className="text-[11px] font-[600] text-text-heading max-w-[150px] truncate">
                {displayName}
              </span>
              <ChevronDown className={`h-3.5 w-3.5 text-text-muted transition-transform ${showDropdown ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {showDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-border-default bg-bg-input py-2 shadow-xl z-50"
                >
                  {/* User Info */}
                  <div className="px-4 py-3 border-b border-border-subtle">
                    <p className="text-[11px] text-text-muted uppercase tracking-wider mb-1">Signed in as</p>
                    <p className="text-sm font-semibold text-text-primary truncate">{profile?.handle || displayName}</p>
                    {profile?.display_name && (
                      <p className="text-xs text-text-metadata truncate">{profile.display_name}</p>
                    )}
                  </div>

                  {/* Menu Items */}
                  <div className="py-1">
                    <Link
                      to="/settings"
                      onClick={() => setShowDropdown(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-text-metadata hover:text-text-primary hover:bg-border-subtle transition-colors"
                    >
                      <User className="w-4 h-4" />
                      <span className="text-sm">Edit Profile</span>
                    </Link>
                    <Link
                      to="/settings/invites"
                      onClick={() => setShowDropdown(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-text-metadata hover:text-text-primary hover:bg-border-subtle transition-colors"
                    >
                      <Ticket className="w-4 h-4" />
                      <span className="text-sm">Invite Codes</span>
                      {profile?.referral_codes_remaining && profile.referral_codes_remaining > 0 && (
                        <span className="ml-auto bg-brand-accent/10 text-brand-accent text-[10px] font-bold px-1.5 py-0.5 rounded">
                          {profile.referral_codes_remaining}
                        </span>
                      )}
                    </Link>
                    <Link
                      to="/methodology"
                      onClick={() => setShowDropdown(false)}
                      className="flex items-center gap-3 px-4 py-2.5 text-text-metadata hover:text-text-primary hover:bg-border-subtle transition-colors"
                    >
                      <HelpCircle className="w-4 h-4" />
                      <span className="text-sm">Methodology</span>
                    </Link>
                  </div>

                  <div className="border-t border-border-subtle py-1">
                    <button
                      onMouseDown={handleSignOut}
                      className="flex items-center gap-3 px-4 py-2.5 w-full text-left text-red-400 hover:text-red-300 hover:bg-border-subtle transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span className="text-sm">Sign Out</span>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <>
            {/* Desktop: full text buttons */}
            <button
              onClick={openAuthGate}
              className="hidden md:flex items-center gap-2 rounded-full bg-brand-accent px-4 py-1.5 text-[12px] font-[700] text-black hover:bg-brand-accent/90 transition-[transform,box-shadow] hover:-translate-y-[1px] hover:shadow-[0_6px_20px_rgba(0,229,255,0.3)] uppercase tracking-[0.08em] active:scale-[0.97]"
            >
              Enter Competition
            </button>
            <button
              onClick={openAuthGate}
              className="hidden md:flex items-center gap-2 rounded-full border border-brand-accent bg-transparent px-4 py-1.5 text-[12px] font-[600] text-brand-accent hover:bg-brand-accent/10 transition-colors uppercase tracking-[0.08em] active:scale-[0.97]"
            >
              Sign In
            </button>

            {/* Mobile: compact row */}
            <div className="flex md:hidden items-center gap-4">
              <button
                onClick={openAuthGate}
                className="flex items-center rounded-full bg-brand-accent px-3 py-1.5 text-[11px] font-[700] text-black uppercase whitespace-nowrap active:scale-95"
                style={{ letterSpacing: '0.08em' }}
              >
                Enter Free
              </button>
              <button
                onClick={openAuthGate}
                className="flex items-center justify-center"
                aria-label="Sign In"
              >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <circle cx="10" cy="7" r="3.5" stroke="#F2F0EB" strokeWidth="1.4" />
                  <path d="M3.5 17.5C3.5 14 6.13 11.5 10 11.5C13.87 11.5 16.5 14 16.5 17.5" stroke="#F2F0EB" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </>
        )}


      </div>
    </header>
  );
};
