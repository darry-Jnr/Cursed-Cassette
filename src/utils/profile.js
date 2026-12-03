// The local user's identity for The Underground. No accounts, no sign-in:
// the first visit gets a generated username that is kept in localStorage.

const STORAGE_KEY = 'cursed-cassette.profile.v1';

const ADJECTIVES = ['Ghost', 'Static', 'Dead', 'Hollow', 'Rusty', 'Midnight', 'Fuzzy', 'Cursed', 'Haunted', 'Lo'];
const NOUNS = ['Tape', 'Wire', 'Reel', 'Basement', 'Signal', 'Cassette', 'Hiss', 'Mixer', 'Spool', 'Deck'];

export function generateUsername(random = Math.random) {
  const a = ADJECTIVES[Math.floor(random() * ADJECTIVES.length)];
  const n = NOUNS[Math.floor(random() * NOUNS.length)];
  const digits = String(Math.floor(random() * 9000) + 1000);
  return `${a}${n}_${digits}`;
}

function makeId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return `u-${crypto.randomUUID()}`;
  return `u-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

function isValidProfile(p) {
  return !!p
    && typeof p.id === 'string' && p.id.startsWith('u-')
    && typeof p.name === 'string' && /^[A-Za-z0-9_]{3,24}$/.test(p.name);
}

let cached = null;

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
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cached));
  } catch {
    // storage unavailable: the profile just lasts for this session
  }
  return cached;
}
