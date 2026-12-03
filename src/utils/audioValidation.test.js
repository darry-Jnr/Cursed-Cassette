import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import {
  validateUploadFile,
  validateAudioDuration,
  MAX_AUDIO_BYTES,
  MAX_AUDIO_SECONDS,
} from './audioValidation.js';

const allowedExtArb = fc.constantFrom('.mp3', '.wav', '.ogg', '.m4a');
const badExtArb = fc.constantFrom('.exe', '.txt', '.png', '.js', '.html', '.zip');

describe('audioValidation', () => {
  it('accepts valid upload files within size and allowed extension', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s)),
        allowedExtArb,
        fc.integer({ min: 1, max: MAX_AUDIO_BYTES }),
        (base, ext, size) => {
          const file = { name: `${base}${ext}`, type: 'audio/mpeg', size };
          const res = validateUploadFile(file);
          expect(res.ok).toBe(true);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('rejects upload files over max size', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s)),
        allowedExtArb,
        fc.integer({ min: MAX_AUDIO_BYTES + 1, max: MAX_AUDIO_BYTES * 3 }),
        (base, ext, size) => {
          const file = { name: `${base}${ext}`, type: 'audio/mpeg', size };
          const res = validateUploadFile(file);
          expect(res.ok).toBe(false);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('rejects upload files with disallowed type and extension', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s)),
        badExtArb,
        fc.integer({ min: 1, max: MAX_AUDIO_BYTES }),
        (base, ext, size) => {
          const file = { name: `${base}${ext}`, type: 'application/octet-stream', size };
          const res = validateUploadFile(file);
          expect(res.ok).toBe(false);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('accepts song lengths in the valid range', () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0.001, max: MAX_AUDIO_SECONDS, noNaN: true, noDefaultInfinity: true }),
        (sec) => {
          expect(validateAudioDuration(sec).ok).toBe(true);
        },
      ),
      { numRuns: 200 },
    );
  });

  it('rejects empty, endless or nonsense song lengths', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.double({ max: 0, noNaN: true, noDefaultInfinity: true }),
          fc.double({ min: Math.fround(MAX_AUDIO_SECONDS + 0.001), max: 100000, noNaN: true, noDefaultInfinity: true }),
          fc.constant(NaN),
          fc.constant(Infinity),
          fc.constant(-Infinity),
        ),
        (sec) => {
          expect(validateAudioDuration(sec).ok).toBe(false);
        },
      ),
      { numRuns: 200 },
    );
  });
});
