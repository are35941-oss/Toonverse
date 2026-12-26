import { VoiceProfile } from '../types/studio';

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

/**
 * Encode a mono Float32Array PCM buffer as a 16-bit PCM WAV file.
 */
function encodeMonoWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return buffer;
}

/**
 * Lightweight autocorrelation pitch estimator on active audio samples.
 */
function estimateFundamentalHz(samples: Float32Array, sampleRate: number): number {
  const frameSize = Math.min(2048, samples.length);
  if (frameSize < 512) return 155;

  // Pick the loudest window across the clip so we analyze speech/dialogue rather than silence
  let bestOffset = 0;
  let bestEnergy = 0;
  const step = Math.max(512, Math.floor(samples.length / 12));
  for (let start = 0; start + frameSize <= samples.length; start += step) {
    let energy = 0;
    for (let i = 0; i < frameSize; i++) {
      const s = samples[start + i];
      energy += s * s;
    }
    if (energy > bestEnergy) {
      bestEnergy = energy;
      bestOffset = start;
    }
  }

  const rms = Math.sqrt(bestEnergy / frameSize);
  if (rms < 0.008) return 155;

  const minLag = Math.floor(sampleRate / 340); // ~340 Hz upper voice bound
  const maxLag = Math.min(frameSize - 1, Math.floor(sampleRate / 75)); // ~75 Hz lower voice bound

  let bestLag = -1;
  let bestCorr = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    for (let i = 0; i < frameSize - lag; i++) {
      corr += samples[bestOffset + i] * samples[bestOffset + i + lag];
    }
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }

  if (bestLag <= 0) return 155;
  const hz = Math.round(sampleRate / bestLag);
  return Math.max(85, Math.min(300, hz));
}

function pitchHzToProfile(hz: number): { suggestedTtsPitch: number; toneSummary: string } {
  if (hz < 125) {
    return { suggestedTtsPitch: 0.84, toneSummary: `~${hz} Hz · Deep narrator tone` };
  }
  if (hz < 165) {
    return { suggestedTtsPitch: 0.96, toneSummary: `~${hz} Hz · Warm mid-range tone` };
  }
  if (hz < 210) {
    return { suggestedTtsPitch: 1.08, toneSummary: `~${hz} Hz · Bright expressive tone` };
  }
  return { suggestedTtsPitch: 1.18, toneSummary: `~${hz} Hz · Youthful high-register tone` };
}

function fallbackProfileForSource(sourceId?: string, sampleDurationSec = 6): VoiceProfile {
  let hz = 155;
  if (sourceId === 'big-buck-bunny') hz = 128;
  else if (sourceId === 'sintel') hz = 205;
  else if (sourceId === 'tears-of-steel') hz = 142;

  const { suggestedTtsPitch, toneSummary } = pitchHzToProfile(hz);
  return {
    sampleUrl: null,
    sampleBase64Wav: null,
    durationSec: sampleDurationSec,
    estimatedPitchHz: hz,
    suggestedTtsPitch,
    toneSummary,
    extractionMethod: 'profile-fallback',
  };
}

/**
 * Extracts a short 16kHz mono WAV voice reference clip directly from the loaded video
 * when browser CORS/local file access allows decoding, and gracefully falls back to a
 * pitch-matched character profile on CORS-restricted remote streams.
 */
export async function extractVoiceReference(
  videoUrl: string,
  startSec = 0,
  sampleDurationSec = 6,
  sourceIdHint?: string
): Promise<VoiceProfile> {
  if (typeof window === 'undefined') {
    return fallbackProfileForSource(sourceIdHint, sampleDurationSec);
  }

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    return fallbackProfileForSource(sourceIdHint, sampleDurationSec);
  }

  let audioCtx: AudioContext | null = null;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch(videoUrl, { signal: controller.signal });
    if (!response.ok) {
      return fallbackProfileForSource(sourceIdHint, sampleDurationSec);
    }

    // Cap decoded fetch size at ~25 MB for responsive browser extraction
    const contentLength = Number(response.headers.get('content-length') || 0);
    if (contentLength > 25 * 1024 * 1024 && !videoUrl.startsWith('blob:')) {
      return fallbackProfileForSource(sourceIdHint, sampleDurationSec);
    }

    const arrayBuffer = await response.arrayBuffer();
    audioCtx = new AudioCtx();
    const decoded = await audioCtx.decodeAudioData(arrayBuffer);

    const safeDuration = Math.max(2, Math.min(sampleDurationSec, decoded.duration));
    const safeStart = Math.max(
      0,
      Math.min(startSec, Math.max(0, decoded.duration - safeDuration))
    );

    const targetRate = 16000;
    const frameCount = Math.max(targetRate, Math.floor(safeDuration * targetRate));
    const offline = new OfflineAudioContext(1, frameCount, targetRate);
    const bufferSource = offline.createBufferSource();
    bufferSource.buffer = decoded;
    bufferSource.connect(offline.destination);
    bufferSource.start(0, safeStart, safeDuration);

    const rendered = await offline.startRendering();
    const monoSamples = rendered.getChannelData(0);
    const estimatedPitchHz = estimateFundamentalHz(monoSamples, targetRate);
    const { suggestedTtsPitch, toneSummary } = pitchHzToProfile(estimatedPitchHz);

    const wavBuffer = encodeMonoWav(monoSamples, targetRate);
    const wavBlob = new Blob([wavBuffer], { type: 'audio/wav' });
    const sampleUrl = URL.createObjectURL(wavBlob);
    const sampleBase64Wav = arrayBufferToBase64(wavBuffer);

    return {
      sampleUrl,
      sampleBase64Wav,
      durationSec: Number(safeDuration.toFixed(1)),
      estimatedPitchHz,
      suggestedTtsPitch,
      toneSummary,
      extractionMethod: 'web-audio',
    };
  } catch {
    return fallbackProfileForSource(sourceIdHint, sampleDurationSec);
  } finally {
    window.clearTimeout(timeoutId);
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close().catch(() => {});
    }
  }
}
