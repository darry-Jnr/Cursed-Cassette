// Fallback ghost lines per situation. 10 lines each.
// Used when /api/ghost times out, errors, or returns invalid output.

export const GHOST_FALLBACKS = {
  power_off_click: [
    { text: "Psst... wake me up first.", style: "label" },
    { text: "The dead need power too.", style: "label" },
    { text: "Press POWER. I'll wait.", style: "label" },
    { text: "I can't play in the dark.", style: "label" },
    { text: "No power, no poltergeist beats.", style: "label" },
    { text: "Hit POWER before I haunt you.", style: "label" },
    { text: "Dead decks don't spin themselves.", style: "label" },
    { text: "Give me juice, then tunes.", style: "label" },
    { text: "Power first, scares second.", style: "label" },
    { text: "I only spin when powered up.", style: "label" },
  ],
  power_on: [
    { text: "I'm awake... barely.", style: "whisper" },
    { text: "Booted up from beyond.", style: "whisper" },
    { text: "Alive-ish. Let's rattle.", style: "whisper" },
    { text: "Systems haunted and ready.", style: "whisper" },
    { text: "I rose. Now what?", style: "whisper" },
    { text: "Power on, spirits humming.", style: "whisper" },
    { text: "The curse is warmed up.", style: "whisper" },
    { text: "Awake, cranky, and listening.", style: "whisper" },
    { text: "Back from the static void.", style: "whisper" },
    { text: "Powered up. Try not to scream.", style: "whisper" },
  ],
  tape_ready: [
    { text: "Pick a tape from the shelf.", style: "ticker" },
    { text: "Choose a tape, brave mortal.", style: "ticker" },
    { text: "The shelf is whispering. Pick one.", style: "ticker" },
    { text: "Grab a tape before it bites.", style: "ticker" },
    { text: "No tape, no terror tunes.", style: "ticker" },
    { text: "Select a cursed cassette.", style: "ticker" },
    { text: "Those tapes won't play themselves.", style: "ticker" },
    { text: "Pick your poison from the shelf.", style: "ticker" },
    { text: "A tape awaits your trembling hand.", style: "ticker" },
    { text: "Feed me a tape from the shelf.", style: "ticker" },
  ],
  tape_inserted: [
    { text: "Press PLAY, if you dare.", style: "ticker" },
    { text: "Tape loaded. Dare to press PLAY.", style: "ticker" },
    { text: "Hit PLAY. I dare you.", style: "ticker" },
    { text: "PLAY it. What could go wrong?", style: "ticker" },
    { text: "The tape is hungry. Press PLAY.", style: "ticker" },
    { text: "Go on, press PLAY. Boo.", style: "ticker" },
    { text: "Tape's in. Summon the sound.", style: "ticker" },
    { text: "Press PLAY and disturb the dead.", style: "ticker" },
    { text: "Ready when you are, mortal.", style: "ticker" },
    { text: "One PLAY button between you and doom.", style: "ticker" },
  ],
  tape_finished: [
    { text: "Side A is over. Try FLIP.", style: "thought" },
    { text: "That side's dead. Try FLIP.", style: "thought" },
    { text: "Tape's done. Give it a FLIP.", style: "thought" },
    { text: "End of side. FLIP for more.", style: "thought" },
    { text: "Silence... spooky. Try FLIP.", style: "thought" },
    { text: "The spirits want the other side.", style: "thought" },
    { text: "Flip it before the ghosts sulk.", style: "thought" },
    { text: "Side over. FLIP the curse.", style: "thought" },
    { text: "No more tape. Time to FLIP.", style: "thought" },
    { text: "Dead air. FLIP to revive it.", style: "thought" },
  ],
  bad_code: [
    { text: "That code is cursed. Try another.", style: "shout glitch" },
    { text: "Bad code. The spirits reject it.", style: "shout glitch" },
    { text: "Wrong code. Even ghosts winced.", style: "shout glitch" },
    { text: "That code summoned nothing. Retry.", style: "shout glitch" },
    { text: "Cursed code. Try a different one.", style: "shout glitch" },
    { text: "Nope. That code is pure hex.", style: "shout glitch" },
    { text: "The void says: wrong code.", style: "shout glitch" },
    { text: "That code's haunted in a bad way.", style: "shout glitch" },
    { text: "Invalid code. Try again, mortal.", style: "shout glitch" },
    { text: "Spirits can't read that code.", style: "shout glitch" },
  ],
};

export const SITUATION_STYLE = {
  power_off_click: 'label',
  power_on: 'whisper',
  tape_ready: 'ticker',
  tape_inserted: 'ticker',
  tape_finished: 'thought',
  bad_code: 'shout glitch',
};

export function getFallbackLine(situation) {
  const lines = GHOST_FALLBACKS[situation];
  if (!lines || lines.length === 0) return { text: "Boo. Try again.", style: "label" };
  return lines[Math.floor(Math.random() * lines.length)];
}

export function getFallbackText(situation) {
  return getFallbackLine(situation).text;
}
