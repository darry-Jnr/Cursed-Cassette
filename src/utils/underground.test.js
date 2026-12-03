import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  MAX_PUBLISHED,
  buildEntry,
  hydrateEntry,
  listingsByCreator,
  removeEntry,
  unpublishTape,
  upsertEntry,
  validatePublishInput,
} from './underground.js';
import { SEED_ENTRIES } from '../data/undergroundSeed.js';
import { generateUsername } from './profile.js';

const styleArb = fc.constantFrom('synthwave', 'eerie', 'static', 'radio');
const idArb = fc.string({ minLength: 3, maxLength: 12 }).map((s) => s.replace(/\W/g, 'x') || 'xxx');

const creatorArb = fc.record({
  id: idArb.map((s) => `u-${s}`),
  name: idArb,
});

// A tape the way Tape Press creates it: custom, with recorded or uploaded sound
const tapeArb = fc.record({
  id: idArb.map((s) => `custom-${s}`),
  title: fc.string({ minLength: 1, maxLength: 30 }).filter((s) => s.replace(/<[^>]*>/g, '').trim().length > 0),
  note: fc.string({ maxLength: 300 }),
  style: styleArb,
  corruption: fc.integer({ min: 0, max: 100 }),
  isCustom: fc.constant(true),
  audioSource: fc.constantFrom('record', 'upload'),
  audioId: idArb.map((s) => `aud-${s}`),
  audioDuration: fc.integer({ min: 1, max: 30 }),
});

describe('underground: validatePublishInput', () => {
  it('accepts any well-formed custom tape with sound and a profile', () => {
    fc.assert(
      fc.property(tapeArb, creatorArb, (tape, creator) => {
        expect(validatePublishInput(tape, creator).ok).toBe(true);
      }),
      { numRuns: 150 },
    );
  });

  it('rejects built-in tapes, tapes without sound, and missing profiles', () => {
    fc.assert(
      fc.property(tapeArb, creatorArb, (tape, creator) => {
        expect(validatePublishInput({ ...tape, isCustom: false }, creator).ok).toBe(false);
        expect(validatePublishInput({ ...tape, audioId: undefined }, creator).ok).toBe(false);
        expect(validatePublishInput({ ...tape, audioSource: 'generated' }, creator).ok).toBe(false);
        expect(validatePublishInput(tape, null).ok).toBe(false);
        expect(validatePublishInput(tape, { id: 'seed-x', name: 'nope' }).ok).toBe(false);
      }),
      { numRuns: 100 },
    );
  });
});

describe('underground: buildEntry', () => {
  it('produces a bounded, tag-free entry owned by the creator', () => {
    fc.assert(
      fc.property(tapeArb, creatorArb, (tape, creator) => {
        const entry = buildEntry(tape, creator, 1234);
        expect(entry.id).toBe(`ug-${tape.id}`);
        expect(entry.creatorId).toBe(creator.id);
        expect(entry.title.length).toBeLessThanOrEqual(30);
        expect(entry.note.length).toBeLessThanOrEqual(300);
        expect(entry.title).not.toMatch(/<[^>]*>/);
        expect(entry.note).not.toMatch(/<[^>]*>/);
        expect(entry.corruption).toBeGreaterThanOrEqual(0);
        expect(entry.corruption).toBeLessThanOrEqual(100);
      }),
      { numRuns: 200 },
    );
  });
});

describe('underground: publish and unpublish', () => {
  it('publish then unpublish by the owner returns to the starting list', () => {
    fc.assert(
      fc.property(fc.array(tapeArb, { maxLength: 6 }), tapeArb, creatorArb, (others, tape, creator) => {
        const start = others
          .filter((t) => t.id !== tape.id)
          .reduce((list, t, i) => upsertEntry(list, buildEntry(t, creator, i)), []);
        const published = upsertEntry(start, buildEntry(tape, creator, 999));
        expect(published.some((e) => e.id === `ug-${tape.id}`)).toBe(true);

        const res = removeEntry(published, `ug-${tape.id}`, creator.id);
        expect(res.ok).toBe(true);
        expect(res.entries).toEqual(start);
      }),
      { numRuns: 100 },
    );
  });

  it('only the owner can unpublish, and a refusal leaves the list untouched', () => {
    fc.assert(
      fc.property(tapeArb, creatorArb, creatorArb, (tape, owner, stranger) => {
        fc.pre(owner.id !== stranger.id);
        const list = upsertEntry([], buildEntry(tape, owner, 1));
        const res = removeEntry(list, `ug-${tape.id}`, stranger.id);
        expect(res.ok).toBe(false);
        expect(res.error).toBe('not_owner');
        expect(res.entries).toEqual(list);
      }),
      { numRuns: 100 },
    );
  });

  it('publishing the same tape twice updates it in place and keeps the original date', () => {
    fc.assert(
      fc.property(tapeArb, creatorArb, fc.string({ minLength: 1, maxLength: 20 }), (tape, creator, newTitle) => {
        fc.pre(newTitle.replace(/<[^>]*>/g, '').trim().length > 0);
        const first = upsertEntry([], buildEntry(tape, creator, 100));
        const second = upsertEntry(first, buildEntry({ ...tape, title: newTitle }, creator, 500));
        expect(second).toHaveLength(1);
        expect(second[0].publishedAt).toBe(100);
        expect(second[0].title).toBe(buildEntry({ ...tape, title: newTitle }, creator).title);
      }),
      { numRuns: 100 },
    );
  });

  it('never holds more than the cap, dropping the oldest first', () => {
    fc.assert(
      fc.property(creatorArb, fc.integer({ min: MAX_PUBLISHED + 1, max: MAX_PUBLISHED + 8 }), (creator, count) => {
        let list = [];
        for (let i = 0; i < count; i++) {
          const tape = {
            id: `custom-${i}`, title: `Tape ${i}`, note: '', style: 'eerie', corruption: 0,
            isCustom: true, audioSource: 'record', audioId: `aud-${i}`, audioDuration: 5,
          };
          list = upsertEntry(list, buildEntry(tape, creator, i));
        }
        expect(list).toHaveLength(MAX_PUBLISHED);
        expect(list.some((e) => e.id === 'ug-custom-0')).toBe(false);
        expect(list.some((e) => e.id === `ug-custom-${count - 1}`)).toBe(true);
      }),
      { numRuns: 30 },
    );
  });
});

describe('underground: hydration and listings', () => {
  it('rebuilds a published entry into a playable custom tape with the same id', () => {
    fc.assert(
      fc.property(tapeArb, creatorArb, (tape, creator) => {
        const entry = buildEntry(tape, creator, 1);
        const listing = hydrateEntry(entry);
        expect(listing).not.toBeNull();
        expect(listing.tape.id).toBe(tape.id);
        expect(listing.tape.isCustom).toBe(true);
        expect(listing.tape.audioId).toBe(tape.audioId);
        expect(listing.tape.sideA.length).toBeGreaterThan(0);
        expect(listing.isSeed).toBe(false);
      }),
      { numRuns: 100 },
    );
  });

  it('groups listings by creator without losing or inventing any', () => {
    const all = SEED_ENTRIES;
    const ids = [...new Set(all.map((l) => l.creatorId))];
    const regrouped = ids.flatMap((id) => listingsByCreator(all, id));
    expect(regrouped).toHaveLength(all.length);
    ids.forEach((id) => {
      listingsByCreator(all, id).forEach((l) => expect(l.creatorId).toBe(id));
    });
  });
});

describe('underground: seed tapes', () => {
  it('are all playable built-in tapes with audio files, flagged as seeds', () => {
    expect(SEED_ENTRIES.length).toBeGreaterThanOrEqual(6);
    SEED_ENTRIES.forEach((s) => {
      expect(s.isSeed).toBe(true);
      expect(s.creatorId.startsWith('seed-')).toBe(true);
      expect(s.id).toBe(`ug-${s.tape.id}`);
      [...s.tape.sideA, ...s.tape.sideB].forEach((t) => {
        expect(t.file).toMatch(/\.mp3$/);
        expect(t.duration).toBeGreaterThan(0);
      });
    });
  });

  it('can never be unpublished, not even by a user posing as their creator', () => {
    SEED_ENTRIES.forEach((s) => {
      const res = unpublishTape(s.id, { id: s.creatorId, name: s.creatorName });
      expect(res).toEqual({ ok: false, error: 'seed' });
    });
  });
});

describe('profile: generateUsername', () => {
  it('always yields a valid, readable username', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 1_000_000 }), (seed) => {
        let s = seed || 1;
        const rand = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
        expect(generateUsername(rand)).toMatch(/^[A-Za-z]+_\d{4}$/);
      }),
      { numRuns: 100 },
    );
  });
});
