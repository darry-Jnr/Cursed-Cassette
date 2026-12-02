import LZString from 'lz-string';

const PREFIX = 'CC1-';
const STYLES = new Set(['synthwave', 'eerie', 'static', 'radio']);

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function stripHtml(text) {
  return String(text).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function sanitizeText(text, maxLen) {
  const clean = stripHtml(text ?? '').slice(0, maxLen);
  return clean;
}

export function normalizeTapeInput(input) {
  const title = sanitizeText(input?.title, 30);
  const memory = sanitizeText(input?.memory, 300);
  const style = STYLES.has(input?.style) ? input.style : 'synthwave';
  const corruptionRaw = Number(input?.corruption);
  const corruption = Number.isFinite(corruptionRaw) ? clamp(Math.round(corruptionRaw), 0, 100) : 0;
  return { title, memory, style, corruption };
}

export function validateTapeInput(input) {
  const tape = normalizeTapeInput(input);
  const errors = [];
  if (!tape.title) errors.push('Title required.');
  if (tape.memory.length > 300) errors.push('Memory too long.');
  if (!STYLES.has(tape.style)) errors.push('Invalid style.');
  if (tape.corruption < 0 || tape.corruption > 100) errors.push('Invalid corruption.');
  return { ok: errors.length === 0, errors, tape };
}

// Simple deterministic checksum (FNV-1a 32-bit)
function checksum(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36).padStart(7, '0').slice(0, 7);
}

function toBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b64.length % 4 ? '='.repeat(4 - (b64.length % 4)) : '';
  const bin = atob(b64 + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function encodeTape(input) {
  const { ok, tape } = validateTapeInput(input);
  if (!ok) return null;
  const payload = JSON.stringify({
    v: 1,
    t: tape.title,
    m: tape.memory,
    s: tape.style,
    c: tape.corruption,
  });
  const compressed = LZString.compressToUint8Array(payload);
  const body = toBase64Url(compressed);
  const sig = checksum(body);
  return `${PREFIX}${sig}.${body}`;
}

export function decodeTape(code) {
  try {
    if (typeof code !== 'string') return null;
    const raw = code.trim();
    if (!raw.startsWith(PREFIX)) return null;
    const rest = raw.slice(PREFIX.length);
    const dot = rest.indexOf('.');
    if (dot <= 0) return null;
    const sig = rest.slice(0, dot);
    const body = rest.slice(dot + 1);
    if (!sig || !body) return null;
    if (checksum(body) !== sig) return null;

    const bytes = fromBase64Url(body);
    const payload = LZString.decompressFromUint8Array(bytes);
    if (typeof payload !== 'string' || !payload) return null;

    const parsed = JSON.parse(payload);
    if (!parsed || parsed.v !== 1) return null;
    const { ok, tape } = validateTapeInput({
      title: parsed.t,
      memory: parsed.m,
      style: parsed.s,
      corruption: parsed.c,
    });
    if (!ok) return null;
    return tape;
  } catch {
    return null;
  }
}
