import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ExternalLink,
  Headphones,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  Play,
  Radio,
  RotateCcw,
  RotateCw,
  Settings,
  Sparkles,
  Subtitles,
  Upload,
  Volume2,
  VolumeX,
  AudioWaveform,
} from 'lucide-react';
import {
  ActiveVideoSource,
  AudioMode,
  CloneStepId,
  CloneWorkflowState,
  DubbingEngine,
  SubtitleCue,
  VoiceCloneConfig,
  VoiceProfile,
  VoiceSettings,
} from '../types/studio';
import { formatClock } from '../utils/srt';

interface DubVideoPlayerProps {
  source: ActiveVideoSource;
  cues: SubtitleCue[];
  audioMode: AudioMode;
  dubbingEngine: DubbingEngine;
  onAudioModeChange: (mode: AudioMode) => void;
  onDubbingEngineChange: (engine: DubbingEngine) => void;
  voiceSettings: VoiceSettings;
  voices: SpeechSynthesisVoice[];
  cloneConfig: VoiceCloneConfig;
  voiceProfile: VoiceProfile | null;
  cloneWorkflow: CloneWorkflowState;
  onRunCloneWorkflow: (currentPlaybackTime: number) => void;
  onOpenApiSettings: () => void;
  seekRequest: { time: number; nonce: number } | null;
  onTimeUpdate: (time: number) => void;
  onDurationChange: (duration: number) => void;
  onTriggerUpload: () => void;
  externalSpeechNonce: number;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

const WORKFLOW_STEPS: Array<{ id: CloneStepId; label: string }> = [
  { id: 'extract', label: '1. Extracting audio & voice reference' },
  { id: 'translate', label: '2. Translating dialogue to Hindi' },
  { id: 'clone', label: '3. Cloning voice in Hindi' },
  { id: 'sync', label: '4. Syncing audio with video' },
];

export const DubVideoPlayer: React.FC<DubVideoPlayerProps> = ({
  source,
  cues,
  audioMode,
  dubbingEngine,
  onAudioModeChange,
  onDubbingEngineChange,
  voiceSettings,
  voices,
  cloneConfig,
  voiceProfile,
  cloneWorkflow,
  onRunCloneWorkflow,
  onOpenApiSettings,
  seekRequest,
  onTimeUpdate,
  onDurationChange,
  onTriggerUpload,
  externalSpeechNonce,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const clonedAudioRef = useRef<HTMLAudioElement | null>(null);
  const samplePreviewAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastSpokenCueIdRef = useRef<string | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.9);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPlayingSample, setIsPlayingSample] = useState(false);

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const hasExternalEndpoint =
    cloneConfig.provider === 'elevenlabs'
      ? Boolean(cloneConfig.elevenLabsApiKey.trim())
      : Boolean(cloneConfig.hfSpaceUrl.trim());

  const activeCue = useMemo(() => {
    return (
      cues.find(
        (cue) => currentTime >= cue.startTime && currentTime <= cue.endTime
      ) ?? null
    );
  }, [cues, currentTime]);

  const stopAllDubAudio = () => {
    if (speechSupported) {
      window.speechSynthesis.cancel();
    }
    if (clonedAudioRef.current) {
      clonedAudioRef.current.pause();
      clonedAudioRef.current.currentTime = 0;
      clonedAudioRef.current = null;
    }
    setIsSpeaking(false);
  };

  // Pick selected or best Hindi voice
  const resolvedVoice = useMemo(() => {
    if (voices.length === 0) return null;
    if (voiceSettings.voiceURI) {
      const exact = voices.find((v) => v.voiceURI === voiceSettings.voiceURI);
      if (exact) return exact;
    }
    return (
      voices.find((v) => v.lang.toLowerCase() === 'hi-in') ??
      voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ??
      null
    );
  }, [voices, voiceSettings.voiceURI]);

  // Reset player state cleanly when switching video source
  useEffect(() => {
    stopAllDubAudio();
    if (samplePreviewAudioRef.current) {
      samplePreviewAudioRef.current.pause();
      samplePreviewAudioRef.current = null;
      setIsPlayingSample(false);
    }
    lastSpokenCueIdRef.current = null;
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setVideoError(null);
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.load();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source.id, source.url]);

  // Cancel player TTS when ScriptEditor triggers a manual preview line
  useEffect(() => {
    if (externalSpeechNonce > 0) {
      if (clonedAudioRef.current) {
        clonedAudioRef.current.pause();
        clonedAudioRef.current = null;
      }
      lastSpokenCueIdRef.current = null;
    }
  }, [externalSpeechNonce]);

  // Handle seek request from ScriptEditorPanel
  useEffect(() => {
    if (!seekRequest || !videoRef.current) return;
    stopAllDubAudio();
    lastSpokenCueIdRef.current = null;
    const clamped = Math.max(0, seekRequest.time);
    videoRef.current.currentTime = clamped;
    setCurrentTime(clamped);
    onTimeUpdate(clamped);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seekRequest]);

  // Sync video volume with ducking in AI Hindi Dub mode
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isMuted) {
      video.muted = true;
      return;
    }
    video.muted = false;
    video.volume =
      audioMode === 'hindi-dub'
        ? Math.min(volume, voiceSettings.originalDuckVolume)
        : volume;
  }, [audioMode, isMuted, volume, voiceSettings.originalDuckVolume]);

  // Sync playback rate on video & active cloned audio clip
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      video.playbackRate = playbackRate;
    }
    if (clonedAudioRef.current) {
      clonedAudioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Stop speech/audio when leaving Hindi Dub mode or pausing
  useEffect(() => {
    if (audioMode !== 'hindi-dub' || !isPlaying) {
      stopAllDubAudio();
      if (audioMode !== 'hindi-dub') {
        lastSpokenCueIdRef.current = null;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioMode, isPlaying]);

  // Clean up SpeechSynthesis & audio objects on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (clonedAudioRef.current) {
        clonedAudioRef.current.pause();
      }
      if (samplePreviewAudioRef.current) {
        samplePreviewAudioRef.current.pause();
      }
    };
  }, []);

  // Synchronized AI Hindi voiceover trigger (Cloned Audio clip OR SpeechSynthesis hi-IN)
  useEffect(() => {
    if (audioMode !== 'hindi-dub' || !isPlaying) return;

    if (!activeCue) {
      if (lastSpokenCueIdRef.current !== null) {
        lastSpokenCueIdRef.current = null;
      }
      return;
    }

    if (activeCue.id === lastSpokenCueIdRef.current) return;

    // 1) Play real cloned audio clip if generated in Same-Voice Clone Mode
    if (dubbingEngine === 'voice-clone' && activeCue.clonedAudioUrl) {
      stopAllDubAudio();
      const audio = new Audio(activeCue.clonedAudioUrl);
      audio.volume = isMuted ? 0 : volume;
      audio.playbackRate = playbackRate;
      audio.onplay = () => setIsSpeaking(true);
      audio.onended = () => setIsSpeaking(false);
      audio.onerror = () => setIsSpeaking(false);
      clonedAudioRef.current = audio;
      lastSpokenCueIdRef.current = activeCue.id;
      audio.play().catch(() => setIsSpeaking(false));
      return;
    }

    // 2) Play browser SpeechSynthesis hi-IN voice (Quick Free Mode OR Demo Simulation pitch-matched fallback)
    if (!speechSupported) return;
    const spokenText = (activeCue.hindiText || activeCue.englishText).trim();
    if (!spokenText) return;

    stopAllDubAudio();
    const utterance = new SpeechSynthesisUtterance(spokenText);
    if (resolvedVoice) {
      utterance.voice = resolvedVoice;
      utterance.lang = resolvedVoice.lang;
    } else {
      utterance.lang = 'hi-IN';
    }
    utterance.rate = Math.min(2, Math.max(0.5, voiceSettings.rate * playbackRate));
    utterance.pitch =
      dubbingEngine === 'voice-clone' && voiceProfile
        ? voiceProfile.suggestedTtsPitch
        : voiceSettings.pitch;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    lastSpokenCueIdRef.current = activeCue.id;
    window.speechSynthesis.speak(utterance);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeCue,
    audioMode,
    dubbingEngine,
    isMuted,
    isPlaying,
    playbackRate,
    resolvedVoice,
    speechSupported,
    voiceProfile,
    voiceSettings.pitch,
    voiceSettings.rate,
    volume,
  ]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlayPause = async () => {
    const video = videoRef.current;
    if (!video || videoError) return;
    if (video.paused || video.ended) {
      try {
        lastSpokenCueIdRef.current = null;
        await video.play();
      } catch {
        setVideoError('Browser blocked playback or the video format could not be decoded.');
      }
    } else {
      video.pause();
      stopAllDubAudio();
    }
  };

  const handleSeek = (value: number) => {
    const video = videoRef.current;
    if (!video) return;
    stopAllDubAudio();
    lastSpokenCueIdRef.current = null;
    video.currentTime = value;
    setCurrentTime(value);
    onTimeUpdate(value);
  };

  const skipBy = (delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    const target = Math.max(0, Math.min(duration || 0, video.currentTime + delta));
    handleSeek(target);
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted iframes
    }
  };

  const toggleSamplePreview = () => {
    if (!voiceProfile?.sampleUrl) return;
    if (samplePreviewAudioRef.current && isPlayingSample) {
      samplePreviewAudioRef.current.pause();
      samplePreviewAudioRef.current.currentTime = 0;
      setIsPlayingSample(false);
      return;
    }
    const audio = new Audio(voiceProfile.sampleUrl);
    samplePreviewAudioRef.current = audio;
    audio.onended = () => setIsPlayingSample(false);
    audio.onerror = () => setIsPlayingSample(false);
    setIsPlayingSample(true);
    audio.play().catch(() => setIsPlayingSample(false));
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const showWorkflowTracker =
    dubbingEngine === 'voice-clone' ||
    cloneWorkflow.isRunning ||
    cloneWorkflow.outcomeMode !== null;

  const activeCloneCount = cues.filter((c) => Boolean(c.clonedAudioUrl)).length;

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131926]">
      {/* Top Track Title + Live Audio Mode Toggle */}
      <div className="flex flex-col gap-3 border-b border-white/[0.08] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display truncate text-lg font-bold tracking-tight text-white">
            {source.title}
          </h1>
          <p className="truncate text-xs text-slate-400">
            {source.subtitle} · {source.licenseLabel}
          </p>
        </div>

        {/* Live Audio Mode Toggle */}
        <div
          role="group"
          aria-label="Audio Mode"
          className="inline-flex shrink-0 self-start rounded-lg border border-white/10 bg-[#0B0F19] p-1 sm:self-auto"
        >
          <button
            type="button"
            onClick={() => onAudioModeChange('original')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              audioMode === 'original'
                ? 'bg-white/12 text-white'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Headphones className="h-3.5 w-3.5" />
            Original Audio
          </button>
          <button
            type="button"
            onClick={() => onAudioModeChange('hindi-dub')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              audioMode === 'hindi-dub'
                ? 'bg-[#00E5FF] text-[#0B0F19]'
                : 'text-slate-400 hover:text-[#00E5FF]'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            AI Hindi Dub
          </button>
        </div>
      </div>

      {/* Dubbing Mode Selector + API Settings Trigger */}
      <div className="flex flex-col gap-3 border-b border-white/[0.08] bg-[#0F1523] px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <span className="text-xs font-semibold text-slate-300 shrink-0">
            Dubbing Mode
          </span>
          <div
            role="group"
            aria-label="Dubbing Engine Mode"
            className="inline-flex flex-wrap gap-1 rounded-lg border border-white/10 bg-[#0B0F19] p-1"
          >
            <button
              type="button"
              onClick={() => onDubbingEngineChange('quick-free')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                dubbingEngine === 'quick-free'
                  ? 'bg-[#00E5FF] text-[#0B0F19]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Quick Free Mode
            </button>
            <button
              type="button"
              onClick={() => onDubbingEngineChange('voice-clone')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                dubbingEngine === 'voice-clone'
                  ? 'bg-[#FFD700] text-[#0B0F19]'
                  : 'text-slate-300 hover:text-[#FFD700]'
              }`}
            >
              <AudioWaveform className="h-3.5 w-3.5" />
              Same-Voice Clone Mode
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs text-slate-400">
            {dubbingEngine === 'quick-free'
              ? 'Browser hi-IN voice · Offline ready'
              : hasExternalEndpoint
                ? cloneConfig.provider === 'elevenlabs'
                  ? 'ElevenLabs cloning configured'
                  : 'Hugging Face Space configured'
                : 'No API set · Demo simulation fallback ready'}
          </span>

          <button
            type="button"
            onClick={onOpenApiSettings}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-[#00E5FF]/50 hover:text-[#00E5FF] whitespace-nowrap"
          >
            <Settings className="h-3.5 w-3.5" />
            API Settings
          </button>
        </div>
      </div>

      {/* Video Stage */}
      <div
        ref={containerRef}
        className="relative flex aspect-video w-full flex-col justify-center overflow-hidden bg-black"
      >
        <video
          ref={videoRef}
          src={source.url}
          playsInline
          preload="metadata"
          onClick={togglePlayPause}
          onPlay={() => setIsPlaying(true)}
          onPause={() => {
            setIsPlaying(false);
            stopAllDubAudio();
          }}
          onEnded={() => {
            setIsPlaying(false);
            stopAllDubAudio();
            lastSpokenCueIdRef.current = null;
          }}
          onTimeUpdate={(e) => {
            const t = e.currentTarget.currentTime;
            setCurrentTime(t);
            onTimeUpdate(t);
          }}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration;
            if (Number.isFinite(d) && d > 0) {
              setDuration(d);
              onDurationChange(d);
            }
            setVideoError(null);
          }}
          onError={() => {
            setVideoError(
              'This video format could not be played directly in your browser. You can open/download the source file or upload a local MP4/WebM video.'
            );
            setIsPlaying(false);
            stopAllDubAudio();
          }}
          className="h-full w-full cursor-pointer object-contain bg-black"
        />

        {/* Graceful Playback Error Fallback */}
        {videoError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0F19]/95 px-6 text-center">
            <AlertCircle className="h-10 w-10 text-[#FFD700]" />
            <h3 className="font-display mt-3 text-lg font-semibold text-white">
              Unable to stream this format here
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-slate-300">
              {videoError}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {!source.isLocalFile && (
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/[0.06] px-4 py-2 text-sm font-medium text-white hover:bg-white/[0.12]"
                >
                  <ExternalLink className="h-4 w-4 text-[#00E5FF]" />
                  Open / Download File
                </a>
              )}
              <button
                type="button"
                onClick={onTriggerUpload}
                className="inline-flex items-center gap-2 rounded-lg bg-[#00E5FF] px-4 py-2 text-sm font-semibold text-[#0B0F19] hover:bg-[#33ECFF]"
              >
                <Upload className="h-4 w-4" />
                Upload MP4 / WebM
              </button>
            </div>
          </div>
        )}

        {/* Center Play Affordance when paused & ready */}
        {!isPlaying && !videoError && (
          <button
            type="button"
            aria-label="Play video"
            onClick={togglePlayPause}
            className="absolute inset-0 flex items-center justify-center bg-black/25 transition-colors hover:bg-black/35 focus:outline-none"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#00E5FF] text-[#0B0F19] shadow-lg transition-transform hover:scale-105">
              <Play className="ml-0.5 h-7 w-7 fill-current" />
            </span>
          </button>
        )}

        {/* Live Synchronized Subtitle Overlay */}
        {showSubtitles && activeCue && !videoError && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-col items-center text-center sm:bottom-6">
            <div className="max-w-2xl rounded-lg bg-[#0B0F19]/85 px-4 py-2 backdrop-blur-sm">
              <p className="text-sm font-semibold leading-snug text-[#FFD700] sm:text-base">
                {audioMode === 'hindi-dub'
                  ? activeCue.hindiText || activeCue.englishText
                  : activeCue.englishText || activeCue.hindiText}
              </p>
              {activeCue.hindiText && activeCue.englishText && (
                <p className="mt-0.5 text-xs text-slate-300">
                  {audioMode === 'hindi-dub'
                    ? activeCue.englishText
                    : activeCue.hindiText}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col gap-3 border-t border-white/[0.08] bg-[#0F1523] px-4 py-3.5">
        {/* Seek Timeline with Subtitle Cue Marker Ticks */}
        <div className="relative flex items-center">
          <div className="pointer-events-none relative h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-[#00E5FF]"
              style={{ width: `${progressPercent}%` }}
            />
            {duration > 0 &&
              cues.map((cue) => {
                const leftPct = Math.min(100, Math.max(0, (cue.startTime / duration) * 100));
                return (
                  <span
                    key={cue.id}
                    className="absolute inset-y-0 w-1 bg-[#FFD700]/80"
                    style={{ left: `${leftPct}%` }}
                  />
                );
              })}
          </div>
          <input
            type="range"
            aria-label="Seek timeline"
            min={0}
            max={duration || 1}
            step={0.1}
            value={Math.min(currentTime, duration || 1)}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="absolute inset-0 h-5 w-full cursor-pointer opacity-0"
          />
        </div>

        {/* Transport & Settings Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-label={isPlaying ? 'Pause' : 'Play'}
              onClick={togglePlayPause}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#00E5FF] text-[#0B0F19] transition-colors hover:bg-[#33ECFF]"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>

            <button
              type="button"
              aria-label="Rewind 5 seconds"
              onClick={() => skipBy(-5)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/[0.06] hover:text-white"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              aria-label="Forward 5 seconds"
              onClick={() => skipBy(5)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/[0.06] hover:text-white"
            >
              <RotateCw className="h-4 w-4" />
            </button>

            <span className="font-mono-nums text-xs text-slate-300 sm:text-sm">
              <span className="text-white">{formatClock(currentTime)}</span>
              <span className="mx-1 text-slate-500">/</span>
              <span>{formatClock(duration)}</span>
            </span>

            {audioMode === 'hindi-dub' && (
              <span
                className={`hidden sm:inline text-xs font-medium ${
                  isSpeaking ? 'text-[#00E5FF]' : 'text-slate-400'
                }`}
              >
                {dubbingEngine === 'voice-clone' && activeCloneCount > 0
                  ? isSpeaking
                    ? 'Cloned Hindi voice active'
                    : `Cloned audio ready (${activeCloneCount})`
                  : isSpeaking
                    ? 'Hindi voice active'
                    : resolvedVoice
                      ? `Dub: ${resolvedVoice.lang}`
                      : 'Dub: hi-IN fallback'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Volume & Mute */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                onClick={() => setIsMuted((prev) => !prev)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/[0.06] hover:text-white"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4 text-[#FFD700]" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                aria-label="Master volume"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setVolume(next);
                  setIsMuted(next === 0);
                }}
                className="hidden h-1.5 w-20 cursor-pointer accent-[#00E5FF] sm:block"
              />
            </div>

            {/* Playback Speed */}
            <select
              aria-label="Playback speed"
              value={playbackRate}
              onChange={(e) => setPlaybackRate(Number(e.target.value))}
              className="font-mono-nums h-8 rounded-lg border border-white/10 bg-[#0B0F19] px-2 text-xs text-slate-200 focus:border-[#00E5FF] focus:outline-none"
            >
              {SPEED_OPTIONS.map((rate) => (
                <option key={rate} value={rate}>
                  {rate}x
                </option>
              ))}
            </select>

            {/* CC Subtitle Toggle */}
            <button
              type="button"
              aria-label="Toggle subtitles"
              onClick={() => setShowSubtitles((prev) => !prev)}
              className={`flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                showSubtitles
                  ? 'border-[#FFD700]/50 bg-[#FFD700]/12 text-[#FFD700]'
                  : 'border-white/10 text-slate-400 hover:text-white'
              }`}
            >
              <Subtitles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">CC</span>
            </button>

            {/* Fullscreen */}
            <button
              type="button"
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              onClick={toggleFullscreen}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/[0.06] hover:text-white"
            >
              {isFullscreen ? (
                <Minimize className="h-4 w-4" />
              ) : (
                <Maximize className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Same-Voice Cloning Workflow Bar */}
      <div className="border-t border-white/[0.08] bg-[#0B0F19]/65 px-4 py-4 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-sm font-semibold text-white">
              Same-Voice Hindi Cloning Pipeline
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Extracts a {cloneConfig.referenceSeconds}s voice reference, translates cues to Hindi, and syncs tone-matched Hindi dubbing.
            </p>
          </div>

          <button
            type="button"
            disabled={cloneWorkflow.isRunning || cues.length === 0}
            onClick={() => onRunCloneWorkflow(currentTime)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#FFD700] px-4 py-2.5 text-xs font-bold text-[#0B0F19] transition-colors hover:bg-[#FFE033] disabled:opacity-50 whitespace-nowrap"
          >
            {cloneWorkflow.isRunning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Extract Voice Sample &amp; Dub to Hindi
          </button>
        </div>

        {showWorkflowTracker && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((step) => {
              const stepState = cloneWorkflow.steps[step.id];
              const isDone = stepState.status === 'done';
              const isActive = stepState.status === 'active';
              const isFallback = stepState.status === 'fallback';

              return (
                <div
                  key={step.id}
                  className={`rounded-xl border p-3 transition-colors ${
                    isActive
                      ? 'border-[#00E5FF] bg-[#00E5FF]/10'
                      : isDone
                        ? 'border-[#00E5FF]/35 bg-[#131926]'
                        : isFallback
                          ? 'border-[#FFD700]/45 bg-[#FFD700]/8'
                          : 'border-white/[0.08] bg-[#131926]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-xs font-semibold ${
                        isActive
                          ? 'text-[#00E5FF]'
                          : isDone
                            ? 'text-white'
                            : isFallback
                              ? 'text-[#FFD700]'
                              : 'text-slate-400'
                      }`}
                    >
                      {step.label}
                    </span>
                    {isActive && (
                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#00E5FF]" />
                    )}
                    {isDone && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
                    )}
                    {isFallback && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#FFD700]" />
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
                    {stepState.detail}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {/* Extracted Voice Reference Preview & Workflow Outcome */}
        {(voiceProfile || cloneWorkflow.outcomeMessage) && (
          <div className="flex flex-col gap-3 border-t border-white/[0.06] pt-3 sm:flex-row sm:items-center sm:justify-between">
            {cloneWorkflow.outcomeMessage && (
              <p
                className={`text-xs leading-relaxed ${
                  cloneWorkflow.outcomeMode === 'cloned'
                    ? 'text-[#8FF5FF]'
                    : 'text-[#FFE270]'
                }`}
              >
                {cloneWorkflow.outcomeMessage}
              </p>
            )}

            {voiceProfile && (
              <div className="flex shrink-0 items-center gap-3">
                <span className="font-mono-nums text-xs text-slate-300">
                  {voiceProfile.toneSummary}
                </span>
                {voiceProfile.sampleUrl && (
                  <button
                    type="button"
                    onClick={toggleSamplePreview}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-[#131926] px-2.5 py-1.5 text-xs font-semibold text-[#00E5FF] hover:border-[#00E5FF]/50"
                  >
                    {isPlayingSample ? (
                      <Pause className="h-3 w-3 fill-current" />
                    ) : (
                      <Play className="h-3 w-3 fill-current" />
                    )}
                    {isPlayingSample ? 'Stop Sample' : 'Play Voice Sample'}
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
