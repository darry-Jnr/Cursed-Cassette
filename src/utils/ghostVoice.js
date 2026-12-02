function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickDeterministic(arr, seed) {
  if (!arr.length) return null;
  return arr[seed % arr.length];
}

export function stopGhostVoice() {
  try {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

export function readTapeMemory(tape) {
  try {
    if (typeof window === 'undefined' || !window.speechSynthesis) return false;
    const text = String(tape?.memory || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!text) return false;

    const synth = window.speechSynthesis;
    synth.cancel();

    const utter = new SpeechSynthesisUtterance(text);
    const seed = hashSeed(`${tape.id}|${tape.title}|${tape.style}|${tape.corruption}|${text}`);
    const voices = synth.getVoices ? synth.getVoices() : [];
    const preferred = voices.filter(v => /en/i.test(v.lang));
    const pool = preferred.length ? preferred : voices;
    const voice = pickDeterministic(pool, seed);
    if (voice) utter.voice = voice;

    const corruption = Math.max(0, Math.min(100, Number(tape.corruption) || 0)) / 100;
    utter.rate = 0.85 + (seed % 20) / 100 - corruption * 0.15; // ~0.85-1.04, slower with corruption
    utter.pitch = 0.7 + ((seed >>> 8) % 30) / 100 - corruption * 0.2; // deterministic eerie pitch
    utter.volume = 0.75;

    // Clamp to safe ranges
    utter.rate = Math.min(1.2, Math.max(0.6, utter.rate));
    utter.pitch = Math.min(1.2, Math.max(0.1, utter.pitch));

    synth.speak(utter);
    return true;
  } catch {
    return false;
  }
}