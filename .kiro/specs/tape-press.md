# Tape Press — Spec

## Purpose
Right-side panel where an artist uploads a song and publishes it to The Underground in one step,
styled as a 1990s dubbing deck bolted onto the haunted machine.

## Layout
- One centered wrapper, three columns: shelf left, deck middle (remaining space), Tape Press right (~340px).
- All three panels align in height. Below 1400px the Tape Press moves under the deck.
- No clipping or horizontal scroll from 1280px to 1920px.

## Panel (top to bottom)
1. Nameplate: `TAPE PRESS`, `CC-DUB II`, badges (STEREO, DOLBY NR, TYPE II).
2. VFD display: status (OFF, READY, READING, FILE LOADED, PRESSING, PUBLISHED), song length, file name, preview key.
3. Artist name (3 to 24 letters, numbers, underscores; spaces become underscores). Saved once, reused.
4. Song title (required, max 30). Pre-filled from the file name.
5. UPLOAD key on a black control strip: mp3, wav, ogg or m4a, max 10 MB and 10 minutes.
6. About (optional, max 300): a line for the label. The ghost reads it aloud when the tape plays.
7. Tape wear (optional): CLEAN, WORN or CURSED. Default CLEAN, so a song plays as uploaded.
8. Rights checkbox: "I made this song, or I have the rights to share it." Required.
9. UPLOAD & PUBLISH key.
10. THE UNDERGROUND key.
11. Tape slot: the pressed tape slides out.

## Behavior
- The file is decoded with Tone.js before it is accepted, so corrupt files and silent files are caught, and the real length is known.
- Preview plays through Tone.js (never an HTML audio element).
- UPLOAD & PUBLISH stores the audio in IndexedDB, creates the custom tape (it appears on the shelf), and publishes it to The Underground.
- If publishing fails, the tape still exists on the shelf and the ghost says so.
- Power OFF: the panel is dim and disabled; clicking it makes the ghost point at POWER.

## Removed on purpose
Recording (PC sound and mic), the SHARE tab, share codes and receive-by-code. Uploading is simpler, safer, and lets artists share finished work.

## Testing
- Property tests for upload and duration rules, artist-name sanitizing, and tape creation.
