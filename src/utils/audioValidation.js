export const MAX_AUDIO_BYTES = 5 * 1024 * 1024;
export const MAX_RECORD_SECONDS = 30;
export const ALLOWED_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.m4a'];
export const ALLOWED_AUDIO_MIME_PREFIXES = ['audio/'];

export function validateUploadFile(file) {
  if (!file) return { ok: false, error: 'No file selected.' };
  const name = String(file.name || '');
  const lower = name.toLowerCase();
  const hasAllowedExt = ALLOWED_AUDIO_EXTENSIONS.some(ext => lower.endsWith(ext));
  const hasAudioMime = typeof file.type === 'string' && file.type.startsWith('audio/');
  if (!hasAllowedExt && !hasAudioMime) {
    return { ok: false, error: 'Bad file type. Use mp3, wav, ogg, or m4a.' };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return { ok: false, error: 'That file is empty. Try another.' };
  }
  if (file.size > MAX_AUDIO_BYTES) {
    return { ok: false, error: 'File too big. Max 5 MB.' };
  }
  return { ok: true, error: null };
}

export function validateRecordingDuration(seconds) {
  const n = Number(seconds);
  if (!Number.isFinite(n) || n <= 0) return { ok: false, error: 'Recording is empty. Try again.' };
  if (n > MAX_RECORD_SECONDS) return { ok: false, error: 'Recording too long. Max 30 seconds.' };
  return { ok: true, error: null };
}