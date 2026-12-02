import { useEffect, useMemo, useRef, useState } from 'react';
import { encodeTape, decodeTape } from '../utils/tapeCodec.js';
import { createCustomTape } from '../utils/customTapes.js';
import { putAudioBlob } from '../utils/audioStore.js';
import { validateUploadFile, validateRecordingDuration, MAX_RECORD_SECONDS } from '../utils/audioValidation.js';
import './TapePressPanel.css';

const SOUND_SOURCES = ['record', 'upload'];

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
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [level, setLevel] = useState(0);

  // SHARE state
  const [shareTapeId, setShareTapeId] = useState('');
  const [shareCode, setShareCode] = useState('');
  const [receiveCode, setReceiveCode] = useState('');
  const [copied, setCopied] = useState(false);

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const chunksRef = useRef([]);
  const recordTimerRef = useRef(null);
  const recordStartRef = useRef(0);
  const levelRafRef = useRef(0);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const previewAudioRef = useRef(null);

  const customOptions = useMemo(() => customTapes.filter(t => t.isCustom), [customTapes]);
  const selectedShareTape = customOptions.find(t => t.id === shareTapeId) || customOptions[0] || null;

  const clearPreviewUrl = () => {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return '';
    });
  };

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
  };

  const stopMediaStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
  };

  const stopRecordingInternal = () => {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    stopLevelMeter();
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try { rec.stop(); } catch { /* ignore */ }
    }
  };

  useEffect(() => () => {
    if (recordTimerRef.current) clearInterval(recordTimerRef.current);
    if (levelRafRef.current) cancelAnimationFrame(levelRafRef.current);
    try { mediaRecorderRef.current?.state !== 'inactive' && mediaRecorderRef.current?.stop(); } catch { /* ignore */ }
    stopMediaStream();
    stopLevelMeter();
    clearPreviewUrl();
  }, []);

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

  const resetAudio = () => {
    stopRecordingInternal();
    stopMediaStream();
    clearPreviewUrl();
    setAudioBlob(null);
    setAudioDuration(0);
    setAudioName('');
    setRecordSeconds(0);
    setIsRecording(false);
  };

  const handleSourceChange = (src) => {
    if (!isPowered || printing) return;
    setSoundSource(src);
    resetAudio();
  };

  const startLevelMeter = (stream) => {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        setLevel(Math.min(100, Math.round(rms * 180)));
        levelRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // ignore level meter failures
    }
  };

  const startRecording = async () => {
    if (!isPowered || printing || isRecording) return;
    resetAudio();
    if (!navigator.mediaDevices?.getUserMedia) {
      ghostError('No mic access here. Use UPLOAD or GENERATED.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      chunksRef.current = [];
      const options = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? { mimeType: 'audio/webm;codecs=opus' }
        : undefined;
      const rec = new MediaRecorder(stream, options);
      mediaRecorderRef.current = rec;

      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const elapsed = Math.min(MAX_RECORD_SECONDS, (Date.now() - recordStartRef.current) / 1000);
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        stopMediaStream();
        stopLevelMeter();
        setIsRecording(false);
        if (recordTimerRef.current) { clearInterval(recordTimerRef.current); recordTimerRef.current = null; }

        const durCheck = validateRecordingDuration(elapsed);
        if (!durCheck.ok || blob.size <= 0) {
          ghostError(durCheck.error || 'Recording failed. Try again.');
          return;
        }
        clearPreviewUrl();
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioDuration(elapsed);
        setAudioName('Mic recording');
        setPreviewUrl(url);
      };

      // eslint-disable-next-line react-hooks/purity -- event handler
      recordStartRef.current = Date.now();
      setRecordSeconds(0);
      setIsRecording(true);
      startLevelMeter(stream);
      rec.start(250);

      recordTimerRef.current = setInterval(() => {
        const elapsed = (Date.now() - recordStartRef.current) / 1000;
        setRecordSeconds(Math.min(MAX_RECORD_SECONDS, elapsed));
        if (elapsed >= MAX_RECORD_SECONDS) {
          stopRecordingInternal();
        }
      }, 100);
    } catch {
      stopMediaStream();
      stopLevelMeter();
      setIsRecording(false);
      ghostError('Mic denied. Allow microphone access, then try RECORD.');
    }
  };

  const stopRecording = () => {
    if (!isRecording) return;
    stopRecordingInternal();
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

  const previewAudio = () => {
    if (!previewUrl) return;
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
      ghostError('Pick a sound first: RECORD or UPLOAD.');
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

  // Derive display text for the VFD
  const vfdLine1 = isRecording
    ? `REC  ${formatTime(recordSeconds)}`
    : title
      ? title.toUpperCase().slice(0, 18)
      : tab === 'share' ? 'SHARE MODE' : 'READY';
  const vfdLine2 = isRecording
    ? '● RECORDING...'
    : audioBlob
      ? `LOADED  ${formatTime(audioDuration)}`
      : soundSource === 'upload' ? 'INSERT FILE' : 'NO INPUT';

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
        <div className="tp-nameplate__sticker">
          DUAL CASSETTE · HI-FI · TYPE II
        </div>
      </div>

      {/* ── VFD DISPLAY ── */}
      <div className="tp-vfd" aria-live="polite" aria-label="Status display">
        <div className="tp-vfd__scanlines" aria-hidden="true" />
        <div className="tp-vfd__content">
          <span className="tp-vfd__line tp-vfd__line--main">{vfdLine1}</span>
          <span className="tp-vfd__line tp-vfd__line--sub">{isPowered ? vfdLine2 : '- - -'}</span>
        </div>
        <div className={`tp-vfd__rec-badge ${isRecording ? 'tp-vfd__rec-badge--on' : ''}`} aria-hidden="true">
          REC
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
          <div className="tp-section">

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

            <div className="tp-separator"><span>INPUT</span><span className="tp-arrow">›</span><span>SOURCE</span></div>

            {/* SOUND SOURCE */}
            <div className="tp-field">
              <div className="tp-silkscreen">SOUND SOURCE</div>
              <div className="tp-source-row">

                {/* BIG ROUND REC BUTTON */}
                <div className="tp-source-btn-wrap">
                  <button
                    type="button"
                    className={`tp-rec-key ${soundSource === 'record' ? 'tp-rec-key--active' : ''}`}
                    onClick={() => handleSourceChange('record')}
                    disabled={!isPowered || printing}
                    aria-label="Record from microphone"
                  >
                    <span className={`tp-rec-led ${isRecording ? 'tp-rec-led--on' : ''}`} aria-hidden="true" />
                  </button>
                  <span className="tp-silkscreen tp-silkscreen--center">MIC</span>
                </div>

                {/* CHUNKY UPLOAD KEY */}
                <div className="tp-source-btn-wrap">
                  <button
                    type="button"
                    className={`tp-upload-key ${soundSource === 'upload' ? 'tp-upload-key--active' : ''}`}
                    onClick={() => handleSourceChange('upload')}
                    disabled={!isPowered || printing}
                    aria-label="Upload audio file"
                  >
                    <span className="tp-upload-key__icon" aria-hidden="true">▲</span>
                    <span className="tp-upload-key__label">FILE</span>
                  </button>
                  <span className="tp-silkscreen tp-silkscreen--center">UPLOAD</span>
                </div>

              </div>
            </div>

            <div className="tp-separator"><span>SOURCE</span><span className="tp-arrow">›</span><span>LEVEL</span></div>

            {/* RECORD CONTROLS + VERTICAL VU */}
            {soundSource === 'record' && (
              <div className="tp-rec-panel">
                <div className="tp-rec-panel__controls">
                  <button
                    type="button"
                    className={`tp-rec-action ${isRecording ? 'tp-rec-action--stop' : ''}`}
                    onClick={isRecording ? stopRecording : startRecording}
                    disabled={!isPowered || printing}
                  >
                    {isRecording ? '■' : '●'}
                  </button>
                  <span className="tp-rec-timer">{formatTime(recordSeconds)}<br /><span className="tp-silkscreen" style={{fontSize:'9px'}}>/ 0:30</span></span>
                  {audioBlob && !isRecording && (
                    <div className="tp-rec-btns">
                      <button type="button" className="tp-small-key" onClick={previewAudio} disabled={!isPowered || printing}>▶</button>
                      <button type="button" className="tp-small-key" onClick={startRecording} disabled={!isPowered || printing}>↺</button>
                    </div>
                  )}
                </div>
                {/* Vertical LED bar meter */}
                <div className="tp-vu" aria-hidden="true">
                  {Array.from({length: 12}, (_,i) => {
                    const threshold = ((11 - i) / 12) * 100;
                    const on = level > threshold;
                    return (
                      <span key={i} className={[
                        'tp-vu__seg',
                        on ? 'tp-vu__seg--on' : '',
                        i < 2 ? 'tp-vu__seg--red' : i < 4 ? 'tp-vu__seg--yellow' : 'tp-vu__seg--green',
                      ].join(' ')} />
                    );
                  })}
                </div>
              </div>
            )}

            {/* UPLOAD CONTROLS */}
            {soundSource === 'upload' && (
              <div className="tp-upload-panel">
                <input
                  className="tp-file-input"
                  type="file"
                  accept=".mp3,.wav,.ogg,.m4a,audio/*"
                  disabled={!isPowered || printing}
                  onChange={handleUpload}
                />
                {audioName && <div className="tp-file-name">↳ {audioName}</div>}
                {audioBlob && (
                  <button type="button" className="tp-small-key" onClick={previewAudio} disabled={!isPowered || printing}>▶ PREVIEW</button>
                )}
              </div>
            )}

            <div className="tp-separator"><span>LEVEL</span><span className="tp-arrow">›</span><span>OUTPUT</span></div>

            {/* CORRUPTION KNOB */}
            <div className="tp-field tp-field--row">
              <div className="tp-knob-wrap">
                <div className="tp-silkscreen">CORRUPTION</div>
                <div
                  className="tp-knob"
                  role="slider"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={corruption}
                  aria-label="Corruption level"
                >
                  {/* tick marks */}
                  {Array.from({length: 11}, (_,i) => (
                    <span
                      key={i}
                      className="tp-knob__tick"
                      style={{ '--tick-i': i, '--tick-total': 10 }}
                      aria-hidden="true"
                    />
                  ))}
                  {/* notch — rotates with value */}
                  <div
                    className="tp-knob__face"
                    style={{ transform: `rotate(${-135 + (corruption / 100) * 270}deg)` }}
                    onClick={() => {/* click handled via +/- buttons */}}
                    aria-hidden="true"
                  >
                    <span className="tp-knob__notch" />
                  </div>
                  {/* +/- buttons for accessibility */}
                  <button className="tp-knob__minus" onClick={() => isPowered && !printing && setCorruption(c => Math.max(0, c - 5))} disabled={!isPowered || printing} aria-label="Decrease corruption" tabIndex={-1}>−</button>
                  <button className="tp-knob__plus"  onClick={() => isPowered && !printing && setCorruption(c => Math.min(100, c + 5))} disabled={!isPowered || printing} aria-label="Increase corruption" tabIndex={-1}>+</button>
                </div>
              </div>
              <div className="tp-corruption-readout">
                <span className="tp-vfd-mini">{String(corruption).padStart(3,'0')}</span>
                <span className="tp-silkscreen" style={{fontSize:'9px'}}>%</span>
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
            ghostError={ghostError}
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
  ghostError,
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