import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ListChecks,
  Star,
} from 'lucide-react';
import { ToonItem } from '../types/toon';
import { ShowArtwork } from './ShowArtwork';

interface HeroBannerProps {
  slides: ToonItem[];
  onOpenGuide: (item: ToonItem) => void;
  onToggleWatchlist: (id: string) => void;
  watchlistIds: string[];
}

export const HeroBanner: React.FC<HeroBannerProps> = ({
  slides,
  onOpenGuide,
  onToggleWatchlist,
  watchlistIds,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (slides.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused]);

  if (slides.length === 0) return null;

  const current = slides[activeIndex] || slides[0];
  const isSaved = watchlistIds.includes(current.id);
  const primaryStream = current.officialStreams[0];
  const hasFreeStream = current.officialStreams.some(
    (s) => s.accessType === 'Free Official'
  );

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      aria-label="Featured Official Hindi Directory Titles"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative w-full h-[460px] sm:h-[520px] lg:h-[570px] overflow-hidden bg-[#0B0F19]"
    >
      {slides.map((slide, idx) => (
        <div
          key={slide.id}
          className={`absolute inset-0 transition-opacity duration-700 ease-out ${
            idx === activeIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <ShowArtwork item={slide} priority={idx === 0} />
        </div>
      ))}

      <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F19] via-[#0B0F19]/82 to-transparent pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19] via-[#0B0F19]/25 to-[#0B0F19]/40 pointer-events-none" />

      <div className="relative z-10 max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex flex-col justify-end pb-12 sm:pb-14 lg:pb-16">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold tracking-wide whitespace-nowrap bg-[#FF4D4D] text-white">
              {current.primaryDubBadge}
            </span>

            {hasFreeStream && (
              <span className="text-xs font-semibold text-emerald-400">
                Free Official Stream Available
              </span>
            )}

            <span className="inline-flex items-center gap-1 text-sm font-semibold text-amber-400 font-mono-nums">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              {current.rating.toFixed(1)}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.08] text-balance mb-3">
            {current.title}
          </h1>

          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-300 mb-3 font-medium">
            <span className="font-mono-nums">{current.year}</span>
            <span aria-hidden="true">·</span>
            <span>{current.type}</span>
            <span aria-hidden="true">·</span>
            <span>{current.officialStreams.map((s) => s.platform).join(' / ')}</span>
          </div>

          <p className="text-sm sm:text-base text-slate-200/95 leading-relaxed line-clamp-3 max-w-xl mb-6">
            {current.synopsis}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenGuide(current)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#FF4D4D] hover:bg-[#ff3838] text-white font-semibold text-sm sm:text-base transition-all duration-150 active:scale-[0.98] shadow-lg shadow-[#FF4D4D]/25 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ListChecks className="w-4 h-4" />
              Episode Guide & Links
            </button>

            {primaryStream && (
              <a
                href={primaryStream.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#131926]/90 hover:bg-[#1E273B] text-white font-semibold text-sm sm:text-base border border-white/15 transition-all duration-150 whitespace-nowrap shrink-0"
              >
                <span>Watch on {primaryStream.platform}</span>
                <ExternalLink className="w-4 h-4 text-[#00E5FF]" />
              </a>
            )}

            <button
              type="button"
              onClick={() => onToggleWatchlist(current.id)}
              aria-label={isSaved ? 'Remove from Watchlist' : 'Add to Watchlist'}
              className={`inline-flex items-center gap-2 px-4 py-3 rounded-xl font-medium text-sm border transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                isSaved
                  ? 'bg-[#00E5FF]/15 border-[#00E5FF]/50 text-[#00E5FF]'
                  : 'bg-[#131926]/80 border-white/15 text-slate-200 hover:text-white hover:border-white/30'
              }`}
            >
              {isSaved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
              <span className="hidden sm:inline">{isSaved ? 'In Watchlist' : 'Watchlist'}</span>
            </button>
          </div>
        </div>
      </div>

      {slides.length > 1 && (
        <>
          <div className="hidden sm:flex items-center gap-2 absolute bottom-12 right-6 lg:right-10 z-20">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous featured title"
              className="w-10 h-10 rounded-full bg-[#131926]/85 hover:bg-[#1E273B] border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next featured title"
              className="w-10 h-10 rounded-full bg-[#131926]/85 hover:bg-[#1E273B] border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          <div
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2"
            role="tablist"
            aria-label="Featured slides"
          >
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={idx === activeIndex}
                aria-label={`Show slide ${idx + 1}: ${slide.title}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  idx === activeIndex
                    ? 'w-8 bg-[#FF4D4D]'
                    : 'w-2.5 bg-white/35 hover:bg-white/60'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
};
