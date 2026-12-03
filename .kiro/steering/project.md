# Cursed Cassette — Steering Document

## Project Identity
This is a Kiroween 2026 hackathon submission. The app is a haunted retro 1980s cassette mixtape player built with React + Vite + Tone.js. Every decision should prioritize visual polish, spooky atmosphere, and working audio mechanics over feature breadth.

## Code Style
- React functional components only, no class components
- One component per file, named to match the filename
- CSS Modules or plain CSS files co-located with components
- No inline styles except for dynamic values (e.g. reel rotation angle from state)
- All animation via CSS keyframes or SVG animateTransform — no JS animation libraries

## SVG Cassette Rules
- The cassette SVG must look 3D using layered polygons (front face, top edge, side edge)
- Reels must be SVG circles with spoke lines that visually rotate during playback
- The tape ribbon must be an SVG path that shifts between reels as playback progresses
- Never flatten the cassette to a plain rectangle — depth is core to the visual identity

## Audio Rules
- All audio goes through Tone.js — do not use HTMLAudioElement directly
- Haunted Mode must use Tone.js PitchShift and Vibrato effects, not just CSS tricks
- Playback position must be tracked and exposed for reel animation sync
- Tracks live in /public/tracks/ as MP3 files

## Atmosphere Rules
- The app must feel like a haunted object, not a music app with a Halloween skin
- CRT scanline overlay is required on the full app
- Haunted Mode must visibly change the color palette (green tint) and add CSS jitter
- Button clicks must feel mechanical — use CSS active state transforms (translateY + box-shadow collapse)

## What NOT to Do
- Do not add Three.js, Spline, or any WebGL library
- Do not add a backend or database — the app is static. The only server code is the optional `/api/ghost` function, and the ghost works without it. User data stays in localStorage and IndexedDB
- Do not add user authentication
- Do not add mobile-specific layouts (desktop-first for the demo)
- Do not remove the /.kiro directory or add it to .gitignore
