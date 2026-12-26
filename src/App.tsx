import React, { useEffect, useRef, useState } from 'react';
import { StudioNavbar } from './components/StudioNavbar';
import { VideoSourceBar } from './components/VideoSourceBar';
import { DubVideoPlayer } from './components/DubVideoPlayer';
import { ScriptEditorPanel } from './components/ScriptEditorPanel';
import { ApiSettingsDrawer } from './components/ApiSettingsDrawer';
import { SAMPLE_VIDEOS } from './data/samples';
import {
  ActiveVideoSource,
  AudioMode,
  CloneStepId,
  CloneWorkflowState,
  DubbingEngine,
  SampleVideo,
  SubtitleCue,
  VoiceCloneConfig,
  VoiceProfile,
  VoiceSettings,
} from './types/studio';
import { extractVoiceReference } from './utils/audioExtractor';
import { demoTranslateToHindi } from './utils/srt';

const VOICE_STORAGE_KEY = 'toonverse_studio_voice_v1';
const CUES_STORAGE_PREFIX = 'toonverse_studio_cues_v1_';
const CLONE_ENDPOINT_STORAGE_KEY = 'toonverse_studio_clone_endpoint_v1';
const CLONE_KEY_SESSION_KEY = 'toonverse_studio_el_key_session';

const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  voiceURI: '',
  rate: 1.0,
  pitch: 1.0,
  originalDuckVolume: 0.1,
};

const DEFAULT_CLONE_CONFIG: VoiceCloneConfig = {
  provider: 'huggingface',
  hfSpaceUrl: '',
  elevenLabsApiKey: '',
  elevenLabsVoiceId: '',
  referenceSeconds: 6,
};

function createIdleWorkflow(): CloneWorkflowState {
  return {
    isRunning: false,
    activeStep: null,
    steps: {
      extract: { status: 'pending', detail: 'Capture speaker pitch & reference audio' },
      translate: { status: 'pending', detail: 'Ensure all lines have Hindi dialogue' },
      clone: { status: 'pending', detail: 'Synthesize voice via API or demo fallback' },
      sync: { status: 'pending', detail: 'Align cloned Hindi track with video' },
    },
    outcomeMessage: null,
    outcomeMode: null,
  };
}

function sampleToActiveSource(sample: SampleVideo): ActiveVideoSource {
  return {
    id: sample.id,
    title: sample.title,
    subtitle: `${sample.studio} · ${sample.year} · ${sample.formatLabel}`,
    url: sample.videoUrl,
    isLocalFile: false,
    licenseLabel: sample.license,
  };
}

function loadSavedVoiceSettings(): VoiceSettings {
  try {
    const raw = localStorage.getItem(VOICE_STORAGE_KEY);
    if (!raw) return DEFAULT_VOICE_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<VoiceSettings>;
    return {
      voiceURI: typeof parsed.voiceURI === 'string' ? parsed.voiceURI : '',
      rate:
        typeof parsed.rate === 'number' && Number.isFinite(parsed.rate)
          ? Math.min(1.4, Math.max(0.7, parsed.rate))
          : 1.0,
      pitch:
        typeof parsed.pitch === 'number' && Number.isFinite(parsed.pitch)
          ? Math.min(1.3, Math.max(0.7, parsed.pitch))
          : 1.0,
      originalDuckVolume:
        typeof parsed.originalDuckVolume === 'number' &&
        Number.isFinite(parsed.originalDuckVolume)
          ? Math.min(0.5, Math.max(0, parsed.originalDuckVolume))
          : 0.1,
    };
  } catch {
    return DEFAULT_VOICE_SETTINGS;
  }
}

function loadSavedCloneConfig(): VoiceCloneConfig {
  let base = { ...DEFAULT_CLONE_CONFIG };
  try {
    const raw = localStorage.getItem(CLONE_ENDPOINT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<VoiceCloneConfig>;
      base = {
        provider: parsed.provider === 'elevenlabs' ? 'elevenlabs' : 'huggingface',
        hfSpaceUrl: typeof parsed.hfSpaceUrl === 'string' ? parsed.hfSpaceUrl : '',
        elevenLabsApiKey: '',
        elevenLabsVoiceId:
          typeof parsed.elevenLabsVoiceId === 'string' ? parsed.elevenLabsVoiceId : '',
        referenceSeconds:
          typeof parsed.referenceSeconds === 'number' &&
          [4, 6, 8, 10].includes(parsed.referenceSeconds)
            ? parsed.referenceSeconds
            : 6,
      };
    }
  } catch {
    // Ignore storage errors
  }

  try {
    const sessionKey = sessionStorage.getItem(CLONE_KEY_SESSION_KEY);
    if (sessionKey) {
      base.elevenLabsApiKey = sessionKey;
    }
  } catch {
    // Ignore sessionStorage errors
  }

  return base;
}

function loadSavedCues(sourceId: string, fallback: SubtitleCue[]): SubtitleCue[] {
  try {
    const raw = localStorage.getItem(CUES_STORAGE_PREFIX + sourceId);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as SubtitleCue[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Ignore storage errors
  }
  return fallback;
}

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const localObjectUrlRef = useRef<string | null>(null);
  const sampleAudioUrlRef = useRef<string | null>(null);

  const defaultSample = SAMPLE_VIDEOS[0];

  const [activeSection, setActiveSection] = useState<'studio' | 'library' | 'script'>('studio');
  const [activeSource, setActiveSource] = useState<ActiveVideoSource>(() =>
    sampleToActiveSource(defaultSample)
  );
  const [cues, setCues] = useState<SubtitleCue[]>(() =>
    loadSavedCues(defaultSample.id, defaultSample.cues)
  );
  const [audioMode, setAudioMode] = useState<AudioMode>('hindi-dub');
  const [dubbingEngine, setDubbingEngine] = useState<DubbingEngine>('quick-free');
  const [voiceSettings, setVoiceSettings] = useState<VoiceSettings>(
    loadSavedVoiceSettings
  );
  const [cloneConfig, setCloneConfig] = useState<VoiceCloneConfig>(
    loadSavedCloneConfig
  );
  const [isApiSettingsOpen, setIsApiSettingsOpen] = useState(false);
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfile | null>(null);
  const [cloneWorkflow, setCloneWorkflow] = useState<CloneWorkflowState>(
    createIdleWorkflow
  );
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [currentTime, setCurrentTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(33);
  const [seekRequest, setSeekRequest] = useState<{ time: number; nonce: number } | null>(null);
  const [externalSpeechNonce, setExternalSpeechNonce] = useState(0);
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);

  // Check server Gemini API configuration status (no key ever sent to client)
  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { geminiConfigured?: boolean } | null) => {
        if (active && typeof data?.geminiConfigured === 'boolean') {
          setGeminiConfigured(data.geminiConfigured);
        }
      })
      .catch(() => {
        if (active) setGeminiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Load SpeechSynthesis voices asynchronously across browsers
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const syncVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) {
        setVoices(list);
      }
    };
    syncVoices();
    window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
    };
  }, []);

  // Revoke any object URLs on unmount
  useEffect(() => {
    return () => {
      if (localObjectUrlRef.current) {
        URL.revokeObjectURL(localObjectUrlRef.current);
      }
      if (sampleAudioUrlRef.current) {
        URL.revokeObjectURL(sampleAudioUrlRef.current);
      }
    };
  }, []);

  // Persist voice settings in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(VOICE_STORAGE_KEY, JSON.stringify(voiceSettings));
    } catch {
      // Ignore quota errors
    }
  }, [voiceSettings]);

  const persistCloneConfig = (next: VoiceCloneConfig) => {
    setCloneConfig(next);
    try {
      localStorage.setItem(
        CLONE_ENDPOINT_STORAGE_KEY,
        JSON.stringify({
          provider: next.provider,
          hfSpaceUrl: next.hfSpaceUrl,
          elevenLabsVoiceId: next.elevenLabsVoiceId,
          referenceSeconds: next.referenceSeconds,
        })
      );
    } catch {
      // Ignore storage errors
    }

    try {
      if (next.elevenLabsApiKey) {
        sessionStorage.setItem(CLONE_KEY_SESSION_KEY, next.elevenLabsApiKey);
      } else {
        sessionStorage.removeItem(CLONE_KEY_SESSION_KEY);
      }
    } catch {
      // Ignore sessionStorage errors
    }
  };

  const resetCloneConfig = () => {
    persistCloneConfig(DEFAULT_CLONE_CONFIG);
  };

  // Persist edited cues (stripped of large transient audio blobs) per sample source
  const handleCuesChange = (nextCues: SubtitleCue[]) => {
    setCues(nextCues);
    if (!activeSource.isLocalFile) {
      try {
        const compact = nextCues.map(
          ({ clonedAudioUrl: _audio, clonedSource: _src, ...rest }) => rest
        );
        localStorage.setItem(
          CUES_STORAGE_PREFIX + activeSource.id,
          JSON.stringify(compact)
        );
      } catch {
        // Ignore quota errors
      }
    }
  };

  const clearExtractedProfile = () => {
    if (sampleAudioUrlRef.current) {
      URL.revokeObjectURL(sampleAudioUrlRef.current);
      sampleAudioUrlRef.current = null;
    }
    setVoiceProfile(null);
    setCloneWorkflow(createIdleWorkflow());
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  const handleSelectSample = (sample: SampleVideo) => {
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
      localObjectUrlRef.current = null;
    }
    clearExtractedProfile();
    setActiveSource(sampleToActiveSource(sample));
    setCues(loadSavedCues(sample.id, sample.cues));
    setCurrentTime(0);
    setActiveSection('studio');
    document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleLocalFileSelected = (file: File) => {
    if (localObjectUrlRef.current) {
      URL.revokeObjectURL(localObjectUrlRef.current);
    }
    clearExtractedProfile();
    const blobUrl = URL.createObjectURL(file);
    localObjectUrlRef.current = blobUrl;

    const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
    setActiveSource({
      id: `local-${Date.now()}`,
      title: cleanTitle || file.name,
      subtitle: 'Local browser upload · Private',
      url: blobUrl,
      isLocalFile: true,
      fileName: file.name,
      fileSizeBytes: file.size,
      mimeType: file.type,
      licenseLabel: 'User Local File',
    });

    setCues([
      {
        id: `local-cue-1`,
        startTime: 1.0,
        endTime: 5.5,
        englishText: 'Welcome! Paste your English script or .srt file to generate Hindi dubbing.',
        hindiText: 'स्वागत है! हिंदी डबिंग बनाने के लिए अपनी इंग्लिश स्क्रिप्ट या .srt फ़ाइल पेस्ट करें।',
      },
      {
        id: `local-cue-2`,
        startTime: 6.5,
        endTime: 11.5,
        englishText: 'Click Translate to Hindi for Gemini AI dubbing or edit any line manually.',
        hindiText: 'जेमिनी एआई डबिंग के लिए Translate to Hindi पर क्लिक करें या किसी भी लाइन को संपादित करें।',
      },
    ]);
    setCurrentTime(0);
    setActiveSection('studio');
    document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const updateWorkflowStep = (
    stepId: CloneStepId,
    status: 'pending' | 'active' | 'done' | 'fallback',
    detail: string
  ) => {
    setCloneWorkflow((prev) => ({
      ...prev,
      activeStep: status === 'active' ? stepId : prev.activeStep,
      steps: {
        ...prev.steps,
        [stepId]: { status, detail },
      },
    }));
  };

  /**
   * 4-step Same-Voice Cloning Pipeline:
   * (1) Extracting audio & voice reference
   * (2) Translating dialogue to Hindi
   * (3) Cloning voice in Hindi (External HF / ElevenLabs API or automatic Demo Simulation + Quick Free fallback)
   * (4) Syncing audio with video
   */
  const handleRunCloneWorkflow = async (playbackCursorSec: number) => {
    if (cloneWorkflow.isRunning || cues.length === 0) return;

    setDubbingEngine('voice-clone');
    setCloneWorkflow({
      ...createIdleWorkflow(),
      isRunning: true,
      activeStep: 'extract',
      steps: {
        extract: { status: 'active', detail: 'Sampling character voice & pitch...' },
        translate: { status: 'pending', detail: 'Waiting for voice reference' },
        clone: { status: 'pending', detail: 'Waiting for Hindi dialogue' },
        sync: { status: 'pending', detail: 'Waiting for dubbed tracks' },
      },
    });

    // Step 1: Extract audio & voice reference
    const extracted = await extractVoiceReference(
      activeSource.url,
      playbackCursorSec,
      cloneConfig.referenceSeconds,
      activeSource.id
    );
    if (sampleAudioUrlRef.current) {
      URL.revokeObjectURL(sampleAudioUrlRef.current);
    }
    sampleAudioUrlRef.current = extracted.sampleUrl;
    setVoiceProfile(extracted);

    updateWorkflowStep(
      'extract',
      extracted.extractionMethod === 'web-audio' ? 'done' : 'fallback',
      extracted.extractionMethod === 'web-audio'
        ? `Captured ${extracted.durationSec}s WAV (${extracted.toneSummary})`
        : `Stream tone matched (${extracted.toneSummary})`
    );

    // Step 2: Translate dialogue to Hindi (only cues missing Hindi text)
    updateWorkflowStep('translate', 'active', 'Translating English lines to Hindi...');
    let workingCues = [...cues];
    const missingHindi = workingCues.filter(
      (c) => c.englishText.trim().length > 0 && c.hindiText.trim().length === 0
    );

    let translationMethod = 'All lines ready in Hindi';
    if (missingHindi.length > 0) {
      try {
        const resp = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cues: missingHindi.slice(0, 80).map((c) => ({
              id: c.id,
              englishText: c.englishText.trim().slice(0, 500),
            })),
            tone: 'cartoon',
          }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as {
            translations?: Array<{ id: string; hindiText: string }>;
          };
          const map = new Map<string, string>();
          for (const item of data.translations ?? []) {
            if (item.id && item.hindiText) map.set(item.id, item.hindiText);
          }
          workingCues = workingCues.map((c) => ({
            ...c,
            hindiText: map.get(c.id) ?? c.hindiText,
          }));
          translationMethod = `Translated ${map.size} lines via Gemini AI`;
        } else {
          workingCues = workingCues.map((c) =>
            c.hindiText.trim()
              ? c
              : { ...c, hindiText: demoTranslateToHindi(c.englishText) }
          );
          translationMethod = 'Applied local Demo Hindi translation';
        }
      } catch {
        workingCues = workingCues.map((c) =>
          c.hindiText.trim()
            ? c
            : { ...c, hindiText: demoTranslateToHindi(c.englishText) }
        );
        translationMethod = 'Applied local Demo Hindi translation';
      }
      handleCuesChange(workingCues);
    } else {
      await waitMs(350);
    }
    updateWorkflowStep('translate', 'done', translationMethod);

    // Step 3: Clone voice in Hindi via external endpoint OR automatic Demo Simulation fallback
    updateWorkflowStep('clone', 'active', 'Synthesizing Hindi dialogue in character tone...');
    const hasEndpoint =
      cloneConfig.provider === 'elevenlabs'
        ? Boolean(cloneConfig.elevenLabsApiKey.trim())
        : Boolean(cloneConfig.hfSpaceUrl.trim());

    let usedRealClone = false;
    let cloneOutcomeMsg = '';

    if (hasEndpoint) {
      try {
        const cloneResp = await fetch('/api/voice-clone', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            provider: cloneConfig.provider,
            hfSpaceUrl: cloneConfig.hfSpaceUrl.trim(),
            elevenLabsApiKey: cloneConfig.elevenLabsApiKey.trim(),
            elevenLabsVoiceId: cloneConfig.elevenLabsVoiceId.trim(),
            referenceWavBase64: extracted.sampleBase64Wav,
            cues: workingCues
              .filter((c) => (c.hindiText || c.englishText).trim().length > 0)
              .slice(0, 8)
              .map((c) => ({
                id: c.id,
                hindiText: (c.hindiText || c.englishText).trim().slice(0, 500),
              })),
          }),
        });

        const payload = (await cloneResp.json().catch(() => ({}))) as {
          provider?: 'huggingface' | 'elevenlabs';
          clonedCues?: Array<{ id: string; audioDataUrl: string }>;
          error?: string;
        };

        if (cloneResp.ok && (payload.clonedCues?.length ?? 0) > 0) {
          const audioMap = new Map<string, string>();
          for (const entry of payload.clonedCues ?? []) {
            if (
              entry.id &&
              typeof entry.audioDataUrl === 'string' &&
              entry.audioDataUrl.startsWith('data:audio/')
            ) {
              audioMap.set(entry.id, entry.audioDataUrl);
            }
          }
          workingCues = workingCues.map((c) => ({
            ...c,
            clonedAudioUrl: audioMap.get(c.id) ?? c.clonedAudioUrl,
            clonedSource: audioMap.has(c.id)
              ? payload.provider ?? cloneConfig.provider
              : c.clonedSource,
          }));
          usedRealClone = true;
          updateWorkflowStep(
            'clone',
            'done',
            `Cloned ${audioMap.size} Hindi cue${audioMap.size === 1 ? '' : 's'} via ${
              cloneConfig.provider === 'elevenlabs' ? 'ElevenLabs' : 'Hugging Face'
            }`
          );
          cloneOutcomeMsg = `Same-Voice Clone complete! ${audioMap.size} Hindi audio tracks synced to video playback.`;
        } else {
          // Automatic fallback so app never breaks if external Space/API fails
          await waitMs(450);
          updateWorkflowStep(
            'clone',
            'fallback',
            'External API unavailable — switched to Demo pitch-matched simulation'
          );
          cloneOutcomeMsg = `${
            payload.error || 'External voice cloning endpoint unavailable.'
          } Automatically switched to Demo Simulation + Quick Free Mode (${extracted.toneSummary}).`;
        }
      } catch {
        await waitMs(450);
        updateWorkflowStep(
          'clone',
          'fallback',
          'Endpoint unreachable — switched to Demo pitch-matched simulation'
        );
        cloneOutcomeMsg = `Could not reach external cloning API. Automatically switched to Demo Simulation + Quick Free Mode (${extracted.toneSummary}).`;
      }
    } else {
      // No external API configured: seamless demo simulation + Quick Free Mode
      await waitMs(700);
      workingCues = workingCues.map((c) => ({
        ...c,
        clonedAudioUrl: undefined,
        clonedSource: 'demo-pitch',
      }));
      updateWorkflowStep(
        'clone',
        'fallback',
        `Demo simulation · Matched ${extracted.toneSummary}`
      );
      cloneOutcomeMsg = `Demo Simulation active (no API configured): browser hi-IN voice pitch tuned to ${extracted.estimatedPitchHz} Hz. Open API Settings anytime to connect Hugging Face XTTS-v2 or ElevenLabs.`;
    }

    // Step 4: Sync audio with video
    updateWorkflowStep('sync', 'active', 'Syncing Hindi audio cues to timeline...');
    await waitMs(350);

    setCues(workingCues);
    setAudioMode('hindi-dub');
    if (!usedRealClone) {
      // Keep Quick Free pitch-matched synthesis active smoothly
      setVoiceSettings((prev) => ({
        ...prev,
        pitch: extracted.suggestedTtsPitch,
      }));
    }

    updateWorkflowStep(
      'sync',
      'done',
      usedRealClone
        ? 'Cloned audio tracks synced — press Play'
        : 'Pitch-matched hi-IN voice synced — press Play'
    );

    setCloneWorkflow((prev) => ({
      ...prev,
      isRunning: false,
      activeStep: null,
      outcomeMode: usedRealClone ? 'cloned' : 'demo-fallback',
      outcomeMessage: cloneOutcomeMsg,
    }));
  };

  const handleNavigate = (section: 'studio' | 'library' | 'script') => {
    setActiveSection(section);
    document.getElementById(section)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSeekTo = (time: number) => {
    setSeekRequest({ time, nonce: Date.now() });
  };

  return (
    <div className="min-h-screen bg-[#0B0F19] text-slate-100">
      {/* Hidden File Picker */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*,.mp4,.webm,.mov,.mkv,.ogg"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            handleLocalFileSelected(file);
          }
          e.target.value = '';
        }}
      />

      <StudioNavbar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onTriggerUpload={triggerUpload}
      />

      <main className="mx-auto max-w-[1440px] space-y-10 px-4 py-6 sm:px-6 lg:px-8">
        {/* Studio Workspace: Player + AI Hindi Script & Export Editor */}
        <section id="studio" className="scroll-mt-20">
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px] items-start">
            <DubVideoPlayer
              source={activeSource}
              cues={cues}
              audioMode={audioMode}
              dubbingEngine={dubbingEngine}
              onAudioModeChange={setAudioMode}
              onDubbingEngineChange={setDubbingEngine}
              voiceSettings={voiceSettings}
              voices={voices}
              cloneConfig={cloneConfig}
              voiceProfile={voiceProfile}
              cloneWorkflow={cloneWorkflow}
              onRunCloneWorkflow={handleRunCloneWorkflow}
              onOpenApiSettings={() => setIsApiSettingsOpen(true)}
              seekRequest={seekRequest}
              onTimeUpdate={setCurrentTime}
              onDurationChange={setVideoDuration}
              onTriggerUpload={triggerUpload}
              externalSpeechNonce={externalSpeechNonce}
            />

            <ScriptEditorPanel
              source={activeSource}
              cues={cues}
              currentTime={currentTime}
              videoDuration={videoDuration}
              voices={voices}
              voiceSettings={voiceSettings}
              geminiConfigured={geminiConfigured}
              onCuesChange={handleCuesChange}
              onVoiceSettingsChange={setVoiceSettings}
              onSeekTo={handleSeekTo}
              onActivateHindiDub={() => setAudioMode('hindi-dub')}
              onManualSpeechStart={() => setExternalSpeechNonce((n) => n + 1)}
            />
          </div>
        </section>

        {/* Video Source Selector & Free Creative Commons Library */}
        <VideoSourceBar
          samples={SAMPLE_VIDEOS}
          activeSource={activeSource}
          onSelectSample={handleSelectSample}
          onFileSelected={handleLocalFileSelected}
          onTriggerUpload={triggerUpload}
        />

        {/* Minimal Studio Footer */}
        <footer className="border-t border-white/[0.08] py-6 text-center text-xs text-slate-400 sm:flex sm:items-center sm:justify-between sm:text-left">
          <p>
            <span className="font-display font-semibold text-white">
              ToonVerse <span className="text-[#FFD700]">Hindi</span>
            </span>{' '}
            · Free AI Hindi Dub Studio · Local files stay privately in your browser.
          </p>
          <p className="mt-2 sm:mt-0">
            Sample animations provided by Blender Foundation (CC BY 3.0).
          </p>
        </footer>
      </main>

      {/* External Voice Cloning API Configuration Drawer */}
      <ApiSettingsDrawer
        isOpen={isApiSettingsOpen}
        config={cloneConfig}
        onClose={() => setIsApiSettingsOpen(false)}
        onSave={persistCloneConfig}
        onReset={resetCloneConfig}
      />
    </div>
  );
}

export default App;
