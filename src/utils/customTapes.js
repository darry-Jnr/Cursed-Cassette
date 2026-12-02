import { validateTapeInput } from './tapeCodec.js';

const STORAGE_KEY = 'cursed-cassette.custom-tapes.v1';

const STYLE_PALETTES = {
  synthwave: {
    body: '#1a0a2e', bodyEdgeTop: '#2d1a4a', bodyEdgeSide: '#0f0618',
    label: '#f5e6c8', labelAccent: '#ff6b00', reels: '#c0a080', reelSpokes: '#8a6a40',
    text: '#1a0a2e', window: '#0a0514',
  },
  eerie: {
    body: '#0a1a0a', bodyEdgeTop: '#1a3a1a', bodyEdgeSide: '#050f05',
    label: '#d4f5d4', labelAccent: '#39ff14', reels: '#80c080', reelSpokes: '#408040',
    text: '#0a1a0a', window: '#030a03',
  },
  static: {
    body: '#111111', bodyEdgeTop: '#2a2a2a', bodyEdgeSide: '#080808',
    label: '#e8e8e8', labelAccent: '#ff2200', reels: '#888888', reelSpokes: '#555555',
    text: '#111111', window: '#050505',
  },
  radio: {
    body: '#1a1208', bodyEdgeTop: '#3a2a14', bodyEdgeSide: '#100a04',
    label: '#f5e6c8', labelAccent: '#cc8800', reels: '#c0a080', reelSpokes: '#8a6a40',
    text: '#1a1208', window: '#0a0703',
  },
};

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

export function createCustomTape(input, opts = {}) {
  const { ok, tape, errors } = validateTapeInput(input);
  if (!ok) return { ok: false, errors };

  const note = tape.memory; // memory field used as label note
  const audioSource = ['record', 'upload', 'generated'].includes(input?.audioSource)
    ? input.audioSource
    : 'generated';
  const audioId = typeof input?.audioId === 'string' && input.audioId ? input.audioId : null;
  const audioDurationRaw = Number(input?.audioDuration);
  const audioDuration = Number.isFinite(audioDurationRaw) && audioDurationRaw > 0
    ? Math.min(30, audioDurationRaw)
    : null;

  if ((audioSource === 'record' || audioSource === 'upload') && !audioId) {
    return { ok: false, errors: ['Sound required.'] };
  }

  const seed = `${tape.title}|${note}|${tape.style}|${tape.corruption}|${audioSource}|${audioId || ''}`;
  const id = opts.id || `custom-${hashString(seed)}`;
  const colors = { ...(STYLE_PALETTES[tape.style] || STYLE_PALETTES.synthwave) };

  // Corruption tints accent toward red
  if (tape.corruption > 0) {
    const t = tape.corruption / 100;
    const r = Math.round(255 * t + 255 * (1 - t) * 0.4);
    const g = Math.round(80 * (1 - t));
    const b = Math.round(40 * (1 - t));
    colors.labelAccent = `rgb(${r},${g},${b})`;
  }

  const baseDur = audioDuration || 12;
  const isGenerated = audioSource === 'generated';
  const track = (suffix) => ({
    title: `${tape.title} ${suffix}`,
    duration: baseDur,
    generated: isGenerated,
    audioId: isGenerated ? undefined : audioId,
    audioSource,
  });

  const customTape = {
    id,
    title: tape.title,
    memory: note,
    note,
    style: tape.style,
    corruption: tape.corruption,
    isCustom: true,
    audioSource,
    audioId: audioId || undefined,
    audioDuration: audioDuration || undefined,
    colors,
    sideA: [track('A1'), track('A2')],
    sideB: [track('B1'), track('B2')],
  };

  return { ok: true, tape: customTape };
}

export function loadCustomTapes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const tapes = [];
    for (const item of parsed) {
      const source = ['record', 'upload', 'generated'].includes(item?.audioSource)
        ? item.audioSource
        : (item?.audioId ? 'upload' : 'generated');
      const res = createCustomTape({
        ...item,
        memory: item?.note ?? item?.memory ?? '',
        audioSource: source,
        audioId: typeof item?.audioId === 'string' ? item.audioId : undefined,
        audioDuration: item?.audioDuration,
      }, { id: typeof item?.id === 'string' ? item.id : undefined });
      if (res.ok) tapes.push(res.tape);
      if (tapes.length >= 12) break;
    }
    return tapes;
  } catch {
    return [];
  }
}

export function saveCustomTapes(tapes) {
  try {
    const data = tapes.filter(t => t?.isCustom).slice(0, 12).map(t => ({
      id: t.id,
      title: t.title,
      note: t.note ?? t.memory ?? '',
      memory: t.note ?? t.memory ?? '',
      style: t.style,
      corruption: t.corruption,
      audioSource: t.audioSource || 'generated',
      audioId: t.audioId || undefined,
      audioDuration: t.audioDuration || undefined,
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function upsertCustomTape(tapes, tape) {
  const next = tapes.filter(t => t.id !== tape.id);
  next.push(tape);
  return next.slice(-12);
}
