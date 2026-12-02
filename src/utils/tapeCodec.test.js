import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { Buffer } from 'node:buffer';
import { encodeTape, decodeTape, normalizeTapeInput, validateTapeInput } from './tapeCodec.js';

const styleArb = fc.constantFrom('synthwave', 'eerie', 'static', 'radio');

const validTapeArb = fc.record({
  title: fc.string({ minLength: 1, maxLength: 30 }).filter(s => s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().length > 0),
  memory: fc.string({ maxLength: 300 }),
  style: styleArb,
  corruption: fc.integer({ min: 0, max: 100 }),
});

describe('tapeCodec', () => {
  it('round-trips any valid tape to its normalized form', () => {
    fc.assert(
      fc.property(validTapeArb, (input) => {
        const normalized = normalizeTapeInput(input);
        const code = encodeTape(input);
        expect(code).toBeTruthy();
        expect(typeof code).toBe('string');
        expect(code.startsWith('CC1-')).toBe(true);

        const decoded = decodeTape(code);
        expect(decoded).toEqual(normalized);
      }),
      { numRuns: 200 },
    );
  });

  it('encode returns null for invalid tapes (missing title)', () => {
    fc.assert(
      fc.property(
        fc.record({
          title: fc.constantFrom('', '   ', '\n\t', '<b></b>'),
          memory: fc.string({ maxLength: 300 }),
          style: styleArb,
          corruption: fc.integer({ min: 0, max: 100 }),
        }),
        (input) => {
          expect(encodeTape(input)).toBeNull();
        },
      ),
      { numRuns: 50 },
    );
  });

  it('decode never throws on random/broken strings', () => {
    fc.assert(
      fc.property(fc.string(), (s) => {
        let result;
        expect(() => { result = decodeTape(s); }).not.toThrow();
        // result is either null or a valid normalized tape
        if (result !== null) {
          const v = validateTapeInput(result);
          expect(v.ok).toBe(true);
          expect(result).toEqual(v.tape);
        }
      }),
      { numRuns: 300 },
    );
  });

  it('decode never throws on arbitrary values coerced as strings/garbage', () => {
    fc.assert(
      fc.property(
        fc.oneof(
          fc.string(),
          fc.uint8Array().map(bytes => `CC1-abc.${Buffer.from(bytes).toString('base64url')}`),
          fc.constantFrom(null, undefined, 0, 1, true, false, {}, [], 'CC1-', 'CC1-x.', 'CC1-x.y'),
        ),
        (value) => {
          expect(() => decodeTape(value)).not.toThrow();
        },
      ),
      { numRuns: 200 },
    );
  });

  it('tampered code fails checksum and returns null', () => {
    const input = { title: 'Test Tape', memory: 'hello', style: 'synthwave', corruption: 10 };
    const code = encodeTape(input);
    expect(code).toBeTruthy();
    // Tamper with body
    const dot = code.indexOf('.');
    const tampered = code.slice(0, dot + 1) + 'A' + code.slice(dot + 2);
    expect(decodeTape(tampered)).toBeNull();
  });
});