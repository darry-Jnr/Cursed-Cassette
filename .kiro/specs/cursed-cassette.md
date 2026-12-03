# Cursed Cassette — Project Spec

## Overview
Cursed Cassette is a retro, haunted 1980s cassette mixtape player web app. It brings physical cassette tapes back to life in the browser using CSS/SVG pseudo-3D visuals, animated reels, and a Tone.js audio engine with a "Haunted Mode" that warps playback.

## Stack
- React 19 + Vite 8
- Tone.js 15 (audio engine, effects)
- Pure CSS + SVG (no 3D library)
- Deployed on Vercel

## Components

### 1. TapeShelf
- Displays 5 pre-loaded cassette tapes standing upright on a shelf
- Each tape has a unique label, color, and track list (Side A / Side B)
- Tapes use CSS perspective transform to show spine + front face
- Clicking a tape triggers a pick-up animation (rotateX + translateY) and loads it into the deck

### 2. CassetteTape (SVG)
- SVG component rendering the full cassette face
- Layers: body, top/bottom/side edges for 3D depth illusion, tape window cutout, two reels, label area
- Reels animate with SVG animateTransform (rotate) while playing
- Ribbon SVG path shifts from left reel to right reel as Side A plays, reverses for Side B

### 3. CassetteDeck
- Central retro deck UI
- Accepts a loaded tape and displays it in the deck window
- Shows current track name, side (A/B), and playback progress
- Mechanical button row: Play, Pause, Stop/Eject, Rewind, Fast Forward, Flip Side

### 4. DeckControls
- Chunky CSS 3D buttons with box-shadow depth
- Buttons trigger actions on the audio engine and reel animation
- Flip Side swaps between Side A and Side B tracks and reverses reel direction

### 5. AudioEngine (hook: useAudioEngine)
- Wraps Tone.js Player
- Loads pre-bundled MP3 tracks from /public/tracks/
- Exposes: play, pause, stop, rewind, fastForward, setPlaybackRate
- Tracks playback position and emits progress for reel animation sync

### 6. HauntedMode (toggle)
- Toggle button on the deck
- When ON: slows playback rate to 0.85, applies Tone.js PitchShift (-1 semitone) and Vibrato effect
- Adds CSS filter flicker and subtle skewX jitter on the cassette SVG
- Toggles a `haunted` class on the root for global color shift (green tint)

## Pre-loaded Tapes

| Tape | Color | Side A | Side B |
|------|-------|--------|--------|
| Midnight Drive | Deep purple | 2 synth tracks | 2 synth tracks |
| The Witching Hour | Blood red | 2 synth tracks | 2 synth tracks |
| Ghost Static | Sickly green | 2 synth tracks | 2 synth tracks |
| Phantom Frequencies | Dark teal | 2 synth tracks | 2 synth tracks |
| Dead Air | Charcoal | 2 synth tracks | 2 synth tracks |

Tracks are royalty-free CC0 synth loops sourced from Freesound.org.

## Visual Design
- Background: #0a0a0f (near black)
- Cassette body: #1a1a2e (dark charcoal plastic)
- Label: aged cream #f5e6c8
- Accent glow: amber #ff6b00
- Haunted Mode accent: sickly green #39ff14
- Fonts: VT323 (track names), Bebas Neue (deck labels)
- CRT scanline overlay on the whole app via CSS pseudo-element

## File Structure
```
src/
  components/
    TapeShelf.jsx
    CassetteTape.jsx
    CassetteDeck.jsx
    DeckControls.jsx
    HauntedModeToggle.jsx
  hooks/
    useAudioEngine.js
  data/
    tapes.js        ← tape definitions (name, color, tracks)
  styles/
    global.css
    cassette.css
    deck.css
public/
  tracks/           ← MP3 files
.kiro/
  specs/
    cursed-cassette.md
  steering/
    project.md
  hooks/
    identity-check-on-save.json
    guard-kiro-gitignore.json
```

## Submission Checklist
- [ ] /.kiro directory committed to GitHub (NOT in .gitignore)
- [ ] Open source license file in repo root
- [ ] Working app URL (Vercel deployment)
- [ ] Public GitHub repo
- [ ] Demo video (≤3 min, YouTube)
- [ ] Devpost write-up on Kiro usage
