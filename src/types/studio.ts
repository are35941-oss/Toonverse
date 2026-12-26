export type AudioMode = 'original' | 'hindi-dub';
export type DubbingEngine = 'quick-free' | 'voice-clone';
export type CloneProvider = 'huggingface' | 'elevenlabs';
export type DubTone = 'cartoon' | 'dramatic' | 'formal';
export type SrtExportMode = 'hindi' | 'bilingual' | 'english';

export interface SubtitleCue {
  id: string;
  startTime: number; // seconds
  endTime: number; // seconds
  englishText: string;
  hindiText: string;
  clonedAudioUrl?: string; // transient browser audio/data URL from voice cloning
  clonedSource?: 'huggingface' | 'elevenlabs' | 'demo-pitch';
}

export interface SampleVideo {
  id: string;
  title: string;
  studio: string;
  license: string;
  year: number;
  durationLabel: string;
  formatLabel: string;
  videoUrl: string;
  thumbnailUrl: string;
  synopsis: string;
  cues: SubtitleCue[];
}

export interface ActiveVideoSource {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  isLocalFile: boolean;
  fileName?: string;
  fileSizeBytes?: number;
  mimeType?: string;
  licenseLabel: string;
}

export interface VoiceSettings {
  voiceURI: string;
  rate: number;
  pitch: number;
  originalDuckVolume: number; // 0 to 0.5 while AI dub speaks
}

export interface VoiceCloneConfig {
  provider: CloneProvider;
  hfSpaceUrl: string;
  elevenLabsApiKey: string;
  elevenLabsVoiceId: string;
  referenceSeconds: number;
}

export interface VoiceProfile {
  sampleUrl: string | null;
  sampleBase64Wav: string | null;
  durationSec: number;
  estimatedPitchHz: number;
  suggestedTtsPitch: number;
  toneSummary: string;
  extractionMethod: 'web-audio' | 'profile-fallback';
}

export type CloneStepId = 'extract' | 'translate' | 'clone' | 'sync';
export type CloneStepStatus = 'pending' | 'active' | 'done' | 'fallback';

export interface CloneStepState {
  status: CloneStepStatus;
  detail: string;
}

export interface CloneWorkflowState {
  isRunning: boolean;
  activeStep: CloneStepId | null;
  steps: Record<CloneStepId, CloneStepState>;
  outcomeMessage: string | null;
  outcomeMode: 'cloned' | 'demo-fallback' | null;
}
