import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Languages,
  Loader2,
  Mic,
  Play,
  Plus,
  Sliders,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ActiveVideoSource,
  DubTone,
  SrtExportMode,
  SubtitleCue,
  VoiceSettings,
} from '../types/studio';
import {
  demoTranslateToHindi,
  downloadSrtFile,
  formatClock,
  parseScriptOrSrt,
} from '../utils/srt';

interface ScriptEditorPanelProps {
  source: ActiveVideoSource;
  cues: SubtitleCue[];
  currentTime: number;
  videoDuration: number;
  voices: SpeechSynthesisVoice[];
  voiceSettings: VoiceSettings;
  geminiConfigured: boolean | null;
  onCuesChange: (cues: SubtitleCue[]) => void;
  onVoiceSettingsChange: (next: VoiceSettings) => void;
  onSeekTo: (time: number) => void;
  onActivateHindiDub: () => void;
  onManualSpeechStart: () => void;
}

const SAMPLE_PASTE_PLACEHOLDER = `Paste English dialogue lines OR full .srt timestamps here...

Example:
1
00:00:01,000 --> 00:00:05,000
Hello everyone! Welcome to our animated adventure.

2
00:00:06,000 --> 00:00:10,000
Watch out! A giant dragon is flying over the forest.`;

export const ScriptEditorPanel: React.FC<ScriptEditorPanelProps> = ({
  source,
  cues,
  currentTime,
  videoDuration,
  voices,
  voiceSettings,
  geminiConfigured,
  onCuesChange,
  onVoiceSettingsChange,
  onSeekTo,
  onActivateHindiDub,
  onManualSpeechStart,
}) => {
  const [activeTab, setActiveTab] = useState<'cues' | 'paste'>('cues');
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [tone, setTone] = useState<DubTone>('cartoon');
  const [isTranslating, setIsTranslating] = useState(false);
  const [translationStatus, setTranslationStatus] = useState<{
    kind: 'gemini' | 'demo' | 'error' | 'info';
    message: string;
    canRunDemoFallback?: boolean;
  } | null>(null);

  const hindiVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('hi'));
  const selectedVoice =
    voices.find((v) => v.voiceURI === voiceSettings.voiceURI) ??
    hindiVoices[0] ??
    null;

  const previewAudioRef = React.useRef<HTMLAudioElement | null>(null);

  const speakPreview = (text: string, clonedAudioUrl?: string) => {
    onManualSpeechStart();
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (clonedAudioUrl) {
      const audio = new Audio(clonedAudioUrl);
      previewAudioRef.current = audio;
      audio.play().catch(() => {});
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const trimmed = text.trim();
    if (!trimmed) return;
    const utterance = new SpeechSynthesisUtterance(trimmed);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
      utterance.lang = selectedVoice.lang;
    } else {
      utterance.lang = 'hi-IN';
    }
    utterance.rate = voiceSettings.rate;
    utterance.pitch = voiceSettings.pitch;
    window.speechSynthesis.speak(utterance);
  };

  const applyDemoTranslation = () => {
    const updated = cues.map((cue) => {
      if (cue.englishText.trim()) {
        return {
          ...cue,
          hindiText: demoTranslateToHindi(cue.englishText),
        };
      }
      return cue;
    });
    onCuesChange(updated);
    setTranslationStatus({
      kind: 'demo',
      message:
        'Demo Mode Hindi translation applied locally. For full natural AI dubbing, configure GEMINI_API_KEY in Settings > Secrets.',
    });
  };

  const translateWithServerGemini = async (): Promise<boolean> => {
    const itemsToTranslate = cues
      .filter((c) => c.englishText.trim().length > 0)
      .slice(0, 80)
      .map((c) => ({
        id: c.id,
        englishText: c.englishText.trim().slice(0, 500),
      }));

    if (itemsToTranslate.length === 0) {
      setTranslationStatus({
        kind: 'info',
        message: 'Add English dialogue lines first, then click Translate to Hindi.',
      });
      return false;
    }

    setIsTranslating(true);
    setTranslationStatus(null);

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cues: itemsToTranslate, tone }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        translations?: Array<{ id: string; hindiText: string }>;
        error?: string;
        code?: string;
      };

      if (!response.ok) {
        const isMissingKey = response.status === 503 || payload.code === 'NO_API_KEY';
        setTranslationStatus({
          kind: 'error',
          message: isMissingKey
            ? payload.error ||
              'Gemini API key is not configured on the server yet (Settings > Secrets). You can use Demo Mode translation below.'
            : payload.error || `Translation request failed (HTTP ${response.status}).`,
          canRunDemoFallback: true,
        });
        return false;
      }

      const translatedMap = new Map<string, string>();
      for (const item of payload.translations ?? []) {
        if (item.id && item.hindiText) {
          translatedMap.set(item.id, item.hindiText);
        }
      }

      const merged = cues.map((cue) => ({
        ...cue,
        hindiText: translatedMap.get(cue.id) ?? cue.hindiText,
      }));
      onCuesChange(merged);

      setTranslationStatus({
        kind: 'gemini',
        message: `Translated ${translatedMap.size} line${translatedMap.size === 1 ? '' : 's'} with Gemini AI (${tone} tone).`,
      });
      return true;
    } catch {
      setTranslationStatus({
        kind: 'error',
        message:
          'Could not reach the translation server. You can apply Demo Mode translation instead.',
        canRunDemoFallback: true,
      });
      return false;
    } finally {
      setIsTranslating(false);
    }
  };

  const handleGenerateHindiDub = async () => {
    onActivateHindiDub();
    const missingHindi = cues.some(
      (c) => c.englishText.trim().length > 0 && c.hindiText.trim().length === 0
    );

    if (missingHindi) {
      await translateWithServerGemini();
    } else if (cues.length > 0) {
      setTranslationStatus({
        kind: 'info',
        message:
          'AI Hindi Dub mode is active! Press Play on the video to hear live hi-IN voiceover synced to each subtitle line.',
      });
      speakPreview(
        cues[0].hindiText || cues[0].englishText,
        cues[0].clonedAudioUrl
      );
    }
  };

  const handleImportPaste = () => {
    const parsed = parseScriptOrSrt(pasteText, videoDuration || 60);
    if (parsed.length === 0) {
      setTranslationStatus({
        kind: 'info',
        message: 'Paste at least one dialogue line or SRT cue block before importing.',
      });
      return;
    }
    onCuesChange(parsed);
    setActiveTab('cues');
    setTranslationStatus({
      kind: 'info',
      message: `Imported ${parsed.length} timed line${parsed.length === 1 ? '' : 's'}. Click "Translate to Hindi" to generate Hindi dialogue.`,
    });
  };

  const handleAddCue = () => {
    const lastEnd = cues.length > 0 ? cues[cues.length - 1].endTime : 0;
    const startTime = Number((lastEnd + 0.5).toFixed(1));
    const endTime = Number((startTime + 4).toFixed(1));
    const newCue: SubtitleCue = {
      id: `cue-${Date.now()}`,
      startTime,
      endTime,
      englishText: '',
      hindiText: '',
    };
    onCuesChange([...cues, newCue]);
  };

  const updateCue = (id: string, patch: Partial<SubtitleCue>) => {
    onCuesChange(
      cues.map((cue) => (cue.id === id ? { ...cue, ...patch } : cue))
    );
  };

  const removeCue = (id: string) => {
    onCuesChange(cues.filter((cue) => cue.id !== id));
  };

  const handleExportSrt = (mode: SrtExportMode) => {
    if (cues.length === 0) return;
    downloadSrtFile(cues, source.title, mode);
  };

  return (
    <aside
      id="script"
      className="flex scroll-mt-20 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#131926]"
    >
      {/* Primary AI Generate CTA Header */}
      <div className="border-b border-white/[0.08] p-4">
        <button
          type="button"
          onClick={handleGenerateHindiDub}
          disabled={isTranslating}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00E5FF] px-4 py-3 text-sm font-bold text-[#0B0F19] transition-colors hover:bg-[#33ECFF] disabled:opacity-60"
        >
          {isTranslating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          Generate Hindi Dub &amp; Subtitles
        </button>

        {/* Sub-navigation Tabs */}
        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('cues')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'cues'
                  ? 'bg-white/12 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Timed Cues ({cues.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('paste')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                activeTab === 'paste'
                  ? 'bg-white/12 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Paste Script / SRT
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowVoiceSettings((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              showVoiceSettings
                ? 'bg-[#FFD700]/15 text-[#FFD700]'
                : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            Voice
          </button>
        </div>
      </div>

      {/* Collapsible Voice & Ducking Settings */}
      {showVoiceSettings && (
        <div className="border-b border-white/[0.08] bg-[#0F1523] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white">
              SpeechSynthesis Voice &amp; Audio Ducking
            </span>
            <button
              type="button"
              onClick={() =>
                speakPreview('नमस्ते दोस्तों! टूनवर्स हिंदी एआई डब स्टूडियो तैयार है।')
              }
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#00E5FF] hover:text-[#33ECFF]"
            >
              <Mic className="h-3.5 w-3.5" />
              Test Voice
            </button>
          </div>

          <select
            aria-label="Hindi dubbing voice"
            value={voiceSettings.voiceURI}
            onChange={(e) =>
              onVoiceSettingsChange({ ...voiceSettings, voiceURI: e.target.value })
            }
            className="w-full rounded-lg border border-white/10 bg-[#0B0F19] px-3 py-2 text-xs text-slate-200 focus:border-[#00E5FF] focus:outline-none"
          >
            <option value="">Auto-select best Hindi (hi-IN) voice</option>
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>

          {hindiVoices.length === 0 && (
            <p className="text-xs text-[#FFD700]">
              No dedicated hi-IN voice detected in this browser. Install a Hindi speech voice in your OS settings for natural pronunciation.
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block text-xs text-slate-400">
              <span className="mb-1 flex justify-between">
                <span>Speed</span>
                <span className="font-mono-nums text-slate-200">
                  {voiceSettings.rate.toFixed(2)}x
                </span>
              </span>
              <input
                type="range"
                min={0.7}
                max={1.4}
                step={0.05}
                value={voiceSettings.rate}
                onChange={(e) =>
                  onVoiceSettingsChange({
                    ...voiceSettings,
                    rate: Number(e.target.value),
                  })
                }
                className="w-full accent-[#00E5FF]"
              />
            </label>

            <label className="block text-xs text-slate-400">
              <span className="mb-1 flex justify-between">
                <span>Pitch</span>
                <span className="font-mono-nums text-slate-200">
                  {voiceSettings.pitch.toFixed(2)}
                </span>
              </span>
              <input
                type="range"
                min={0.7}
                max={1.3}
                step={0.05}
                value={voiceSettings.pitch}
                onChange={(e) =>
                  onVoiceSettingsChange({
                    ...voiceSettings,
                    pitch: Number(e.target.value),
                  })
                }
                className="w-full accent-[#00E5FF]"
              />
            </label>

            <label className="block text-xs text-slate-400">
              <span className="mb-1 flex justify-between">
                <span>Orig. Vol</span>
                <span className="font-mono-nums text-slate-200">
                  {Math.round(voiceSettings.originalDuckVolume * 100)}%
                </span>
              </span>
              <input
                type="range"
                min={0}
                max={0.5}
                step={0.05}
                value={voiceSettings.originalDuckVolume}
                onChange={(e) =>
                  onVoiceSettingsChange({
                    ...voiceSettings,
                    originalDuckVolume: Number(e.target.value),
                  })
                }
                className="w-full accent-[#FFD700]"
              />
            </label>
          </div>
        </div>
      )}

      {/* Translate to Hindi Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.08] bg-[#101624] px-4 py-2.5">
        <select
          aria-label="Dubbing tone"
          value={tone}
          onChange={(e) => setTone(e.target.value as DubTone)}
          className="h-8 flex-1 min-w-[130px] rounded-lg border border-white/10 bg-[#0B0F19] px-2.5 text-xs text-slate-200 focus:border-[#00E5FF] focus:outline-none"
        >
          <option value="cartoon">Natural Cartoon</option>
          <option value="dramatic">Dramatic Anime</option>
          <option value="formal">Formal Hindi</option>
        </select>

        <button
          type="button"
          onClick={translateWithServerGemini}
          disabled={isTranslating || cues.length === 0}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[#FFD700]/50 bg-[#FFD700]/12 px-3 text-xs font-semibold text-[#FFD700] transition-colors hover:bg-[#FFD700]/20 disabled:opacity-50"
        >
          {isTranslating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Languages className="h-3.5 w-3.5" />
          )}
          Translate to Hindi
        </button>
      </div>

      {/* Explicit Translation / Engine Status Banner */}
      {translationStatus && (
        <div
          className={`flex flex-col gap-2 border-b border-white/[0.08] px-4 py-2.5 text-xs ${
            translationStatus.kind === 'gemini'
              ? 'bg-[#00E5FF]/10 text-[#8FF5FF]'
              : translationStatus.kind === 'error'
                ? 'bg-[#FFD700]/10 text-[#FFE26A]'
                : 'bg-white/[0.04] text-slate-300'
          }`}
        >
          <div className="flex items-start gap-2">
            {translationStatus.kind === 'gemini' ? (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
            ) : (
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FFD700]" />
            )}
            <p className="leading-relaxed">{translationStatus.message}</p>
          </div>
          {translationStatus.canRunDemoFallback && (
            <button
              type="button"
              onClick={applyDemoTranslation}
              className="self-start rounded-md border border-[#FFD700]/45 bg-[#0B0F19] px-2.5 py-1 text-xs font-semibold text-[#FFD700] hover:bg-[#FFD700]/15"
            >
              Use Demo Hindi Translation
            </button>
          )}
        </div>
      )}

      {/* Quiet Mode Note when Gemini Key Status is Known Missing */}
      {!translationStatus && geminiConfigured === false && (
        <div className="border-b border-white/[0.08] bg-white/[0.03] px-4 py-2 text-[11px] text-slate-400">
          Live Gemini API is not configured — pre-loaded sample dubs and Demo Mode translation remain ready to use.
        </div>
      )}

      {/* Main Editor Body */}
      <div className="max-h-[420px] flex-1 overflow-y-auto p-4">
        {activeTab === 'paste' ? (
          <div className="flex flex-col gap-3">
            <p className="text-xs leading-relaxed text-slate-400">
              Paste English script lines (auto-timed across the video) or full <span className="font-mono-nums text-slate-200">.srt</span> subtitle blocks.
            </p>
            <textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              rows={10}
              placeholder={SAMPLE_PASTE_PLACEHOLDER}
              className="w-full rounded-xl border border-white/10 bg-[#0B0F19] p-3 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleImportPaste}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/15"
            >
              <FileText className="h-3.5 w-3.5 text-[#00E5FF]" />
              Import into Timeline
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {cues.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 p-6 text-center">
                <p className="text-sm text-slate-300">No subtitle cues yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Add lines below or paste an English script / SRT file.
                </p>
              </div>
            ) : (
              cues.map((cue, index) => {
                const isActive =
                  currentTime >= cue.startTime && currentTime <= cue.endTime;

                return (
                  <div
                    key={cue.id}
                    className={`rounded-xl border p-3 transition-colors ${
                      isActive
                        ? 'border-[#00E5FF]/70 bg-[#00E5FF]/[0.07]'
                        : 'border-white/[0.08] bg-[#0B0F19]'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-nums text-[11px] font-semibold text-slate-500">
                          #{index + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() => onSeekTo(cue.startTime)}
                          title="Jump video to this line"
                          className="inline-flex items-center gap-1 font-mono-nums text-xs text-[#00E5FF] hover:underline"
                        >
                          <Clock className="h-3 w-3" />
                          {formatClock(cue.startTime)}
                        </button>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          aria-label={`Line ${index + 1} start seconds`}
                          value={cue.startTime}
                          onChange={(e) =>
                            updateCue(cue.id, {
                              startTime: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="font-mono-nums w-14 rounded border border-white/10 bg-[#131926] px-1.5 py-0.5 text-[11px] text-slate-200 focus:border-[#00E5FF] focus:outline-none"
                        />
                        <span className="text-[11px] text-slate-500">→</span>
                        <input
                          type="number"
                          step="0.5"
                          min="0"
                          aria-label={`Line ${index + 1} end seconds`}
                          value={cue.endTime}
                          onChange={(e) =>
                            updateCue(cue.id, {
                              endTime: Math.max(
                                cue.startTime + 0.5,
                                Number(e.target.value) || 0.5
                              ),
                            })
                          }
                          className="font-mono-nums w-14 rounded border border-white/10 bg-[#131926] px-1.5 py-0.5 text-[11px] text-slate-200 focus:border-[#00E5FF] focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-1">
                        {cue.clonedAudioUrl && (
                          <span className="mr-1 text-[10px] font-semibold text-[#00E5FF]">
                            Cloned
                          </span>
                        )}
                        <button
                          type="button"
                          title={
                            cue.clonedAudioUrl
                              ? 'Preview cloned Hindi voice'
                              : 'Preview Hindi voice'
                          }
                          aria-label={`Preview line ${index + 1}`}
                          onClick={() =>
                            speakPreview(
                              cue.hindiText || cue.englishText,
                              cue.clonedAudioUrl
                            )
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[#FFD700] hover:bg-[#FFD700]/15"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                        </button>
                        <button
                          type="button"
                          title="Delete line"
                          aria-label={`Delete line ${index + 1}`}
                          onClick={() => removeCue(cue.id)}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-white/[0.06] hover:text-slate-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <input
                        type="text"
                        value={cue.englishText}
                        onChange={(e) =>
                          updateCue(cue.id, { englishText: e.target.value })
                        }
                        placeholder="English dialogue line..."
                        className="w-full rounded-lg border border-white/[0.08] bg-[#131926] px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                      />
                      <textarea
                        rows={2}
                        value={cue.hindiText}
                        onChange={(e) =>
                          updateCue(cue.id, { hindiText: e.target.value })
                        }
                        placeholder="हिंदी डब डायलॉग (Devanagari)..."
                        className="w-full resize-none rounded-lg border border-[#FFD700]/25 bg-[#131926] px-2.5 py-1.5 text-xs leading-relaxed text-[#FFD700] placeholder:text-slate-500 focus:border-[#FFD700] focus:outline-none"
                      />
                    </div>
                  </div>
                );
              })
            )}

            <button
              type="button"
              onClick={handleAddCue}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/15 py-2.5 text-xs font-semibold text-slate-300 transition-colors hover:border-[#00E5FF]/60 hover:text-[#00E5FF]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Dialogue Line
            </button>
          </div>
        )}
      </div>

      {/* Download & Export Footer */}
      <div className="border-t border-white/[0.08] bg-[#0F1523] p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-white">
            Download &amp; Export
          </span>
          <span className="text-[11px] text-slate-400">UTF-8 .srt + Original</span>
        </div>

        <button
          type="button"
          onClick={() => handleExportSrt('hindi')}
          disabled={cues.length === 0}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#FFD700] px-3 py-2 text-xs font-bold text-[#0B0F19] transition-colors hover:bg-[#FFE033] disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          Download Hindi Subtitles (.srt)
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => handleExportSrt('bilingual')}
            disabled={cues.length === 0}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.09] disabled:opacity-50"
          >
            <Download className="h-3 w-3 text-[#00E5FF]" />
            Bilingual .srt
          </button>
          <button
            type="button"
            onClick={() => handleExportSrt('english')}
            disabled={cues.length === 0}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.09] disabled:opacity-50"
          >
            <Download className="h-3 w-3 text-slate-400" />
            English .srt
          </button>
        </div>

        {source.isLocalFile ? (
          <a
            href={source.url}
            download={source.fileName || `${source.title}.mp4`}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#00E5FF]/35 bg-[#00E5FF]/10 px-3 py-2 text-xs font-semibold text-[#00E5FF] hover:bg-[#00E5FF]/18"
          >
            <Download className="h-3.5 w-3.5" />
            Download Original Video
          </a>
        ) : (
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            download
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#00E5FF]/35 bg-[#00E5FF]/10 px-3 py-2 text-xs font-semibold text-[#00E5FF] hover:bg-[#00E5FF]/18"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Download Original Video
          </a>
        )}
      </div>
    </aside>
  );
};
