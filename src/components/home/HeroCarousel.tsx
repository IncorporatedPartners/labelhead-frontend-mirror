import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BreakoutArtistSlide } from './BreakoutArtistSlide';
import type { HeroCategory } from './BreakoutArtistSlide';
import type { Artist } from '../../data/mockData';

export interface HeroSlide {
  artist: Artist;
  heroImage: string;
  category: HeroCategory;
}

interface HeroCarouselProps {
  breakoutArtists: HeroSlide[];
  onViewAnalysis: (artist: Artist) => void;
  onAddToRoster?: (artist: Artist) => void;
  glowClass?: string;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({
  breakoutArtists,
  onViewAnalysis,
  onAddToRoster,
  glowClass = '',
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const slides = breakoutArtists;

  const goToSlide = useCallback((index: number) => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setCurrentIndex(index);
    setTimeout(() => setIsTransitioning(false), 500);
  }, [isTransitioning]);

  const goToPrevious = useCallback(() => {
    const newIndex = currentIndex === 0 ? slides.length - 1 : currentIndex - 1;
    goToSlide(newIndex);
  }, [currentIndex, slides.length, goToSlide]);

  const goToNext = useCallback(() => {
    const newIndex = currentIndex === slides.length - 1 ? 0 : currentIndex + 1;
    goToSlide(newIndex);
  }, [currentIndex, slides.length, goToSlide]);

  // Auto-advance every 8 seconds (pause on hover)
  useEffect(() => {
    if (isPaused || slides.length <= 1) return;
    const interval = setInterval(() => { goToNext(); }, 8000);
    return () => clearInterval(interval);
  }, [isPaused, slides.length, goToNext]);

  // Keyboard left/right arrow navigation
  useEffect(() => {
    if (slides.length <= 1) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goToPrevious();
      if (e.key === 'ArrowRight') goToNext();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [slides.length, goToPrevious, goToNext]);

  // Fallback if no slides
  if (slides.length === 0) {
    return (
      <div className={`relative h-full min-h-[392px] overflow-hidden rounded-[28px] border border-border-default bg-bg-card flex items-center justify-center ${glowClass}`}>
        <div className="text-center px-8">
          <div className="text-[10px] tracking-[0.15em] uppercase text-text-dim mb-4">
            FOUNDING SEASON
          </div>
          <div className="text-[28px] font-[800] text-text-heading leading-[1.1] mb-3">
            Breakout signals incoming
          </div>
          <div className="text-[14px] text-text-metadata max-w-[300px] mx-auto leading-[1.6]">
            Artist signals will appear here once data is loaded.
          </div>
          <div className="w-8 h-0.5 bg-brand-accent mx-auto mt-5" />
        </div>
      </div>
    );
  }

  const currentSlide = slides[currentIndex];

  return (
    <div
      className="relative h-full min-h-[392px]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Slides container */}
      <div className="relative h-full overflow-hidden rounded-[28px]">
        <BreakoutArtistSlide
          artist={currentSlide.artist}
          heroImage={currentSlide.heroImage}
          category={currentSlide.category}
          onViewAnalysis={onViewAnalysis}
          onAddToRoster={onAddToRoster}
          glowClass={glowClass}
        />
      </div>

      {/* Navigation arrows - only show if more than one slide */}
      {slides.length > 1 && (
        <>
          <button
            type="button"
            onClick={goToPrevious}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(13,13,13,0.7)] backdrop-blur-sm border border-[#333333] text-white opacity-0 transition-all duration-200 hover:bg-[rgba(13,13,13,0.9)] hover:border-[#00E5FF] group-hover:opacity-100"
            style={{ opacity: 1 }}
            aria-label="Previous slide"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={goToNext}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-[rgba(13,13,13,0.7)] backdrop-blur-sm border border-[#333333] text-white opacity-0 transition-all duration-200 hover:bg-[rgba(13,13,13,0.9)] hover:border-[#00E5FF] group-hover:opacity-100"
            style={{ opacity: 1 }}
            aria-label="Next slide"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      {/* Dot indicators */}
      {slides.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => goToSlide(index)}
              className={`transition-all duration-300 rounded-full ${
                index === currentIndex
                  ? 'w-6 h-2 bg-[#00E5FF]'
                  : 'w-2 h-2 bg-[rgba(255,255,255,0.3)] hover:bg-[rgba(255,255,255,0.5)]'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}

      {/* Slide counter */}
      {slides.length > 1 && (
        <div className="absolute top-4 right-4 z-20">
          <span
            className="px-3 py-1 rounded-full text-[10px] font-[600] tabular-nums backdrop-blur-sm"
            style={{
              background: 'rgba(13,13,13,0.6)',
              color: '#888',
              border: '1px solid rgba(255,255,255,0.1)',
            }}
          >
            {currentIndex + 1} / {slides.length}
          </span>
        </div>
      )}
    </div>
  );
};
