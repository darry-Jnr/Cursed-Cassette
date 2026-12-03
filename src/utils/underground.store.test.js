import { describe, it, expect, beforeEach, vi } from 'vitest';

// End-to-end through real storage: publish, discover, reload, unpublish.
// localStorage is replaced with an in-memory stand-in so this runs under node.

function installStorage() {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
    clear: () => data.clear(),
  };
}

const myTape = {
  id: 'custom-abc123',
  title: 'Basement Prayer',
  note: 'Recorded at 3am.',
  style: 'eerie',
  corruption: 80,
  isCustom: true,
  audioSource: 'record',
  audioId: 'aud-xyz',
  audioDuration: 20,
};

describe('the underground store with storage', () => {
  let store;
  let profileMod;

  // Fresh module state on every call, as if the page had just loaded
  const boot = async () => {
    vi.resetModules();
    store = await import('./underground.js');
    profileMod = await import('./profile.js');
  };

  beforeEach(async () => {
    installStorage();
    await boot();
  });

  it('starts with only the sample tapes', () => {
    const { listings } = store.getSnapshot();
    expect(listings.length).toBeGreaterThanOrEqual(6);
    expect(listings.every((l) => l.isSeed)).toBe(true);
  });

  it('a published tape shows up as a playable listing under its creator', () => {
    const me = profileMod.getProfile();
    const res = store.publishTape(myTape, me);
    expect(res.ok).toBe(true);

    const snap = store.getSnapshot();
    const mine = snap.listings.find((l) => l.creatorId === me.id);
    expect(mine).toBeTruthy();
    expect(mine.isSeed).toBe(false);
    expect(mine.tape.id).toBe(myTape.id);          // same id as the tape on the shelf
    expect(mine.tape.audioId).toBe('aud-xyz');     // same audio, nothing duplicated
    expect(mine.tape.isCustom).toBe(true);
    expect(snap.publishedSourceIds.has(myTape.id)).toBe(true);
    expect(snap.creators.find((c) => c.id === me.id)?.count).toBe(1);
  });

  it('is announced to subscribers and is newest-first', () => {
    const seen = vi.fn();
    const off = store.subscribe(seen);
    store.publishTape(myTape, profileMod.getProfile());
    expect(seen).toHaveBeenCalled();
    expect(store.getSnapshot().listings[0].tape.id).toBe(myTape.id);
    off();
  });

  it('survives a page reload with the same username', async () => {
    const before = profileMod.getProfile();
    store.publishTape(myTape, before);

    await boot();
    const after = profileMod.getProfile();
    expect(after).toEqual(before);
    expect(store.getSnapshot().listings.some((l) => l.tape.id === myTape.id)).toBe(true);
  });

  it('unpublish removes only the listing, and only for the owner', async () => {
    const me = profileMod.getProfile();
    store.publishTape(myTape, me);
    const entryId = `ug-${myTape.id}`;

    const stranger = { id: 'u-someone-else', name: 'Someone_1234' };
    expect(store.unpublishTape(entryId, stranger)).toEqual({ ok: false, error: 'not_owner' });
    expect(store.getSnapshot().listings.some((l) => l.id === entryId)).toBe(true);

    expect(store.unpublishTape(entryId, me)).toEqual({ ok: true });
    expect(store.getSnapshot().listings.some((l) => l.id === entryId)).toBe(false);
    expect(store.getSnapshot().publishedSourceIds.has(myTape.id)).toBe(false);

    await boot();
    expect(store.getSnapshot().listings.some((l) => l.id === entryId)).toBe(false);
  });

  it('ignores corrupted storage instead of crashing', async () => {
    localStorage.setItem(store.STORAGE_KEY, '{"not":"an array"');
    await boot();
    expect(store.getSnapshot().listings.every((l) => l.isSeed)).toBe(true);

    localStorage.setItem(store.STORAGE_KEY, JSON.stringify([{ id: 1 }, null, 'x']));
    await boot();
    expect(store.getSnapshot().listings.every((l) => l.isSeed)).toBe(true);
  });

  it('shows your new artist name on tapes you published before renaming', () => {
    const me = profileMod.getProfile();
    store.publishTape(myTape, me);
    expect(store.getSnapshot().listings.find((l) => l.tape.id === myTape.id).creatorName).toBe(me.name);

    const seen = vi.fn();
    store.subscribe(seen);
    profileMod.setProfileName('Dead Wire');
    expect(seen).toHaveBeenCalled();

    const snap = store.getSnapshot();
    const mine = snap.listings.find((l) => l.tape.id === myTape.id);
    expect(mine.creatorId).toBe(me.id);
    expect(mine.creatorName).toBe('Dead_Wire');
    expect(snap.creators.find((c) => c.id === me.id).name).toBe('Dead_Wire');
  });

  it('refuses to publish a tape without sound', () => {
    const res = store.publishTape({ ...myTape, audioId: undefined }, profileMod.getProfile());
    expect(res.ok).toBe(false);
    expect(store.getSnapshot().listings.every((l) => l.isSeed)).toBe(true);
  });
});
