# Cursed Cassette — Project Spec

## Overview
Cursed Cassette is a haunted 1980s cassette mixtape player for the browser. It brings physical cassette tapes back to life with CSS/SVG pseudo-3D visuals, animated reels and a Tone.js audio engine. A "Haunted Mode" warps playback. A ghost guides the user. Users can upload their own songs and publish them to a local mixtape exchange.

Hackathon category: Costume Contest (Resurrection also fits).

Related specs:
- `ghost-guide.md`: the ghost that reacts to every action and error
- `tape-press.md`: upload-only panel for adding your own music
- `the-underground.md`: local mixtape exchange

## Stack
- React 19 + Vite 8
- Tone.js 15 (all audio, effects)
- Plain CSS + SVG (no WebGL, no 3D library)
- Static app on Vercel. The only server code is the optional `/api/ghost` function (needs `GROQ_API_KEY`; the ghost has built-in fallback lines)

## Components

### TapeShelf
- Wooden rack, tapes laid flat, 2 per row, full cassette SVG visible
- Hover lifts a tape 8px. A loaded tape is dimmed with an "IN DECK" badge
- Shows the 5 built-in tapes plus the user's own tapes

### CassetteTape (SVG)
- Layered polygons for depth: front face, top edge, side edge
- Two reels with spokes that rotate while playing
- A tape ribbon path that moves between reels as the song plays

### CassetteDeck
- Dominant hardware element with POWER, LCD ticker, VU meter, progress bar and a cassette window
- Off state keeps the full layout visible, dimmed and disabled
- Power-on runs an LCD boot sequence

### DeckControls
- Chunky mechanical buttons with a pressed state: Play, Pause, Stop/Eject, Rewind, Fast Forward, Flip Side, Haunted
- Disabled with `cursor: not-allowed` when the deck is off

### useAudioEngine
- Wraps Tone.js `Player`. No `HTMLAudioElement`
- Plays MP3 files from `/public/tracks/` and user audio decoded from IndexedDB
- Exposes play, pause, stop, rewind, fast forward and flip, and tracks playback position for reel sync

### Haunted Mode
- Tone.js `PitchShift` and `Vibrato` plus a slower playback rate
- Green tint on the whole app, stronger scanlines, cassette jitter

### Tape Press and The Underground
See `tape-press.md` and `the-underground.md`.

## Built-in Tapes
Five tapes, each with one MP3 per side (Pixabay music, see `CREDITS.md`):
Midnight Drive, The Witching Hour, Ghost Static, Phantom Frequencies, Dead Air.

## Visual Design
See `.kiro/steering/design.md` for palette, typography, layout and motion rules.

## Constraints
- No backend, database or auth. User data lives in localStorage and IndexedDB
- Desktop-first (1280 px and up)
- Respect `prefers-reduced-motion`
- `/.kiro` is committed and never in `.gitignore`

## Submission Checklist
- [x] `/.kiro` committed to GitHub (not in `.gitignore`)
- [x] Open source license in repo root (MIT)
- [x] Public GitHub repo
- [ ] Working app URL (Vercel)
- [ ] Demo video (under 3 min, public on YouTube)
- [ ] Devpost write-up on Kiro usage
