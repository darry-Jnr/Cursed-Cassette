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
- Max content width: 1400px, centered, 24px side padding
- Two columns: shelf 26% | gap 20px | deck fills rest
- Both panels same height, matching border treatment
- No horizontal overflow ever — min-width: 0 on flex/grid children
- Desktop-first, tablet at 900px, mobile at 600px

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
