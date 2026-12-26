import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ToonItem } from '../types/toon';
import { ShowCard } from './ShowCard';

interface ContentRowProps {
  title: string;
  subtitle: string;
  items: ToonItem[];
  watchlistIds: string[];
  onOpenGuide: (item: ToonItem) => void;
  onToggleWatchlist: (id: string) => void;
}

export const ContentRow: React.FC<ContentRowProps> = ({
  title,
  subtitle,
  items,
  watchlistIds,
  onOpenGuide,
  onToggleWatchlist,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (items.length === 0) return null;

  const scrollByAmount = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const width = scrollRef.current.clientWidth;
    const offset = direction === 'left' ? -width * 0.78 : width * 0.78;
    scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-5">
      <div className="flex items-end justify-between gap-4 mb-4">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-white">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">{subtitle}</p>
        </div>

        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            aria-label={`Scroll ${title} left`}
            className="w-9 h-9 rounded-lg bg-[#131926] border border-white/10 text-slate-300 hover:text-white hover:border-white/25 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            aria-label={`Scroll ${title} right`}
            className="w-9 h-9 rounded-lg bg-[#131926] border border-white/10 text-slate-300 hover:text-white hover:border-white/25 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex items-stretch gap-4 overflow-x-auto no-scrollbar pb-2"
      >
        {items.map((item) => (
          <ShowCard
            key={item.id}
            item={item}
            isSaved={watchlistIds.includes(item.id)}
            onOpenGuide={onOpenGuide}
            onToggleWatchlist={onToggleWatchlist}
            layout="row"
          />
        ))}
      </div>
    </section>
  );
};
