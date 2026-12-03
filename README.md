# Cursed Cassette

A haunted 1980s cassette mixtape player built for the Kiroween 2026 hackathon.

## Features
- Cassette shelf with 5 pre-loaded spooky tapes
- Retro cassette deck with animated reels, VU meter, LCD ticker
- Haunted Mode — pitch warble, vibrato, green tint
- Tape Press — upload your own song, name it, and publish it in one step
- The Underground — a local mixtape exchange: publish your tapes, browse sample tapes and creators, load any tape on the deck. Everything is stored in your browser (no accounts, no server)
- Ghost Guide — contextual ghost messages for every error and interaction

## Uploading your music
Open the Tape Press on the right (power the deck on first), pick an MP3, WAV, OGG or M4A (up to 10 MB and 10 minutes), set your artist name and a title, tick the rights box, and press **UPLOAD & PUBLISH**. The tape lands on your shelf and in The Underground. Your song is stored in your browser, so it is only audible on this device.

> **Only upload music you made or have the rights to share.** Do not use copyrighted music in demos.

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
