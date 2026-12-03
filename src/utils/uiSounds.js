// Lightweight UI sound effects.
// Preloads short MP3s from /public/sounds and plays them on demand.
// A tiny pool per sound lets rapid clicks overlap without cutting each other off.

const SOUND_FILES = {
  button: '/sounds/button-click.mp3',
  power: '/sounds/power-click.mp3',
  tapeInsert: '/sounds/tape-insert.mp3',
  tapeClose: '/sounds/tape-close.mp3',
};

const VOLUMES = {
  button: 0.35,
  power: 0.45,
  tapeInsert: 0.5,
  tapeClose: 0.5,
};

const POOL_SIZE = 3;
const pools = new Map();

function getPool(name) {
  if (typeof Audio === 'undefined') return null;
  const existing = pools.get(name);
  if (existing) return existing;

  const src = SOUND_FILES[name];
  if (!src) return null;

  const pool = { index: 0, nodes: [] };
  for (let i = 0; i < POOL_SIZE; i += 1) {
    const audio = new Audio(src);
    audio.preload = 'auto';
    audio.volume = VOLUMES[name] ?? 0.4;
    pool.nodes.push(audio);
  }
  pools.set(name, pool);
  return pool;
}

// Warm the audio cache once on app start so the first click is instant.
export function preloadUiSounds() {
  Object.keys(SOUND_FILES).forEach(getPool);
}

export function playUiSound(name) {
  const pool = getPool(name);
  if (!pool) return;

  const audio = pool.nodes[pool.index];
  pool.index = (pool.index + 1) % pool.nodes.length;

  try {
    audio.currentTime = 0;
    const playback = audio.play();
    if (playback?.catch) playback.catch(() => {});
  } catch {
    // Ignore autoplay restrictions and decode errors — sound is decorative.
  }
}
