# Hook: Post-Save Checklist

## Trigger
After saving any file in src/components/ or src/hooks/

## Instructions
When a component file is saved, check the following and flag any issues:

1. **SVG cassette integrity** — if CassetteTape.jsx was modified, confirm the reel SVG elements still have their animateTransform rotation, and the 3D edge polygons (top, side) are still present.

2. **Audio engine** — if useAudioEngine.js was modified, confirm Tone.js Player is still used (not HTMLAudioElement), and that Haunted Mode effects (PitchShift, Vibrato) are still wired to the hauntedMode state.

3. **Kiro directory** — confirm .kiro/ is not referenced in .gitignore. If it is, remove that line immediately.

4. **CSS atmosphere** — if global.css was modified, confirm the CRT scanline overlay pseudo-element is still present.

## Purpose
This hook keeps the core submission requirements and visual identity intact as the project evolves during the hackathon build period.
