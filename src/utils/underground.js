import { createCustomTape } from './customTapes.js';
import { SEED_CREATORS, SEED_ENTRIES } from '../data/undergroundSeed.js';
import { getProfile, subscribeProfile } from './profile.js';

// The Underground store.
//
// Local-only on purpose (no backend, no accounts): published entries live in
// localStorage, audio stays in IndexedDB where Tape Press already put it.
// The UI only talks to publishTape / unpublishTape / subscribe / getSnapshot,
// so a remote implementation could replace this file later.

export const STORAGE_KEY = 'cursed-cassette.underground.v1';
export const MAX_PUBLISHED = 12;
const MAX_TITLE = 30;
const MAX_NOTE = 300;

// ── pure rules (unit-tested) ──────────────────────────────────────

function clean(text, max) {
  return String(text ?? '').replace(/<[^>]*>/g, '').trim().slice(0, max);
}

export function validatePublishInput(tape, creator) {
  const errors = [];
  if (!tape || tape.isCustom !== true) {
    errors.push('Only tapes you made in Tape Press can be shared.');
  } else {
    if (!clean(tape.title, MAX_TITLE)) errors.push('Tape needs a title.');
    const hasSound = (tape.audioSource === 'record' || tape.audioSource === 'upload')
      && typeof tape.audioId === 'string' && tape.audioId.length > 0;
    if (!hasSound) errors.push('Tape needs recorded or uploaded sound.');
  }
  if (!creator || typeof creator.id !== 'string' || !creator.id.startsWith('u-')
    || typeof creator.name !== 'string' || !creator.name) {
    errors.push('No profile to publish under.');
  }
  return { ok: errors.length === 0, errors };
}

export function buildEntry(tape, creator, now = Date.now()) {
  const corruption = Math.min(100, Math.max(0, Math.round(Number(tape.corruption) || 0)));
  const duration = Number(tape.audioDuration);
  return {
    id: `ug-${tape.id}`,
    sourceTapeId: tape.id,
    title: clean(tape.title, MAX_TITLE),
    note: clean(tape.note ?? tape.memory, MAX_NOTE),
    style: tape.style,
    corruption,
    audioSource: tape.audioSource,
    audioId: tape.audioId,
    audioDuration: Number.isFinite(duration) && duration > 0 ? duration : undefined,
    creatorId: creator.id,
    creatorName: creator.name,
    publishedAt: now,
  };
}

// Publishing the same tape again updates it in place (keeps its original date).
// Past the cap, the oldest entry drops off.
export function upsertEntry(entries, entry) {
  const existing = entries.find((e) => e.id === entry.id);
  if (existing) {
    return entries.map((e) => (e.id === entry.id ? { ...entry, publishedAt: existing.publishedAt } : e));
  }
  const next = [...entries, entry];
  if (next.length <= MAX_PUBLISHED) return next;
  const oldest = next.reduce((a, b) => (b.publishedAt < a.publishedAt ? b : a));
  return next.filter((e) => e.id !== oldest.id);
}

// Only the creator can remove their own entry.
export function removeEntry(entries, entryId, requesterId) {
  const target = entries.find((e) => e.id === entryId);
  if (!target) return { ok: false, error: 'not_found', entries };
  if (target.creatorId !== requesterId) return { ok: false, error: 'not_owner', entries };
  return { ok: true, entries: entries.filter((e) => e.id !== entryId) };
}

export function listingsByCreator(listings, creatorId) {
  return listings.filter((l) => l.creatorId === creatorId);
}

// Rebuild a stored entry into a listing carrying a playable tape.
export function hydrateEntry(entry) {
  const res = createCustomTape(
    {
      title: entry.title,
      memory: entry.note,
      style: entry.style,
      corruption: entry.corruption,
      audioSource: entry.audioSource,
      audioId: entry.audioId,
      audioDuration: entry.audioDuration,
    },
    { id: entry.sourceTapeId },
  );
  if (!res.ok) return null;
  return {
    id: entry.id,
    title: entry.title,
    note: entry.note,
    creatorId: entry.creatorId,
    creatorName: entry.creatorName,
    publishedAt: entry.publishedAt,
    isSeed: false,
    tape: res.tape,
  };
}

function isStoredEntry(e) {
  return !!e
    && typeof e.id === 'string' && typeof e.sourceTapeId === 'string'
    && typeof e.title === 'string' && typeof e.creatorId === 'string'
    && typeof e.creatorName === 'string' && Number.isFinite(e.publishedAt);
}

// ── storage ───────────────────────────────────────────────────────

function readEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isStoredEntry).slice(0, MAX_PUBLISHED) : [];
  } catch {
    return [];
  }
}

function writeEntries(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

// ── snapshot + subscription (works with useSyncExternalStore) ─────

const listeners = new Set();
let snapshot = null;
let storageListening = false;

function buildSnapshot() {
  const stored = readEntries();
  const me = getProfile();
  // Your own tapes always show your current artist name, even if you renamed after publishing
  const userListings = stored
    .map(hydrateEntry)
    .filter(Boolean)
    .map((l) => (l.creatorId === me.id ? { ...l, creatorName: me.name } : l));
  const listings = [...userListings, ...SEED_ENTRIES].sort((a, b) => b.publishedAt - a.publishedAt);

  const map = new Map(SEED_CREATORS.map((c) => [c.id, { id: c.id, name: c.name, isSeed: true }]));
  listings.forEach((l) => {
    if (!map.has(l.creatorId)) map.set(l.creatorId, { id: l.creatorId, name: l.creatorName, isSeed: false });
  });
  const creators = [...map.values()].map((c) => ({
    ...c,
    count: listings.filter((l) => l.creatorId === c.id).length,
  }));

  return { listings, creators, publishedSourceIds: new Set(stored.map((e) => e.sourceTapeId)) };
}

function invalidate() {
  snapshot = null;
  listeners.forEach((fn) => fn());
}

// Renaming yourself changes how your tapes are listed
subscribeProfile(invalidate);

export function getSnapshot() {
  if (!snapshot) snapshot = buildSnapshot();
  return snapshot;
}

export function subscribe(fn) {
  listeners.add(fn);
  if (!storageListening && typeof window !== 'undefined') {
    storageListening = true;
    // Another tab published or unpublished
    window.addEventListener('storage', (e) => {
      if (e.key === STORAGE_KEY) invalidate();
    });
  }
  return () => listeners.delete(fn);
}

// ── actions ───────────────────────────────────────────────────────

export function publishTape(tape, profile) {
  const check = validatePublishInput(tape, profile);
  if (!check.ok) return { ok: false, errors: check.errors };

  const stored = readEntries();
  const entry = buildEntry(tape, profile);
  const updated = stored.some((e) => e.id === entry.id);
  if (!writeEntries(upsertEntry(stored, entry))) {
    return { ok: false, errors: ['Could not save to this browser. Storage may be full or blocked.'] };
  }
  invalidate();
  return { ok: true, entry, updated };
}

export function unpublishTape(entryId, profile) {
  if (SEED_ENTRIES.some((s) => s.id === entryId)) return { ok: false, error: 'seed' };
  const res = removeEntry(readEntries(), entryId, profile?.id);
  if (!res.ok) return { ok: false, error: res.error };
  if (!writeEntries(res.entries)) return { ok: false, error: 'storage' };
  invalidate();
  return { ok: true };
}
