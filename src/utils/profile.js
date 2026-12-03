// The local user's identity for The Underground. No accounts, no sign-in:
// the first visit gets a generated username, and an artist can set their own
// name once in Tape Press. It lives in localStorage.

const STORAGE_KEY = 'cursed-cassette.profile.v1';
export const MIN_NAME = 3;
export const MAX_NAME = 24;

const ADJECTIVES = ['Ghost', 'Static', 'Dead', 'Hollow', 'Rusty', 'Midnight', 'Fuzzy', 'Cursed', 'Haunted', 'Lo'];
const NOUNS = ['Tape', 'Wire', 'Reel', 'Basement', 'Signal', 'Cassette', 'Hiss', 'Mixer', 'Spool', 'Deck'];

export function generateUsername(random = Math.random) {
  const a = ADJECTIVES[Math.floor(random() * ADJECTIVES.length)];
  const n = NOUNS[Math.floor(random() * NOUNS.length)];
  const digits = String(Math.floor(random() * 9000) + 1000);
  return `${a}${n}_${digits}`;
}

// Artist names are shown as @name, so keep them to letters, numbers and underscores.
// Spaces become underscores so "Dead Wire" turns into "Dead_Wire".
export function sanitizeArtistName(raw) {
  return String(raw ?? '')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^A-Za-z0-9_]/g, '')
    .slice(0, MAX_NAME);
}

export function isValidArtistName(name) {
  return typeof name === 'string' && name.length >= MIN_NAME && name.length <= MAX_NAME
    && /^[A-Za-z0-9_]+$/.test(name);
}

function makeId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return `u-${crypto.randomUUID()}`;
  return `u-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function isValidProfile(p) {
  return !!p && typeof p.id === 'string' && p.id.startsWith('u-') && isValidArtistName(p.name);
}

function save(profile) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // storage unavailable: the profile just lasts for this session
  }
}

let cached = null;
const listeners = new Set();

// The same object is returned until the name changes, so React can subscribe to it.
export function getProfile() {
  if (cached) return cached;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidProfile(parsed)) {
        cached = { id: parsed.id, name: parsed.name };
        return cached;
      }
    }
  } catch {
    // fall through and create a fresh profile
  }
  cached = { id: makeId(), name: generateUsername() };
  save(cached);
  return cached;
}

export function subscribeProfile(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Returns { ok, error? }. The id never changes, so everything already published stays yours.
export function setProfileName(raw) {
  const name = sanitizeArtistName(raw);
  if (!isValidArtistName(name)) {
    return { ok: false, error: `Artist name needs ${MIN_NAME} to ${MAX_NAME} letters, numbers or underscores.` };
  }
  const current = getProfile();
  if (current.name === name) return { ok: true };
  cached = { id: current.id, name };
  save(cached);
  listeners.forEach((fn) => fn());
  return { ok: true };
}
