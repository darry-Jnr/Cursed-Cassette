import { useEffect, useRef, useState, useCallback } from 'react';
import CassetteTape from './CassetteTape';
import DeckControls from './DeckControls';
import './CassetteDeck.css';

const BOOT_MESSAGES = [
  'CURSED ELECTRONICS CC-666',
  'INITIALIZING SYSTEMS...',
  'CHECKING TAPE DRIVE...',
  'LOADING HAUNTED FIRMWARE v6.6.6',
  'READY.',
];

// Format seconds as MM:SS
function formatTime(seconds) {
  const s = Math.floor(seconds);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2,'0')}:${String(s % 60).padStart(2,'0')}`;
}

export default function CassetteDeck({
  tape, isPlaying, isHaunted, progress,
  side, currentTrackIndex,
  onPlay, onPause, onStop, onRewind, onFastForward, onFlipSide, onEject, onHauntedToggle,
}) {
  const [isPowered, setIsPowered]     = useState(false);
  const [isBooting, setIsBooting]     = useState(false);
  const [bootMessage, setBootMessage] = useState('');
  const [ledPulse, setLedPulse]       = useState(false);
  const [scrollPos, setScrollPos]     = useState(0);
  const bootTimerRef                  = useRef(null);

  // ── Power on/off ──
  const powerOn = useCallback(() => {
    if (isPowered || isBooting) return;
    setIsBooting(true);
    setBootMessage(BOOT_MESSAGES[0]);
    let step = 1;
    bootTimerRef.current = setInterval(() => {
      if (step < BOOT_MESSAGES.length) {
        setBootMessage(BOOT_MESSAGES[step++]);
      } else {
        clearInterval(bootTimerRef.current);
        setIsBooting(false);
        setIsPowered(true);
        setBootMessage('');
      }
    }, 420);
  }, [isPowered, isBooting]);

  const powerOff = useCallback(() => {
    if (!isPowered) return;
    clearInterval(bootTimerRef.current);
    if (isPlaying) onPause?.();
    setIsPowered(false);
    setIsBooting(false);
    setBootMessage('');
    setScrollPos(0);
  }, [isPowered, isPlaying, onPause]);

  useEffect(() => () => clearInterval(bootTimerRef.current), []);

  const powered = isPowered && !isBooting;

  // ── Current track ──
  const currentTrack = tape
    ? (side === 'A' ? tape.sideA : tape.sideB)[currentTrackIndex ?? 0]
    : null;

  // ── Counter ──
  const elapsed = powered && currentTrack
    ? progress * currentTrack.duration
    : 0;

  // ── LCD scroll ──
  const displayText = tape
    ? `${tape.title}  ·  SIDE ${side}  ·  ${currentTrack?.title ?? '---'}     `
    : '--- INSERT TAPE ---     ';

  useEffect(() => {
    if (!powered || !tape) { setScrollPos(0); return; }
    const id = setInterval(() => {
      setScrollPos(p => (p + 1) % (displayText.length * 10));
    }, isHaunted ? 80 : 50);
    return () => clearInterval(id);
  }, [powered, tape, displayText, isHaunted]);

  // ── LED pulse ──
  useEffect(() => {
    if (!isPlaying || !powered) { setLedPulse(false); return; }
    const id = setInterval(() => setLedPulse(p => !p), isHaunted ? 300 : 500);
    return () => clearInterval(id);
  }, [isPlaying, powered, isHaunted]);

  return (
    <div className={[
      'cassette-deck',
      isHaunted ? 'cassette-deck--haunted' : '',
      isPowered ? 'cassette-deck--on'      : '',
      isBooting ? 'cassette-deck--booting' : '',
    ].join(' ')}>

      <div className="cassette-deck__top-face" />
      <div className="cassette-deck__left-face" />

      <div className="cassette-deck__body">

        {/* Brand strip with inline power button */}
        <div className="cassette-deck__brand">
          <span className="cassette-deck__brand-name">CURSED ELECTRONICS</span>
          <span className="cassette-deck__model">MODEL CC-666</span>

          <div className="cassette-deck__power-wrap">
            <button
              className={[
                'cassette-deck__power-btn',
                isPowered ? 'cassette-deck__power-btn--on'      : '',
                isBooting ? 'cassette-deck__power-btn--booting' : '',
              ].join(' ')}
              onClick={isPowered ? powerOff : powerOn}
              aria-pressed={isPowered}
              title={isPowered ? 'Power off' : 'Power on'}
            >
              <span className="cassette-deck__power-led" />
              POWER
            </button>
          </div>
        </div>

        {/* Main panel */}
        <div className={`cassette-deck__panel ${!isPowered && !isBooting ? 'cassette-deck__panel--off' : ''}`}>

          {/* VU meter */}
          <div className="cassette-deck__vu-section">
            <VUMeter isPlaying={isPlaying && powered} isHaunted={isHaunted} isPowered={powered} />
            <span className="cassette-deck__vu-label">LEVEL</span>
          </div>

          {/* Centre */}
          <div className="cassette-deck__window-section">

            {/* LCD */}
            <div className={`cassette-deck__lcd ${isBooting ? 'cassette-deck__lcd--booting' : ''}`}>
              {isBooting ? (
                <div className="cassette-deck__lcd-text cassette-deck__lcd-text--boot">{bootMessage}</div>
              ) : powered ? (
                <div className="cassette-deck__lcd-text" style={{ transform: `translateX(-${scrollPos}px)` }}>
                  {displayText.repeat(3)}
                </div>
              ) : (
                <div className="cassette-deck__lcd-text cassette-deck__lcd-text--off">■ ■ ■</div>
              )}
            </div>

            {/* Tape window */}
            <div className={[
              'cassette-deck__tape-window',
              !tape ? 'cassette-deck__tape-window--empty' : '',
              tape  ? 'cassette-deck__tape-window--accent' : '',
            ].join(' ')}>
              {tape ? (
                <CassetteTape
                  tape={tape}
                  isLoaded
                  isPlaying={isPlaying && powered}
                  progress={progress}
                  side={side}
                />
              ) : (
                <div className="cassette-deck__empty-slot">
                  <span>{powered ? 'INSERT TAPE' : '· · ·'}</span>
                </div>
              )}
              <div className="cassette-deck__window-screw cassette-deck__window-screw--tl" />
              <div className="cassette-deck__window-screw cassette-deck__window-screw--tr" />
              <div className="cassette-deck__window-screw cassette-deck__window-screw--bl" />
              <div className="cassette-deck__window-screw cassette-deck__window-screw--br" />
              {!isPowered && !isBooting && (
                <div className="cassette-deck__power-overlay">
                  <span className="cassette-deck__power-overlay-text">POWER OFF</span>
                </div>
              )}
            </div>

            {/* Track info */}
            <div className="cassette-deck__track-info">
              <span className="cassette-deck__side-badge">SIDE {powered ? side : '-'}</span>
              <span className="cassette-deck__track-name">
                {powered ? (currentTrack?.title ?? (tape ? '---' : 'NO TAPE')) : '---'}
              </span>
              <span className={`cassette-deck__led ${ledPulse && powered ? 'cassette-deck__led--on' : ''}`} />
            </div>

            {/* Progress + counter */}
            <div className="cassette-deck__progress-wrap">
              <span className="cassette-deck__counter">
                {powered ? formatTime(elapsed) : '00:00'}
              </span>
              <div className="cassette-deck__progress-bar">
                <div
                  className="cassette-deck__progress-fill"
                  style={{ width: powered ? `${progress * 100}%` : '0%' }}
                />
                <div className="cassette-deck__progress-marks">
                  {Array.from({ length: 11 }, (_, i) => (
                    <span key={i} className="cassette-deck__progress-mark" />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right side */}
          <div className="cassette-deck__right-section">
            <button
              className={`cassette-deck__haunted-toggle ${isHaunted ? 'cassette-deck__haunted-toggle--on' : ''}`}
              onClick={powered ? onHauntedToggle : undefined}
              disabled={!powered}
            >
              <span className="cassette-deck__haunted-icon">👻</span>
              <span className="cassette-deck__haunted-label">{isHaunted ? 'HAUNTED' : 'NORMAL'}</span>
            </button>

            <button
              className="cassette-deck__eject-btn"
              onClick={powered ? onEject : undefined}
              disabled={!tape || !powered}
            >
              ▲ EJECT
            </button>
          </div>
        </div>

        {/* Controls */}
        <DeckControls
          isPlaying={isPlaying && powered}
          hasTape={!!tape && powered}
          isHaunted={isHaunted}
          isPowered={powered}
          onPlay={onPlay}
          onPause={onPause}
          onStop={onStop}
          onRewind={onRewind}
          onFastForward={onFastForward}
          onFlipSide={onFlipSide}
        />
      </div>

      <div className="cassette-deck__feet">
        {[0,1,2,3].map(i => <div key={i} className="cassette-deck__foot" />)}
      </div>
    </div>
  );
}

function VUMeter({ isPlaying, isHaunted, isPowered }) {
  const [bars, setBars] = useState(Array(8).fill(0.05));

  useEffect(() => {
    if (!isPlaying || !isPowered) {
      setBars(Array(8).fill(isPowered ? 0.05 : 0));
      return;
    }
    const id = setInterval(() => {
      setBars(Array(8).fill(0).map(() =>
        isHaunted ? Math.random() : 0.15 + Math.random() * 0.75
      ));
    }, isHaunted ? 80 : 100);
    return () => clearInterval(id);
  }, [isPlaying, isHaunted, isPowered]);

  return (
    <div className="vu-meter" aria-hidden="true">
      {bars.map((h, i) => (
        <div
          key={i}
          className={`vu-meter__bar ${h > 0.85 ? 'vu-meter__bar--peak' : ''}`}
          style={{ '--bar-height': h }}
        />
      ))}
    </div>
  );
}
