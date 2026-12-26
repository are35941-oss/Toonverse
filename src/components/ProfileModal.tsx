import React, { useEffect } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Tv,
  User,
  X,
} from 'lucide-react';

interface ProfileModalProps {
  watchlistCount: number;
  watchedEpisodesCount: number;
  onResetWatchedEpisodes: () => void;
  onOpenWatchlist: () => void;
  onClose: () => void;
}

const OFFICIAL_CHANNELS = [
  {
    name: 'Muse India (Free Hindi Anime)',
    url: 'https://www.youtube.com/@MuseIndia',
  },
  {
    name: 'YouTube Official Kids & Toons',
    url: 'https://www.youtube.com/results?search_query=official+hindi+cartoons+full+episodes',
  },
  {
    name: 'JioHotstar Kids & Anime',
    url: 'https://www.hotstar.com/in',
  },
  {
    name: 'Crunchyroll Hindi Catalog',
    url: 'https://www.crunchyroll.com',
  },
];

export const ProfileModal: React.FC<ProfileModalProps> = ({
  watchlistCount,
  watchedEpisodesCount,
  onResetWatchedEpisodes,
  onOpenWatchlist,
  onClose,
}) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Viewer Directory Profile"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#131926] border border-white/15 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FF4D4D]/20 border border-[#FF4D4D]/40 flex items-center justify-center text-[#FF4D4D]">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-white">
                Official Hindi Index Profile
              </h3>
              <p className="text-xs text-slate-400">
                Local watchlist & episode tracker
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="w-9 h-9 rounded-lg bg-[#0B0F19] border border-white/10 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {/* Watchlist Quick Link */}
          <button
            type="button"
            onClick={() => {
              onOpenWatchlist();
              onClose();
            }}
            className="w-full px-4 py-3 rounded-xl bg-[#0B0F19] border border-white/10 hover:border-white/25 flex items-center justify-between text-sm font-medium text-white transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-[#FF4D4D]" />
              My Watchlist
            </span>
            <span className="font-mono-nums text-xs text-[#00E5FF]">
              {watchlistCount} saved
            </span>
          </button>

          {/* Episode Progress */}
          <div className="px-4 py-3 rounded-xl bg-[#0B0F19] border border-white/10 flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-white font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Episodes Tracked
            </span>
            <div className="flex items-center gap-3">
              <span className="font-mono-nums text-xs text-emerald-400">
                {watchedEpisodesCount} watched
              </span>
              {watchedEpisodesCount > 0 && (
                <button
                  type="button"
                  onClick={onResetWatchedEpisodes}
                  title="Reset watched episodes"
                  className="text-xs text-slate-400 hover:text-[#FF4D4D] inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Direct Official Hubs */}
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200 mb-2">
              <Tv className="w-4 h-4 text-[#00E5FF]" />
              <span>Official Free & Licensed Hubs</span>
            </div>

            <div className="flex flex-col gap-2">
              {OFFICIAL_CHANNELS.map((ch) => (
                <a
                  key={ch.name}
                  href={ch.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2.5 rounded-xl bg-[#0B0F19] border border-white/10 hover:border-[#00E5FF]/50 flex items-center justify-between text-xs sm:text-sm text-slate-200 hover:text-white transition-colors"
                >
                  <span>{ch.name}</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#00E5FF]" />
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
