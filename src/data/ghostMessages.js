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

// ── LOCAL-ONLY REACTIONS ──
// These never call /api/ghost. They fire instantly from user actions.
GHOST_FALLBACKS.haunted_on = [
  { text: "Oh no. You woke the warble.", style: "whisper glitch" },
  { text: "Haunted Mode on. Everything sounds wrong. Good.", style: "whisper glitch" },
  { text: "The tape is possessed. Enjoy the wobble.", style: "whisper glitch" },
  { text: "Slowing down. The dead take their time.", style: "whisper glitch" },
  { text: "Pitch dropped. So did my courage.", style: "whisper glitch" },
  { text: "Green means the ghosts are home.", style: "whisper glitch" },
  { text: "Now it sounds like a funeral disco.", style: "whisper glitch" },
  { text: "Haunted on. Press it again to exorcise me.", style: "whisper glitch" },
];

GHOST_FALLBACKS.haunted_off = [
  { text: "Exorcised. It's suspiciously normal now.", style: "thought" },
  { text: "Back to boring. I miss the wobble.", style: "thought" },
  { text: "Haunted Mode off. The ghosts are sulking.", style: "thought" },
  { text: "Normal speed. How very alive of you.", style: "thought" },
  { text: "The warble fades. Toggle it back anytime.", style: "thought" },
  { text: "I was having fun in there.", style: "thought" },
  { text: "Spirits dismissed. They'll be back.", style: "thought" },
  { text: "Clean sound. Disappointing, honestly.", style: "thought" },
];

GHOST_FALLBACKS.tape_ejected = [
  { text: "Tape out. Pick another from the shelf.", style: "label" },
  { text: "Ejected. The shelf missed it.", style: "label" },
  { text: "Empty deck. Grab a new cassette.", style: "label" },
  { text: "Gone. Choose another tape, mortal.", style: "label" },
  { text: "Deck's empty. Feed it a tape.", style: "label" },
  { text: "Out it pops. Pick your next curse.", style: "label" },
  { text: "Tape returned. The shelf has more.", style: "label" },
  { text: "Nothing inside now. Pick a tape.", style: "label" },
];

GHOST_FALLBACKS.eject_midsong = [
  { text: "Hey! We were mid-song!", style: "shout" },
  { text: "Rude. That tape wasn't finished with you.", style: "shout" },
  { text: "Ejected mid-song. The ghosts are offended.", style: "shout" },
  { text: "You cut the music! Pick another tape.", style: "shout" },
  { text: "Ripped out mid-verse. Savage.", style: "shout" },
  { text: "That was the good part!", style: "shout" },
  { text: "Mid-song eject. The dead remember.", style: "shout" },
  { text: "Interrupting a haunting is bad manners.", style: "shout" },
];

GHOST_FALLBACKS.side_flipped = [
  { text: "Flipped. Press PLAY for the other side.", style: "ticker" },
  { text: "Side swapped. Press PLAY to continue.", style: "ticker" },
  { text: "The other side is waiting. Press PLAY.", style: "ticker" },
  { text: "Flip complete. PLAY it if you dare.", style: "ticker" },
  { text: "New side, new screams. Press PLAY.", style: "ticker" },
  { text: "Turned over. Now press PLAY.", style: "ticker" },
  { text: "Same tape, different haunting. Press PLAY.", style: "ticker" },
  { text: "Other side loaded. Hit PLAY, brave one.", style: "ticker" },
];

GHOST_FALLBACKS.tape_printed = [
  { text: "Your tape is printed. Find it on the shelf.", style: "label" },
  { text: "Fresh cursed tape! Check the shelf.", style: "label" },
  { text: "Dubbed and damned. It's on the shelf.", style: "label" },
  { text: "Another tape for the pile. Go play it.", style: "label" },
  { text: "Pressed and cursed. Look on the shelf.", style: "label" },
  { text: "Your sound is on tape now. Forever.", style: "label" },
  { text: "Printed. Pick it from the shelf.", style: "label" },
  { text: "The tape is born. Load it up.", style: "label" },
];

GHOST_FALLBACKS.rec_start = [
  { text: "Recording. Don't say anything you'd regret.", style: "ticker" },
  { text: "REC is live. Make it spooky.", style: "ticker" },
  { text: "Tape's rolling. Thirty seconds, no more.", style: "ticker" },
  { text: "I'm listening. Everyone's listening.", style: "ticker" },
  { text: "Capturing sound. Press stop whenever.", style: "ticker" },
  { text: "Recording. Ghosts hate retakes.", style: "ticker" },
  { text: "The red light means I'm watching.", style: "ticker" },
  { text: "Rolling. Thirty seconds, then I cut you off.", style: "ticker" },
];

GHOST_FALLBACKS.mic_on = [
  { text: "Mic's live. Say something haunting.", style: "whisper" },
  { text: "Your voice joins the tape. Brave.", style: "whisper" },
  { text: "Microphone on. I can hear you breathing.", style: "whisper" },
  { text: "Mic open. Whisper something cursed.", style: "whisper" },
  { text: "Now it records you too. Smile.", style: "whisper" },
  { text: "Mic on. No takebacks.", style: "whisper" },
  { text: "Voice mixed in. Speak up, spirit.", style: "whisper" },
  { text: "Switch flipped. Your voice is going on tape.", style: "whisper" },
];

GHOST_FALLBACKS.tape_published = [
  { text: "It's in The Underground. Go find it.", style: "label" },
  { text: "Published. The crate got heavier.", style: "label" },
  { text: "Your tape is out there now. No take-backs.", style: "label" },
  { text: "Listed. Strangers can hear it. Gulp.", style: "label" },
  { text: "Dubbed and distributed. Check The Underground.", style: "label" },
  { text: "Live in the crate. Hit OPEN to see it.", style: "label" },
];

// Situations handled entirely on the client (not allowed by /api/ghost).
export const LOCAL_SITUATIONS = new Set([
  'tape_published',
  'haunted_on',
  'haunted_off',
  'tape_ejected',
  'eject_midsong',
  'side_flipped',
  'tape_printed',
  'rec_start',
  'mic_on',
]);

export const SITUATION_STYLE = {
  tape_published: 'label',
  power_off_click: 'label',
  power_on: 'whisper',
  tape_ready: 'ticker',
  tape_inserted: 'ticker',
  tape_finished: 'thought',
  bad_code: 'shout glitch',
  haunted_on: 'whisper glitch',
  haunted_off: 'thought',
  tape_ejected: 'label',
  eject_midsong: 'shout',
  side_flipped: 'ticker',
  tape_printed: 'label',
  rec_start: 'ticker',
  mic_on: 'whisper',
};

export function getFallbackLine(situation) {
  const lines = GHOST_FALLBACKS[situation];
  if (!lines || lines.length === 0) return { text: "Boo. Try again.", style: "label" };
  return lines[Math.floor(Math.random() * lines.length)];
}

export function getFallbackText(situation) {
  return getFallbackLine(situation).text;
}
