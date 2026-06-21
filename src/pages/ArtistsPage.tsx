import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Loader2, Users } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Header } from '../components/Header';
import { BrowseRails } from '../components/artists/BrowseRails';
import { FilterBar } from '../components/artists/FilterBar';
import { DirectoryArtistCard } from '../components/artists/DirectoryArtistCard';
import { RosterSidebar, RosterFloatingButton } from '../components/artists/RosterSidebar';
import { DiscoveryEntryPoints } from '../components/artists/DiscoveryEntryPoints';
import { ArtistsOnboarding } from '../components/artists/ArtistsOnboarding';
import { OwnershipStrip } from '../components/artists/OwnershipStrip';
import { GridSectionBreak, getSectionBreakContent } from '../components/artists/GridSectionBreak';
import {
  sortArtists,
  OWNERSHIP_FILTERS,
  STATUS_TAGS,
  type DirectoryArtist,
  type SortOption,
} from '../data/artistConstants';
import { useAllArtists } from '../hooks/useAllArtists';
import { useRoster } from '../context/RosterContext';
import InfoTooltip from '../components/ui/InfoTooltip';
import { supabase } from '../lib/supabase';
import { ensureArtistInDB } from '../lib/ensureArtistInDB';
import { useWatchlist } from '../hooks/useWatchlist';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';
import { useArtistOwners } from '../hooks/useArtistOwners';
import { ArtistImage } from '../components/ArtistImage';
import { formatOwnership, ownershipColor } from '../utils/format';
import { TourGuideButton } from '../components/TourGuideButton';

const ITEMS_PER_PAGE = 48;
const SECTION_BREAK_INTERVAL = 18;
const MAX_ROSTER_SIZE = 5;

export const ArtistsPage: React.FC = () => {
  // Get roster from context for synced state
  const { rosterArtists, signArtist, removeArtistById } = useRoster();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [signingArtistName, setSigningArtistName] = useState<string | null>(null);
  const [pendingSign, setPendingSign] = useState<DirectoryArtist | null>(null);
  const { toggle: toggleWatchlist, isWatchlisted } = useWatchlist();
  const [searchParams, setSearchParams] = useSearchParams();

  // Fetch all artists from API (DB is single source of truth)
  const { artists: allArtists, loading: artistsLoading } = useAllArtists();

  // Batch-fetch all artist→owner mappings for the current week
  const { owners: ownersMap, nameToId } = useArtistOwners();

  const ARTIST_COUNT = allArtists.length;

  // Initialize state from URL params
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [sortBy, setSortBy] = useState<SortOption>((searchParams.get('sort') as SortOption) || 'momentum');
  const [displayCount, setDisplayCount] = useState(ITEMS_PER_PAGE);
  const [isLoading, setIsLoading] = useState(false);

  // Browse rail selections
  const [selectedGenre, setSelectedGenre] = useState<string | null>(searchParams.get('genre'));
  const [selectedRegion, setSelectedRegion] = useState<string | null>(searchParams.get('region'));
  const [selectedOwnership, setSelectedOwnership] = useState<string | null>(searchParams.get('ownership'));
  const [selectedStatus, setSelectedStatus] = useState<string | null>(searchParams.get('status'));

  // Filter bar filters
  const [filters, setFilters] = useState({
    genre: searchParams.get('genre'),
    region: searchParams.get('region'),
    signableOnly: searchParams.get('signable') === 'true',
    watchlistedOnly: false,
    unsignedOnly: searchParams.get('unsigned') === 'true',
    minListeners: searchParams.get('minListeners') ? Number(searchParams.get('minListeners')) : null,
    maxOwnership: searchParams.get('maxOwnership') ? Number(searchParams.get('maxOwnership')) : null,
  });

  // Sync ownership/status state FROM URL when navigating here via a link (e.g. "View All →")
  // without remounting the component (same route, different params).
  useEffect(() => {
    setSelectedOwnership(searchParams.get('ownership'));
    setSelectedStatus(searchParams.get('status'));
    const sortParam = searchParams.get('sort') as SortOption | null;
    setSortBy(sortParam || 'momentum');
  }, [searchParams]);

  // Sync browse rails with filter bar
  useEffect(() => {
    setFilters(prev => ({
      ...prev,
      genre: selectedGenre,
      region: selectedRegion,
    }));
  }, [selectedGenre, selectedRegion]);

  // Update URL params when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('q', searchQuery);
    if (sortBy !== 'momentum') params.set('sort', sortBy);
    if (selectedGenre) params.set('genre', selectedGenre);
    if (selectedRegion) params.set('region', selectedRegion);
    if (selectedOwnership) params.set('ownership', selectedOwnership);
    if (selectedStatus) params.set('status', selectedStatus);
    if (filters.signableOnly) params.set('signable', 'true');
    if (filters.unsignedOnly) params.set('unsigned', 'true');
    if (filters.minListeners) params.set('minListeners', String(filters.minListeners));
    if (filters.maxOwnership) params.set('maxOwnership', String(filters.maxOwnership));

    setSearchParams(params, { replace: true });
  }, [searchQuery, sortBy, selectedGenre, selectedRegion, selectedOwnership, selectedStatus, filters, setSearchParams]);

  // Filter and sort artists
  const filteredArtists = useMemo(() => {
    let result = [...allArtists];

    // Search filter
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(a =>
        a.name.toLowerCase().includes(q) ||
        a.genre.toLowerCase().includes(q) ||
        a.region.toLowerCase().includes(q) ||
        a.aliases?.some(alias => alias.toLowerCase().includes(q))
      );
    }

    // Genre filter (from browse rails or filter bar)
    const activeGenre = selectedGenre || filters.genre;
    if (activeGenre) {
      result = result.filter(a => a.genre === activeGenre || a.genres.includes(activeGenre));
    }

    // Region filter
    const activeRegion = selectedRegion || filters.region;
    if (activeRegion) {
      result = result.filter(a => a.region === activeRegion);
    }

    // Ownership category filter (from browse rails)
    if (selectedOwnership && OWNERSHIP_FILTERS[selectedOwnership as keyof typeof OWNERSHIP_FILTERS]) {
      result = result.filter(OWNERSHIP_FILTERS[selectedOwnership as keyof typeof OWNERSHIP_FILTERS].filter);
    }

    // Status tag filter (from browse rails)
    if (selectedStatus) {
      result = result.filter(a => a.statusTags.includes(selectedStatus));
    }

    // Draftable filter
    if (filters.signableOnly) {
      result = result.filter(a => a.signable);
    }

    // Unsigned filter (ownership < threshold)
    if (filters.unsignedOnly) {
      result = result.filter(a => a.ownershipPct < 10);
    }

    // Watchlisted filter
    if (filters.watchlistedOnly) {
      result = result.filter(a => isWatchlisted(a.name));
    }

    // Min listeners filter
    if (filters.minListeners) {
      result = result.filter(a => a.monthlyListeners >= filters.minListeners!);
    }

    // Max ownership filter
    if (filters.maxOwnership) {
      result = result.filter(a => a.ownershipPct <= filters.maxOwnership!);
    }

    // Sort
    result = sortArtists(result, sortBy);

    return result;
  }, [allArtists, searchQuery, selectedGenre, selectedRegion, selectedOwnership, selectedStatus, filters, sortBy]);

  // Paginated artists
  const displayedArtists = useMemo(() => {
    return filteredArtists.slice(0, displayCount);
  }, [filteredArtists, displayCount]);

  // Load more handler
  const loadMore = useCallback(() => {
    if (displayCount >= filteredArtists.length) return;
    setIsLoading(true);
    // Simulate loading delay for smooth UX
    setTimeout(() => {
      setDisplayCount(prev => Math.min(prev + ITEMS_PER_PAGE, filteredArtists.length));
      setIsLoading(false);
    }, 300);
  }, [displayCount, filteredArtists.length]);

  // Infinite scroll observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isLoading && displayCount < filteredArtists.length) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    const sentinel = document.getElementById('load-more-sentinel');
    if (sentinel) observer.observe(sentinel);

    return () => observer.disconnect();
  }, [loadMore, isLoading, displayCount, filteredArtists.length]);

  // Reset display count when filters change
  useEffect(() => {
    setDisplayCount(ITEMS_PER_PAGE);
  }, [searchQuery, selectedGenre, selectedRegion, selectedOwnership, selectedStatus, filters, sortBy]);

  // Filter change handler
  const handleFilterChange = (key: string, value: string | boolean | number | null) => {
    setFilters(prev => ({ ...prev, [key]: value }));

    // Sync with browse rails if applicable
    if (key === 'genre') setSelectedGenre(value);
    if (key === 'region') setSelectedRegion(value);
  };

  // Clear all filters
  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedGenre(null);
    setSelectedRegion(null);
    setSelectedOwnership(null);
    setSelectedStatus(null);
    setFilters({
      genre: null,
      region: null,
      signableOnly: false,
      watchlistedOnly: false,
      unsignedOnly: false,
      minListeners: null,
      maxOwnership: null,
    });
  };

  // Count active filters
  const activeFilterCount = [
    searchQuery,
    selectedGenre,
    selectedRegion,
    selectedOwnership,
    selectedStatus,
    filters.signableOnly,
    filters.unsignedOnly,
    filters.minListeners,
    filters.maxOwnership,
  ].filter(Boolean).length;

  // Sign handler — show confirmation modal before signing
  const handleSign = useCallback((artist: DirectoryArtist) => {
    if (!user) {
      toast('Sign in to sign artists to your roster', 'error');
      return;
    }

    if (rosterArtists.length >= MAX_ROSTER_SIZE) {
      toast('Your roster is full (5/5). Drop an artist first.', 'error');
      return;
    }

    setPendingSign(artist);
  }, [user, rosterArtists.length, toast]);

  // Confirm sign — actually execute the signing after modal confirmation
  const handleConfirmSign = useCallback(async (artist: DirectoryArtist) => {
    setPendingSign(null);
    setSigningArtistName(artist.name);
    try {
      const { artist: dbArtist, error } = await ensureArtistInDB(artist.name);

      if (!dbArtist) {
        toast(error || `Failed to sign ${artist.name}`, 'error');
        return;
      }

      const result = await signArtist(dbArtist);
      if (result.success) {
        toast(`${artist.name} signed to your roster`, 'success');
      } else {
        toast(result.error || `Failed to sign ${artist.name}`, 'error');
      }
    } catch {
      toast(`Failed to sign ${artist.name}`, 'error');
    } finally {
      setSigningArtistName(null);
    }
  }, [signArtist, toast]);

  // Watchlist handler
  const handleWatchlist = (artist: DirectoryArtist) => {
    toggleWatchlist(artist.name);
  };

  // Swap handler — remove the swapped artist then sign the new one
  const handleSwap = async (newArtist: DirectoryArtist, swapWith: { name: string; slug: string }) => {
    // Find the roster artist to remove by matching name/slug
    const toRemove = rosterArtists.find(
      a => a.name?.toLowerCase() === swapWith.name.toLowerCase()
    );
    if (!toRemove) {
      toast(`Could not find ${swapWith.name} on your roster`, 'error');
      return;
    }

    // Remove the old artist
    const removeResult = await removeArtistById(toRemove.id);
    if (!removeResult.success) {
      toast(removeResult.error || 'Failed to remove artist', 'error');
      return;
    }

    // Now sign the new artist (reuse the existing sign flow)
    handleSign(newArtist);
  };

  // Check if roster is full and get suggested swap
  const rosterSize = rosterArtists.length;
  const isRosterFull = rosterSize >= MAX_ROSTER_SIZE;

  // Transform roster artists for swap suggestion
  const rosterWithMomentum = useMemo(() => {
    return rosterArtists.map(artist => {
      // Match with all artists to get momentum
      const match = allArtists.find(
        d => d.name.toLowerCase() === artist.name.toLowerCase()
      );
      return {
        name: artist.name,
        slug: artist.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        momentum: match?.momentum ?? 0,
      };
    });
  }, [rosterArtists]);

  const suggestedSwap = useMemo(() => {
    if (!isRosterFull || rosterWithMomentum.length === 0) return null;
    // Find the lowest momentum artist in roster to suggest swapping
    return rosterWithMomentum.reduce((lowest, current) =>
      (current.momentum ?? 0) < (lowest.momentum ?? 0) ? current : lowest
    );
  }, [isRosterFull, rosterWithMomentum]);

  // Onboarding handlers
  const handleStartSigning = () => {
    document.getElementById('discovery-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Mobile roster drawer state
  const [showMobileRoster, setShowMobileRoster] = useState(false);

  // Discovery entry point handlers
  const handleRegionSelect = (region: string) => {
    setSelectedRegion(region);
    // Scroll to results
    document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleQuickFilter = (filter: string) => {
    if (filter.startsWith('ownership:')) {
      setSelectedOwnership(filter.split(':')[1]);
    } else if (filter.startsWith('status:')) {
      setSelectedStatus(filter.split(':')[1]);
    }
    document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-bg-base text-text-secondary">
      <Header />

      <main className="flex-1 px-4 md:px-6 lg:px-8 pb-24 md:pb-12">
        <div className="mx-auto max-w-[1800px]">
          {/* Page Header */}
          <div className="py-8">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-3">
                  <h1 className="text-[24px] md:text-[32px] font-[700] tracking-[-0.02em] text-text-primary">
                    Artists
                  </h1>
                  <TourGuideButton />
                </div>
                <p className="mt-2 text-[14px] text-text-metadata">
                  Scout the market. Find your edge. Build your roster.
                </p>
                <p className="mt-1 text-[12px] text-text-metadata">
                  <span className="font-[600] text-brand-data tabular-nums">{ARTIST_COUNT.toLocaleString()}</span> artists tracked <InfoTooltip content="Total artists in the active artist pool across all tiers and regions." />
                </p>
              </div>
            </div>
          </div>

          {/* Onboarding Module */}
          <ArtistsOnboarding
            rosterSize={rosterSize}
            maxRosterSize={MAX_ROSTER_SIZE}
            onStartSigning={handleStartSigning}
          />

          {/* Main Layout: Content + Sidebar */}
          <div className="flex flex-col gap-8 items-start md:flex-row">
            {/* Left Column: Main Content */}
            <div className="flex-1 min-w-0">
              {/* Discovery Entry Points - above browse rails */}
              <div id="discovery-section">
                <DiscoveryEntryPoints
                  onRegionSelect={handleRegionSelect}
                  onQuickFilter={handleQuickFilter}
                  artists={allArtists}
                />
              </div>

              {/* Ownership Discovery Strip */}
              <OwnershipStrip artists={allArtists} />

              {/* Browse Rails */}
              <div className="mt-8">
                <BrowseRails
                  selectedGenre={selectedGenre}
                  selectedRegion={selectedRegion}
                  selectedOwnership={selectedOwnership}
                  selectedStatus={selectedStatus}
                  onGenreSelect={setSelectedGenre}
                  onRegionSelect={setSelectedRegion}
                  onOwnershipSelect={setSelectedOwnership}
                  onStatusSelect={setSelectedStatus}
                />
              </div>

              {/* Filter Bar */}
              <div className="mt-6">
                <FilterBar
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  filters={filters}
                  onFilterChange={handleFilterChange}
                  onClearFilters={handleClearFilters}
                  activeFilterCount={activeFilterCount}
                />
              </div>

              {/* Results Section */}
              <div id="results-section" className="mt-6">
                {/* Results Count */}
                <div className="py-5 flex items-center justify-between">
                  <p className="text-[12px] text-text-metadata">
                    Showing <span className="font-[600] text-text-secondary">{displayedArtists.length}</span> of{' '}
                    <span className="font-[600] text-text-secondary">{filteredArtists.length}</span> artists
                  </p>
                  {activeFilterCount > 0 && (
                    <div className="flex items-center gap-2 text-[11px] text-text-metadata">
                      <span className="rounded-full bg-brand-ui/10 border border-brand-ui/20 px-2 py-0.5 text-brand-ui font-[600]">
                        {activeFilterCount} filter{activeFilterCount !== 1 ? 's' : ''} active
                      </span>
                    </div>
                  )}
                </div>

                {/* Results Grid with Section Breaks */}
                {displayedArtists.length > 0 ? (
                  <div className="grid gap-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
                    {displayedArtists.map((artist, index) => {
                      // Inject section break every SECTION_BREAK_INTERVAL artists
                      const sectionBreakIndex = Math.floor(index / SECTION_BREAK_INTERVAL);
                      const showSectionBreak = index > 0 && index % SECTION_BREAK_INTERVAL === 0;
                      const sectionContent = showSectionBreak
                        ? getSectionBreakContent(sectionBreakIndex - 1, {
                            genre: selectedGenre,
                            region: selectedRegion,
                            ownership: selectedOwnership,
                          })
                        : null;

                      return (
                        <React.Fragment key={artist.id}>
                          {showSectionBreak && sectionContent && (
                            <GridSectionBreak
                              label={sectionContent.label}
                              subtext={sectionContent.subtext}
                              icon={sectionContent.icon}
                              accentColor={sectionContent.accentColor}
                            />
                          )}
                          <DirectoryArtistCard
                            artist={artist}
                            onDraft={handleSign}
                            onWatchlist={handleWatchlist}
                            isWatchlisted={isWatchlisted(artist.name)}
                            isRosterFull={isRosterFull}
                            suggestedSwap={suggestedSwap}
                            onSwap={handleSwap}
                            owners={ownersMap.get(nameToId.get(artist.name.toLowerCase()) || '') || []}
                            isSigning={signingArtistName === artist.name}
                            isOnRoster={rosterArtists.some(ra => ra.name.toLowerCase() === artist.name.toLowerCase())}
                            isFirstCard={index === 0}
                          />
                        </React.Fragment>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-20 text-center">
                    <p className="text-[14px] text-text-metadata">
                      No artists match your filters.
                    </p>
                    <button
                      onClick={handleClearFilters}
                      className="mt-4 text-[12px] font-[600] text-brand-ui hover:underline"
                    >
                      Clear all filters
                    </button>
                  </div>
                )}

                {/* Load More Sentinel */}
                {displayCount < filteredArtists.length && (
                  <div id="load-more-sentinel" className="py-8 flex justify-center">
                    {isLoading ? (
                      <Loader2 className="h-6 w-6 animate-spin text-text-metadata" />
                    ) : (
                      <button
                        onClick={loadMore}
                        className="text-[12px] font-[600] uppercase tracking-[0.08em] text-text-metadata hover:text-text-primary transition-colors"
                      >
                        Load more
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Roster Sidebar (Desktop only) */}
            <div className="hidden lg:block">
              <RosterSidebar
                onCompareArtist={() => {}}
                artists={allArtists}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Roster Floating Button */}
      <RosterFloatingButton onClick={() => setShowMobileRoster(true)} />

      {/* Mobile Roster Drawer */}
      <AnimatePresence>
        {showMobileRoster && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm lg:hidden"
              onClick={() => setShowMobileRoster(false)}
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed right-0 top-0 bottom-0 z-50 w-[320px] bg-bg-base border-l border-[#222222] overflow-y-auto lg:hidden"
            >
              <div className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Users className="h-5 w-5 text-brand-ui" />
                    <span className="text-[14px] font-[700] text-text-primary">Your Roster</span>
                  </div>
                  <button
                    onClick={() => setShowMobileRoster(false)}
                    className="text-text-metadata hover:text-text-primary transition-colors"
                  >
                    Close
                  </button>
                </div>
                <RosterSidebar onCompareArtist={() => {}} artists={allArtists} />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Sign Confirmation Modal */}
      {pendingSign && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 1000,
            background: 'rgba(0,0,0,0.85)',
            backdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
          onClick={() => setPendingSign(null)}
        >
          <div
            style={{
              background: '#111', border: '1px solid #222', borderRadius: 16,
              padding: '40px 48px', maxWidth: 420, width: '90%', textAlign: 'center',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{ marginBottom: 20 }}>
              <ArtistImage artistName={pendingSign.name} size="md" alt={pendingSign.name}
                className="w-[72px] h-[72px] rounded-full border-2 border-[#222] mx-auto block" />
            </div>
            <div style={{ fontSize: 9, color: '#444',
              textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: 8 }}>
              {profile?.display_name || 'Your Label'}
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, color: '#F2F0EB', marginBottom: 8, lineHeight: 1.2 }}>
              Sign {pendingSign.name}?
            </div>
            <div style={{ fontSize: 14, color: '#555', lineHeight: 1.6, marginBottom: 32 }}>
              This takes one of your 5 roster slots for the cycle.
              Rosters lock{' '}
              <span style={{ color: '#F2F0EB' }}>Thursday at 9 PM EST</span>.
              Your read is on record.
            </div>
            <div style={{
              display: 'flex', justifyContent: 'center', gap: 32,
              marginBottom: 32, padding: '16px 0',
              borderTop: '1px solid #1a1a1a', borderBottom: '1px solid #1a1a1a',
            }}>
              {[
                { label: 'Momentum', value: pendingSign.momentum != null ? pendingSign.momentum.toFixed(1) : '—' },
                { label: 'Listeners', value: pendingSign.monthlyListeners
                  ? `${(pendingSign.monthlyListeners / 1000000).toFixed(1)}M` : '—' },
                {
                  label: 'Ownership',
                  value: formatOwnership(pendingSign.ownershipPct ?? 0),
                  color: ownershipColor(pendingSign.ownershipPct ?? 0),
                },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 9, color: '#444',
                    textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>{label}</div>
                  <div style={{ fontFamily: "'Cabinet Grotesk', sans-serif", fontSize: 16,
                    fontWeight: 700, color: color || '#F2F0EB' }}>{value}</div>
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                onClick={() => handleConfirmSign(pendingSign)}
                style={{
                  background: '#00E5FF', color: '#0A0A0A', border: 'none',
                  borderRadius: 8, padding: '14px 24px', fontSize: 15, fontWeight: 800,
                  cursor: 'pointer', letterSpacing: '0.02em',
                  transition: 'transform 0.1s ease, opacity 0.1s ease',
                }}
                onMouseDown={e => (e.currentTarget.style.transform = 'scale(0.98)')}
                onMouseUp={e => (e.currentTarget.style.transform = 'scale(1)')}
              >
                Sign {pendingSign.name}
              </button>
              <button
                onClick={() => setPendingSign(null)}
                style={{
                  background: 'transparent', color: '#444', border: '1px solid #222',
                  borderRadius: 8, padding: '12px 24px', fontSize: 14, cursor: 'pointer',
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
