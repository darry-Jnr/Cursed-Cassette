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

> **Do not record copyrighted music for demos.** Use royalty-free or CC0 audio only. The included tracks are sourced from Freesound.org under CC0 licenses.

## Stack
- React 19 + Vite 8
- Tone.js 15 (audio engine, Haunted Mode effects)
- Pure CSS + SVG (no WebGL, no 3D library)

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
