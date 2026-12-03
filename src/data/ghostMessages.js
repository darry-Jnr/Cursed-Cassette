// Ghost lines. Every line is short (it has to fit a speech bubble), a bit funny,
// and says what to do next. All of them are local: no network, no server.
//
// To add a line, append a string to the right list. To add a situation, add a
// list here and a style in SITUATION_STYLE.

const lines = (style, ...texts) => texts.map((text) => ({ text, style }));

export const GHOST_FALLBACKS = {
  // Deck is off and someone pokes it
  power_off_click: lines('label',
    "Psst... wake me up first. POWER is top right.",
    "The dead need power too. Press POWER.",
    "I can't haunt in the dark. Hit POWER.",
    "No power, no poltergeist beats. POWER, please.",
    "Dead decks don't spin themselves. Press POWER.",
    "Give me juice, then tunes. POWER first.",
    "I'm napping. The POWER button is how you knock.",
    "Poking me won't help. POWER will.",
    "Power first, scares second. Top right.",
    "I only spin when powered up. Find POWER.",
    "Even ghosts need a wall socket. Press POWER.",
    "That button does nothing. This one, POWER, does everything.",
    "Rude to poke a sleeping deck. Press POWER instead.",
    "I'm unplugged in spirit. POWER fixes that.",
    "Knock knock. Who's there? Nobody, I'm off. POWER."
  ),

  // Deck just finished booting
  power_on: lines('whisper',
    "I'm awake... barely. Grab a tape.",
    "Booted up from beyond. Pick a cassette.",
    "Alive-ish. Choose a tape from the shelf.",
    "Systems haunted and ready. Tape, please.",
    "I rose. Now feed me a cassette.",
    "The curse is warmed up. Pick a tape.",
    "Awake, cranky, and listening. Tape?",
    "Back from the static void. Choose a tape.",
    "Powered up. Try not to scream. Pick a tape.",
    "Lights on. Nobody's home but me. Pick a tape.",
    "I haven't been this awake since 1986. Tape time.",
    "The reels are stretching. Grab a cassette.",
    "Warm tubes, cold hands. Select a tape.",
    "Online and slightly judgmental. Tape, now.",
    "Boot complete. Haunting pending a tape."
  ),

  // Powered, no tape inside
  tape_ready: lines('ticker',
    "Pick a tape from the shelf.",
    "Choose a tape, brave mortal.",
    "The shelf is whispering. Pick one.",
    "Grab a tape before it bites.",
    "No tape, no terror tunes. Shelf's on the left.",
    "Select a cursed cassette from the shelf.",
    "Those tapes won't play themselves. Click one.",
    "Pick your poison from the shelf.",
    "A tape awaits your trembling hand.",
    "Feed me a tape. I bite less than the shelf.",
    "My mouth is empty. Click a cassette.",
    "Go on, shelf's left. They don't bite much.",
    "Silence is free. Music needs a tape.",
    "Nothing to play, nothing to haunt. Pick a tape.",
    "Eeny, meeny, miny, tape. Click one."
  ),

  // Tape loaded, not playing
  tape_inserted: lines('ticker',
    "Press PLAY, if you dare.",
    "Tape loaded. Dare to press PLAY.",
    "Hit PLAY. I dare you.",
    "PLAY it. What could go wrong?",
    "The tape is hungry. Press PLAY.",
    "Go on, press PLAY. Boo.",
    "Tape's in. Summon the sound with PLAY.",
    "Press PLAY and disturb the dead.",
    "Ready when you are, mortal. PLAY.",
    "One PLAY button between you and doom.",
    "Snug as a coffin. Now press PLAY.",
    "Loaded. The ghosts are in the front row. PLAY.",
    "Click. Whirr. Now press PLAY.",
    "I won't bite. The tape might. PLAY.",
    "Nice pick. Press PLAY to find out what it did."
  ),

  // Side ran out
  tape_finished: lines('thought',
    "Side's over. Try FLIP.",
    "That side's dead. Try FLIP.",
    "Tape's done. Give it a FLIP.",
    "End of side. FLIP for more.",
    "Silence... spooky. Try FLIP.",
    "The spirits want the other side. FLIP.",
    "Flip it before the ghosts sulk.",
    "Side over. FLIP the curse.",
    "No more tape here. Time to FLIP.",
    "Dead air. FLIP to revive it.",
    "That's all, folks. FLIP, or pick a new tape.",
    "The reels ran dry. FLIP the cassette.",
    "Quiet now. The other side is waiting. FLIP.",
    "Finished. FLIP, or eject and choose again."
  ),

  // A code was rejected (kept for older callers)
  bad_code: lines('shout glitch',
    "That code is cursed. Try another.",
    "Bad code. The spirits reject it.",
    "Wrong code. Even ghosts winced. Try again.",
    "That code summoned nothing. Retry.",
    "Cursed code. Try a different one.",
    "The void says: wrong code. Check it and retry.",
    "Spirits can't read that code. Try again."
  ),

  // Haunted Mode switched on
  haunted_on: lines('whisper glitch',
    "Oh no. You woke the warble.",
    "Haunted Mode on. Everything sounds wrong. Good.",
    "The tape is possessed. Enjoy the wobble.",
    "Slowing down. The dead take their time.",
    "Pitch dropped. So did my courage.",
    "Green means the ghosts are home.",
    "Now it sounds like a funeral disco.",
    "Haunted on. Press it again to exorcise me.",
    "Is it me, or is the tape melting? Press HAUNTED to stop.",
    "That's not a bug, that's the afterlife.",
    "Warble engaged. Hold on to your ears.",
    "The tape remembers things it shouldn't. Toggle to calm it.",
    "Everything's a little sick now. Press HAUNTED to cure it."
  ),

  // Haunted Mode switched off
  haunted_off: lines('thought',
    "Exorcised. It's suspiciously normal now.",
    "Back to boring. I miss the wobble.",
    "Haunted Mode off. The ghosts are sulking.",
    "Normal speed. How very alive of you.",
    "The warble fades. Toggle it back anytime.",
    "I was having fun in there. Press HAUNTED to return.",
    "Spirits dismissed. They'll be back.",
    "Clean sound. Disappointing, honestly.",
    "The curse took a coffee break. HAUNTED calls it back.",
    "Sanity restored. Tragic. You know where the button is.",
    "Back to the living world. It's very beige."
  ),

  // Tape ejected while stopped
  tape_ejected: lines('label',
    "Tape out. Pick another from the shelf.",
    "Ejected. The shelf missed it.",
    "Empty deck. Grab a new cassette.",
    "Gone. Choose another tape, mortal.",
    "Deck's empty. Feed it a tape.",
    "Out it pops. Pick your next curse.",
    "Tape returned. The shelf has more.",
    "Nothing inside now. Pick a tape.",
    "Pop! Choose the next victim from the shelf.",
    "The cassette has left the building. Pick another.",
    "Mouth empty again. Shelf, left side.",
    "Safe on the shelf. Now choose a different haunting."
  ),

  // Tape ejected while playing
  eject_midsong: lines('shout',
    "Hey! We were mid-song! Pick another tape.",
    "Rude. That tape wasn't finished with you.",
    "Ejected mid-song. The ghosts are offended.",
    "You cut the music! Pick another tape.",
    "Ripped out mid-verse. Savage. Choose again.",
    "That was the good part! Pick a tape.",
    "Mid-song eject. The dead remember.",
    "Interrupting a haunting is bad manners. Try another tape.",
    "The singer was mid-breath! Pick a new tape.",
    "No warning, no goodbye. Choose another cassette.",
    "I'll pretend that didn't hurt. Grab another tape."
  ),

  // Side flipped
  side_flipped: lines('ticker',
    "Flipped. Press PLAY for the other side.",
    "Side swapped. Press PLAY to continue.",
    "The other side is waiting. Press PLAY.",
    "Flip complete. PLAY it if you dare.",
    "New side, new screams. Press PLAY.",
    "Turned over. Now press PLAY.",
    "Same tape, different haunting. Press PLAY.",
    "Other side loaded. Hit PLAY, brave one.",
    "Ooh, the dark side. Press PLAY.",
    "Flipped like a pancake. Now PLAY.",
    "Side B is where the secrets are. PLAY."
  ),

  // The Underground: "ADD YOUR MUSIC"
  underground_add: lines('label',
    "Power me up, then upload on the right.",
    "Your song goes in the Tape Press. Right side.",
    "Hit UPLOAD on the right. The crate is hungry.",
    "Drop a song in Tape Press. Then watch the crate.",
    "Make something loud. Upload on the right.",
    "The Tape Press is on the right. Feed it a song.",
    "Got a banger? Press UPLOAD, right side.",
    "Bring your own ghosts. Tape Press, right side.",
    "Fame starts at UPLOAD. Look right."
  ),

  // The Underground: tape published
  tape_published: lines('label',
    "It's in The Underground. Go find it.",
    "Published. The crate got heavier.",
    "Your tape is out there now. No take-backs.",
    "Listed. Strangers can hear it. Gulp.",
    "Dubbed and distributed. Check The Underground.",
    "Live in the crate. Hit THE UNDERGROUND to see it.",
    "You're a recording artist now. Check the crate.",
    "Pressed, printed, published. Go admire it.",
    "Congratulations, it's haunted now. See it in The Underground."
  ),

  // A song could not be loaded
  audio_missing: lines('shout',
    "This tape is blank. The song went missing. Eject it.",
    "No sound on this one. Eject and try another tape.",
    "The audio is gone. Eject, then pick a different tape.",
    "Silent tape. Maybe it was made on another device. Eject it.",
    "I looked everywhere. The song is lost. Eject and pick again.",
    "Nothing but dust on this reel. Eject, then choose another."
  ),

  // Tape Press problems
  press_no_file: lines('shout',
    "Pick a song first. Hit UPLOAD.",
    "Nothing to press. UPLOAD a song first.",
    "I can't dub silence. Press UPLOAD and choose a file.",
    "Empty hands, empty tape. Hit UPLOAD first.",
    "A tape needs a song. Choose one with UPLOAD."
  ),
  press_no_title: lines('shout',
    "Name the song first. Tapes need titles.",
    "Untitled? Even ghosts have names. Type a title.",
    "Give it a title, then press again.",
    "A nameless tape is just a brick. Type a title.",
    "What do I write on the label? Add a title."
  ),
  press_bad_name: lines('shout',
    "Artist name needs 3 to 24 letters, numbers or underscores.",
    "That artist name won't fit. Use 3 to 24 letters, numbers or underscores.",
    "Pick a name with 3 to 24 letters, numbers or _.",
    "Too short, too long, or too weird. Letters, numbers and _ only.",
    "Even a ghost writer needs a legal name. Try 3 to 24 letters, numbers or _."
  ),
  press_no_rights: lines('shout',
    "Tick the box. Only share music you made or have the rights to.",
    "No rights, no tape. Tick the box if the song is yours.",
    "The copyright ghost is watching. Tick the box.",
    "Tick the box to say it's yours to share, then try again.",
    "I need your word it's legit. Tick the box."
  ),
  press_preview_failed: lines('shout',
    "Could not play that preview. Try another file.",
    "That file made a sad noise. Try another one.",
    "The preview died on arrival. Pick a different file.",
    "Silence where music should be. Try another file."
  ),
  press_read_failed: lines('shout',
    "Could not read that audio file. Try another one.",
    "That file is gibberish to me. Try an MP3 or WAV.",
    "I can't decode that. Try another song.",
    "Cursed file. Pick a different one."
  ),
  press_failed: lines('shout',
    "Could not press that tape. Try again.",
    "The press jammed. Give it another go.",
    "Something snapped inside. Try again.",
    "The tape fell apart. Press once more."
  ),
};

export const SITUATION_STYLE = Object.fromEntries(
  Object.entries(GHOST_FALLBACKS).map(([situation, list]) => [situation, list[0].style]),
);

// Never say the same line twice in a row for one situation
const lastIndex = {};

export function getFallbackLine(situation) {
  const list = GHOST_FALLBACKS[situation];
  if (!list || list.length === 0) return { text: 'Boo. Try again.', style: 'label' };
  if (list.length === 1) return list[0];
  let i = Math.floor(Math.random() * list.length);
  if (i === lastIndex[situation]) i = (i + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
  lastIndex[situation] = i;
  return list[i];
}

export function getFallbackText(situation) {
  return getFallbackLine(situation).text;
}
