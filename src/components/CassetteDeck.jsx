import { useEffect, useRef, useState, useCallback } from 'react';
import CassetteTape from './CassetteTape';
import DeckControls from './DeckControls';
import './CassetteDeck.css';

// Boot sequence messages shown on the LCD when powering on
const BOOT_MESSAGES = [
  'CURSED ELECTRONICS CC-666',
  'INITIALIZING SYSTEMS...',
  'CHECKING TAPE DRIVE...',
  'LOADING HAUNTED FIRMWARE...',
  'READY.',
];

export default function CassetteDeck({
  tape,
  isPlaying,
  isHaunted,
  progress,
  side,
  currentTrackIndex,
  onPlay,
  onPause,
  onStop,
  onRewind,
  onFastForward,
  onFlipSide,
  onEject,
  onHauntedToggle,
}) {
  const [isPowered, setIsPowered]       = useState(false);
  const [isBooting, setIsBooting]       = useState(false);
  const [bootMessage, setBootMessage]   = useState('');
  const [ledPulse, setLedPulse]         = useState(false);
  const [scrollPos, setScrollPos]       = useState(0);
  const bootTimerRef                    = useRef(null);

  // ── Power on sequence ──
  const powerOn = useCallback(() => {
    if (isPowered || isBooting) return;
    setIsBooting(true);
    setBootMessage(BOOT_MESSAGES[0]);

    let step = 1;
    bootTimerRef.current = setInterval(() => {
      if (step < BOOT_MESSAGES.length) {
        setBootMessage(BOOT_MESSAGES[step]);
        step++;
      } else {
        clearInterval(bootTimerRef.current);
        setIsBooting(false);
        setIsPowered(true);
        setBootMessage('');
      }
    }, 420);
  }, [isPowered, isBooting]);

  // ── Power off ──
  const powerOff = useCallback(() => {
    if (!isPowered) return;
    clearInterval(bootTimerRef.current);
    // Stop audio if playing
    if (isPlaying) onPause?.();
    setIsPowered(false);
    setIsBooting(false);
    setBootMessage('');
    setScrollPos(0);
  }, [isPowered, isPlaying, onPause]);

  const handlePowerToggle = () => {
    if (isPowered)        powerOff();
    else if (!isBooting)  powerOn();
  };

  useEffect(() => () => clearInterval(bootTimerRef.current), []);

  // ── LCD scroll ──
  const currentTrack = tape
    ? (side === 'A' ? tape.sideA : tape.sideB)[currentTrackIndex ?? 0]
    : null;

  const displayText = tape
    ? `${tape.title}  ·  SIDE ${side}  ·  ${currentTrack?.title ?? '---'}     `
    : '--- INSERT TAPE ---     ';

  useEffect(() => {
    if (!isPowered || !tape) { setScrollPos(0); return; }
    const interval = setInterval(() => {
      setScrollPos(p => (p + 1) % (displayText.length * 10));
    }, isHaunted ? 80 : 50);
    return () => clearInterval(interval);
  }, [isPowered, tape, displayText, isHaunted]);

  // ── LED pulse ──
  useEffect(() => {
    if (!isPlaying || !isPowered) { setLedPulse(false); return; }
    const interval = setInterval(() => {
      setLedPulse(p => !p);
    }, isHaunted ? 300 : 500);
    return () => clearInterval(interval);
  }, [isPlaying, isPowered, isHaunted]);

  const powered = isPowered && !isBooting;

  return (
    <div className={[
      'cassette-deck',
      isHaunted           ? 'cassette-deck--haunted'  : '',
      isPowered           ? 'cassette-deck--on'       : '',
      isBooting           ? 'cassette-deck--booting'  : '',
    ].join(' ')}>

      {/* ── 3D FACES ── */}
      <div className="cassette-deck__top-face" />
      <div className="cassette-deck__left-face" />

      {/* ── BODY ── */}
      <div className="cassette-deck__body">

        {/* Brand strip — power button lives here */}
        <div className="cassette-deck__brand">
          <span className="cassette-deck__brand-name">CURSED ELECTRONICS</span>

          {/* Power button */}
          <button
            className={[
              'cassette-deck__power-btn',
              isPowered  ? 'cassette-deck__power-btn--on'      : '',
              isBooting  ? 'cassette-deck__power-btn--booting' : '',
            ].join(' ')}
            onClick={handlePowerToggle}
            aria-pressed={isPowered}
            title={isPowered ? 'Power off' : 'Power on'}
          >
            <svg className="cassette-deck__power-icon" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 3v9M6.3 6.3A8 8 0 1 0 17.7 6.3"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </button>

          <span className="cassette-deck__model">MODEL CC-666</span>
        </div>

        {/* Main panel — dimmed when off */}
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
                <div className="cassette-deck__lcd-text cassette-deck__lcd-text--boot">
                  {bootMessage}
                </div>
              ) : powered ? (
                <div
                  className="cassette-deck__lcd-text"
                  style={{ transform: `translateX(-${scrollPos}px)` }}
                >
                  {displayText.repeat(3)}
                </div>
              ) : (
                <div className="cassette-deck__lcd-text cassette-deck__lcd-text--off">
                  ■ ■ ■
                </div>
              )}
            </div>

            {/* Tape window */}
            <div className={`cassette-deck__tape-window ${!tape ? 'cassette-deck__tape-window--empty' : ''}`}>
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

              {/* Power-off overlay */}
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
                {powered
                  ? (currentTrack?.title ?? (tape ? '---' : 'NO TAPE'))
                  : '---'}
              </span>
              <span className={`cassette-deck__led ${ledPulse && powered ? 'cassette-deck__led--on' : ''}`} />
            </div>

            {/* Progress bar */}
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

          {/* Right side */}
          <div className="cassette-deck__right-section">
            <button
              className={`cassette-deck__haunted-toggle ${isHaunted ? 'cassette-deck__haunted-toggle--on' : ''}`}
              onClick={powered ? onHauntedToggle : undefined}
              disabled={!powered}
              aria-pressed={isHaunted}
              title="Haunted Mode"
            >
              <span className="cassette-deck__haunted-icon">👻</span>
              <span className="cassette-deck__haunted-label">
                {isHaunted ? 'HAUNTED' : 'NORMAL'}
              </span>
            </button>

            <button
              className="cassette-deck__eject-btn"
              onClick={powered ? onEject : undefined}
              disabled={!tape || !powered}
              title="Eject tape"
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

      {/* Feet */}
      <div className="cassette-deck__feet">
        {[0,1,2,3].map(i => <div key={i} className="cassette-deck__foot" />)}
      </div>

    </div>
  );
}

// ── VU METER ──
function VUMeter({ isPlaying, isHaunted, isPowered }) {
  const [bars, setBars] = useState(Array(8).fill(0.05));

  useEffect(() => {
    if (!isPlaying || !isPowered) {
      setBars(Array(8).fill(isPowered ? 0.05 : 0));
      return;
    }
    const interval = setInterval(() => {
      setBars(Array(8).fill(0).map(() =>
        isHaunted ? Math.random() : 0.2 + Math.random() * 0.7
      ));
    }, isHaunted ? 80 : 120);
    return () => clearInterval(interval);
  }, [isPlaying, isHaunted, isPowered]);

  return (
    <div className="vu-meter" aria-hidden="true">
      {bars.map((h, i) => (
        <div
          key={i}
          className={`vu-meter__bar ${h > 0.8 ? 'vu-meter__bar--peak' : ''}`}
          style={{ '--bar-height': h }}
        />
      ))}
    </div>
  );
}
