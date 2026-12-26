import React from 'react';
import { Bookmark, ListChecks } from 'lucide-react';
import { ToonItem } from '../types/toon';
import { ShowCard } from './ShowCard';

interface WatchlistViewProps {
  items: ToonItem[];
  watchlistIds: string[];
  onOpenGuide: (item: ToonItem) => void;
  onToggleWatchlist: (id: string) => void;
  onExploreHome: () => void;
}

export const WatchlistView: React.FC<WatchlistViewProps> = ({
  items,
  watchlistIds,
  onOpenGuide,
  onToggleWatchlist,
  onExploreHome,
}) => {
  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 min-h-[60vh]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10 mb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            My Watchlist
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Saved Official Hindi cartoons, anime, and movies stored in browser localStorage.
          </p>
        </div>

        <span className="font-mono-nums text-xs sm:text-sm text-[#00E5FF] font-semibold">
          {items.length} {items.length === 1 ? 'title' : 'titles'} saved
        </span>
      </div>

      {items.length === 0 ? (
        <div className="py-16 px-6 rounded-2xl bg-[#131926] border border-white/10 text-center max-w-lg mx-auto my-8">
          <div className="w-12 h-12 rounded-xl bg-[#FF4D4D]/15 text-[#FF4D4D] flex items-center justify-center mx-auto mb-4">
            <Bookmark className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-white">
            Your watchlist is empty
          </h2>
          <p className="text-sm text-slate-400 mt-2 mb-6 leading-relaxed">
            Bookmark any show or movie to track episodes and jump straight to its official Hindi streaming platform.
          </p>
          <button
            type="button"
            onClick={onExploreHome}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF4D4D] hover:bg-[#ff3838] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <ListChecks className="w-4 h-4" />
            Browse Official Index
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
