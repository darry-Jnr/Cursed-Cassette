# The Underground

A lightweight mixtape exchange inside Cursed Cassette.
**CREATE A TAPE → SHARE IT → PEOPLE DISCOVER IT → THEY VISIT YOUR COLLECTION → THEY LISTEN.**

## Scope decision
- Local-only. No backend, no accounts, no sign-in (matches `.kiro/steering/project.md`).
- Metadata lives in localStorage, audio stays in IndexedDB (existing `audioStore`).
- The gallery is seeded with sample tapes from made-up creators (built-in loops) so the space is alive and playable. Real cross-device sharing needs a backend and is out of scope. The store is a thin adapter so a remote one can replace it later without touching the UI.

## Identity
- First visit creates a profile `{ id, name }` in localStorage, e.g. `StaticReel_4821`. Artists set their own name once in Tape Press (3 to 24 letters, numbers, underscores). The id never changes, so renaming updates every tape you published.
- Creator ids: `u-…` for the local user, `seed-…` for sample creators.

## Data model
Published entry (stored, user tapes only):
`{ id: "ug-<sourceTapeId>", sourceTapeId, title, note, style, corruption, audioSource, audioId, audioDuration, creatorId, creatorName, publishedAt }`

Listing (derived, what the UI reads):
`{ id, title, note, creatorId, creatorName, publishedAt, isSeed, tape }` where `tape` is a playable tape object the audio engine already understands (custom tape rebuilt with `createCustomTape(..., { id: sourceTapeId })`, or a built-in-shaped seed tape).

## Store API (`src/utils/underground.js`)
- Pure, unit-tested: `validatePublishInput`, `buildEntry`, `upsertEntry`, `removeEntry`, `entriesByCreator`.
- Impure: `publishTape(tape, profile)`, `unpublishTape(entryId, profile)`, `subscribe`, `getSnapshot` (for `useSyncExternalStore`).
- Rules: only custom tapes with audio can be published. Publishing the same tape again updates it. Max 12 published. Only the owner can unpublish. Seed tapes can never be removed. Unpublishing never deletes the user's tape or audio.

## Screens (full-screen overlay opened from the header, no router)
1. **Gallery**: cassette-inspired cards (cover art, title, `@creator` link, PLAY).
2. **Tape**: big cover, label note, track list by side, creator link, LOAD ON DECK, UNPUBLISH (own tapes only, two-step).
3. **Creator**: a creator's collection and tape count; "YOU" stamp for the local user.
Navigation: breadcrumb (GALLERY › @creator › tape), BACK TO DECK, Esc closes.

## Wiring
- **Publish**: Tape Press UPLOAD & PUBLISH. One step: the song is stored, a tape is pressed onto the shelf, and it is listed in The Underground under the artist name. The gallery also has an ADD YOUR MUSIC card that sends people to the Tape Press.
- **Play**: LOAD ON DECK uses the existing `engine.loadTape`, so effects, haunted mode and corruption all work. If the deck is off, the tape is queued, the ghost points at POWER, and it loads when the deck powers on.
- **Cover art**: the existing SVG `CassetteTape` component.

## Design
- Dark background, burnt orange accents (`#cc5500` / `#ff6b00`), VT323 + Bebas Neue, brushed-black panels, paper J-card for notes.
- Subtle hover: cards lift and tilt slightly. No colored glow behind cassette covers.
- Respect `prefers-reduced-motion`. Dialog semantics: `role="dialog"`, Esc to close, focus returns to the opener.

## Out of scope
Messaging, followers, likes, comments, recommendations, search, real multi-user sync (needs a server to host audio).

## Acceptance
- Publishing a tape makes it appear in the gallery and under the user's creator page.
- Any listed tape can be loaded on the deck and played end-to-end.
- Unpublish removes only the listing, only for the owner.
- Seed tapes are playable and cannot be unpublished.
- Property tests cover the store's pure functions.
