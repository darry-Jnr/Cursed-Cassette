# Ghost Guide — Spec

## Purpose
A small ghost guide that helps users when actions are blocked or unclear, while preserving the haunted-hardware vibe. Messages come from `/api/ghost` (Groq) with a 1500ms timeout and local fallback lines when AI is unavailable/invalid.

## Home & visuals
- Home anchor: existing haunted toggle ghost icon on the right side of the deck (`.cassette-deck__haunted-toggle` 👻).
- GhostGuide renders an absolute-positioned floating ghost + speech bubble inside the deck. It never changes layout or on/off visuals.
- `pointer-events: none` on ghost and bubble; bubble placed to avoid covering controls/cassette window.

## Behavior

### 1. Wake-up hint (main)
- Trigger: power is OFF and user clicks a shelf tape, a disabled transport button/control area, or the deck.
- Ghost floats smoothly (~800ms) from home to the POWER button, stops next to it, and shows a speech bubble.
- POWER button pulses red once or twice (temporary class/animation; no layout change).
- Bubble messages (random, short):
  - "Psst... wake me up first."
  - "The dead need power too."
  - "Press POWER. I'll wait."
  - "I can't play in the dark."
- After ~3s, or when user presses POWER, ghost floats back home and bubble disappears.

### 2. Power on
- On power-on complete: ghost says "I'm awake... barely." then auto-hides and goes quiet.

### 3. Context hints (once per situation)
- Power on, no tape in deck: "Pick a tape from the shelf."
- Tape inserted, not playing: "Press PLAY, if you dare."
- Tape finished: "Side A is over. Try FLIP."
- Invalid share code (later): "That code is cursed. Try another."

## Rules
- No blocking controls; no overlap over cassette window.
- Smooth float with slight bob; `prefers-reduced-motion`: fade instead of float.
- Bubbles: text only, 1 line, auto-hide, never stack.
- One `GhostGuide` component with a small message/hint registry for easy extension.
- Do not change layout or existing on/off visuals.
