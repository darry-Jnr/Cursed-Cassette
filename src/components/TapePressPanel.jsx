import { useEffect, useMemo, useRef, useState } from 'react';
import { encodeTape, decodeTape } from '../utils/tapeCodec.js';
import { createCustomTape } from '../utils/customTapes.js';
import { putAudioBlob } from '../utils/audioStore.js';
import { validateUploadFile, validateRecordingDuration, MAX_RECORD_SECONDS } from '../utils/audioValidation.js';
import { playUiSound } from '../utils/uiSounds.js';
import './TapePressPanel.css';

function sanitizeForInput(text, maxLen) {
  return String(text ?? '').replace(/<[^>]*>/g, '').slice(0, maxLen);
}

function makeAudioId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return `aud-${crypto.randomUUID()}`;
  return `aud-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

const WEAR_POSITIONS = [
  { label: 'CLEAN', value: 0 },
  { label: 'WORN', value: 35 },
  { label: 'CURSED', value: 80 },
];

export default function TapePressPanel({
  isPowered = false,
  customTapes = [],
  onCreateTape,
  onImportTape,
  onBlockedAction,
  onGhostMessage,
}) {
  const [tab, setTab] = useState('create');

  // CREATE state
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [corruption, setCorruption] = useState(35);
  const [soundSource, setSoundSource] = useState('record');
  const [printing, setPrinting] = useState(false);
  const [printMsg, setPrintMsg] = useState('');

  // Audio state
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioName, setAudioName] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingKind, setRecordingKind] = useState('pc'); // pc | pc-mic | mic
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [level, setLevel] = useState(0);
  const [micOnlyOffer, setMicOnlyOffer] = useState(false);

  // SHARE state
  const [shareTapeId, setShareTapeId] = useState('');
  const [shareCode, setShareCode] = useState('');
  const [receiveCode, setReceiveCode] = useState('');
  const [copied, setCopied] = useState(false);

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  // ── NEW: PC SOUND + MIC REFS ──
  const pcStreamRef    = useRef(null);  // getDisplayMedia stream
  const micStreamRef   = useRef(null);  // getUserMedia stream (opened lazily)
  const micSourceRef   = useRef(null);  // MediaStreamAudioSourceNode for mic
  const pcGainRef      = useRef(null);  // GainNode for PC audio (always 1)
  const micGainRef     = useRef(null);  // GainNode for mic (0 or 1)
  const destNodeRef    = useRef(null);  // MediaStreamAudioDestinationNode
  const [micOn, setMicOn] = useState(false);  // MIC switch state
  const micOnRef       = useRef(false);       // sync mirror for async handlers
  const recordingKindRef = useRef('pc');      // what the active capture contains

  const chunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const recordStartRef = useRef(0);
  const levelRafRef = useRef(0);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const previewAudioRef = useRef(null);
  const fileInputRef = useRef(null);

  const customOptions = useMemo(() => customTapes.filter(t => t.isCustom), [customTapes]);
  const selectedShareTape = customOptions.find(t => t.id === shareTapeId) || customOptions[0] || null;

  const clearPreviewUrl = () => {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
  };

  // ── Release all audio tracks and Web Audio nodes ──
  const stopLevelMeter = () => {
    if (levelRafRef.current) cancelAnimationFrame(levelRafRef.current);
    levelRafRef.current = 0;
    setLevel(0);
    try { analyserRef.current?.disconnect(); } catch { /* ignore */ }
    analyserRef.current = null;
    if (audioCtxRef.current) {
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      ctx.close?.().catch(() => {});
    }
    pcGainRef.current  = null;
    micGainRef.current = null;
    micSourceRef.current = null;
    destNodeRef.current = null;
  };

  const stopAllStreams = ({ keepMic = false } = {}) => {
    [pcStreamRef, mediaStreamRef].forEach(ref => {
      if (ref.current) {
        ref.current.getTracks().forEach(t => t.stop());
        ref.current = null;
      }
    });
    if (!keepMic) {
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach(t => t.stop());
        micStreamRef.current = null;
      }
      micOnRef.current = false;
      setMicOn(false);
    }
  };

  const stopRecordingInternal = ({ keepMic = false } = {}) => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try { rec.stop(); } catch {
        stopLevelMeter();
        stopAllStreams({ keepMic });
        setIsRecording(false);
      }
    } else {
      stopLevelMeter();
      stopAllStreams({ keepMic });
    }
  };

  useEffect(() => () => {
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    if (levelRafRef.current) cancelAnimationFrame(levelRafRef.current);
    try { mediaRecorderRef.current?.state !== 'inactive' && mediaRecorderRef.current?.stop(); } catch { /* ignore */ }
    stopAllStreams();
    stopLevelMeter();
    clearPreviewUrl();
  }, []);

  // Powering off cancels the capture and releases the mic.
  useEffect(() => {
    if (isPowered) return;
    const id = setTimeout(() => {
      stopRecordingInternal();
      stopAllStreams();
      stopLevelMeter();
      setIsRecording(false);
      setRecordingKind('pc');
      recordingKindRef.current = 'pc';
      setMicOnlyOffer(false);
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPowered]);

  const ghostError = (text) => {
    onGhostMessage?.({ text, style: 'shout' });
  };

  const ghostBadCode = () => {
    onGhostMessage?.({ situation: 'bad_code' });
  };

  const handlePanelClick = (e) => {
    if (isPowered) return;
    e.preventDefault();
    e.stopPropagation();
    onBlockedAction?.();
  };

  const resetAudio = ({ keepMic = false } = {}) => {
    stopRecordingInternal({ keepMic });
    stopAllStreams({ keepMic });
    clearPreviewUrl();
    setAudioBlob(null);
    setAudioDuration(0);
    setAudioName('');
    setRecordSeconds(0);
    setIsRecording(false);
    setRecordingKind('pc');
    recordingKindRef.current = 'pc';
    setMicOnlyOffer(false);
    if (!keepMic) {
      micOnRef.current = false;
      setMicOn(false);
    }
  };

  const handleSourceChange = (src) => {
    if (!isPowered || printing) return;
    setSoundSource(src);
    resetAudio();
  };

  // ── Level meter from a mixed destination stream ──
  const startLevelMeter = (stream) => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = audioCtxRef.current || new Ctx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        setLevel(Math.min(100, Math.round(Math.sqrt(sum / data.length) * 180)));
        levelRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch { /* ignore */ }
  };

  // ── Open the mic stream on the first flip to ON ──
  const openMicStream = async () => {
    if (micStreamRef.current) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone is not available in this browser.');
    }
    const micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      }
    });
    micStreamRef.current = micStream;
  };

  // Connect the already-open mic stream into the current recording graph.
  const connectMicSource = () => {
    const ctx = audioCtxRef.current;
    const micGain = micGainRef.current;
    if (!ctx || !micGain || !micStreamRef.current || micSourceRef.current) return;
    const micSource = ctx.createMediaStreamSource(micStreamRef.current);
    micSource.connect(micGain);
    micSourceRef.current = micSource;
  };

  const setMicGain = (value) => {
    const ctx = audioCtxRef.current;
    if (!ctx || !micGainRef.current) return;
    micGainRef.current.gain.setTargetAtTime(value, ctx.currentTime, 0.05);
  };

  // ── MIC SWITCH toggle (can fire during recording) ──
  const handleMicToggle = async () => {
    if (!isPowered || printing) return;
    playUiSound('button');
    setMicOnlyOffer(false);

    if (micOnRef.current) {
      // Turn mic OFF — keep the stream open but silent via gain 0.
      micOnRef.current = false;
      setMicOn(false);
      setMicGain(0);
      return;
    }

    // Turn mic ON — open on first use, then unmute.
    try {
      await openMicStream();
    } catch {
      micOnRef.current = false;
      setMicOn(false);
      ghostError('Mic denied. Flip the switch and allow microphone access.');
      return;
    }

    micOnRef.current = true;
    setMicOn(true);
    onGhostMessage?.({ situation: 'mic_on' });
    if (isRecording) {
      connectMicSource();
      setMicGain(1);
      if (recordingKindRef.current !== 'mic') {
        recordingKindRef.current = 'pc-mic';
        setRecordingKind('pc-mic');
      }
    }
  };

  // ── Shared recorder setup for PC and mic-only captures ──
  const beginRecording = (stream, kind) => {
    chunksRef.current = [];
    const options = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? { mimeType: 'audio/webm;codecs=opus' }
      : undefined;
    const rec = new MediaRecorder(stream, options);
    mediaRecorderRef.current = rec;

    rec.ondataavailable = (e) => {
      if (e.data?.size > 0) chunksRef.current.push(e.data);
    };

    rec.onstop = () => {
      const elapsed = Math.min(MAX_RECORD_SECONDS, (Date.now() - recordStartRef.current) / 1000);
      const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
      const finalKind = recordingKindRef.current;
      stopAllStreams();
      stopLevelMeter();
      setIsRecording(false);
      setRecordingKind('pc');
      recordingKindRef.current = 'pc';
      if (recordTimerRef.current) { clearInterval(recordTimerRef.current); recordTimerRef.current = null; }

      const durCheck = validateRecordingDuration(elapsed);
      if (!durCheck.ok || blob.size <= 0) {
        ghostError(durCheck.error || 'Recording was empty. Try again.');
        return;
      }
      clearPreviewUrl();
      const url = URL.createObjectURL(blob);
      setAudioBlob(blob);
      setAudioDuration(elapsed);
      setAudioName(finalKind === 'mic' ? 'Mic recording' : finalKind === 'pc-mic' ? 'PC + Mic recording' : 'PC recording');
      setPreviewUrl(url);
    };

    recordingKindRef.current = kind;
    setRecordingKind(kind);
    recordStartRef.current = Date.now();
    setRecordSeconds(0);
    setIsRecording(true);
    onGhostMessage?.({ situation: 'rec_start' });
    rec.start(250);

    recordTimerRef.current = setInterval(() => {
      const elapsed = (Date.now() - recordStartRef.current) / 1000;
      setRecordSeconds(Math.min(MAX_RECORD_SECONDS, elapsed));
      if (elapsed >= MAX_RECORD_SECONDS) stopRecordingInternal();
    }, 100);
  };

  // ── START RECORDING (PC sound + optional mic) ──
  const startRecording = async () => {
    if (!isPowered || printing || isRecording) return;

    const keepMic = micOnRef.current;
    resetAudio({ keepMic });
    setMicOnlyOffer(false);

    if (!navigator.mediaDevices?.getDisplayMedia) {
      stopAllStreams();
      ghostError('This browser cannot share PC sound. Use Chrome and tick "Share tab audio".');
      return;
    }

    let pcStream;
    try {
      pcStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
    } catch {
      stopAllStreams();
      ghostError('Screen share cancelled. Try again and tick "Share tab audio".');
      return;
    }

    // Stop the video track immediately — we only want audio.
    pcStream.getVideoTracks().forEach(t => t.stop());

    const pcAudioTracks = pcStream.getAudioTracks();
    if (pcAudioTracks.length === 0) {
      pcStream.getTracks().forEach(t => t.stop());
      ghostError('No PC sound came through. Use Chrome and tick Share tab audio.');
      if (micOnRef.current) {
        setMicOnlyOffer(true);
        ghostError('MIC is ON — record your mic only?');
      }
      return;
    }

    pcStreamRef.current = pcStream;

    try {
      // Build Web Audio mixing graph.
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) throw new Error('Web Audio is not available in this browser.');
      const ctx = new Ctx();
      audioCtxRef.current = ctx;

      const dest = ctx.createMediaStreamDestination();
      destNodeRef.current = dest;

      // PC gain (always 1).
      const pcGain = ctx.createGain();
      pcGain.gain.value = 1;
      pcGainRef.current = pcGain;
      const pcSource = ctx.createMediaStreamSource(new MediaStream(pcAudioTracks));
      pcSource.connect(pcGain);
      pcGain.connect(dest);

      // Mic gain (0 by default, 1 when MIC is ON).
      const micGain = ctx.createGain();
      micGain.gain.value = 0;
      micGainRef.current = micGain;
      micGain.connect(dest);

      let kind = 'pc';
      if (micOnRef.current) {
        try {
          await openMicStream();
          connectMicSource();
          micGain.gain.setValueAtTime(1, ctx.currentTime);
          kind = 'pc-mic';
        } catch {
          micOnRef.current = false;
          setMicOn(false);
          ghostError('Mic denied. Recording PC sound only.');
        }
      }

      // Level meter on the mixed output.
      startLevelMeter(dest.stream);

      // If the user ends the screen share from the browser bar.
      pcAudioTracks.forEach(track => {
        track.onended = () => {
          if (mediaRecorderRef.current?.state !== 'inactive') {
            stopRecordingInternal();
          }
        };
      });

      beginRecording(dest.stream, kind);
    } catch (err) {
      stopAllStreams();
      stopLevelMeter();
      ghostError(err?.message || 'Could not start recording. Try again.');
    }
  };

  // ── MIC-ONLY FALLBACK (offered when the share has no audio) ──
  const startMicOnlyRecording = async () => {
    if (!isPowered || printing || isRecording) return;
    playUiSound('button');
    if (!micOnRef.current) {
      setMicOnlyOffer(false);
      ghostError('Flip MIC on first, then record.');
      return;
    }

    resetAudio({ keepMic: true });
    setMicOnlyOffer(false);

    try {
      await openMicStream();
    } catch {
      micOnRef.current = false;
      setMicOn(false);
      ghostError('Mic denied. Allow microphone access, then try again.');
      return;
    }

    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) throw new Error('Web Audio is not available in this browser.');
      const ctx = new Ctx();
      audioCtxRef.current = ctx;

      const dest = ctx.createMediaStreamDestination();
      destNodeRef.current = dest;

      const micGain = ctx.createGain();
      micGain.gain.value = 1;
      micGainRef.current = micGain;
      micGain.connect(dest);
      connectMicSource();

      startLevelMeter(dest.stream);
      beginRecording(dest.stream, 'mic');
    } catch (err) {
      stopAllStreams();
      stopLevelMeter();
      ghostError(err?.message || 'Could not record mic only. Try again.');
    }
  };

  const stopRecording = () => {
    if (!isRecording) return;
    stopRecordingInternal();
  };

  // The big round REC key starts/stops the PC capture directly.
  const handleRecKey = () => {
    if (!isPowered || printing) return;
    playUiSound('button');
    if (isRecording) {
      stopRecording();
      return;
    }
    if (soundSource !== 'record') setSoundSource('record');
    startRecording();
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = validateUploadFile(file);
    if (!check.ok) {
      ghostError(check.error);
      return;
    }
    resetAudio();
    const url = URL.createObjectURL(file);
    // get duration
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.src = url;
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      setAudioBlob(file);
      setAudioDuration(dur || 1);
      setAudioName(file.name);
      clearPreviewUrl();
      setPreviewUrl(url);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      ghostError('Could not read that audio file. Try another.');
    };
  };

  // UPLOAD is a direct shortcut to the file picker.
  const handleUploadKey = () => {
    if (!isPowered || printing) return;
    playUiSound('button');
    if (soundSource !== 'upload') handleSourceChange('upload');
    fileInputRef.current?.click();
  };

  const previewAudio = () => {
    if (!previewUrl) return;
    playUiSound('button');
    try {
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current.currentTime = 0;
      }
      const a = new Audio(previewUrl);
      previewAudioRef.current = a;
      a.play().catch(() => {});
    } catch {
      // ignore
    }
  };

  const hasSound = !!audioBlob;

  const handlePrint = async () => {
    if (!isPowered || printing) return;
    const cleanTitle = sanitizeForInput(title, 30).trim();
    const cleanNote = sanitizeForInput(note, 300).trim();
    if (!cleanTitle) {
      ghostError('Title required. Name that cursed tape.');
      return;
    }
    if (!hasSound) {
      ghostError('Pick a sound first: PC SOUND or UPLOAD.');
      return;
    }

    setPrinting(true);
    setPrintMsg('PRINTING...');
    try {
      let audioId;
      let audioDurationToSave = audioDuration;
      if (!audioBlob) throw new Error('No audio');
      const durCheck = soundSource === 'record' ? validateRecordingDuration(audioDuration) : { ok: true };
      if (!durCheck.ok) throw new Error(durCheck.error);
      audioId = makeAudioId();
      await putAudioBlob(audioId, audioBlob);
      audioDurationToSave = Math.max(1, Math.min(30, audioDuration || 1));

      await new Promise(r => setTimeout(r, 350));
      setPrintMsg('DUBBING SOUND...');
      await new Promise(r => setTimeout(r, 450));
      setPrintMsg('CURSING TAPE...');
      await new Promise(r => setTimeout(r, 300));

      const res = createCustomTape({
        title: cleanTitle,
        memory: cleanNote,
        corruption,
        audioSource: soundSource,
        audioId,
        audioDuration: audioDurationToSave,
      });
      if (!res.ok) {
        ghostError(res.errors?.[0] || 'Bad tape data. Try again.');
        setPrinting(false);
        setPrintMsg('');
        return;
      }

      onCreateTape?.(res.tape);
      setPrintMsg('TAPE PRINTED');
      setTitle('');
      setNote('');
      setCorruption(35);
      resetAudio();
      setSoundSource('record');
      setTimeout(() => { setPrinting(false); setPrintMsg(''); }, 900);
    } catch (err) {
      ghostError(err?.message || 'Could not print tape. Try again.');
      setPrinting(false);
      setPrintMsg('');
    }
  };

  const handleShare = async () => {
    if (!isPowered) return;
    const tape = selectedShareTape;
    if (!tape) {
      ghostError('No custom tape to share yet.');
      return;
    }
    const code = encodeTape({
      title: tape.title,
      memory: tape.note ?? tape.memory ?? '',
      style: tape.style,
      corruption: tape.corruption,
    });
    if (!code) {
      ghostError('Could not forge share code.');
      return;
    }
    setShareCode(code);
    setCopied(false);
  };

  const handleCopy = async () => {
    if (!shareCode) return;
    try {
      await navigator.clipboard.writeText(shareCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      ghostError('Copy failed. Curse the clipboard.');
    }
  };

  const handleReceivePrint = async () => {
    if (!isPowered || printing) return;
    const code = receiveCode.trim();
    const decoded = decodeTape(code);
    if (!decoded) {
      ghostBadCode();
      return;
    }
    const res = createCustomTape({ ...decoded, audioSource: 'record' });
    if (!res.ok) {
      ghostBadCode();
      return;
    }
    setPrinting(true);
    setPrintMsg('READING CODE...');
    await new Promise(r => setTimeout(r, 350));
    setPrintMsg('PRINTING TAPE...');
    await new Promise(r => setTimeout(r, 500));
    onImportTape?.(res.tape);
    setReceiveCode('');
    setPrintMsg('TAPE PRINTED');
    setTimeout(() => { setPrinting(false); setPrintMsg(''); }, 900);
  };

  // Derived display state for the merged VFD window.
  const wearIndex = corruption >= 60 ? 2 : corruption >= 15 ? 1 : 0;
  const displayStatus = !isPowered
    ? 'OFF'
    : isRecording
      ? 'REC'
      : audioBlob
        ? 'FILE LOADED'
        : tab === 'share' ? 'SHARE MODE' : 'READY';
  const displayTime = isRecording ? recordSeconds : audioBlob ? audioDuration : 0;
  const displayDetail = !isPowered
    ? '- - -'
    : isRecording
      ? (recordingKind === 'mic' ? 'MIC INPUT' : recordingKind === 'pc-mic' || micOn ? 'PC + MIC' : 'PC SOUND')
      : audioBlob
        ? audioName
        : tab === 'share'
          ? 'SEND / RECEIVE'
          : title ? title.toUpperCase() : 'PC SOUND / FILE READY';

  return (
    <div
      className={`tape-press ${!isPowered ? 'tape-press--off' : ''}`}
      onMouseDownCapture={!isPowered ? handlePanelClick : undefined}
      aria-label="Tape Press panel"
    >
      {/* ── CORNER SCREWS ── */}
      <div className="tp-screw tp-screw--tl" aria-hidden="true"><span /></div>
      <div className="tp-screw tp-screw--tr" aria-hidden="true"><span /></div>
      <div className="tp-screw tp-screw--bl" aria-hidden="true"><span /></div>
      <div className="tp-screw tp-screw--br" aria-hidden="true"><span /></div>

      {/* ── NAMEPLATE ── */}
      <div className="tp-nameplate">
        <div className="tp-nameplate__left">
          <span className="tp-nameplate__brand">TAPE PRESS</span>
          <span className="tp-nameplate__model">CC-DUB II</span>
        </div>
        <div className="tp-nameplate__badges">
          <span className="tp-badge">STEREO</span>
          <span className="tp-badge">DOLBY NR</span>
          <span className="tp-badge">TYPE II</span>
        </div>
      </div>

      {/* ── MERGED VFD DISPLAY ── */}
      <div
        className={`tp-display ${isRecording ? 'tp-display--rec' : ''} ${!isPowered ? 'tp-display--off' : ''}`}
        aria-live="polite"
        aria-label="Status display"
      >
        <div className="tp-display__scanlines" aria-hidden="true" />
        <div className="tp-display__main">
          <span className="tp-display__status-wrap">
            {isRecording && <span className="tp-display__rec-dot" aria-hidden="true" />}
            <span className="tp-display__status">{displayStatus}</span>
          </span>
          <span className="tp-display__timer">
            {formatTime(displayTime)}
            {isRecording && <span className="tp-display__limit"> / 0:30</span>}
          </span>
        </div>
        <div className="tp-display__meta">
          <span className="tp-display__detail" title={displayDetail}>{displayDetail}</span>
          {audioBlob && !isRecording && (
            <span className="tp-display__actions">
              <button
                type="button"
                className="tp-display__key"
                onClick={previewAudio}
                disabled={!isPowered || printing}
                aria-label="Preview audio"
              >
                ▶
              </button>
            </span>
          )}
        </div>
        <div className="tp-display__meter" aria-hidden="true">
          {Array.from({ length: 16 }, (_, i) => {
            const threshold = ((i + 1) / 16) * 100;
            const on = isPowered && level >= threshold;
            return (
              <span
                key={i}
                className={[
                  'tp-meter__seg',
                  on ? 'tp-meter__seg--on' : '',
                  i >= 12 ? 'tp-meter__seg--peak' : '',
                ].join(' ')}
              />
            );
          })}
        </div>
      </div>

      {/* ── TABS ── */}
      <div className="tp-tabs">
        {['create','share'].map(t => (
          <button
            key={t}
            type="button"
            className={`tp-tab ${tab === t ? 'tp-tab--active' : ''}`}
            onClick={() => isPowered && setTab(t)}
            disabled={!isPowered}
          >
            <span className="tp-tab__led" aria-hidden="true" />
            {t.toUpperCase()}
          </button>
        ))}
      </div>

      {/* ── BODY ── */}
      <div className="tp-body">
        {tab === 'create' ? (
          <div className="tp-section tp-create">

            {/* TITLE */}
            <div className="tp-field">
              <div className="tp-silkscreen">TAPE TITLE <span className="tp-count">{title.length}/30</span></div>
              <div className="tp-recess">
                <input
                  className="tp-recess__input"
                  type="text"
                  value={title}
                  maxLength={30}
                  disabled={!isPowered || printing}
                  onChange={e => setTitle(sanitizeForInput(e.target.value, 30))}
                  placeholder="NAME YOUR CURSE"
                />
              </div>
            </div>

            {/* BLACK CONTROL STRIP: PC SOUND / MIC / UPLOAD */}
            <div className="tp-control-strip">
              <div className="tp-strip-label">SOURCE</div>
              <div className="tp-source-row">

                {/* BIG RED PC SOUND KEY — the only record button */}
                <div className="tp-source-btn-wrap tp-source-btn-wrap--rec">
                  <button
                    type="button"
                    className={`tp-rec-key ${soundSource === 'record' ? 'tp-rec-key--active' : ''} ${isRecording ? 'tp-rec-key--recording' : ''}`}
                    onClick={handleRecKey}
                    disabled={!isPowered || printing}
                    aria-label={isRecording ? 'Stop recording PC sound' : 'Record PC sound'}
                  >
                    <span className={`tp-rec-led ${isRecording ? 'tp-rec-led--on' : ''}`} aria-hidden="true" />
                    <span className="tp-rec-key__label">PC SOUND</span>
                  </button>
                  <span className="tp-key-caption">{isRecording ? 'STOP' : 'RECORD'}</span>
                </div>

                {/* MIC SLIDE SWITCH */}
                {soundSource === 'record' && (
                  <div className="tp-source-btn-wrap">
                    <button
                      type="button"
                      className={`tp-mic-switch ${micOn ? 'tp-mic-switch--on' : ''}`}
                      onClick={handleMicToggle}
                      disabled={!isPowered || printing}
                      aria-pressed={micOn}
                      aria-label={micOn ? 'Mic ON — click to disable' : 'Mic OFF — click to enable'}
                    >
                      <span className="tp-mic-switch__track">
                        <span className="tp-mic-switch__thumb" />
                      </span>
                      <span className={`tp-mic-switch__led ${micOn ? 'tp-mic-switch__led--on' : ''}`} aria-hidden="true" />
                    </button>
                    <span className="tp-key-caption">
                      MIC {micOn ? 'ON' : 'OFF'}
                    </span>
                  </div>
                )}

                {/* UPLOAD KEY — opens the file picker directly */}
                <div className="tp-source-btn-wrap">
                  <button
                    type="button"
                    className={`tp-upload-key ${soundSource === 'upload' ? 'tp-upload-key--active' : ''}`}
                    onClick={handleUploadKey}
                    disabled={!isPowered || printing}
                    aria-label="Upload audio file"
                  >
                    <span className="tp-upload-key__icon" aria-hidden="true">▲</span>
                    <span className="tp-upload-key__label">UPLOAD</span>
                  </button>
                  <span className="tp-key-caption">LOAD FILE</span>
                </div>

              </div>

              <input
                ref={fileInputRef}
                className="tp-file-input"
                type="file"
                accept=".mp3,.wav,.ogg,.m4a,audio/*"
                disabled={!isPowered || printing}
                onChange={handleUpload}
                tabIndex={-1}
                aria-hidden="true"
              />

              {/* Hint under the keys */}
              {soundSource === 'record' && !isRecording && !audioBlob && (
                <div className="tp-hint tp-hint--source">
                  PC sound = a tab playing music. Turn MIC on to add your voice.
                </div>
              )}

              {/* Mic-only fallback offer after a silent share */}
              {soundSource === 'record' && micOnlyOffer && !isRecording && (
                <div className="tp-mic-offer" role="status">
                  <span className="tp-mic-offer__text">No PC audio. Record mic only?</span>
                  <button
                    type="button"
                    className="tp-small-key"
                    onClick={startMicOnlyRecording}
                    disabled={!isPowered || printing}
                  >
                    MIC ONLY
                  </button>
                </div>
              )}
            </div>

            {/* 3-POSITION TAPE WEAR SWITCH */}
            <div className="tp-field">
              <div className="tp-silkscreen">TAPE WEAR</div>
              <div
                className="tp-wear-switch"
                role="group"
                aria-label="Corruption level"
                style={{ '--wear-pos': wearIndex }}
              >
                <span className="tp-wear-switch__thumb" aria-hidden="true" />
                {WEAR_POSITIONS.map((pos, i) => (
                  <button
                    key={pos.label}
                    type="button"
                    className={`tp-wear-switch__pos ${wearIndex === i ? 'tp-wear-switch__pos--active' : ''}`}
                    onClick={() => isPowered && !printing && setCorruption(pos.value)}
                    disabled={!isPowered || printing}
                    aria-pressed={wearIndex === i}
                  >
                    {pos.label}
                  </button>
                ))}
              </div>
            </div>

            {/* PRINT BUTTON */}
            <div className="tp-print-wrap">
              <button
                type="button"
                className="tp-print-key"
                onClick={handlePrint}
                disabled={!isPowered || printing || !hasSound}
              >
                <span className="tp-print-key__inner">
                  {printing ? printMsg : 'PRESS TO DUB'}
                </span>
              </button>
              {!hasSound && isPowered && !printing && (
                <div className="tp-hint">Pick a source first.</div>
              )}
              {printing && <div className="tp-print-bar"><div className="tp-print-bar__fill" /></div>}
            </div>

          </div>
        ) : (
          <ShareTab
            isPowered={isPowered}
            customOptions={customOptions}
            selectedShareTape={selectedShareTape}
            shareTapeId={shareTapeId}
            setShareTapeId={id => { setShareTapeId(id); setShareCode(''); setCopied(false); }}
            shareCode={shareCode}
            copied={copied}
            handleShare={handleShare}
            handleCopy={handleCopy}
            receiveCode={receiveCode}
            setReceiveCode={setReceiveCode}
            handleReceivePrint={handleReceivePrint}
            printing={printing}
            printMsg={printMsg}
          />
        )}
      </div>

      {/* ── TAPE SLOT ── */}
      <div className="tp-tape-slot" aria-hidden="true">
        <div className="tp-tape-slot__label">TAPE SLOT</div>
        <div className="tp-tape-slot__opening">
          <div className="tp-tape-slot__inner" />
        </div>
      </div>

    </div>
  );
}

// ─────────────────────────────────────────────
// SHARE TAB — UI only, mock data marked with TODO
// ─────────────────────────────────────────────
function ShareTab({
  isPowered,
  customOptions,
  selectedShareTape,
  shareTapeId,
  setShareTapeId,
  shareCode,
  copied,
  handleShare,
  handleCopy,
  receiveCode,
  setReceiveCode,
  handleReceivePrint,
  printing,
  printMsg,
}) {
  // Track whether the printer-slot animation is playing
  const [ejecting, setEjecting] = useState(false);
  // Error shown below the RECEIVE section
  const [receiveError, setReceiveError] = useState('');

  const hasSelectedTape = !!selectedShareTape;
  const hasTapes        = customOptions.length > 0;

  // TODO: replace with real validation once codec is wired up
  const MOCK_MIN_CODE_LEN = 10;

  const handleReceiveClick = () => {
    if (!isPowered || printing) return;
    setReceiveError('');
    // TODO: replace mock validation with real decodeTape() call
    if (receiveCode.trim().length < MOCK_MIN_CODE_LEN) {
      setReceiveError('That code is cursed. Try another.');
      return;
    }
    // Show printer slot animation
    setEjecting(true);
    setTimeout(() => setEjecting(false), 1200);
    // TODO: wire up real handleReceivePrint() once codec is ready
    handleReceivePrint();
  };

  return (
    <div className="tape-press__section share-tab">

      {/* ── SEND SECTION ── */}
      <div className="share-tab__section-head">SEND A TAPE</div>

      <label className="tape-press__label">MY CUSTOM TAPE</label>

      {/* Dropdown — disabled + hint when no tapes exist */}
      <select
        className="tape-press__input tape-press__select"
        value={shareTapeId || (selectedShareTape?.id ?? '')}
        disabled={!isPowered || !hasTapes}
        onChange={(e) => setShareTapeId(e.target.value)}
        aria-label="Select a tape to share"
      >
        {!hasTapes ? (
          <option value="">— Make a tape first —</option>
        ) : (
          <>
            <option value="" disabled>Pick a tape</option>
            {customOptions.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </>
        )}
      </select>

      {!hasTapes && (
        <div className="tape-press__hint">Make a tape in CREATE first.</div>
      )}

      {/* SHARE button — disabled until a tape is picked */}
      <button
        type="button"
        className="tape-press__print-btn"
        onClick={handleShare}
        disabled={!isPowered || !hasSelectedTape}
        aria-label="Generate share code"
      >
        SHARE
      </button>

      {/* Label-printer code strip */}
      <div className="share-tab__code-strip" aria-live="polite">
        <div className="share-tab__code-strip-label">LABEL PRINTER OUTPUT</div>
        <div className="share-tab__code-strip-body">
          {/* TODO: replace mock value with real encoded code */}
          <span className="share-tab__code-text">
            {shareCode || '- - - - -'}
          </span>
          <button
            type="button"
            className="share-tab__copy-btn"
            onClick={handleCopy}
            disabled={!isPowered || !shareCode}
            aria-label={copied ? 'Copied' : 'Copy code'}
          >
            {copied ? 'COPIED!' : 'COPY'}
          </button>
        </div>
        <div className="share-tab__code-note">Shares the first 10 seconds.</div>
      </div>

      {/* ── TAPE DIVIDER ── */}
      <div className="share-tab__tape-divider" aria-hidden="true">
        <span className="share-tab__tape-divider-reel" />
        <span className="share-tab__tape-divider-ribbon" />
        <span className="share-tab__tape-divider-reel" />
      </div>

      {/* ── RECEIVE SECTION ── */}
      <div className="share-tab__section-head">RECEIVE A TAPE</div>

      <label className="tape-press__label" htmlFor="receive-code-input">
        PASTE A CODE HERE
      </label>
      <input
        id="receive-code-input"
        className="tape-press__input"
        type="text"
        value={receiveCode}
        disabled={!isPowered || printing}
        onChange={(e) => { setReceiveCode(e.target.value); setReceiveError(''); }}
        placeholder="CC1-7F3A…"
        aria-describedby={receiveError ? 'receive-error' : undefined}
        // TODO: remove placeholder example once real codes are testable
        spellCheck={false}
        autoComplete="off"
      />

      <button
        type="button"
        className="tape-press__print-btn"
        onClick={handleReceiveClick}
        disabled={!isPowered || printing || !receiveCode.trim()}
        aria-label="Print received tape"
      >
        {printing ? printMsg : 'PRINT'}
      </button>

      {printing && (
        <div className="tape-press__print-bar">
          <div className="tape-press__print-bar-fill" />
        </div>
      )}

      {/* Error ghost message */}
      {receiveError && (
        <div
          id="receive-error"
          className="share-tab__ghost-error"
          role="alert"
          aria-live="assertive"
        >
          👻 {receiveError}
        </div>
      )}

      {/* Printer slot graphic + eject animation */}
      <div className="share-tab__printer-slot" aria-hidden="true">
        <div className="share-tab__slot-opening" />
        {/* TODO: when real tape is created, show its label here */}
        <div className={`share-tab__slot-tape ${ejecting ? 'share-tab__slot-tape--ejecting' : ''}`}>
          <div className="share-tab__slot-tape-label">
            {receiveCode.trim().slice(0, 12) || 'CURSED TAPE'}
          </div>
        </div>
      </div>

    </div>
  );
}