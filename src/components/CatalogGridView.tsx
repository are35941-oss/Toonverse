import React from 'react';
import { RotateCcw, SearchX } from 'lucide-react';
import { ToonItem } from '../types/toon';
import { ShowCard } from './ShowCard';

interface CatalogGridViewProps {
  title: string;
  subtitle?: string;
  items: ToonItem[];
  watchlistIds: string[];
  onOpenGuide: (item: ToonItem) => void;
  onToggleWatchlist: (id: string) => void;
  onResetFilters: () => void;
}

export const CatalogGridView: React.FC<CatalogGridViewProps> = ({
  title,
  subtitle,
  items,
  watchlistIds,
  onOpenGuide,
  onToggleWatchlist,
  onResetFilters,
}) => {
  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 min-h-[50vh]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-14 px-6 rounded-2xl bg-[#131926] border border-white/10 text-center max-w-md mx-auto my-6">
          <div className="w-11 h-11 rounded-xl bg-white/5 text-slate-300 flex items-center justify-center mx-auto mb-3">
            <SearchX className="w-5 h-5" />
          </div>
          <h3 className="font-display text-lg font-bold text-white">
            No matching titles found
          </h3>
          <p className="text-sm text-slate-400 mt-1.5 mb-5">
            Try clearing your search query or switching back to All platforms.
          </p>
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF4D4D] hover:bg-[#ff3838] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {items.map((item) => (
            <ShowCard
              key={item.id}
              item={item}
              isSaved={watchlistIds.includes(item.id)}
              onOpenGuide={onOpenGuide}
              onToggleWatchlist={onToggleWatchlist}
              layout="grid"
            />
          ))}
        </div>
      )}
    </section>
  );
};
