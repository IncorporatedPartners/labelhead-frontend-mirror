import React, { useState, useEffect } from 'react';
import { X, MapPin, Gem, Users, ArrowRight, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ArtistsOnboardingProps {
  rosterSize: number;
  maxRosterSize?: number;
  onStartSigning?: () => void;
}

const STORAGE_KEY = 'labelhead_onboarding_dismissed';

export const ArtistsOnboarding: React.FC<ArtistsOnboardingProps> = ({
  rosterSize,
  maxRosterSize = 5,
  onStartSigning,
}) => {
  const [isDismissed, setIsDismissed] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Check if onboarding should be shown
  useEffect(() => {
    const dismissed = localStorage.getItem(STORAGE_KEY);
    if (dismissed === 'true') {
      setIsDismissed(true);
    } else if (rosterSize < maxRosterSize) {
      setIsVisible(true);
    }
  }, [rosterSize, maxRosterSize]);

  const handleDismiss = () => {
    setIsVisible(false);
    localStorage.setItem(STORAGE_KEY, 'true');
    setIsDismissed(true);
  };

  const handleStartSigning = () => {
    onStartSigning?.();
    // Scroll to first discovery section
    document.getElementById('discovery-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Don't show if roster is full or dismissed
  if (isDismissed || rosterSize >= maxRosterSize) {
    return null;
  }

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
          className="relative rounded-2xl overflow-hidden mb-8"
          style={{
            background: 'linear-gradient(135deg, rgba(30,211,198,0.08) 0%, rgba(39,166,255,0.06) 50%, rgba(168,85,247,0.04) 100%)',
            border: '1px solid rgba(30,211,198,0.2)',
          }}
        >
          {/* Dismiss button */}
          <button
            onClick={handleDismiss}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-text-metadata hover:text-text-primary hover:bg-white/5 transition-colors z-10"
            aria-label="Dismiss onboarding"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="p-6 lg:p-8">
            <div className="flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-10">
              {/* Left: Title and intro */}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-3">
                  <Sparkles className="h-5 w-5 text-brand-ui" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-brand-ui">
                    Getting Started
                  </span>
                </div>
                <h2 className="text-[24px] lg:text-[28px] font-bold text-text-primary leading-tight mb-3">
                  Build Your Label
                </h2>
                <p className="text-[14px] text-text-secondary leading-relaxed max-w-md">
                  Scout the market, identify unsigned hype talent, and sign your first artists before the cycle lock.
                  {rosterSize > 0 && (
                    <span className="text-brand-ui font-medium">
                      {' '}You have {maxRosterSize - rosterSize} slots remaining.
                    </span>
                  )}
                </p>
              </div>

              {/* Right: Steps */}
              <div className="flex-shrink-0 lg:w-[400px]">
                <div className="space-y-3">
                  {/* Step 1 */}
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-ui/15 border border-brand-ui/30 shrink-0">
                      <MapPin className="h-4 w-4 text-brand-ui" />
                    </div>
                    <div>
                      <div className="text-[12px] font-semibold text-text-primary">
                        Explore regions & genres
                      </div>
                      <div className="text-[11px] text-text-metadata">
                        Use browse rails to filter by location and style
                      </div>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#00C48C]/15 border border-[#00C48C]/30 shrink-0">
                      <Gem className="h-4 w-4 text-[#00C48C]" />
                    </div>
                    <div>
                      <div className="text-[12px] font-semibold text-text-primary">
                        Identify unsigned hype artists
                      </div>
                      <div className="text-[11px] text-text-metadata">
                        Low ownership + high momentum = alpha potential
                      </div>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A855F7]/15 border border-[#A855F7]/30 shrink-0">
                      <Users className="h-4 w-4 text-[#A855F7]" />
                    </div>
                    <div>
                      <div className="text-[12px] font-semibold text-text-primary">
                        Sign your first 5 artists
                      </div>
                      <div className="text-[11px] text-text-metadata">
                        Fill your roster before cycle lock to earn points
                      </div>
                    </div>
                  </div>
                </div>

                {/* CTA */}
                <button
                  onClick={handleStartSigning}
                  className="mt-4 w-full flex items-center justify-center gap-2 rounded-xl bg-brand-ui px-6 py-3 text-[12px] font-bold uppercase tracking-[0.1em] text-black hover:shadow-[0_0_24px_rgba(30,211,198,0.4)] transition-all"
                >
                  Start Signing
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Progress indicator - always visible */}
            <div className="mt-6 pt-4 border-t border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-text-metadata">
                  Roster Progress
                </span>
                <span className="text-[11px] font-semibold text-brand-ui">
                  {rosterSize} / {maxRosterSize}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(rosterSize / maxRosterSize) * 100}%` }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                  className="h-full rounded-full bg-brand-ui"
                />
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
