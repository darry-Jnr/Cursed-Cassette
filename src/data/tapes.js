// Cursed Cassette — Tape Definitions
// Each tape has a unique identity, color palette, and two sides of tracks.
// Tracks reference WAV files in /public/tracks/
//
// Source files and their durations:
//   dark-ambient-drones  → 29s
//   creepy-music-box     → 67s
//   haunting-piano       → 47s
//   industrial-ambient   → 30s
//   ghost-ragtime        → 36s
//
// All tracks are loops — Tone.Player loops them for the full cassette experience.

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
    sideA: [
      { title: "Neon Fog",        file: "midnight-drive-a1.wav", duration: 29 },
      { title: "Overpass at 3AM", file: "midnight-drive-a2.wav", duration: 47 },
    ],
    sideB: [
      { title: "Tunnel Vision",   file: "midnight-drive-b1.wav", duration: 30 },
      { title: "Exit 666",        file: "midnight-drive-b2.wav", duration: 36 },
    ],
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
    sideA: [
      { title: "Black Candle",      file: "witching-hour-a1.wav", duration: 67 },
      { title: "Séance Static",     file: "witching-hour-a2.wav", duration: 29 },
    ],
    sideB: [
      { title: "Hex & Hiss",        file: "witching-hour-b1.wav", duration: 47 },
      { title: "Cursed Frequency",  file: "witching-hour-b2.wav", duration: 30 },
    ],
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
    sideA: [
      { title: "White Noise Waltz", file: "ghost-static-a1.wav", duration: 36 },
      { title: "Apparition FM",     file: "ghost-static-a2.wav", duration: 67 },
    ],
    sideB: [
      { title: "Poltergeist Pulse", file: "ghost-static-b1.wav", duration: 29 },
      { title: "Dead Channel",      file: "ghost-static-b2.wav", duration: 47 },
    ],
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
    sideA: [
      { title: "Signal from Beyond",  file: "phantom-freq-a1.wav", duration: 30 },
      { title: "Ectoplasm Echo",      file: "phantom-freq-a2.wav", duration: 36 },
    ],
    sideB: [
      { title: "Haunted Carrier Wave",file: "phantom-freq-b1.wav", duration: 67 },
      { title: "Void Transmission",   file: "phantom-freq-b2.wav", duration: 29 },
    ],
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
    sideA: [
      { title: "Flatline",             file: "dead-air-a1.wav", duration: 47 },
      { title: "Nothing Plays Here",   file: "dead-air-a2.wav", duration: 30 },
    ],
    sideB: [
      { title: "The Last Broadcast",   file: "dead-air-b1.wav", duration: 36 },
      { title: "Silence Has a Sound",  file: "dead-air-b2.wav", duration: 67 },
    ],
  },
];

// Helper: get a tape by id
export const getTapeById = (id) => TAPES.find((t) => t.id === id) ?? null;

// Helper: get all tracks for a tape side
export const getSideTracks = (tape, side) =>
  side === "A" ? tape.sideA : tape.sideB;
