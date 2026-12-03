import { useCallback, useEffect, useRef, useState } from 'react';
import * as Tone from 'tone';
import { getSideTracks } from '../data/tapes';
import { getAudioBlob } from '../utils/audioStore';

// useAudioEngine — wraps Tone.js for all playback.
// Handles track loading, play/pause/stop/rewind/ff,
// side flipping, progress tracking, and Haunted Mode effects.

export function useAudioEngine({ onLoadError } = {}) {
  // ── Playback state ──
  const [isPlaying, setIsPlaying]         = useState(false);
  const [isHaunted, setIsHaunted]         = useState(false);
  const [progress, setProgress]           = useState(0);       // 0–1
  const [side, setSide]                   = useState('A');
  const [currentTrackIndex, setTrackIndex] = useState(0);
  const [loadedTape, setLoadedTape]       = useState(null);
  const [isLoading, setIsLoading]         = useState(false);

  // ── Tone.js refs ──
  const onLoadErrorRef = useRef(onLoadError); // called when a song cannot be loaded
  const loadFailedRef  = useRef(false); // true while the current song could not be loaded
  const poweredRef     = useRef(false); // deck power, so idle hiss stays silent when off
  const playerRef      = useRef(null);  // Tone.Player
  const noiseRef       = useRef(null);  // Tone.Noise — cassette hiss
  const noiseGainRef   = useRef(null);  // Tone.Gain — hiss volume
  const pitchRef       = useRef(null);  // Tone.PitchShift — haunted mode
  const vibratoRef     = useRef(null);  // Tone.Vibrato — haunted mode
  const lowpassRef     = useRef(null);  // Tone.Filter — corruption lowpass
  const dropoutGainRef = useRef(null);  // Tone.Gain — dropouts
  const dropoutTimerRef = useRef(null);
  const progressRef    = useRef(null);  // rAF id for progress tracking
  const startTimeRef   = useRef(0);     // Tone.now() when play started
  const offsetRef      = useRef(0);     // seconds into track when resumed
  const durationRef    = useRef(0);     // total track duration in seconds
  const sideRef        = useRef('A');
  const trackIndexRef  = useRef(0);
  const tapeRef        = useRef(null);
  const hauntedRef     = useRef(false);
  const corruptionRef  = useRef(0);

  // Keep refs in sync with state
  useEffect(() => { sideRef.current = side; }, [side]);
  useEffect(() => { trackIndexRef.current = currentTrackIndex; }, [currentTrackIndex]);
  useEffect(() => { tapeRef.current = loadedTape; }, [loadedTape]);
  useEffect(() => { hauntedRef.current = isHaunted; }, [isHaunted]);
  useEffect(() => { onLoadErrorRef.current = onLoadError; }, [onLoadError]);

  // ── Build the audio chain ──
  // Player → Lowpass → PitchShift → Vibrato(wow/flutter) → DropoutGain → Destination
  // Noise → NoiseGain → Destination (always on while tape is loaded)
  useEffect(() => {
    const noiseGain = new Tone.Gain(0).toDestination();
    const noise = new Tone.Noise('pink').connect(noiseGain);

    const dropoutGain = new Tone.Gain(1).toDestination();
    const vibrato = new Tone.Vibrato({ frequency: 0.2, depth: 0 }).connect(dropoutGain);
    const pitch   = new Tone.PitchShift({ pitch: 0 }).connect(vibrato);
    const lowpass = new Tone.Filter(20000, 'lowpass').connect(pitch);
    const player  = new Tone.Player().connect(lowpass);
    player.loop = true;

    noiseRef.current    = noise;
    noiseGainRef.current = noiseGain;
    pitchRef.current    = pitch;
    vibratoRef.current  = vibrato;
    lowpassRef.current  = lowpass;
    dropoutGainRef.current = dropoutGain;
    playerRef.current   = player;

    return () => {
      cancelAnimationFrame(progressRef.current);
      if (dropoutTimerRef.current) { clearTimeout(dropoutTimerRef.current); dropoutTimerRef.current = null; }
      try { player.stop(); } catch { /* ignore */ }
      player.dispose();
      try { noise.stop(); } catch { /* ignore */ }
      noise.dispose();
      noiseGain.dispose();
      lowpass.dispose();
      pitch.dispose();
      vibrato.dispose();
      dropoutGain.dispose();
    };
  }, []);

  const clearDropouts = useCallback(() => {
    if (dropoutTimerRef.current) {
      clearTimeout(dropoutTimerRef.current);
      dropoutTimerRef.current = null;
    }
    const g = dropoutGainRef.current;
    if (g) {
      try { g.gain.cancelScheduledValues(Tone.now()); g.gain.rampTo(1, 0.05); } catch { /* ignore */ }
    }
  }, []);

  const applyCorruptionEffects = useCallback((tape, playing) => {
    const corruption = Math.max(0, Math.min(100, Number(tape?.corruption) || 0)) / 100;
    corruptionRef.current = corruption;
    const isUserAudio = tape?.isCustom && tape?.audioSource && tape.audioSource !== 'generated';
    const amount = isUserAudio ? corruption : 0;

    const lowpass = lowpassRef.current;
    const vibrato = vibratoRef.current;
    const noiseGain = noiseGainRef.current;

    if (lowpass) {
      const cutoff = 20000 - amount * 17000; // 20kHz down to 3kHz
      try { lowpass.frequency.rampTo(cutoff, 0.2); } catch { /* ignore */ }
    }

    if (vibrato) {
      const wowFreq = 0.2 + amount * 5.5;
      const wowDepth = amount * 0.015;
      const haunted = hauntedRef.current;
      try {
        vibrato.frequency.value = haunted ? Math.max(3, wowFreq) : wowFreq;
        vibrato.depth.value = haunted ? Math.max(0.08, wowDepth) : wowDepth;
      } catch { /* ignore */ }
    }

    if (noiseGain) {
      const haunted = hauntedRef.current;
      const base = playing ? (haunted ? 0.025 : 0.012) : (tape ? 0.004 : 0);
      const hiss = base + amount * (playing ? 0.08 : 0.02);
      try { noiseGain.gain.rampTo(Math.min(0.14, hiss), 0.25); } catch { /* ignore */ }
    }

    clearDropouts();
    if (playing && amount > 0.03) {
      const schedule = () => {
        const t = tapeRef.current;
        const a = Math.max(0, Math.min(100, Number(t?.corruption) || 0)) / 100;
        const isUA = t?.isCustom && t?.audioSource && t.audioSource !== 'generated';
        if (!isUA || a <= 0.03 || !playerRef.current || playerRef.current.state !== 'started') return;
        const gap = 900 + Math.random() * (2200 - a * 1400);
        dropoutTimerRef.current = setTimeout(() => {
          const g = dropoutGainRef.current;
          const p = playerRef.current;
          if (!g || !p || p.state !== 'started') { schedule(); return; }
          const dip = Math.min(0.85, 0.15 + a * 0.7);
          const dur = 0.05 + Math.random() * (0.08 + a * 0.25);
          try {
            const now = Tone.now();
            g.gain.cancelScheduledValues(now);
            g.gain.setValueAtTime(1, now);
            g.gain.linearRampToValueAtTime(1 - dip, now + 0.02);
            g.gain.linearRampToValueAtTime(1, now + dur);
          } catch { /* ignore */ }
          schedule();
        }, gap);
      };
      schedule();
    }
  }, [clearDropouts]);

  // ── Load a track into the player ──
  const loadTrack = useCallback(async (tape, trackSide, trackIdx) => {
    const player = playerRef.current;
    if (!player) return;

    const tracks = getSideTracks(tape, trackSide);
    const track  = tracks[trackIdx];
    if (!track) return;

    setIsLoading(true);
    loadFailedRef.current = false;
    try {
      await Tone.start(); // unlock AudioContext on first gesture
      if (track.audioId || tape?.isCustom) {
        const audioId = track.audioId || tape.audioId;
        const blob = audioId ? await getAudioBlob(audioId) : null;
        if (!blob) throw new Error('Audio blob missing');
        const url = URL.createObjectURL(blob);
        try {
          await player.load(url);
        } finally {
          URL.revokeObjectURL(url);
        }
        durationRef.current = player.buffer?.duration || track.duration || tape?.audioDuration || 12;
      } else {
        await player.load(`/tracks/${track.file}`);
        // Trust the decoded audio over the number in tapes.js, so the counter and reels stay exact
        durationRef.current = player.buffer?.duration || track.duration;
      }
      offsetRef.current = 0;
      applyCorruptionEffects(tape, false);
    } catch (err) {
      console.warn(`Could not load track`, err);
      // The player may still hold the previous song. Never play it under this tape's name.
      loadFailedRef.current = true;
      try { player.stop(); } catch { /* ignore */ }
      onLoadErrorRef.current?.();
      durationRef.current = track.duration || tape?.audioDuration || 12;
      offsetRef.current = 0;
      applyCorruptionEffects(tape, false);
    }
    setIsLoading(false);
  }, [applyCorruptionEffects]);

  // ── Progress tracking via requestAnimationFrame ──
  function startProgressTracking() {
    cancelAnimationFrame(progressRef.current);

    function tick() {
      const player = playerRef.current;
      if (!player || !player.loaded) return;

      const elapsed  = Tone.now() - startTimeRef.current + offsetRef.current;
      const duration = durationRef.current;
      const rate     = hauntedRef.current ? 0.85 : 1;
      const adjusted = elapsed * rate;
      const pct      = Math.min((adjusted % duration) / duration, 1);

      setProgress(pct);

      // With looping players we never hit end — just keep tracking
      progressRef.current = requestAnimationFrame(tick);
    }

    progressRef.current = requestAnimationFrame(tick);
  }

  // ── Internal play ──
  async function _playTrack(tape, side, idx) {
    const player = playerRef.current;
    if (!player) return;

    await loadTrack(tape, side, idx);
    if (loadFailedRef.current) return;

    try {
      await Tone.start();
      player.stop();
      player.playbackRate = hauntedRef.current ? 0.85 : 1;

      if (player.loaded) {
        player.start(Tone.now(), offsetRef.current);
      }
    } catch (err) {
      console.warn('Playback error:', err);
    }

    startTimeRef.current = Tone.now();
    setIsPlaying(true);
    startHiss(true);
    applyCorruptionEffects(tape, true);
    startProgressTracking();
  }

  // ── Hiss control ──
  function startHiss(playing) {
    const noise     = noiseRef.current;
    const noiseGain = noiseGainRef.current;
    if (!noise || !noiseGain) return;

    if (playing) {
      noiseGain.gain.rampTo(hauntedRef.current ? 0.025 : 0.012, 0.3);
      if (noise.state !== 'started') noise.start();
    } else {
      noiseGain.gain.rampTo(0.004, 0.5); // quiet idle hiss when tape loaded
    }
  }

  // ── PUBLIC API ──

  const loadTape = useCallback(async (tape) => {
    cancelAnimationFrame(progressRef.current);
    playerRef.current?.stop();

    setLoadedTape(tape);
    tapeRef.current = tape;
    setIsPlaying(false);
    setProgress(0);
    setSide('A');
    setTrackIndex(0);
    sideRef.current = 'A';
    trackIndexRef.current = 0;
    offsetRef.current = 0;

    await loadTrack(tape, 'A', 0);

    const noise     = noiseRef.current;
    const noiseGain = noiseGainRef.current;
    if (noise && noiseGain && noise.state !== 'started') {
      try { noise.start(); } catch { /* ignore */ }
    }
  }, [loadTrack]);

  const play = useCallback(async () => {
    const tape = tapeRef.current;
    if (!tape || isPlaying) return;

    // If we have an offset (resumed), don't reload
    if (offsetRef.current > 0 && playerRef.current?.loaded && !loadFailedRef.current) {
      await Tone.start();
      playerRef.current.playbackRate = hauntedRef.current ? 0.85 : 1;
      try {
        playerRef.current.start(Tone.now(), offsetRef.current);
      } catch (err) {
        console.warn('Resume error:', err);
      }
      startTimeRef.current = Tone.now();
      setIsPlaying(true);
      startHiss(true);
      applyCorruptionEffects(tape, true);
      startProgressTracking();
    } else {
      await _playTrack(tape, sideRef.current, trackIndexRef.current);
    }
  }, [isPlaying, _playTrack, applyCorruptionEffects]);

  const pause = useCallback(() => {
    if (!isPlaying) return;
    cancelAnimationFrame(progressRef.current);

    const player = playerRef.current;
    if (player?.loaded && player.state === 'started') {
      // Save position
      const elapsed = Tone.now() - startTimeRef.current;
      const rate    = hauntedRef.current ? 0.85 : 1;
      // The player loops, so keep the saved position inside the song
      const dur = durationRef.current || Infinity;
      offsetRef.current = (offsetRef.current + elapsed * rate) % dur;
      try { player.stop(); } catch { /* ignore */ }
    }

    setIsPlaying(false);
    startHiss(false);
    clearDropouts();
    applyCorruptionEffects(tapeRef.current, false);
  }, [isPlaying, applyCorruptionEffects, clearDropouts]);

  const stop = useCallback(() => {
    cancelAnimationFrame(progressRef.current);
    try { playerRef.current?.stop(); } catch { /* ignore */ }
    clearDropouts();
    offsetRef.current = 0;
    setIsPlaying(false);
    setProgress(0);
    setTrackIndex(0);
    trackIndexRef.current = 0;
    startHiss(false);
    applyCorruptionEffects(tapeRef.current, false);
  }, [applyCorruptionEffects, clearDropouts]);

  // Restart playback from the saved offset without reloading the song
  // (reloading would reset the position to 0).
  function resumeAtOffset() {
    const player = playerRef.current;
    const tape = tapeRef.current;
    if (!player || !tape || !player.loaded || loadFailedRef.current) return;
    try {
      player.playbackRate = hauntedRef.current ? 0.85 : 1;
      player.start(Tone.now(), offsetRef.current);
    } catch (err) {
      console.warn('Resume error:', err);
      return;
    }
    startTimeRef.current = Tone.now();
    setIsPlaying(true);
    startHiss(true);
    applyCorruptionEffects(tape, true);
    startProgressTracking();
  }

  const rewind = useCallback(() => {
    const wasPlaying = isPlaying;
    pause();
    offsetRef.current = Math.max(0, offsetRef.current - 10); // -10 seconds
    setProgress(Math.max(0, offsetRef.current / durationRef.current));
    if (wasPlaying) setTimeout(resumeAtOffset, 50);
  }, [isPlaying, pause, resumeAtOffset]);

  const fastForward = useCallback(() => {
    const wasPlaying = isPlaying;
    pause();
    const dur = durationRef.current;
    offsetRef.current = Math.min(dur - 1, offsetRef.current + 10); // +10 seconds
    setProgress(Math.min(1, offsetRef.current / dur));
    if (wasPlaying) setTimeout(resumeAtOffset, 50);
  }, [isPlaying, pause, resumeAtOffset]);

  // Deck power: the idle hiss must go silent when the deck is off
  const setPowered = useCallback((on) => {
    poweredRef.current = on;
    const noise = noiseRef.current;
    const noiseGain = noiseGainRef.current;
    if (!noise || !noiseGain) return;
    try {
      if (!on) {
        noiseGain.gain.rampTo(0, 0.2);
      } else if (tapeRef.current) {
        noiseGain.gain.rampTo(0.004, 0.3);
        if (noise.state !== 'started') noise.start();
      }
    } catch { /* ignore */ }
  }, []);

  const flipSide = useCallback(() => {
    cancelAnimationFrame(progressRef.current);
    try { playerRef.current?.stop(); } catch { /* ignore */ }
    clearDropouts();
    offsetRef.current = 0;

    const newSide = sideRef.current === 'A' ? 'B' : 'A';
    setSide(newSide);
    sideRef.current = newSide;
    setTrackIndex(0);
    trackIndexRef.current = 0;
    setIsPlaying(false);
    setProgress(0);

    if (tapeRef.current) {
      loadTrack(tapeRef.current, newSide, 0);
    }
    startHiss(false);
    applyCorruptionEffects(tapeRef.current, false);
  }, [loadTrack, applyCorruptionEffects, clearDropouts]);

  const eject = useCallback(() => {
    cancelAnimationFrame(progressRef.current);
    try { playerRef.current?.stop(); } catch { /* ignore */ }
    clearDropouts();

    const noiseGain = noiseGainRef.current;
    const noise     = noiseRef.current;
    if (noiseGain) noiseGain.gain.rampTo(0, 0.3);
    setTimeout(() => { try { noise?.stop(); } catch { /* ignore */ } }, 400);

    offsetRef.current = 0;
    setLoadedTape(null);
    tapeRef.current = null;
    setIsPlaying(false);
    setProgress(0);
    setSide('A');
    setTrackIndex(0);
    applyCorruptionEffects(null, false);
  }, [applyCorruptionEffects, clearDropouts]);

  const toggleHaunted = useCallback(() => {
    const next = !hauntedRef.current;
    setIsHaunted(next);
    hauntedRef.current = next;

    const player = playerRef.current;
    const pitch = pitchRef.current;
    if (player) player.playbackRate = next ? 0.85 : 1;
    if (pitch) pitch.pitch = next ? -1 : 0;
    applyCorruptionEffects(tapeRef.current, isPlaying);
  }, [isPlaying, applyCorruptionEffects]);

  return {
    // State
    loadedTape,
    isPlaying,
    isHaunted,
    isLoading,
    progress,
    side,
    currentTrackIndex,
    // Actions
    setPowered,
    loadTape,
    play,
    pause,
    stop,
    rewind,
    fastForward,
    flipSide,
    eject,
    toggleHaunted,
  };
}
