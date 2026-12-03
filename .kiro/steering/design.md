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
- Light silver brushed-metal faceplate built from CSS gradients (fine vertical grain, soft top highlight, darker bottom edge)
- Thin teal stripe across the top edge; four corner screws; recessed edges; no images or libraries
- Black control strip behind the source keys, with a small SOURCE silkscreen label
- Silkscreen-style labels: uppercase VT323, dark ink on silver, letter-spaced, high contrast
- One merged VFD window at the top (no separate recorder box). Shows status (OFF / READY / REC / FILE LOADED / SHARE MODE), timer (with / 0:30 while recording), a detail line (PC SOUND / PC + MIC / MIC INPUT / file name), and a 16-segment level meter
- VFD style: dark recessed glass, blue-green digits with soft glow, subtle scanlines
- REC source: big round red PC SOUND key is the only record button — press to start, press again to stop; LED pulses while recording
- MIC switch: vertical physical slide switch beside the REC key, OFF at top / ON at bottom, small LED (green ON, dark OFF), silkscreen OFF/ON on the track. OFF by default
- UPLOAD source: chunky cream key that opens the file picker directly on click (hidden file input). No separate Browse row; chosen file name appears in the VFD detail line
- Tape wear: 3-position slide switch labeled CLEAN / WORN / CURSED mapped to roughly 0 / 35 / 80 percent corruption. Default WORN. No knob or numeric readout
- Keys: large chunky raised bevels with a pressed-in state, bold uppercase labels at 13px or larger
- Small silkscreen badges on the nameplate: STEREO, DOLBY NR, TYPE II
- PRESS TO DUB: large rectangular transport key with bevel and pressed-in state
- Tape slot at bottom: dark opening where printed tapes slide out
- Panel height matches the deck; flex layout absorbs spare height so there is no empty box or dead area
- One accent color: green/teal (active states, LEDs, VFD). Red only for record. No orange.
- Power off: display goes dark, keys dim and are disabled, ghost-on-click behavior still applies

## Tape Press — SHARE Tab Layout (top to bottom)
1. PUBLISH A TAPE section header (green, Bebas Neue)
2. Dropdown of user's custom tapes. Disabled with hint "Make a tape first" when empty.
3. PUBLISH button (UPDATE LISTING when already published) — disabled until a tape is selected. Publishes to The Underground, replacing the old share-code flow
4. Label-printer strip (dark inset, green VT323 font): shows "LIVE · @username" or "- - - - -". OPEN button inline opens The Underground. Note: "Posting as @username. Shares the whole tape."
5. Tape-ribbon divider (two reel dots + ribbon strip)
6. RECEIVE A TAPE section header
7. Text input "Paste a code here"
8. PRINT button — disabled until input has text
9. Ghost error message in red when code is invalid (< 10 chars in mock)
10. Printer slot graphic — tape slides out on PRINT (CSS animation)

## Tape Press Audio
- Audio blobs stored in IndexedDB, not localStorage. Tape metadata (title, note, style, corruption, audio id/source) stored separately in localStorage
- Sound sources: RECORD (PC sound via getDisplayMedia + optional MIC mix), UPLOAD (mp3/wav/ogg/m4a, max 5MB)
- RECORD uses getDisplayMedia({ video:true, audio:true }), video track stopped immediately. Mic opened lazily via getUserMedia only when MIC switch is ON
- Mic switch is a physical slide switch (OFF default). Can be toggled during recording. Uses GainNode (0/1) to mix mic into the signal without reopening the stream
- Mic switch style: vertical dark inset track, rounded metal thumb, tiny OFF (top) / ON (bottom) track labels, small LED below the track. OFF = thumb up and LED dark, ON = thumb down and LED lit green
- MIC LED glows green when mic is ON. VFD shows "PC" or "PC + MIC" during recording
- User audio playback runs through tape effects: hiss, wow/flutter, lowpass, dropouts driven by the CLEAN / WORN / CURSED tape wear switch
- No PC sound came through: ghost says "No PC sound came through. Use Chrome and tick Share tab audio."
- If MIC is ON when the share has no audio, show an inline "MIC ONLY" offer and ghost the prompt
- Mic denied: switch snaps back to OFF, ghost explains
- Hint under keys: "PC sound = a tab playing music. Turn MIC on to add your voice."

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

## The Underground (mixtape exchange)
- Spec: `.kiro/specs/the-underground.md`. Local-only (localStorage + IndexedDB), no backend, no sign-in. A default username is generated once
- Full-screen overlay opened from the header button or the Tape Press OPEN key. Three screens: gallery, creator collection, single tape. Breadcrumb navigation, Esc and BACK TO DECK close it
- Look: near-black room, burnt orange (`#cc5500` / `#ff6b00`) accents, paper J-cards for titles and notes, VT323 + Bebas Neue. This is the one screen where orange leads; the Tape Press stays teal-green
- Cards: cassette cover (existing SVG art), title, `@creator` link, PLAY. Hover lifts and tilts slightly. No colored glow behind covers
- Sample tapes are honestly labeled HOUSE TAPE and can never be unpublished. Own tapes are stamped YOURS
- Playing always uses the existing deck and audio engine (LOAD ON DECK). If the deck is off, the tape is queued and the ghost points at POWER
- No messaging, followers, likes, comments or recommendations
- Respect `prefers-reduced-motion`; dialog semantics, focus returns to the opener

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
