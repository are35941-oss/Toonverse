import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  ExternalLink,
  Film,
  FolderOpen,
  Headphones,
  ListChecks,
  Play,
  Star,
  Tv,
  X,
} from 'lucide-react';
import { OfficialPlatform, ToonItem } from '../types/toon';
import { ShowArtwork } from './ShowArtwork';

interface EpisodeGuideModalProps {
  item: ToonItem;
  isSaved: boolean;
  watchedEpisodeIds: string[];
  onToggleWatchlist: (id: string) => void;
  onToggleEpisodeWatched: (episodeId: string) => void;
  onClose: () => void;
}

function getPlatformAccent(platform: OfficialPlatform): string {
  switch (platform) {
    case 'YouTube Official':
      return 'border-red-500/35 hover:border-red-400/70';
    case 'Muse India':
      return 'border-[#00E5FF]/35 hover:border-[#00E5FF]/80';
    case 'JioHotstar':
      return 'border-sky-400/35 hover:border-sky-400/70';
    case 'Crunchyroll':
      return 'border-orange-400/35 hover:border-orange-400/70';
  }
}

export const EpisodeGuideModal: React.FC<EpisodeGuideModalProps> = ({
  item,
  isSaved,
  watchedEpisodeIds,
  onToggleWatchlist,
  onToggleEpisodeWatched,
  onClose,
}) => {
  const [selectedSeasonIdx, setSelectedSeasonIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<'guide' | 'local'>('guide');
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);
  const [localVideoName, setLocalVideoName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentSeason = item.seasons?.[selectedSeasonIdx];
  const primaryStream = item.officialStreams[0];

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (localVideoUrl) {
        URL.revokeObjectURL(localVideoUrl);
      }
    };
  }, [localVideoUrl]);

  const handleLocalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setLocalVideoUrl(url);
    setLocalVideoName(file.name);
    setActiveTab('local');
  };

  const totalSeasonEps = currentSeason?.episodes.length ?? 0;
  const watchedInSeason =
    currentSeason?.episodes.filter((ep) => watchedEpisodeIds.includes(ep.id)).length ?? 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B0F19]/92 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`${item.title} Official Hindi Index & Episode Guide`}
      onClick={onClose}
    >
      <div
        className="max-w-[1160px] mx-auto px-4 sm:px-6 py-5 sm:py-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="rounded-2xl bg-[#131926] border border-white/15 overflow-hidden shadow-2xl">
          {/* Top Hero Strip */}
          <div className="relative h-52 sm:h-64 w-full overflow-hidden bg-[#0B0F19]">
            <ShowArtwork item={item} priority />
            <div className="absolute inset-0 bg-gradient-to-t from-[#131926] via-[#131926]/65 to-black/30" />

            <button
              type="button"
              onClick={onClose}
              aria-label="Close guide"
              className="absolute top-4 right-4 z-20 w-10 h-10 rounded-lg bg-[#0B0F19]/85 border border-white/15 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="absolute bottom-4 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5 mb-1.5">
                  <span className="px-2.5 py-0.5 rounded bg-[#FF4D4D] text-white text-xs font-semibold">
                    {item.primaryDubBadge}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-nums text-xs font-semibold text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {item.rating.toFixed(1)}
                  </span>
                  <span className="text-xs text-slate-300 font-mono-nums">
                    {item.year} · {item.type} · {item.origin}
                  </span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                  {item.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#00E5FF] mt-0.5 font-medium">
                  {item.hindiTagline}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleWatchlist(item.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    isSaved
                      ? 'bg-[#00E5FF]/15 border-[#00E5FF] text-[#00E5FF]'
                      : 'bg-[#0B0F19]/85 border-white/15 text-white hover:border-white/35'
                  }`}
                >
                  {isSaved ? <Check className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
                  {isSaved ? 'In Watchlist' : 'Save Watchlist'}
                </button>
              </div>
            </div>
          </div>

          {/* Body Content */}
          <div className="p-5 sm:p-6 flex flex-col gap-6">
            {/* Synopsis + Audio Info */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-white/10">
              <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
                {item.synopsis}
              </p>

              <div className="flex flex-col gap-1.5 shrink-0 text-xs text-slate-300 bg-[#0B0F19] border border-white/10 rounded-xl px-4 py-3">
                <div className="flex items-center gap-2 font-semibold text-white">
                  <Headphones className="w-4 h-4 text-[#00E5FF]" />
                  <span>Available Official Audio</span>
                </div>
                <span className="text-slate-300">{item.audioTracks.join(' · ')}</span>
                <span className="text-slate-400">Genres: {item.genres.join(', ')}</span>
              </div>
            </div>

            {/* Direct Official Free & Licensed Streams */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Tv className="w-4 h-4 text-[#FF4D4D]" />
                <h3 className="font-display text-base sm:text-lg font-bold text-white">
                  Official Hindi Streaming Links
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {item.officialStreams.map((stream) => (
                  <a
                    key={stream.platform}
                    href={stream.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group p-4 rounded-xl bg-[#0B0F19] border transition-all flex flex-col justify-between gap-3 ${getPlatformAccent(
                      stream.platform
                    )}`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-white group-hover:text-[#00E5FF] transition-colors">
                          {stream.platform}
                        </span>
                        <span
                          className={`text-[11px] font-semibold ${
                            stream.accessType === 'Free Official'
                              ? 'text-emerald-400'
                              : stream.accessType === 'Free / Ad-Supported'
                              ? 'text-[#00E5FF]'
                              : 'text-amber-300'
                          }`}
                        >
                          {stream.accessType}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {stream.note}
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white group-hover:text-[#00E5FF]">
                      <span>Open {stream.platform}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </div>
                  </a>
                ))}
              </div>
            </div>

            {/* Tab Switcher: Season & Episode Guide vs Local Video File Player */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <div className="inline-flex items-center p-1 rounded-lg bg-[#0B0F19] border border-white/10 gap-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('guide')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    activeTab === 'guide'
                      ? 'bg-[#FF4D4D] text-white font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ListChecks className="w-4 h-4" />
                  {item.seasons ? 'Season & Episode Guide' : 'Feature Details'}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('local')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    activeTab === 'local'
                      ? 'bg-[#00E5FF] text-[#0B0F19] font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <FolderOpen className="w-4 h-4" />
                  Local File Player
                </button>
              </div>

              {activeTab === 'guide' && item.seasons && currentSeason && (
                <div className="flex items-center gap-3">
                  <span className="font-mono-nums text-xs text-slate-400">
                    {watchedInSeason}/{totalSeasonEps} watched
                  </span>

                  <div className="relative">
                    <select
                      aria-label="Select Season"
                      value={selectedSeasonIdx}
                      onChange={(e) => setSelectedSeasonIdx(Number(e.target.value))}
                      className="appearance-none bg-[#0B0F19] border border-white/15 text-slate-100 text-xs font-medium rounded-lg pl-3 pr-8 py-2 focus:outline-none focus:border-[#00E5FF] cursor-pointer"
                    >
                      {item.seasons.map((season, idx) => (
                        <option key={season.seasonNumber} value={idx}>
                          Season {season.seasonNumber}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              )}
            </div>

            {/* Active Tab Body */}
            {activeTab === 'guide' ? (
              item.seasons && currentSeason ? (
                <div className="flex flex-col gap-2.5">
                  <p className="text-xs font-semibold text-slate-300">
                    {currentSeason.title}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {currentSeason.episodes.map((ep) => {
                      const isWatched = watchedEpisodeIds.includes(ep.id);
                      const episodeSearchUrl = primaryStream
                        ? primaryStream.url
                        : `https://www.youtube.com/results?search_query=${encodeURIComponent(
                            `${item.title.split(':')[0]} ${ep.title} official hindi`
                          )}`;

                      return (
                        <div
                          key={ep.id}
                          className={`p-3.5 rounded-xl border transition-colors flex items-start gap-3 ${
                            isWatched
                              ? 'bg-[#0B0F19]/50 border-emerald-500/30'
                              : 'bg-[#0B0F19] border-white/10 hover:border-white/20'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onToggleEpisodeWatched(ep.id)}
                            aria-label={
                              isWatched
                                ? `Mark episode ${ep.number} unwatched`
                                : `Mark episode ${ep.number} watched`
                            }
                            title={isWatched ? 'Watched' : 'Mark as watched'}
                            className="mt-0.5 text-slate-400 hover:text-[#00E5FF] shrink-0 cursor-pointer"
                          >
                            {isWatched ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                            ) : (
                              <Circle className="w-5 h-5" />
                            )}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-display text-sm font-bold text-white truncate">
                                {String(ep.number).padStart(2, '0')}. {ep.title}
                              </span>
                              <span className="font-mono-nums text-[11px] text-slate-400 shrink-0">
                                {ep.duration}
                              </span>
                            </div>

                            <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                              {ep.synopsis}
                            </p>

                            <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px]">
                              <span className="text-emerald-400 font-medium">
                                {ep.hindiAvailable ? 'Official Hindi Guide' : 'Subtitled'}
                              </span>

                              {primaryStream && (
                                <a
                                  href={episodeSearchUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[#00E5FF] hover:underline font-medium"
                                >
                                  Find on {primaryStream.platform}
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[#0B0F19] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <Film className="w-5 h-5 text-[#FF4D4D] shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-display text-sm font-bold text-white">
                        Full-Length Feature Film ({item.durationLabel})
                      </h4>
                      <p className="text-xs text-slate-400 mt-1">
                        Released {item.year} · Audio: {item.audioTracks.join(', ')}
                      </p>
                    </div>
                  </div>
                  {primaryStream && (
                    <a
                      href={primaryStream.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF4D4D] hover:bg-[#ff3838] text-white text-xs font-semibold shrink-0"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Watch on {primaryStream.platform}
                    </a>
                  )}
                </div>
              )
            ) : (
              /* Local Device Video Player */
              <div className="flex flex-col gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleLocalFileChange}
                  className="hidden"
                />

                {localVideoUrl ? (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-3 text-xs text-slate-300">
                      <span className="truncate">
                        Playing local file: <strong className="text-white">{localVideoName}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[#00E5FF] hover:underline shrink-0 cursor-pointer"
                      >
                        Choose another file
                      </button>
                    </div>
                    <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-white/10">
                      <video
                        key={localVideoUrl}
                        src={localVideoUrl}
                        controls
                        autoPlay
                        playsInline
                        className="w-full h-full object-contain"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="p-8 rounded-xl bg-[#0B0F19] border border-dashed border-white/20 text-center flex flex-col items-center gap-3">
                    <FolderOpen className="w-8 h-8 text-[#00E5FF]" />
                    <div>
                      <p className="font-display text-sm font-bold text-white">
                        Play Your Own Offline Video File
                      </p>
                      <p className="text-xs text-slate-400 mt-1 max-w-md">
                        Select any MP4, WebM, or MKV video stored on your device to play it directly in this browser window.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 rounded-lg bg-[#00E5FF] text-[#0B0F19] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      Select Video File
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
