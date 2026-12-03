// Cursed Cassette — Tape Definitions
// Each tape has a unique identity, a color palette, and two sides of tracks.
// Songs are MP3s in /public/tracks/. See CREDITS.md for who made them and under what terms.
//
// Song titles are taken from the file names (the MP3s carry no tags). Fix any title here.
// `duration` is the measured length in seconds. The audio engine reads the real length from
// the decoded audio, so this is only used for display and as a fallback.
//
// Nine songs cover ten sides, so Ghost Static side B reuses Horror Music.
// Add a tenth song and swap it in there.

const SONGS = {
  halloweenWaltz: { title: "Halloween Waltz", artist: "BombinSound", file: "bombinsound-halloween-waltz.mp3", duration: 65.8 },
  horrorMusic:    { title: "Horror Music",    artist: "KiraVale",    file: "kiravale-horror-music.mp3",       duration: 145.0 },
  phonk:          { title: "Phonk",           artist: "Solarflex",   file: "solarflex-phonk.mp3",             duration: 33.7 },
  synthPop:       { title: "Synth Pop",       artist: "The_Mountain", file: "the-mountain-synth-pop.mp3",     duration: 213.6 },
  popBarcelona:   { title: "Pop Barcelona",   artist: "VibeMode",    file: "vibemode-pop-barcelona.mp3",      duration: 92.0 },
  indiePop:       { title: "Indie Pop Music", artist: "Danyvin",     file: "danyvin-indie-pop.mp3",           duration: 141.7 },
  pop:            { title: "Pop Music",       artist: "Gr0za",       file: "gr0za-pop.mp3",                   duration: 129.2 },
  country:        { title: "Country Music",   artist: "TataMusic",   file: "tatamusic-country.mp3",           duration: 93.1 },
  christmasTune:  { title: "Christmas Tune",  artist: "Twisterium",  file: "twisterium-christmas-tune.mp3",   duration: 94.9 },
};

// Each track is its own object so a tape can be edited without touching the others.
const track = (song) => ({ ...song });

export const TAPES = [
  {
    id: "midnight-drive",
    title: "Midnight Drive",
    colors: {
      body: "#1a0a2e",
      bodyEdgeTop: "#2d1a4a",
      bodyEdgeSide: "#0f0618",
      label: "#f5e6c8",
      labelAccent: "#9b59b6",
      reels: "#c0a080",
      reelSpokes: "#8a6a40",
      text: "#1a0a2e",
      window: "#0a0514",
    },
    sideA: [track(SONGS.synthPop)],
    sideB: [track(SONGS.popBarcelona)],
  },
  {
    id: "witching-hour",
    title: "The Witching Hour",
    colors: {
      body: "#2e0a0a",
      bodyEdgeTop: "#4a1a1a",
      bodyEdgeSide: "#180505",
      label: "#f5e6c8",
      labelAccent: "#cc2200",
      reels: "#c0a080",
      reelSpokes: "#8a6a40",
      text: "#2e0a0a",
      window: "#140303",
    },
    sideA: [track(SONGS.halloweenWaltz)],
    sideB: [track(SONGS.horrorMusic)],
  },
  {
    id: "ghost-static",
    title: "Ghost Static",
    colors: {
      body: "#0a1a0a",
      bodyEdgeTop: "#1a3a1a",
      bodyEdgeSide: "#050f05",
      label: "#d4f5d4",
      labelAccent: "#39ff14",
      reels: "#80c080",
      reelSpokes: "#408040",
      text: "#0a1a0a",
      window: "#030a03",
    },
    sideA: [track(SONGS.phonk)],
    sideB: [track(SONGS.horrorMusic)], // reused until a tenth song is added
  },
  {
    id: "phantom-frequencies",
    title: "Phantom Frequencies",
    colors: {
      body: "#0a1a1a",
      bodyEdgeTop: "#1a3a3a",
      bodyEdgeSide: "#050f0f",
      label: "#c8f0f5",
      labelAccent: "#00cccc",
      reels: "#80b0c0",
      reelSpokes: "#407080",
      text: "#0a1a1a",
      window: "#030a0a",
    },
    sideA: [track(SONGS.pop)],
    sideB: [track(SONGS.indiePop)],
  },
  {
    id: "dead-air",
    title: "Dead Air",
    colors: {
      body: "#111111",
      bodyEdgeTop: "#2a2a2a",
      bodyEdgeSide: "#080808",
      label: "#e8e8e8",
      labelAccent: "#ff6b00",
      reels: "#888888",
      reelSpokes: "#555555",
      text: "#111111",
      window: "#050505",
    },
    sideA: [track(SONGS.country)],
    sideB: [track(SONGS.christmasTune)],
  },
];

// Every distinct song, for credits and checks
export const ALL_SONGS = Object.values(SONGS);

// Helper: get a tape by id
export const getTapeById = (id) => TAPES.find((t) => t.id === id) ?? null;

// Helper: get all tracks for a tape side
export const getSideTracks = (tape, side) =>
  side === "A" ? tape.sideA : tape.sideB;
