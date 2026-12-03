import { getTapeById } from './tapes';

// Sample tapes that make The Underground feel alive before anyone has published.
// They are NOT real users: each one re-skins a built-in tape (new name, note and
// accent) and keeps its real songs, so Play works end to end with no backend.
// They can never be unpublished.

export const SEED_CREATORS = [
  { id: 'seed-static-priest',  name: 'static_priest' },
  { id: 'seed-tapehead-93',    name: 'tapehead_93' },
  { id: 'seed-basement-ghoul', name: 'basement_ghoul' },
  { id: 'seed-dead-channel',   name: 'dead_channel_dj' },
];

const creatorName = (id) => SEED_CREATORS.find((c) => c.id === id)?.name ?? 'unknown';

// Re-skin a built-in tape: new id, title and accent. The songs (and their real
// titles and artists) are kept as they are.
function remix({ baseId, id, title, accent }) {
  const base = getTapeById(baseId);
  return {
    ...base,
    id,
    title,
    colors: { ...base.colors, labelAccent: accent ?? base.colors.labelAccent },
    sideA: base.sideA.map((t) => ({ ...t })),
    sideB: base.sideB.map((t) => ({ ...t })),
  };
}

const DAY = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 10, 2); // 2 Nov 2026

function seed({ n, creatorId, note, daysAfter, ...tapeArgs }) {
  const id = `seed-tape-${n}`;
  const tape = remix({ ...tapeArgs, id });
  return {
    id: `ug-${id}`,
    title: tape.title,
    note,
    creatorId,
    creatorName: creatorName(creatorId),
    publishedAt: T0 + daysAfter * DAY,
    isSeed: true,
    tape,
  };
}

export const SEED_ENTRIES = [
  seed({
    n: 1, creatorId: 'seed-basement-ghoul', daysAfter: 1, baseId: 'witching-hour',
    title: 'Basement Séance Vol. 1', accent: '#cc5500',
    note: 'Recorded in a flooded cellar. Do not play it alone.',
  }),
  seed({
    n: 2, creatorId: 'seed-static-priest', daysAfter: 3, baseId: 'ghost-static',
    title: 'Hiss Prayers', accent: '#d8d4c8',
    note: 'Eleven prayers. All of them static.',
  }),
  seed({
    n: 3, creatorId: 'seed-tapehead-93', daysAfter: 6, baseId: 'midnight-drive',
    title: 'Tape Hiss Lullaby', accent: '#ff6b00',
    note: 'For the nights the radio will not switch off.',
  }),
  seed({
    n: 4, creatorId: 'seed-dead-channel', daysAfter: 9, baseId: 'dead-air',
    title: 'Last Call at the Morgue', accent: '#ff6b00',
    note: 'Closing time. The staff never left.',
  }),
  seed({
    n: 5, creatorId: 'seed-static-priest', daysAfter: 12, baseId: 'phantom-frequencies',
    title: 'Haunted Transmission #7', accent: '#cc8800',
    note: 'Picked up on 98.6 FM at 3:07 AM. Nobody was broadcasting.',
  }),
  seed({
    n: 6, creatorId: 'seed-basement-ghoul', daysAfter: 15, baseId: 'midnight-drive',
    title: 'Cellar Door Cuts', accent: '#cc2200',
    note: 'Four-track demo. The fifth track is not ours.',
  }),
  seed({
    n: 7, creatorId: 'seed-tapehead-93', daysAfter: 19, baseId: 'phantom-frequencies',
    title: 'Dial Tone from Beyond', accent: '#cc5500',
    note: 'Dubbed off a payphone that rang by itself.',
  }),
  seed({
    n: 8, creatorId: 'seed-dead-channel', daysAfter: 24, baseId: 'witching-hour',
    title: 'Dead Air Sessions', accent: '#d8d4c8',
    note: 'Eleven minutes of the loudest silence in town.',
  }),
];
