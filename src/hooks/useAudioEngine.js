import { useCallback, useEffect, useRef, useState } from 'react';
import * as Tone from 'tone';
import { getSideTracks } from '../data/tapes';

// useAudioEngine — wraps Tone.js for all playback.
// Handles track loading, play/pause/stop/rewind/ff,
// side flipping, progress tracking, and Haunted Mode effects.

export function useAudioEngine() {
  // ── Playback state ──
  const [isPlaying, setIsPlaying]         = useState(false);
  const [isHaunted, setIsHaunted]         = useState(false);
  const [progress, setProgress]           = useState(0);       // 0–1
  const [side, setSide]                   = useState('A');
  const [currentTrackIndex, setTrackIndex] = useState(0);
  const [loadedTape, setLoadedTape]       = useState(null);
  const [isLoading, setIsLoading]         = useState(false);

  // ── Tone.js refs ──
  const playerRef      = useRef(null);  // Tone.Player
  const noiseRef       = useRef(null);  // Tone.Noise — cassette hiss
  const noiseGainRef   = useRef(null);  // Tone.Gain — hiss volume
  const pitchRef       = useRef(null);  // Tone.PitchShift — haunted mode
  const vibratoRef     = useRef(null);  // Tone.Vibrato — haunted mode
  const progressRef    = useRef(null);  // rAF id for progress tracking
  const startTimeRef   = useRef(0);     // Tone.now() when play started
  const offsetRef      = useRef(0);     // seconds into track when resumed
  const durationRef    = useRef(0);     // total track duration in seconds
  const sideRef        = useRef('A');
  const trackIndexRef  = useRef(0);
  const tapeRef        = useRef(null);
  const hauntedRef     = useRef(false);

  // Keep refs in sync with state
  useEffect(() => { sideRef.current = side; }, [side]);
  useEffect(() => { trackIndexRef.current = currentTrackIndex; }, [currentTrackIndex]);
  useEffect(() => { tapeRef.current = loadedTape; }, [loadedTape]);
  useEffect(() => { hauntedRef.current = isHaunted; }, [isHaunted]);

  // ── Build the audio chain ──
  // Player → PitchShift → Vibrato → Gain(master) → Destination
  // Noise → NoiseGain → Destination (always on while tape is loaded)
  useEffect(() => {
    // Cassette hiss noise (always present while tape is loaded)
    const noiseGain = new Tone.Gain(0).toDestination();
    const noise = new Tone.Noise('pink').connect(noiseGain);

    // Haunted effects chain
    const vibrato = new Tone.Vibrato({ frequency: 3, depth: 0.08 }).toDestination();
    const pitch   = new Tone.PitchShift({ pitch: -1 }).connect(vibrato);

    // Player output goes through the effects chain
    const player  = new Tone.Player().connect(pitch);
    player.loop = true; // tracks are loops — cycle until stop/eject

    noiseRef.current    = noise;
    noiseGainRef.current = noiseGain;
    pitchRef.current    = pitch;
    vibratoRef.current  = vibrato;
    playerRef.current   = player;

    return () => {
      cancelAnimationFrame(progressRef.current);
      player.stop();
      player.dispose();
      noise.stop();
      noise.dispose();
      noiseGain.dispose();
      pitch.dispose();
      vibrato.dispose();
    };
  }, []);

  // ── Load a track into the player ──
  const loadTrack = useCallback(async (tape, trackSide, trackIdx) => {
    const player = playerRef.current;
    if (!player) return;

    const tracks = getSideTracks(tape, trackSide);
    const track  = tracks[trackIdx];
    if (!track) return;

    setIsLoading(true);
    try {
      await Tone.start(); // unlock AudioContext on first gesture
      await player.load(`/tracks/${track.file}`);
      durationRef.current = track.duration;
      offsetRef.current   = 0;
    } catch (err) {
      console.warn(`Could not load track: /tracks/${track.file}`, err);
      // Still set duration from metadata so UI works without files
      durationRef.current = track.duration;
    }
    setIsLoading(false);
  }, []);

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

  // ── Advance to next track on the current side ──
  function advanceTrack() {
    const tape   = tapeRef.current;
    const side   = sideRef.current;
    const idx    = trackIndexRef.current;
    if (!tape) return;

    const tracks = getSideTracks(tape, side);
    const next   = idx + 1;

    if (next < tracks.length) {
      setTrackIndex(next);
      trackIndexRef.current = next;
      offsetRef.current = 0;
      _playTrack(tape, side, next);
    } else {
      // End of side — stop
      setIsPlaying(false);
      setProgress(1);
      cancelAnimationFrame(progressRef.current);
      playerRef.current?.stop();
      startHiss(false);
    }
  }

  // ── Internal play ──
  async function _playTrack(tape, side, idx) {
    const player = playerRef.current;
    if (!player) return;

    await loadTrack(tape, side, idx);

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

    // Start quiet idle hiss
    const noise     = noiseRef.current;
    const noiseGain = noiseGainRef.current;
    if (noise && noiseGain) {
      noiseGain.gain.rampTo(0.004, 0.3);
      if (noise.state !== 'started') noise.start();
    }
  }, [loadTrack]);

  const play = useCallback(async () => {
    const tape = tapeRef.current;
    if (!tape || isPlaying) return;

    // If we have an offset (resumed), don't reload
    if (offsetRef.current > 0 && playerRef.current?.loaded) {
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
      startProgressTracking();
    } else {
      await _playTrack(tape, sideRef.current, trackIndexRef.current);
    }
  }, [isPlaying]);

  const pause = useCallback(() => {
    if (!isPlaying) return;
    cancelAnimationFrame(progressRef.current);

    const player = playerRef.current;
    if (player?.loaded && player.state === 'started') {
      // Save position
      const elapsed = Tone.now() - startTimeRef.current;
      const rate    = hauntedRef.current ? 0.85 : 1;
      offsetRef.current += elapsed * rate;
      try { player.stop(); } catch (_) {}
    }

    setIsPlaying(false);
    startHiss(false);
  }, [isPlaying]);

  const stop = useCallback(() => {
    cancelAnimationFrame(progressRef.current);
    try { playerRef.current?.stop(); } catch (_) {}
    offsetRef.current = 0;
    setIsPlaying(false);
    setProgress(0);
    setTrackIndex(0);
    trackIndexRef.current = 0;
    startHiss(false);
  }, []);

  const rewind = useCallback(() => {
    const wasPlaying = isPlaying;
    pause();
    offsetRef.current = Math.max(0, offsetRef.current - 10); // -10 seconds
    setProgress(Math.max(0, offsetRef.current / durationRef.current));
    if (wasPlaying) {
      setTimeout(() => {
        _playTrack(tapeRef.current, sideRef.current, trackIndexRef.current);
      }, 50);
    }
  }, [isPlaying, pause]);

  const fastForward = useCallback(() => {
    const wasPlaying = isPlaying;
    pause();
    const dur = durationRef.current;
    offsetRef.current = Math.min(dur - 1, offsetRef.current + 10); // +10 seconds
    setProgress(Math.min(1, offsetRef.current / dur));
    if (wasPlaying) {
      setTimeout(() => {
        _playTrack(tapeRef.current, sideRef.current, trackIndexRef.current);
      }, 50);
    }
  }, [isPlaying, pause]);

  const flipSide = useCallback(() => {
    cancelAnimationFrame(progressRef.current);
    try { playerRef.current?.stop(); } catch (_) {}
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
  }, [loadTrack]);

  const eject = useCallback(() => {
    cancelAnimationFrame(progressRef.current);
    try { playerRef.current?.stop(); } catch (_) {}

    const noiseGain = noiseGainRef.current;
    const noise     = noiseRef.current;
    if (noiseGain) noiseGain.gain.rampTo(0, 0.3);
    setTimeout(() => { try { noise?.stop(); } catch (_) {} }, 400);

    offsetRef.current = 0;
    setLoadedTape(null);
    tapeRef.current = null;
    setIsPlaying(false);
    setProgress(0);
    setSide('A');
    setTrackIndex(0);
  }, []);

  const toggleHaunted = useCallback(() => {
    const next = !hauntedRef.current;
    setIsHaunted(next);
    hauntedRef.current = next;

    const player  = playerRef.current;
    const pitch   = pitchRef.current;
    const vibrato = vibratoRef.current;
    const noiseGain = noiseGainRef.current;

    if (next) {
      // Enable haunted effects
      if (player) player.playbackRate = 0.85;
      if (pitch)  pitch.pitch = -1;
      if (vibrato) {
        vibrato.frequency.value = 3;
        vibrato.depth.value = 0.08;
      }
      if (noiseGain && isPlaying) noiseGain.gain.rampTo(0.025, 0.4);
    } else {
      // Disable haunted effects
      if (player) player.playbackRate = 1;
      if (pitch)  pitch.pitch = 0;
      if (vibrato) {
        vibrato.frequency.value = 0;
        vibrato.depth.value = 0;
      }
      if (noiseGain && isPlaying) noiseGain.gain.rampTo(0.012, 0.4);
    }
  }, [isPlaying]);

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
