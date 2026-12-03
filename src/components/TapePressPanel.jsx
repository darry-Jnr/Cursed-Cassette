import { useEffect, useRef, useState } from 'react';
import * as Tone from 'tone';
import { createCustomTape } from '../utils/customTapes.js';
import { putAudioBlob, deleteAudioBlob } from '../utils/audioStore.js';
import { validateUploadFile, validateAudioDuration, MAX_AUDIO_BYTES } from '../utils/audioValidation.js';
import { sanitizeArtistName, isValidArtistName } from '../utils/profile.js';
import { playUiSound } from '../utils/uiSounds.js';
import './TapePressPanel.css';

// TAPE PRESS: upload a song, name it, and publish it to The Underground in one step.
// The song is stored in this browser (IndexedDB) and listed in The Underground.

const WEAR_POSITIONS = [
  { label: 'CLEAN', value: 0 },
  { label: 'WORN', value: 35 },
  { label: 'CURSED', value: 80 },
];

// Cover colors come from the tape style; pick one from the title so covers vary
const STYLES = ['synthwave', 'eerie', 'static', 'radio'];

function styleForTitle(title) {
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) >>> 0;
  return STYLES[h % STYLES.length];
}

function sanitizeForInput(text, maxLen) {
  return String(text ?? '').replace(/<[^>]*>/g, '').slice(0, maxLen);
}

function makeAudioId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return `aud-${crypto.randomUUID()}`;
  return `aud-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

// "my_song-final.mp3" -> "my song final"
function titleFromFileName(name) {
  return sanitizeForInput(
    String(name).replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim(),
    30,
  );
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

export default function TapePressPanel({
  isPowered = false,
  profileName = '',
  onCreateTape,
  onPublishTape,
  onOpenUnderground,
  onSetArtistName,
  onBlockedAction,
  onGhostMessage,
}) {
  // The artist name is the saved profile name until the user edits it
  const [artistDraft, setArtistDraft] = useState(null);
  const artist = artistDraft ?? profileName;

  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [corruption, setCorruption] = useState(0);
  const [rights, setRights] = useState(false);

  const [file, setFile] = useState(null);
  const [duration, setDuration] = useState(0);
  const [reading, setReading] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  const [printing, setPrinting] = useState(false);
  const [printMsg, setPrintMsg] = useState('');
  const [ejecting, setEjecting] = useState(false);
  const [justPublished, setJustPublished] = useState(false);

  const fileInputRef = useRef(null);
  const bufferRef = useRef(null);   // decoded song, for preview
  const previewRef = useRef(null);  // Tone.Player for preview
  const timersRef = useRef([]);

  const busy = printing || reading;
  const wearIndex = corruption >= 60 ? 2 : corruption >= 15 ? 1 : 0;

  const ghostError = (text) => onGhostMessage?.({ text, style: 'shout' });

  const later = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  // ── Preview (all audio goes through Tone.js) ──
  const stopPreview = () => {
    const p = previewRef.current;
    previewRef.current = null;
    if (!p) return;
    p.onstop = null;
    try { p.stop(); } catch { /* ignore */ }
    p.dispose();
    setPreviewing(false);
  };

  const togglePreview = async () => {
    if (!isPowered || !bufferRef.current) return;
    playUiSound('button');
    if (previewRef.current) {
      stopPreview();
      return;
    }
    try {
      await Tone.start();
      const player = new Tone.Player(bufferRef.current).toDestination();
      player.onstop = () => {
        if (previewRef.current === player) {
          previewRef.current = null;
          player.dispose();
          setPreviewing(false);
        }
      };
      previewRef.current = player;
      setPreviewing(true);
      player.start();
    } catch {
      previewRef.current = null;
      setPreviewing(false);
      ghostError('Could not play that preview. Try another file.');
    }
  };

  // Powering off or leaving cancels the preview and any pending timers
  useEffect(() => {
    if (!isPowered && previewRef.current) {
      const p = previewRef.current;
      previewRef.current = null;
      p.onstop = null;
      try { p.stop(); } catch { /* ignore */ }
      p.dispose();
    }
  }, [isPowered]);

  useEffect(() => () => {
    timersRef.current.forEach(clearTimeout);
    const p = previewRef.current;
    previewRef.current = null;
    if (p) {
      p.onstop = null;
      try { p.stop(); } catch { /* ignore */ }
      p.dispose();
    }
  }, []);

  const handlePanelClick = (e) => {
    if (isPowered) return;
    e.preventDefault();
    e.stopPropagation();
    onBlockedAction?.();
  };

  // ── Picking a song ──
  const handleUploadKey = () => {
    if (!isPowered || busy) return;
    playUiSound('button');
    fileInputRef.current?.click();
  };

  const clearSong = () => {
    stopPreview();
    bufferRef.current = null;
    setFile(null);
    setDuration(0);
  };

  const handleFile = async (e) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (!picked) return;

    const check = validateUploadFile(picked);
    if (!check.ok) {
      ghostError(check.error);
      return;
    }

    clearSong();
    setReading(true);
    try {
      // Decoding proves it is real audio and gives the true length
      const bytes = await picked.arrayBuffer();
      const decoded = await Tone.getContext().decodeAudioData(bytes);
      const lengthCheck = validateAudioDuration(decoded.duration);
      if (!lengthCheck.ok) {
        ghostError(lengthCheck.error);
        return;
      }
      bufferRef.current = decoded;
      setFile(picked);
      setDuration(decoded.duration);
      if (!title.trim()) setTitle(titleFromFileName(picked.name));
    } catch {
      ghostError('Could not read that audio file. Try another one.');
    } finally {
      setReading(false);
    }
  };

  // ── Upload and publish in one step ──
  const cleanTitle = sanitizeForInput(title, 30).trim();
  const cleanArtist = sanitizeArtistName(artist);
  const canPublish = isPowered && !busy && !!file && !!cleanTitle && isValidArtistName(cleanArtist) && rights;

  const handlePublish = async () => {
    if (!isPowered || busy) return;
    if (!file) { ghostError('Pick a song first. Hit UPLOAD.'); return; }
    if (!cleanTitle) { ghostError('Name the song first. Tapes need titles.'); return; }
    if (!isValidArtistName(cleanArtist)) {
      ghostError('Artist name needs 3 to 24 letters, numbers or underscores.');
      return;
    }
    if (!rights) { ghostError('Tick the box. Only share music you made or have the rights to.'); return; }

    setPrinting(true);
    setJustPublished(false);
    stopPreview();
    let audioId = null;

    try {
      if (cleanArtist !== profileName) {
        const named = onSetArtistName?.(cleanArtist);
        if (named && !named.ok) { ghostError(named.error); setPrinting(false); return; }
      }

      setPrintMsg('DUBBING SONG...');
      audioId = makeAudioId();
      await putAudioBlob(audioId, file);
      await pause(450);

      setPrintMsg('PRESSING TAPE...');
      const res = createCustomTape({
        title: cleanTitle,
        memory: sanitizeForInput(note, 300).trim(),
        style: styleForTitle(cleanTitle),
        corruption,
        audioSource: 'upload',
        audioId,
        audioDuration: duration,
      });
      if (!res.ok) {
        await deleteAudioBlob(audioId).catch(() => {});
        ghostError(res.errors?.[0] || 'Bad tape data. Try again.');
        setPrinting(false);
        setPrintMsg('');
        return;
      }
      await pause(400);

      onCreateTape?.(res.tape);
      const published = onPublishTape?.(res.tape);
      if (!published?.ok) {
        // The tape is on your shelf, it just is not listed
        ghostError(published?.errors?.[0] || 'Pressed the tape, but could not list it. Try UPLOAD again.');
      }

      setPrintMsg('TAPE PRESSED');
      setEjecting(true);
      setJustPublished(!!published?.ok);
      later(() => setEjecting(false), 1700);
      later(() => { setPrinting(false); setPrintMsg(''); }, 1100);
      later(() => setJustPublished(false), 3500);

      setTitle('');
      setNote('');
      setCorruption(0);
      setRights(false);
      setArtistDraft(null);
      clearSong();
    } catch (err) {
      if (audioId) await deleteAudioBlob(audioId).catch(() => {});
      ghostError(err?.message || 'Could not press that tape. Try again.');
      setPrinting(false);
      setPrintMsg('');
    }
  };

  // ── What the display shows ──
  const displayStatus = !isPowered
    ? 'OFF'
    : reading ? 'READING'
    : printing ? 'PRESSING'
    : justPublished ? 'PUBLISHED'
    : file ? 'FILE LOADED' : 'READY';
  const displayDetail = !isPowered
    ? '- - -'
    : printing ? printMsg
    : file ? file.name
    : 'UPLOAD A SONG';

  return (
    <div
      className={`tape-press ${!isPowered ? 'tape-press--off' : ''}`}
      onMouseDownCapture={!isPowered ? handlePanelClick : undefined}
      aria-label="Tape Press panel"
    >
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

      {/* ── VFD DISPLAY ── */}
      <div
        className={`tp-display ${!isPowered ? 'tp-display--off' : ''}`}
        aria-live="polite"
        aria-label="Status display"
      >
        <div className="tp-display__scanlines" aria-hidden="true" />
        <div className="tp-display__main">
          <span className="tp-display__status-wrap">
            <span className="tp-display__status">{displayStatus}</span>
          </span>
          <span className="tp-display__timer">{formatTime(file ? duration : 0)}</span>
        </div>
        <div className="tp-display__meta">
          <span className="tp-display__detail" title={displayDetail}>{displayDetail}</span>
          {file && !printing && (
            <span className="tp-display__actions">
              <button
                type="button"
                className="tp-display__key"
                onClick={togglePreview}
                disabled={!isPowered || busy}
                aria-label={previewing ? 'Stop preview' : 'Preview song'}
              >
                {previewing ? '■' : '▶'}
              </button>
            </span>
          )}
        </div>
      </div>

      {/* ── BODY ── */}
      <div className="tp-body">
        <div className="tp-section tp-create">

          {/* ARTIST */}
          <div className="tp-field">
            <div className="tp-silkscreen">ARTIST NAME <span className="tp-count">{cleanArtist.length}/24</span></div>
            <div className="tp-recess">
              <input
                className="tp-recess__input"
                type="text"
                value={artist}
                maxLength={30}
                disabled={!isPowered || busy}
                onChange={(e) => setArtistDraft(e.target.value)}
                placeholder="YOUR ARTIST NAME"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
          </div>

          {/* TITLE */}
          <div className="tp-field">
            <div className="tp-silkscreen">SONG TITLE <span className="tp-count">{title.length}/30</span></div>
            <div className="tp-recess">
              <input
                className="tp-recess__input"
                type="text"
                value={title}
                maxLength={30}
                disabled={!isPowered || busy}
                onChange={(e) => setTitle(sanitizeForInput(e.target.value, 30))}
                placeholder="NAME YOUR SONG"
              />
            </div>
          </div>

          {/* BLACK CONTROL STRIP: UPLOAD */}
          <div className="tp-control-strip">
            <div className="tp-strip-label">SOURCE</div>
            <div className="tp-source-row tp-source-row--single">
              <div className="tp-source-btn-wrap">
                <button
                  type="button"
                  className={`tp-upload-key ${file ? 'tp-upload-key--active' : ''}`}
                  onClick={handleUploadKey}
                  disabled={!isPowered || busy}
                  aria-label={file ? 'Choose a different song' : 'Upload a song'}
                >
                  <span className="tp-upload-key__icon" aria-hidden="true">▲</span>
                  <span className="tp-upload-key__label">UPLOAD</span>
                </button>
                <span className="tp-key-caption">{file ? 'CHANGE FILE' : 'LOAD FILE'}</span>
              </div>
              <div className="tp-source-info">
                <span className="tp-source-info__main">
                  {file ? file.name : 'MP3 / WAV / OGG / M4A'}
                </span>
                <span className="tp-source-info__sub">
                  {file ? `${formatTime(duration)} · ${(file.size / 1048576).toFixed(1)} MB` : `MAX ${MAX_AUDIO_BYTES / 1048576} MB · 10 MIN`}
                </span>
              </div>
            </div>

            <input
              ref={fileInputRef}
              className="tp-file-input"
              type="file"
              accept=".mp3,.wav,.ogg,.m4a,audio/*"
              disabled={!isPowered || busy}
              onChange={handleFile}
              tabIndex={-1}
              aria-hidden="true"
            />
          </div>

          {/* ABOUT (optional) */}
          <div className="tp-field">
            <div className="tp-silkscreen">ABOUT <span className="tp-count">OPTIONAL · {note.length}/300</span></div>
            <div className="tp-recess">
              <input
                className="tp-recess__input"
                type="text"
                value={note}
                maxLength={300}
                disabled={!isPowered || busy}
                onChange={(e) => setNote(sanitizeForInput(e.target.value, 300))}
                placeholder="A LINE FOR THE LABEL"
              />
            </div>
          </div>

          {/* TAPE WEAR (optional) */}
          <div className="tp-field">
            <div className="tp-silkscreen">TAPE WEAR <span className="tp-count">OPTIONAL</span></div>
            <div
              className="tp-wear-switch"
              role="group"
              aria-label="Tape wear"
              style={{ '--wear-pos': wearIndex }}
            >
              <span className="tp-wear-switch__thumb" aria-hidden="true" />
              {WEAR_POSITIONS.map((pos, i) => (
                <button
                  key={pos.label}
                  type="button"
                  className={`tp-wear-switch__pos ${wearIndex === i ? 'tp-wear-switch__pos--active' : ''}`}
                  onClick={() => isPowered && !busy && setCorruption(pos.value)}
                  disabled={!isPowered || busy}
                  aria-pressed={wearIndex === i}
                >
                  {pos.label}
                </button>
              ))}
            </div>
          </div>

          {/* RIGHTS */}
          <label className="tp-rights">
            <input
              type="checkbox"
              checked={rights}
              disabled={!isPowered || busy}
              onChange={(e) => setRights(e.target.checked)}
            />
            <span>I made this song, or I have the rights to share it.</span>
          </label>

          {/* UPLOAD & PUBLISH */}
          <div className="tp-print-wrap">
            <button
              type="button"
              className="tp-print-key"
              onClick={handlePublish}
              disabled={!canPublish}
            >
              <span className="tp-print-key__inner">
                {printing ? printMsg : 'UPLOAD & PUBLISH'}
              </span>
            </button>
            {printing && <div className="tp-print-bar"><div className="tp-print-bar__fill" /></div>}
            {!printing && (
              <div className="tp-hint">
                Saved in this browser. The Underground lives on this device.
              </div>
            )}
          </div>

          {/* THE UNDERGROUND */}
          <button
            type="button"
            className="tp-underground-key"
            onClick={onOpenUnderground}
            disabled={!isPowered}
          >
            THE UNDERGROUND
            <span aria-hidden="true"> ▸</span>
          </button>

        </div>
      </div>

      {/* ── TAPE SLOT ── */}
      <div className="tp-tape-slot" aria-hidden="true">
        <div className="tp-tape-slot__label">TAPE SLOT</div>
        <div className="tp-tape-slot__opening">
          <div className="tp-tape-slot__inner" />
          <div className={`tp-tape-slot__tape ${ejecting ? 'tp-tape-slot__tape--out' : ''}`} />
        </div>
      </div>

    </div>
  );
}
