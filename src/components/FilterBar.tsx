import React from 'react';
import { FilterPill, PlatformFilter } from '../types/toon';

interface FilterBarProps {
  activeFilter: FilterPill;
  onSelectFilter: (pill: FilterPill) => void;
  activePlatform: PlatformFilter;
  onSelectPlatform: (platform: PlatformFilter) => void;
  resultCount?: number;
  isFilteredView?: boolean;
}

const FILTER_PILLS: FilterPill[] = [
  'All',
  'Indian',
  'Anime',
  'Movies',
  'Official Hindi',
];

const PLATFORM_FILTERS: PlatformFilter[] = [
  'All Platforms',
  'YouTube Official',
  'Muse India',
  'JioHotstar',
  'Crunchyroll',
];

export const FilterBar: React.FC<FilterBarProps> = ({
  activeFilter,
  onSelectFilter,
  activePlatform,
  onSelectPlatform,
  resultCount,
  isFilteredView,
}) => {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 pb-2 flex flex-col gap-3">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Category Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter directory by category"
          className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
        >
          {FILTER_PILLS.map((pill) => {
            const isActive = activeFilter === pill;
            return (
              <button
                key={pill}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectFilter(pill)}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] ${
                  isActive
                    ? 'bg-[#FF4D4D] text-white border-[#FF4D4D] font-semibold shadow-sm'
                    : 'bg-[#131926] text-slate-300 border-white/10 hover:text-white hover:border-white/25'
                }`}
              >
                {pill}
              </button>
            );
          })}
        </div>

        {/* Official Streaming Platform Filter */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="text-xs text-slate-400 font-medium whitespace-nowrap shrink-0">
            Platform:
          </span>
          <div
            role="tablist"
            aria-label="Filter by official streaming platform"
            className="flex items-center gap-1.5 p-1 rounded-lg bg-[#131926] border border-white/10"
          >
            {PLATFORM_FILTERS.map((platform) => {
              const isActive = activePlatform === platform;
              return (
                <button
                  key={platform}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectPlatform(platform)}
                  className={`px-3 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#00E5FF] text-[#0B0F19] font-semibold'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {platform}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {isFilteredView && typeof resultCount === 'number' && (
        <p className="text-xs sm:text-sm text-slate-400 font-mono-nums">
          {resultCount} {resultCount === 1 ? 'title' : 'titles'} in Official Hindi Index
        </p>
      )}
    </div>
  );
};
