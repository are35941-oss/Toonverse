import { SrtExportMode, SubtitleCue } from '../types/studio';

/**
 * Format seconds to SRT timestamp: HH:MM:SS,mmm
 */
export function formatSrtTime(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const totalMs = Math.round(safe * 1000);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);

  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

/**
 * Format seconds to compact player clock: MM:SS or H:MM:SS
 */
export function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Parse an SRT timestamp (HH:MM:SS,mmm or MM:SS) into seconds
 */
export function parseSrtTime(raw: string): number {
  const cleaned = raw.trim().replace(',', '.');
  const parts = cleaned.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return parts[0] ?? 0;
}

/**
 * Parse raw pasted text: supports full SRT blocks OR plain English lines (auto-timed).
 */
export function parseScriptOrSrt(
  rawText: string,
  videoDurationSeconds = 60
): SubtitleCue[] {
  const text = rawText.replace(/\r\n/g, '\n').trim();
  if (!text) return [];

  // Detect standard SRT timestamp arrows
  if (text.includes('-->')) {
    const blocks = text.split(/\n{2,}/);
    const cues: SubtitleCue[] = [];

    for (const block of blocks) {
      const lines = block
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
      if (timeLineIdx === -1) continue;

      const [startStr, endStr] = lines[timeLineIdx].split('-->');
      const startTime = parseSrtTime(startStr);
      const endTime = Math.max(startTime + 1, parseSrtTime(endStr));
      const dialogue = lines.slice(timeLineIdx + 1).join(' ').trim();
      if (!dialogue) continue;

      // If text contains Devanagari Hindi characters, populate hindiText directly
      const hasDevanagari = /[\u0900-\u097F]/.test(dialogue);
      cues.push({
        id: `cue-${Date.now()}-${cues.length + 1}`,
        startTime: Number(startTime.toFixed(1)),
        endTime: Number(endTime.toFixed(1)),
        englishText: hasDevanagari ? '' : dialogue,
        hindiText: hasDevanagari ? dialogue : '',
      });
    }

    if (cues.length > 0) return cues;
  }

  // Fallback: plain dialogue lines auto-spaced across video duration
  const lines = text
    .split('\n')
    .map((l) => l.replace(/^\d+[\.\)]\s*/, '').trim())
    .filter(Boolean);

  const usableDuration = Math.max(lines.length * 4, Math.min(videoDurationSeconds || 60, lines.length * 7));
  const slotLength = Math.max(3.5, Math.min(6, usableDuration / Math.max(lines.length, 1)));

  return lines.map((line, idx) => {
    const startTime = Number((idx * slotLength + 0.5).toFixed(1));
    const endTime = Number((startTime + slotLength - 0.3).toFixed(1));
    const hasDevanagari = /[\u0900-\u097F]/.test(line);
    return {
      id: `cue-${Date.now()}-${idx + 1}`,
      startTime,
      endTime,
      englishText: hasDevanagari ? '' : line,
      hindiText: hasDevanagari ? line : '',
    };
  });
}

/**
 * Generate a valid UTF-8 .srt file string from cues
 */
export function buildSrtContent(cues: SubtitleCue[], mode: SrtExportMode): string {
  const sorted = [...cues].sort((a, b) => a.startTime - b.startTime);

  return sorted
    .map((cue, idx) => {
      const timeRange = `${formatSrtTime(cue.startTime)} --> ${formatSrtTime(cue.endTime)}`;
      let body = '';
      if (mode === 'hindi') {
        body = cue.hindiText.trim() || cue.englishText.trim();
      } else if (mode === 'english') {
        body = cue.englishText.trim() || cue.hindiText.trim();
      } else {
        const hi = cue.hindiText.trim();
        const en = cue.englishText.trim();
        body = hi && en ? `${hi}\n${en}` : hi || en;
      }
      return `${idx + 1}\n${timeRange}\n${body}`;
    })
    .join('\n\n');
}

/**
 * Trigger a browser download of generated .srt subtitle file
 */
export function downloadSrtFile(
  cues: SubtitleCue[],
  baseTitle: string,
  mode: SrtExportMode
): void {
  const content = buildSrtContent(cues, mode);
  const bom = '\uFEFF'; // UTF-8 BOM ensures Devanagari opens properly in VLC/Windows players
  const blob = new Blob([bom + content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const safeName = baseTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const suffix = mode === 'hindi' ? 'hindi' : mode === 'bilingual' ? 'hindi-en' : 'en';

  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName || 'toonverse'}-${suffix}.srt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Client-side fallback demo Hindi dictionary/generator (used explicitly when Gemini API is unavailable)
 */
const DEMO_PHRASE_MAP: Array<[RegExp, string]> = [
  [/hello|hi there|hey everyone/i, 'नमस्ते दोस्तों!'],
  [/good morning/i, 'सुप्रभात! कितना प्यारा दिन है।'],
  [/thank you|thanks/i, 'आपका बहुत-बहुत धन्यवाद!'],
  [/let'?s go|come on/i, 'चलो दोस्तों, आगे बढ़ते हैं!'],
  [/watch out|look out|be careful/i, 'सावधान! सामने खतरा है!'],
  [/run|hurry/i, 'जल्दी भागो! समय बहुत कम है!'],
  [/friend|friends/i, 'दोस्त, हम सब एक साथ हैं।'],
  [/dragon/i, 'वो रहा ड्रैगन! आज़ाद आसमान में उड़ता हुआ।'],
  [/rabbit|bunny/i, 'यह विशाल सफेद खरगोश जंगल की रखवाली करता है।'],
  [/robot|drone|machine|system/i, 'सावधान! रोबोटिक सिस्टम सक्रिय हो चुका है।'],
  [/stop/i, 'रुको! यहीं ठहर जाओ!'],
  [/help/i, 'बचाओ! मुझे तुम्हारी मदद चाहिए!'],
  [/power|energy|strength/i, 'अपनी पूरी शक्ति जगाओ! अब हमारी बारी है!'],
  [/time|ready/i, 'क्या तुम तैयार हो? असली रोमांच अब शुरू होता है!'],
  [/forest|jungle|woods/i, 'इस शांत जंगल में एक नई कहानी जाग रही है।'],
  [/city|bridge|future/i, 'भविष्य के इस शहर में हर पल नया खतरा छुपा है।'],
];

export function demoTranslateToHindi(englishText: string): string {
  const trimmed = englishText.trim();
  if (!trimmed) return '';
  if (/[\u0900-\u097F]/.test(trimmed)) return trimmed;

  for (const [pattern, hindi] of DEMO_PHRASE_MAP) {
    if (pattern.test(trimmed)) return hindi;
  }
  return `डेमो हिंदी डब: ${trimmed}`;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes)) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}
