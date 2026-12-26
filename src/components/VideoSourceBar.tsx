import React, { useState } from 'react';
import { Check, Film, FolderOpen, Upload } from 'lucide-react';
import { ActiveVideoSource, SampleVideo } from '../types/studio';
import { formatFileSize } from '../utils/srt';

interface VideoSourceBarProps {
  samples: SampleVideo[];
  activeSource: ActiveVideoSource;
  onSelectSample: (sample: SampleVideo) => void;
  onFileSelected: (file: File) => void;
  onTriggerUpload: () => void;
}

export const VideoSourceBar: React.FC<VideoSourceBarProps> = ({
  samples,
  activeSource,
  onSelectSample,
  onFileSelected,
  onTriggerUpload,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('video/') || /\.(mp4|webm|mov|mkv|ogg)$/i.test(file.name))) {
      onFileSelected(file);
    }
  };

  return (
    <section id="library" className="scroll-mt-20">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-white">
            Video Source
          </h2>
          <p className="text-sm text-slate-400">
            Load a local MP4 or WebM file, or start immediately with free Creative Commons open movies.
          </p>
        </div>
        <span className="font-mono-nums text-xs text-slate-400">
          Active: <span className="text-[#FFD700]">{activeSource.title}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Local File Upload Drop Zone */}
        <div
          role="button"
          tabIndex={0}
          onClick={onTriggerUpload}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onTriggerUpload();
            }
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`group flex min-h-[192px] cursor-pointer flex-col justify-between rounded-xl border border-dashed p-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] ${
            isDragging
              ? 'border-[#00E5FF] bg-[#00E5FF]/12'
              : activeSource.isLocalFile
                ? 'border-[#FFD700]/60 bg-[#131926]'
                : 'border-white/20 bg-[#131926]/80 hover:border-[#00E5FF]/60 hover:bg-[#161E2E]'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                activeSource.isLocalFile
                  ? 'bg-[#FFD700]/15 text-[#FFD700]'
                  : 'bg-[#00E5FF]/12 text-[#00E5FF]'
              }`}
            >
              {activeSource.isLocalFile ? (
                <FolderOpen className="h-5 w-5" />
              ) : (
                <Upload className="h-5 w-5" />
              )}
            </span>
            {activeSource.isLocalFile && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FFD700]">
                <Check className="h-3.5 w-3.5" />
                Loaded
              </span>
            )}
          </div>

          <div className="mt-4">
            <h3 className="font-display text-base font-semibold text-white group-hover:text-[#00E5FF] transition-colors">
              {activeSource.isLocalFile ? activeSource.title : 'Upload Local Video'}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              {activeSource.isLocalFile && activeSource.fileSizeBytes
                ? `${formatFileSize(activeSource.fileSizeBytes)} · Private in browser · Click to replace`
                : 'Drop .mp4 / .webm / .mov from phone or PC. Stays local in your browser.'}
            </p>
          </div>

          <p className="mt-3 text-xs font-medium text-[#00E5FF]">
            {activeSource.isLocalFile ? 'Choose another file' : 'Browse video file'}
          </p>
        </div>

        {/* Built-in Creative Commons Sample Library */}
        {samples.map((sample) => {
          const isSelected = !activeSource.isLocalFile && activeSource.id === sample.id;
          const imgFailed = Boolean(failedImages[sample.id]);

          return (
            <button
              key={sample.id}
              type="button"
              onClick={() => onSelectSample(sample)}
              className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] ${
                isSelected
                  ? 'border-[#00E5FF] bg-[#161E2E]'
                  : 'border-white/[0.08] bg-[#131926] hover:border-white/25 hover:bg-[#161E2E]'
              }`}
            >
              <div className="relative aspect-video w-full overflow-hidden bg-[#0B0F19]">
                {!imgFailed ? (
                  <img
                    src={sample.thumbnailUrl}
                    alt={`${sample.title} sample animation`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [sample.id]: true }))
                    }
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#131926] to-[#0B0F19] text-[#00E5FF]/60">
                    <Film className="h-8 w-8" />
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19]/85 via-transparent to-transparent" />

                <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between gap-2 text-xs font-medium">
                  <span className="font-mono-nums text-slate-200">
                    {sample.durationLabel}
                  </span>
                  {isSelected && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#00E5FF]">
                      <Check className="h-3.5 w-3.5" />
                      Active
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-3.5">
                <div>
                  <h3 className="font-display text-base font-semibold text-white group-hover:text-[#00E5FF] transition-colors">
                    {sample.title}
                  </h3>
                  <p className="mt-1 font-mono-nums text-xs text-slate-400">
                    {sample.studio} · {sample.year} · {sample.formatLabel}
                  </p>
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-slate-400">
                  {sample.cues.length} pre-timed Hindi &amp; English dub lines
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
