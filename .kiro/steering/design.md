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
- A 1990s cassette dubbing deck bolted onto the right of the machine. Upload only: an artist uploads a song and publishes it to The Underground in one step
- Light silver brushed-metal faceplate built from CSS gradients, thin teal stripe across the top edge, four corner screws, recessed edges. No images or libraries
- Silkscreen labels: uppercase VT323, dark ink on silver, letter-spaced, readable
- One merged VFD window at the top: dark glass, blue-green digits with a soft glow and scanlines. Shows status (OFF / READY / READING / FILE LOADED / PRESSING / PUBLISHED), the song length, the file name, and a preview key
- Fields in recessed dark wells: artist name, song title, optional about line
- UPLOAD: a chunky key on a black control strip. It opens the file picker directly. Shows the file name, length and size
- Tape wear: a 3-position slide switch labeled CLEAN / WORN / CURSED (about 0 / 35 / 80 percent). Optional, default CLEAN
- Rights checkbox, required before publishing: "I made this song, or I have the rights to share it."
- UPLOAD & PUBLISH: a large rectangular transport key with a raised bevel and a pressed-in state
- THE UNDERGROUND: a black strip key with teal lettering that opens the exchange
- Tape slot at the bottom: a dark opening where the pressed tape slides out
- One accent color: green/teal (active states, LEDs, VFD). No orange and no red on this panel (it no longer records)
- Panel height matches the deck; flex layout absorbs spare height so there is no dead area
- Power off: display goes dark, keys dim and are disabled, ghost-on-click behavior still applies

## Tape Press Audio
- Audio blobs are stored in IndexedDB, not localStorage. Tape metadata (title, note, style, corruption, audio id) is stored separately in localStorage
- Only uploads: mp3, wav, ogg or m4a, max 10 MB and 10 minutes. The file is decoded with Tone.js before it is accepted
- Preview and playback go through Tone.js only. Never an HTML audio element
- Playback runs through tape effects (hiss, wow/flutter, lowpass, dropouts) driven by the CLEAN / WORN / CURSED switch
- Every problem gets a short, funny ghost message that says what to do next (bad file, too big, too long, missing title, rights box unticked)

## Deck
- Dominant element — should feel like substantial vintage hardware
- Power button: rectangular metal button top-right, labeled POWER, LED dot beside it
- LCD: green phosphor scrolling ticker
- VU meter: 8 animated bars, green→orange→red gradient bottom to top
- Progress bar: filled orange, tick marks, shows time counter beside it
- Cassette window: dark recess, corner screws, cassette centered and large
- Controls: chunky mechanical buttons, 3D press on active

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
