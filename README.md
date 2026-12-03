# Cursed Cassette

A haunted 1980s cassette mixtape player built for the Kiroween 2026 hackathon.

## Features
- Cassette shelf with 5 pre-loaded spooky tapes
- Retro cassette deck with animated reels, VU meter, LCD ticker
- Haunted Mode — pitch warble, vibrato, green tint
- Tape Press — record PC audio, upload files, create and publish custom tapes
- The Underground — a local mixtape exchange: publish your tapes, browse sample tapes and creators, load any tape on the deck. Everything is stored in your browser (no accounts, no server)
- Ghost Guide — contextual ghost messages for every error and interaction

## Recording
The Tape Press records PC sound via `getDisplayMedia`. When you press REC, pick the browser tab that is playing music. Use Chrome and tick **Share tab audio** in the system dialog.

> **Do not record copyrighted music for demos.** Use royalty-free or CC0 audio only.

## Music and license
The code is MIT licensed (see `LICENSE`). The audio is not: the nine songs in `public/tracks/` and the sounds in `public/sounds/` stay under their original licenses and are credited in [`CREDITS.md`](CREDITS.md). Please do not extract and redistribute them.

## Stack
- React 19 + Vite 8
- Tone.js 15 (audio engine, Haunted Mode effects)
- Pure CSS + SVG (no WebGL, no 3D library)
- Everything runs in the browser. The only server code is the optional `/api/ghost` function (needs `GROQ_API_KEY`; the ghost falls back to built-in lines without it)

## Development
```bash
npm install
npm run dev
```

## Build
```bash
npm run build
```

## Tests
```bash
npm test
```
