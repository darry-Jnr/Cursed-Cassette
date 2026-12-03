# Cursed Cassette

A haunted 1980s cassette mixtape player built for the Kiroween 2026 hackathon (Costume Contest category). Built with Kiro: specs, steering docs and hooks are in [`.kiro/`](.kiro).

## Features
- Cassette shelf with 5 pre-loaded spooky tapes
- Retro cassette deck with animated reels, VU meter, LCD ticker
- Haunted Mode: pitch warble, vibrato, green tint (Tone.js PitchShift and Vibrato)
- Tape Press: upload your own song, name it, and publish it in one step
- The Underground: a local mixtape exchange. Publish your tapes, browse sample tapes and creators, load any tape on the deck. Everything is stored in your browser (no accounts, no server)
- Ghost Guide: a ghost with a short message for every error and interaction

## Try it
1. Press **POWER** on the deck.
2. Click a tape on the shelf to load it, then press **PLAY**.
3. Switch on **HAUNTED** to hear the tape warp.
4. Open the **Tape Press** on the right to upload your own song, then find it in **The Underground**.

Use desktop Chrome at 1280 px wide or more. Click once on the page first so the browser allows audio.

## Uploading your music
Open the Tape Press on the right (power the deck on first), pick an MP3, WAV, OGG or M4A (up to 10 MB and 10 minutes), set your artist name and a title, tick the rights box, and press **UPLOAD & PUBLISH**. The tape lands on your shelf and in The Underground. Your song is stored in your browser, so it is only audible on this device.

> **Only upload music you made or have the rights to share.** Do not use copyrighted music in demos.

## Stack
- React 19 + Vite 8
- Tone.js 15 (audio engine, Haunted Mode effects)
- Pure CSS + SVG (no WebGL, no 3D library)
- Everything runs in the browser. The only server code is the optional `/api/ghost` function (needs `GROQ_API_KEY`; the ghost falls back to built-in lines without it)

## Run locally
Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

The ghost works without any setup. To enable AI-written ghost lines, copy `.env.example` to `.env.local` and set `GROQ_API_KEY`. The `/api/ghost` function runs on Vercel, so use `vercel dev` to try it locally.

## Build and test
```bash
npm run build
npm test
```

## Deploy (Vercel)
1. Import the GitHub repo in Vercel. The Vite preset works as is (build `npm run build`, output `dist`).
2. Optional: add the environment variable `GROQ_API_KEY`. Without it the ghost uses its built-in lines.
3. Deploy.

## Licenses
Code: [MIT](LICENSE). The music in `public/tracks/` is **not** MIT. See [CREDITS.md](CREDITS.md).
