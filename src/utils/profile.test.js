import { describe, it, expect, beforeEach, vi } from 'vitest';
import fc from 'fast-check';
import { sanitizeArtistName, isValidArtistName, MIN_NAME, MAX_NAME } from './profile.js';

function installStorage() {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { data.set(k, String(v)); },
    removeItem: (k) => { data.delete(k); },
    clear: () => data.clear(),
  };
}

describe('artist names', () => {
  it('sanitizing always yields only letters, numbers and underscores, within the limit', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 80 }), (raw) => {
        const name = sanitizeArtistName(raw);
        expect(name).toMatch(/^[A-Za-z0-9_]*$/);
        expect(name.length).toBeLessThanOrEqual(MAX_NAME);
      }),
      { numRuns: 300 },
    );
  });

  it('turns spaces into underscores and strips everything else', () => {
    expect(sanitizeArtistName('  Dead Wire  ')).toBe('Dead_Wire');
    expect(sanitizeArtistName('<b>Ghost</b>!')).toBe('bGhostb');
    expect(sanitizeArtistName('DJ  Hiss')).toBe('DJ_Hiss');
  });

  it('is valid only when the sanitized name has 3 to 24 characters', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 60 }), (raw) => {
        const name = sanitizeArtistName(raw);
        expect(isValidArtistName(name)).toBe(name.length >= MIN_NAME);
      }),
      { numRuns: 200 },
    );
    expect(isValidArtistName('ab')).toBe(false);
    expect(isValidArtistName('abc')).toBe(true);
    expect(isValidArtistName('has space')).toBe(false);
  });
});

describe('the saved profile', () => {
  let profile;

  beforeEach(async () => {
    installStorage();
    vi.resetModules();
    profile = await import('./profile.js');
  });

  it('is created once and is stable between calls', () => {
    const a = profile.getProfile();
    expect(a.id.startsWith('u-')).toBe(true);
    expect(profile.getProfile()).toBe(a);
  });

  it('can be renamed, keeps its id, and survives a reload', async () => {
    const before = profile.getProfile();
    expect(profile.setProfileName('Dead Wire')).toEqual({ ok: true });
    const after = profile.getProfile();
    expect(after.name).toBe('Dead_Wire');
    expect(after.id).toBe(before.id);

    vi.resetModules();
    const reloaded = await import('./profile.js');
    expect(reloaded.getProfile()).toEqual(after);
  });

  it('tells subscribers about a rename, but not about a no-op', () => {
    const seen = vi.fn();
    profile.subscribeProfile(seen);
    profile.setProfileName('First_Name');
    expect(seen).toHaveBeenCalledTimes(1);
    profile.setProfileName('First_Name');
    expect(seen).toHaveBeenCalledTimes(1);
  });

  it('refuses a bad name and leaves the profile as it was', () => {
    const before = profile.getProfile();
    const res = profile.setProfileName('a!');
    expect(res.ok).toBe(false);
    expect(res.error).toBeTruthy();
    expect(profile.getProfile()).toBe(before);
  });
});
