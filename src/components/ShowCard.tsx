import React from 'react';
import { Bookmark, Check, ExternalLink, ListChecks, Star } from 'lucide-react';
import { ToonItem } from '../types/toon';
import { ShowArtwork } from './ShowArtwork';

interface ShowCardProps {
  item: ToonItem;
  isSaved: boolean;
  onOpenGuide: (item: ToonItem) => void;
  onToggleWatchlist: (id: string) => void;
  layout?: 'row' | 'grid';
}

export const ShowCard: React.FC<ShowCardProps> = ({
  item,
  isSaved,
  onOpenGuide,
  onToggleWatchlist,
  layout = 'row',
}) => {
  const primaryStream = item.officialStreams[0];
  const episodeCount = item.seasons?.reduce(
    (sum, s) => sum + s.episodes.length,
    0
  );

  return (
    <article
      className={`group relative flex flex-col bg-[#131926] rounded-xl overflow-hidden border border-white/[0.07] hover:border-white/20 transition-all duration-200 hover:-translate-y-1 ${
        layout === 'row'
          ? 'w-[254px] sm:w-[280px] lg:w-[296px] shrink-0'
          : 'w-full'
      }`}
    >
      {/* Thumbnail Container */}
      <div
        onClick={() => onOpenGuide(item)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenGuide(item);
          }
        }}
        aria-label={`Open episode guide for ${item.title}`}
        className="relative aspect-video w-full overflow-hidden bg-[#0E1420] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00E5FF]"
      >
        <ShowArtwork
          item={item}
          className="transition-transform duration-300 ease-out group-hover:scale-105"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19]/85 via-transparent to-black/25 pointer-events-none" />

        {/* Single Official Hindi Corner Badge */}
        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[11px] font-semibold tracking-wide shadow-sm bg-[#FF4D4D] text-white">
          {item.primaryDubBadge}
        </span>

        {/* Center Episode Guide Hover Icon */}
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
          <span className="px-3.5 py-2 rounded-full bg-[#0B0F19]/90 border border-white/20 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg">
            <ListChecks className="w-4 h-4 text-[#00E5FF]" />
            Episode Guide
          </span>
        </div>

        {/* Top-Right Quick Actions */}
        <div
          className="absolute top-2 right-2 flex items-center gap-1.5"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onToggleWatchlist(item.id)}
            aria-label={isSaved ? `Remove ${item.title} from watchlist` : `Save ${item.title} to watchlist`}
            title={isSaved ? 'Saved in Watchlist' : 'Add to Watchlist'}
            className={`w-8 h-8 rounded-lg flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer ${
              isSaved
                ? 'bg-[#00E5FF] text-[#0B0F19]'
                : 'bg-[#0B0F19]/75 text-white/90 hover:bg-[#0B0F19] hover:text-white'
            }`}
          >
            {isSaved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          </button>

          {primaryStream && (
            <a
              href={primaryStream.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${item.title} on ${primaryStream.platform}`}
              title={`Watch on ${primaryStream.platform}`}
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#0B0F19]/75 text-white/90 hover:bg-[#0B0F19] hover:text-[#00E5FF] backdrop-blur-md transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-3.5 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => onOpenGuide(item)}
          className="text-left font-display text-base font-bold text-slate-100 group-hover:text-white transition-colors truncate cursor-pointer focus:outline-none"
        >
          {item.title}
        </button>

        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-1.5 truncate">
            <span className="font-mono-nums text-slate-300">{item.year}</span>
            <span aria-hidden="true">·</span>
            <span>
              {item.seasons
                ? `${item.seasons.length}S · ${episodeCount} Eps`
                : 'Movie'}
            </span>
          </div>

          <span className="inline-flex items-center gap-1 font-mono-nums font-semibold text-amber-400 shrink-0">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            {item.rating.toFixed(1)}
          </span>
        </div>

        {/* Clean Unboxed Official Platforms */}
        <p className="text-[11px] text-[#00E5FF]/90 truncate font-medium">
          {item.officialStreams.map((s) => s.platform).join(' · ')}
        </p>
      </div>
    </article>
  );
};
