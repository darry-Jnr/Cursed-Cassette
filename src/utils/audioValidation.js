// Rules for songs uploaded in Tape Press.

export const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_AUDIO_SECONDS = 10 * 60;        // 10 minutes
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
    return { ok: false, error: 'File too big. Max 10 MB.' };
  }
  return { ok: true, error: null };
}

// Checked after the file has been decoded, so the length is the real one.
export function validateAudioDuration(seconds) {
  const n = Number(seconds);
  if (!Number.isFinite(n) || n <= 0) return { ok: false, error: 'That file has no sound in it.' };
  if (n > MAX_AUDIO_SECONDS) return { ok: false, error: 'Song too long. Max 10 minutes.' };
  return { ok: true, error: null };
}
