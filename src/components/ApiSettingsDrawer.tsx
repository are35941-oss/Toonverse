import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Loader2,
  RotateCcw,
  Save,
  X,
} from 'lucide-react';
import { CloneProvider, VoiceCloneConfig } from '../types/studio';

interface ApiSettingsDrawerProps {
  isOpen: boolean;
  config: VoiceCloneConfig;
  onClose: () => void;
  onSave: (nextConfig: VoiceCloneConfig) => void;
  onReset: () => void;
}

const REFERENCE_LENGTH_OPTIONS = [4, 6, 8, 10];

export const ApiSettingsDrawer: React.FC<ApiSettingsDrawerProps> = ({
  isOpen,
  config,
  onClose,
  onSave,
  onReset,
}) => {
  const [draft, setDraft] = useState<VoiceCloneConfig>(config);
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(config);
      setTestResult(null);
      setShowKey(false);
    }
  }, [isOpen, config]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleProviderChange = (provider: CloneProvider) => {
    setDraft((prev) => ({ ...prev, provider }));
    setTestResult(null);
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const resp = await fetch('/api/voice-clone/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: draft.provider,
          hfSpaceUrl: draft.hfSpaceUrl.trim(),
          elevenLabsApiKey: draft.elevenLabsApiKey.trim(),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        detail?: string;
        error?: string;
      };
      if (resp.ok && data.ok) {
        setTestResult({
          ok: true,
          message: data.detail || 'Endpoint verified and reachable.',
        });
      } else {
        setTestResult({
          ok: false,
          message: data.error || 'Endpoint test failed.',
        });
      }
    } catch {
      setTestResult({
        ok: false,
        message: 'Could not reach the local studio server.',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...draft,
      hfSpaceUrl: draft.hfSpaceUrl.trim(),
      elevenLabsApiKey: draft.elevenLabsApiKey.trim(),
      elevenLabsVoiceId: draft.elevenLabsVoiceId.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-settings-title"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#0F1523] text-slate-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div>
            <h2
              id="api-settings-title"
              className="font-display text-lg font-bold text-white"
            >
              Voice Cloning API Settings
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Connect XTTS-v2 / OpenVoice or ElevenLabs for Same-Voice Hindi dubbing.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close API settings"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex flex-1 flex-col overflow-y-auto">
          <div className="flex-1 space-y-5 p-5">
            {/* Provider Tabs */}
            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-300">
                Voice Cloning Provider
              </span>
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#0B0F19] p-1">
                <button
                  type="button"
                  onClick={() => handleProviderChange('huggingface')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    draft.provider === 'huggingface'
                      ? 'bg-[#00E5FF] text-[#0B0F19]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" />
                  Hugging Face
                </button>
                <button
                  type="button"
                  onClick={() => handleProviderChange('elevenlabs')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    draft.provider === 'elevenlabs'
                      ? 'bg-[#FFD700] text-[#0B0F19]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  ElevenLabs
                </button>
              </div>
            </div>

            {draft.provider === 'huggingface' ? (
              <div className="space-y-3">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-200">
                    Hugging Face Space API URL (XTTS-v2 / OpenVoice)
                  </span>
                  <input
                    type="url"
                    value={draft.hfSpaceUrl}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, hfSpaceUrl: e.target.value }))
                    }
                    placeholder="https://your-xtts-space.hf.space"
                    className="w-full rounded-xl border border-white/12 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#00E5FF] focus:outline-none"
                  />
                </label>

                <div className="rounded-xl border border-white/[0.08] bg-[#131926] p-3 text-xs leading-relaxed text-slate-400 space-y-1.5">
                  <p className="font-medium text-slate-200">
                    Free Gradio Space Format
                  </p>
                  <p>
                    Paste any public HTTPS Space URL hosted on{' '}
                    <span className="font-mono-nums text-[#00E5FF]">*.hf.space</span>,{' '}
                    <span className="font-mono-nums text-[#00E5FF]">*.huggingface.co</span>, or{' '}
                    <span className="font-mono-nums text-[#00E5FF]">*.gradio.live</span>.
                  </p>
                  <p>
                    Your endpoint URL is saved locally in <span className="text-slate-200">localStorage</span> and proxied safely through the server.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-200">
                    ElevenLabs API Key
                  </span>
                  <div className="relative">
                    <input
                      type={showKey ? 'text' : 'password'}
                      autoComplete="off"
                      value={draft.elevenLabsApiKey}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          elevenLabsApiKey: e.target.value,
                        }))
                      }
                      placeholder="Paste your ElevenLabs xi-api-key"
                      className="w-full rounded-xl border border-white/12 bg-[#0B0F19] py-2.5 pl-3.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:border-[#FFD700] focus:outline-none"
                    />
                    <button
                      type="button"
                      aria-label={showKey ? 'Hide API key' : 'Show API key'}
                      onClick={() => setShowKey((prev) => !prev)}
                      className="absolute inset-y-0 right-2 flex items-center px-1.5 text-slate-400 hover:text-white"
                    >
                      {showKey ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </label>

                <label className="block">
                  <span className="mb-1.5 block text-xs font-semibold text-slate-200">
                    Target Voice ID (Optional)
                  </span>
                  <input
                    type="text"
                    value={draft.elevenLabsVoiceId}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        elevenLabsVoiceId: e.target.value,
                      }))
                    }
                    placeholder="Leave blank to clone from video audio sample"
                    className="w-full rounded-xl border border-white/12 bg-[#0B0F19] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-[#FFD700] focus:outline-none"
                  />
                </label>

                <div className="rounded-xl border border-white/[0.08] bg-[#131926] p-3 text-xs leading-relaxed text-slate-400">
                  Uses ElevenLabs <span className="text-slate-200">eleven_multilingual_v2</span> for Hindi output. Your API key stays masked in session memory and is sent only to <span className="font-mono-nums text-[#FFD700]">api.elevenlabs.io</span> when you trigger dubbing.
                </div>
              </div>
            )}

            {/* Reference Sample Length */}
            <div>
              <span className="mb-2 block text-xs font-semibold text-slate-200">
                Extracted Reference Audio Window
              </span>
              <div className="grid grid-cols-4 gap-2">
                {REFERENCE_LENGTH_OPTIONS.map((sec) => {
                  const active = draft.referenceSeconds === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, referenceSeconds: sec }))
                      }
                      className={`font-mono-nums rounded-lg border py-2 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#00E5FF] bg-[#00E5FF]/15 text-[#00E5FF]'
                          : 'border-white/10 bg-[#0B0F19] text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {sec}s
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Test Endpoint Action & Feedback */}
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={isTesting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/[0.1] disabled:opacity-50"
              >
                {isTesting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00E5FF]" />
                ) : (
                  <Globe className="h-3.5 w-3.5 text-[#00E5FF]" />
                )}
                Test Connection
              </button>

              {testResult && (
                <div
                  className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs ${
                    testResult.ok
                      ? 'border-[#00E5FF]/35 bg-[#00E5FF]/10 text-[#9FF7FF]'
                      : 'border-[#FFD700]/35 bg-[#FFD700]/10 text-[#FFE270]'
                  }`}
                >
                  {testResult.ok ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00E5FF]" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FFD700]" />
                  )}
                  <span>{testResult.message}</span>
                </div>
              )}
            </div>

            <p className="text-xs leading-relaxed text-slate-400">
              No external endpoint configured? Leave these fields blank — Same-Voice Clone Mode automatically falls back to a pitch-matched demo simulation + Quick Free Mode so playback never breaks.
            </p>
          </div>

          {/* Drawer Footer */}
          <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] bg-[#0B0F19] px-5 py-4">
            <button
              type="button"
              onClick={() => {
                onReset();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 px-3.5 py-2.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.06] hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </button>

            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#00E5FF] px-4 py-2.5 text-xs font-bold text-[#0B0F19] transition-colors hover:bg-[#33ECFF]"
            >
              <Save className="h-3.5 w-3.5" />
              Save API Configuration
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
