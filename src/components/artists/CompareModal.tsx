import React, { useState, useMemo } from 'react';
import { X, Search, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ArtistImage } from '../ArtistImage';
import { DIRECTORY_ARTISTS } from '../../data/artistsDirectory';
import type { DirectoryArtist } from '../../data/artistConstants';

interface CompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Pre-selected artists to load into the compare view */
  initialArtists?: DirectoryArtist[];
}

const MAX_COMPARE = 4;
const MIN_COMPARE = 2;

interface MetricDef {
  key: string;
  label: string;
  getValue: (a: DirectoryArtist) => number;
  max: number;
  format: (v: number) => string;
}

const METRICS: MetricDef[] = [
  {
    key: 'momentum',
    label: 'Momentum',
    getValue: (a) => a.momentum,
    max: 15,
    format: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`,
  },
  {
    key: 'acceleration',
    label: 'Acceleration',
    getValue: (a) => a.acceleration,
    max: 15,
    format: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}`,
  },
  {
    key: 'culturalGravity',
    label: 'Cultural Gravity',
    getValue: (a) => a.culturalGravity,
    max: 15,
    format: (v) => v.toFixed(1),
  },
  {
    key: 'longevity',
    label: 'Longevity',
    getValue: (a) => a.longevity / 10,
    max: 10,
    format: (v) => (v * 10).toFixed(0),
  },
  {
    key: 'monthlyListeners',
    label: 'Monthly Listeners',
    getValue: (a) => a.monthlyListeners,
    max: 0, // computed dynamically
    format: (v) => {
      if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
      if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`;
      return v.toString();
    },
  },
  {
    key: 'ownership',
    label: 'Ownership',
    getValue: (a) => a.ownershipPct,
    max: 100,
    format: (v) => `${Math.round(v)}%`,
  },
];

const SLOT_COLORS = [
  '#27A6FF', // brand blue
  '#1ED3C6', // teal
  '#A855F7', // purple
  '#FFA800', // amber
];

export const CompareModal: React.FC<CompareModalProps> = ({
  isOpen,
  onClose,
  initialArtists = [],
}) => {
  const [selectedArtists, setSelectedArtists] = useState<DirectoryArtist[]>(
    initialArtists.slice(0, MAX_COMPARE),
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    const selectedIds = new Set(selectedArtists.map((a) => a.id));
    return DIRECTORY_ARTISTS.filter(
      (a) => !selectedIds.has(a.id) && a.name.toLowerCase().includes(q),
    ).slice(0, 8);
  }, [searchQuery, selectedArtists]);

  const addArtist = (artist: DirectoryArtist) => {
    if (selectedArtists.length >= MAX_COMPARE) return;
    setSelectedArtists((prev) => [...prev, artist]);
    setSearchQuery('');
    setShowSearch(false);
  };

  const removeArtist = (id: string) => {
    setSelectedArtists((prev) => prev.filter((a) => a.id !== id));
  };

  // Compute dynamic max for monthly listeners
  const dynamicMax = useMemo(() => {
    if (selectedArtists.length === 0) return 1;
    return Math.max(...selectedArtists.map((a) => a.monthlyListeners), 1);
  }, [selectedArtists]);

  const getBarWidth = (metric: MetricDef, artist: DirectoryArtist): number => {
    const value = metric.getValue(artist);
    const max = metric.key === 'monthlyListeners' ? dynamicMax : metric.max;
    // For momentum/acceleration which can be negative, normalize to 0-max range
    if (metric.key === 'momentum' || metric.key === 'acceleration') {
      return Math.max(0, (Math.abs(value) / max) * 100);
    }
    return Math.max(0, Math.min(100, (value / max) * 100));
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
            className="relative my-8 w-full max-w-[960px] mx-4 rounded-[20px] border border-border-default bg-bg-card shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border-subtle px-6 py-4">
              <div>
                <h2 className="text-[18px] font-[700] text-text-heading tracking-tight">
                  Compare Artists
                </h2>
                <p className="mt-0.5 text-[12px] text-text-metadata">
                  Select {MIN_COMPARE}–{MAX_COMPARE} artists to compare side by side
                </p>
              </div>
              <button
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border-default bg-bg-elevated text-text-metadata transition-colors hover:border-border-hover hover:text-text-primary active:scale-[0.97]"
                aria-label="Close compare modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Artist Slots */}
            <div className="px-6 pt-5 pb-2">
              <div className="flex items-start gap-4">
                {selectedArtists.map((artist, idx) => (
                  <div
                    key={artist.id}
                    className="group relative flex-1 rounded-xl border border-border-default bg-bg-elevated p-4 text-center"
                  >
                    {/* Remove button */}
                    <button
                      onClick={() => removeArtist(artist.id)}
                      className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-bg-card border border-border-default text-text-metadata opacity-0 group-hover:opacity-100 transition-opacity hover:text-text-primary active:scale-[0.97]"
                      aria-label={`Remove ${artist.name} from comparison`}
                    >
                      <X className="h-3 w-3" />
                    </button>

                    {/* Image */}
                    <div
                      className="mx-auto h-14 w-14 rounded-xl overflow-hidden border-2 mb-2"
                      style={{ borderColor: SLOT_COLORS[idx] }}
                    >
                      <ArtistImage
                        artistName={artist.name}
                        fallbackImage={artist.image}
                        size="sm"
                        alt={artist.name}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    {/* Name */}
                    <h3 className="text-[13px] font-[700] text-text-primary leading-snug">
                      {artist.name}
                    </h3>

                    {/* Genre + Region */}
                    <div className="mt-1 text-[10px] text-text-metadata">
                      {artist.genre}
                    </div>
                    <div className="text-[10px] text-text-metadata/70">
                      {artist.region}
                    </div>
                  </div>
                ))}

                {/* Add Slot */}
                {selectedArtists.length < MAX_COMPARE && (
                  <div className="flex-1">
                    <button
                      onClick={() => setShowSearch(true)}
                      className="flex w-full flex-col items-center justify-center rounded-xl border border-dashed border-border-default bg-bg-base/50 p-4 text-text-metadata transition-colors hover:border-border-hover hover:text-text-primary active:scale-[0.97]"
                      style={{ minHeight: 130 }}
                    >
                      <Plus className="h-5 w-5 mb-1" />
                      <span className="text-[11px] font-[600]">Add Artist</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Search dropdown */}
              {showSearch && selectedArtists.length < MAX_COMPARE && (
                <div className="mt-3 rounded-xl border border-border-default bg-bg-elevated p-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-metadata" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search artists by name..."
                      className="w-full rounded-lg border border-border-default bg-bg-card py-2 pl-9 pr-3 text-[13px] text-text-primary placeholder:text-text-metadata/50 outline-none focus:border-brand-ui/50 transition-colors"
                      autoFocus
                    />
                  </div>
                  {searchResults.length > 0 && (
                    <div className="mt-2 max-h-[200px] overflow-y-auto space-y-1">
                      {searchResults.map((artist) => (
                        <button
                          key={artist.id}
                          onClick={() => addArtist(artist)}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-bg-card active:scale-[0.99]"
                        >
                          <div className="h-8 w-8 shrink-0 rounded-lg overflow-hidden border border-border-default">
                            <ArtistImage
                              artistName={artist.name}
                              fallbackImage={artist.image}
                              size="sm"
                              alt={artist.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[12px] font-[600] text-text-primary">
                              {artist.name}
                            </div>
                            <div className="text-[10px] text-text-metadata">
                              {artist.genre} · {artist.region}
                            </div>
                          </div>
                          <div className="text-[12px] font-[700] tabular-nums text-text-metadata">
                            {artist.momentum.toFixed(1)}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {searchQuery.trim() && searchResults.length === 0 && (
                    <div className="mt-2 py-3 text-center text-[12px] text-text-metadata">
                      No artists found
                    </div>
                  )}
                  <div className="mt-2 flex justify-end">
                    <button
                      onClick={() => {
                        setShowSearch(false);
                        setSearchQuery('');
                      }}
                      className="text-[11px] font-[600] text-text-metadata hover:text-text-primary transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Metrics Comparison */}
            {selectedArtists.length >= MIN_COMPARE && (
              <div className="px-6 pb-6 pt-2">
                <div className="rounded-xl border border-border-subtle bg-bg-elevated p-4 space-y-5">
                  {METRICS.map((metric) => (
                    <div key={metric.key}>
                      <div className="mb-2 text-[10px] font-[600] uppercase tracking-[0.12em] text-text-metadata">
                        {metric.label}
                      </div>
                      <div className="space-y-1.5">
                        {selectedArtists.map((artist, idx) => (
                          <div key={artist.id} className="flex items-center gap-3">
                            <div className="w-[100px] shrink-0 text-right text-[11px] font-[600] text-text-secondary truncate">
                              {artist.name}
                            </div>
                            <div className="flex-1 h-5 rounded-md bg-bg-card overflow-hidden relative">
                              <motion.div
                                initial={{ width: 0 }}
                                animate={{
                                  width: `${getBarWidth(metric, artist)}%`,
                                }}
                                transition={{
                                  duration: 0.5,
                                  ease: [0.23, 1, 0.32, 1],
                                  delay: idx * 0.05,
                                }}
                                className="absolute inset-y-0 left-0 rounded-md"
                                style={{
                                  backgroundColor: SLOT_COLORS[idx],
                                  opacity: 0.8,
                                }}
                              />
                            </div>
                            <div
                              className="w-[60px] shrink-0 text-[12px] font-[700] tabular-nums"
                              style={{ color: SLOT_COLORS[idx] }}
                            >
                              {metric.format(metric.getValue(artist))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Empty state when fewer than 2 artists selected */}
            {selectedArtists.length < MIN_COMPARE && (
              <div className="px-6 pb-8 pt-4 text-center">
                <p className="text-[13px] text-text-metadata">
                  Add at least {MIN_COMPARE} artists to see a side-by-side comparison.
                </p>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
