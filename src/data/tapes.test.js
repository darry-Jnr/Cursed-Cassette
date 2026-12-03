import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_SONGS, TAPES } from './tapes.js';
import { SEED_ENTRIES } from './undergroundSeed.js';

const TRACKS_DIR = fileURLToPath(new URL('../../public/tracks', import.meta.url));

describe('built-in tapes', () => {
  it('have unique ids and at least one track on each side', () => {
    const ids = TAPES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    TAPES.forEach((t) => {
      expect(t.sideA.length).toBeGreaterThan(0);
      expect(t.sideB.length).toBeGreaterThan(0);
    });
  });

  it('only point at audio files that exist (including the sample tapes)', () => {
    const tapes = [...TAPES, ...SEED_ENTRIES.map((s) => s.tape)];
    tapes.forEach((tape) => {
      [...tape.sideA, ...tape.sideB].forEach((t) => {
        expect(t.file, `${tape.title}: ${t.title}`).toMatch(/\.mp3$/);
        expect(existsSync(resolve(TRACKS_DIR, t.file)), `${t.file} is missing from public/tracks`).toBe(true);
        expect(t.duration).toBeGreaterThan(0);
        expect(t.title).toBeTruthy();
        expect(t.artist).toBeTruthy();
      });
    });
  });

  it('leave no unused audio behind in public/tracks', () => {
    const used = new Set(ALL_SONGS.map((s) => s.file));
    const onDisk = readdirSync(TRACKS_DIR).filter((f) => !f.startsWith('.'));
    expect(onDisk.sort()).toEqual([...used].sort());
  });
});
