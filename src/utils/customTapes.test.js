import { describe, it, expect } from 'vitest';
import { createCustomTape } from './customTapes.js';
import { MAX_AUDIO_SECONDS } from './audioValidation.js';

const base = { title: 'Basement Prayer', memory: 'Recorded at 3am.', style: 'eerie', corruption: 0 };

describe('createCustomTape', () => {
  it('builds a playable tape from an uploaded song, one track per side', () => {
    const res = createCustomTape({ ...base, audioSource: 'upload', audioId: 'aud-1', audioDuration: 187 });
    expect(res.ok).toBe(true);
    expect(res.tape.isCustom).toBe(true);
    expect(res.tape.audioId).toBe('aud-1');
    expect(res.tape.sideA).toHaveLength(1);
    expect(res.tape.sideB).toHaveLength(1);
    expect(res.tape.sideA[0].title).toBe('Basement Prayer');
    expect(res.tape.audioDuration).toBe(187);
  });

  it('keeps full-length songs, up to the limit', () => {
    const long = createCustomTape({ ...base, audioSource: 'upload', audioId: 'aud-2', audioDuration: 400 });
    expect(long.tape.audioDuration).toBe(400);
    const tooLong = createCustomTape({ ...base, audioSource: 'upload', audioId: 'aud-3', audioDuration: 99999 });
    expect(tooLong.tape.audioDuration).toBe(MAX_AUDIO_SECONDS);
  });

  it('refuses a tape with no sound, or with a source that no longer exists', () => {
    expect(createCustomTape({ ...base, audioSource: 'upload' }).ok).toBe(false);
    expect(createCustomTape({ ...base, audioId: 'aud-4' }).ok).toBe(false);
    expect(createCustomTape({ ...base, audioSource: 'generated', audioId: 'aud-5' }).ok).toBe(false);
  });

  it('is deterministic for the same input and honors a given id', () => {
    const input = { ...base, audioSource: 'upload', audioId: 'aud-6', audioDuration: 30 };
    expect(createCustomTape(input).tape.id).toBe(createCustomTape(input).tape.id);
    expect(createCustomTape(input, { id: 'custom-fixed' }).tape.id).toBe('custom-fixed');
  });
});
