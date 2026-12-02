# Tape Press — Spec

## Purpose
Right-side panel for creating custom tapes and sharing them via portable codes, styled as part of the haunted deck hardware.

## Layout
- One centered wrapper, `max-width: ~1800px`.
- Three columns: shelf left, deck middle (remaining space), Tape Press right (~340px).
- All three panels align in height.
- <1400px: Tape Press moves below deck, full width; no clipping/horizontal scroll from 1280px–1920px.
- No changes to shelf/deck/ghost look or behavior.

## Panel
- Dark metal frame/border matching deck; header `TAPE PRESS` in orange Bebas Neue like `CURSED ELECTRONICS`.
- Tabs: `CREATE` and `SHARE`.
- Power OFF: whole panel dim/disabled like deck controls; clicks trigger ghost wake-to-power.

## CREATE
- Fields: title (required, max 30), memory text (max 300, live counter), music style buttons (`synthwave`, `eerie`, `static`, `radio`), corruption slider (0–100%).
- `PRINT`: short printing animation, new tape appears in next empty shelf slot with title on label. Custom tapes persist in `localStorage`.
- Validation errors shown as ghost messages. All text sanitized; no HTML injection.

## SHARE
- SEND: dropdown of my custom tapes + `SHARE` generates short code (`CC1-` prefix, compressed tape data, base64url, checksum). Show in label-printer style box with `COPY`.
- RECEIVE: paste code + `PRINT`. Valid code prints tape to shelf. Invalid/tampered code: ghost says "That code is cursed. Try another." No crashes.

## Audio / Voice
- Generated music and ghost voice read of memory are derived from tape data so same code behaves consistently. Generated music uses deterministic Tone.js synthesis from tape fields. Voice read uses browser speech when available.

## Testing
- Property-based tests: encode/decode any valid tape yields same tape; random/broken strings never throw.