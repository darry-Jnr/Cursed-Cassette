# Cursed Cassette — Design Rules

## Identity
Dark retro horror listening station. Feels like haunted vintage hardware, not a web app.

## Palette
- Background: #0a0a0f
- Primary accent: #ff6b00 (orange) — brand, active states, progress
- Secondary accent: #39ff14 (green) — power on, haunted mode
- Standby: #cc8800 (amber) — power off LED
- Surface: #1e1e22 to #2a2a2e (deck body)
- Wood: #3e2e14 to #120e06 (shelf)
- LCD: #0a1a0a background, #39ff14 text
- Danger/peak: #ff2200

## Typography
- Titles/labels: Bebas Neue, letter-spacing generous
- Monospace/LCD: VT323
- No other fonts

## Layout
- Max content width: 1800px, centered, 24px side padding
- Three columns: shelf left | gap 20px | deck middle (fills remaining space) | gap 20px | Tape Press right (~340px)
- Shelf, deck, and Tape Press align in height with matching border/surface treatment
- Below ~1400px: Tape Press moves below deck at full width; shelf+deck remain above
- No horizontal overflow ever — min-width: 0 on flex/grid children
- No clipping or horizontal scroll from 1280px to 1920px
- Desktop-first, responsive collapse at 1400px, tablet/mobile at 900px/600px

## Tape Press Panel
- Styled as a 1990s cassette dubbing deck bolted onto the right of the machine
- Brushed-metal CSS gradient panel, corner screws, recessed edge, thin separator lines
- Silkscreen-style labels: uppercase VT323, cream color, letter-spaced, good contrast
- Section flow arrows: INPUT › SOURCE › LEVEL › OUTPUT
- VFD display at top: dark glass, green monospace, scanlines, shows title/timer/REC
- MIC source: big round red button with LED that pulses while recording
- UPLOAD source: chunky square key
- Level meter: vertical LED bar (green/yellow/red) beside rec controls
- Corruption: rotary knob with tick marks, notch rotates, value shown in mini VFD readout
- PRESS TO DUB: large rectangular transport key with bevel and pressed-in state
- Tape slot at bottom: dark opening where printed tapes slide out
- One accent color: green (#39ff14). Red only for record/rec LED. No orange.

## Tape Press — SHARE Tab Layout (top to bottom)
1. SEND A TAPE section header (green, Bebas Neue)
2. Dropdown of user's custom tapes. Disabled with hint "Make a tape first" when empty.
3. SHARE button — disabled until a tape is selected
4. Label-printer strip (dark inset, green VT323 font): shows code or "- - - - -". COPY button inline. Note: "Shares the first 10 seconds."
5. Tape-ribbon divider (two reel dots + ribbon strip)
6. RECEIVE A TAPE section header
7. Text input "Paste a code here"
8. PRINT button — disabled until input has text
9. Ghost error message in red when code is invalid (< 10 chars in mock)
10. Printer slot graphic — tape slides out on PRINT (CSS animation)

## Tape Press Audio
- Audio blobs stored in IndexedDB, not localStorage. Tape metadata (title, note, style, corruption, audio id/source) stored separately in localStorage
- Sound sources: RECORD (mic, max 30s, preview/re-record), UPLOAD (mp3/wav/ogg/m4a, max 5MB), GENERATED (deterministic style)
- User audio playback runs through tape effects: hiss, wow/flutter, lowpass, dropouts driven by corruption slider
- No sound chosen: PRINT disabled with hint. Mic denied/upload failure: ghost message with what to do next

## Deck
- Dominant element — should feel like substantial vintage hardware
- Power button: rectangular metal button top-right, labeled POWER, LED dot beside it
- LCD: green phosphor scrolling ticker
- VU meter: 8 animated bars, green→orange→red gradient bottom to top
- Progress bar: filled orange, tick marks, shows time counter beside it
- Cassette window: dark recess, corner screws, cassette centered and large
- Controls: chunky mechanical buttons, 3D press on active
- Each tape tints the deck accent color when inserted (CSS variable)

## Shelf
- Physical wooden rack aesthetic
- Tapes laid flat horizontal, 2 per row, full cassette SVG visible
- Hover: tape lifts 8px, glows in its own labelAccent color
- Loaded: tape dimmed to 30% opacity, small "IN DECK" badge below (not over reels)
- Empty bottom row matches tape row height

## Atmosphere
- CRT scanlines: fixed overlay, repeating-linear-gradient, low opacity
- Vignette: radial-gradient dark edges
- Film grain: SVG feTurbulence noise overlay, opacity 0.03–0.05
- Title flicker: subtle opacity keyframe animation
- RGB glitch: ::after pseudo on .app-root, animates every ~8s
- Haunted mode: green tint on everything, stronger scanlines, cassette jitter

## Motion
- All transitions: cubic-bezier(0.34, 1.56, 0.64, 1) for springy feel
- Reel spin: CSS animation on SVG group, speed tied to playback state
- Tape insert: slides in from above, 300ms
- Tape eject: slides up and fades, 300ms
- Power on: LCD boot sequence, 420ms per message
- @media (prefers-reduced-motion: reduce): disable all animations except functional ones

## Rules
- No new npm libraries
- No inline styles except dynamic values from JS state
- No WebGL or Three.js
- .kiro directory must never be in .gitignore
- All audio through Tone.js only
- Off state = gray and disabled. Controls must have cursor: not-allowed, no hover, no glow, disabled attribute set.
- Off state keeps the full layout visible, dark and disabled. Never hide controls when power is off.
- Power LED red when on (not green). Amber when off/standby.
- No colored glows behind cassettes — neither on the shelf nor inside the deck window.
- The ghost guides the user. Every error or blocked action gets a short, funny ghost message that also says what to do next.
