import { useEffect, useRef, useState } from 'react';
import CassetteTape from './CassetteTape';
import DeckControls from './DeckControls';
import './CassetteDeck.css';

// CassetteDeck — the central player unit.
// Receives a loaded tape and exposes playback controls.
// Renders the cassette in the deck window with live reel animation.

export default function CassetteDeck({
  tape,           // current tape object or null
  isPlaying,
  isHaunted,
  progress,       // 0–1
  side,           // 'A' | 'B'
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
  const [ledPulse, setLedPulse] = useState(false);
  const [scrollPos, setScrollPos] = useState(0);
  const scrollRef = useRef(null);
  const ledRef = useRef(null);

  // Current track name for LCD display
  const currentTrack = tape
    ? (side === 'A' ? tape.sideA : tape.sideB)[currentTrackIndex ?? 0]
    : null;

  const displayText = tape
    ? `${tape.title}  ·  SIDE ${side}  ·  ${currentTrack?.title ?? '---'}     `
    : '--- NO TAPE LOADED ---     ';

  // Scroll the LCD text
  useEffect(() => {
    if (!tape) { setScrollPos(0); return; }
    const interval = setInterval(() => {
      setScrollPos(p => (p + 1) % (displayText.length * 10));
    }, isHaunted ? 80 : 50);
    return () => clearInterval(interval);
  }, [tape, displayText, isHaunted]);

  // LED pulse while playing
  useEffect(() => {
    if (!isPlaying) { setLedPulse(false); return; }
    const interval = setInterval(() => {
      setLedPulse(p => !p);
    }, isHaunted ? 300 : 500);
    return () => clearInterval(interval);
  }, [isPlaying, isHaunted]);

  return (
    <div className={`cassette-deck ${isHaunted ? 'cassette-deck--haunted' : ''}`}>

      {/* ── 3D TOP FACE ── */}
      <div className="cassette-deck__top-face" />

      {/* ── 3D LEFT FACE ── */}
      <div className="cassette-deck__left-face" />

      {/* ── MAIN DECK BODY ── */}
      <div className="cassette-deck__body">

        {/* Brand strip */}
        <div className="cassette-deck__brand">
          <span className="cassette-deck__brand-name">CURSED ELECTRONICS</span>
          <span className="cassette-deck__model">MODEL CC-666</span>
        </div>

        {/* Main panel */}
        <div className="cassette-deck__panel">

          {/* Left side: VU meter */}
          <div className="cassette-deck__vu-section">
            <VUMeter isPlaying={isPlaying} isHaunted={isHaunted} />
            <span className="cassette-deck__vu-label">LEVEL</span>
          </div>

          {/* Centre: tape window */}
          <div className="cassette-deck__window-section">

            {/* LCD display */}
            <div className="cassette-deck__lcd">
              <div
                className="cassette-deck__lcd-text"
                style={{ transform: `translateX(-${scrollPos}px)` }}
              >
                {displayText.repeat(3)}
              </div>
            </div>

            {/* Tape window slot */}
            <div className={`cassette-deck__tape-window ${!tape ? 'cassette-deck__tape-window--empty' : ''}`}>
              {tape ? (
                <CassetteTape
                  tape={tape}
                  isLoaded
                  isPlaying={isPlaying}
                  progress={progress}
                  side={side}
                />
              ) : (
                <div className="cassette-deck__empty-slot">
                  <span>INSERT TAPE</span>
                </div>
              )}

              {/* Window screws */}
              <div className="cassette-deck__window-screw cassette-deck__window-screw--tl" />
              <div className="cassette-deck__window-screw cassette-deck__window-screw--tr" />
              <div className="cassette-deck__window-screw cassette-deck__window-screw--bl" />
              <div className="cassette-deck__window-screw cassette-deck__window-screw--br" />
            </div>

            {/* Track info row */}
            <div className="cassette-deck__track-info">
              <span className="cassette-deck__side-badge">SIDE {side}</span>
              <span className="cassette-deck__track-name">
                {currentTrack?.title ?? (tape ? '---' : 'NO TAPE')}
              </span>
              <span className={`cassette-deck__led ${ledPulse ? 'cassette-deck__led--on' : ''}`} />
            </div>

            {/* Progress bar */}
            <div className="cassette-deck__progress-bar">
              <div
                className="cassette-deck__progress-fill"
                style={{ width: `${progress * 100}%` }}
              />
              <div className="cassette-deck__progress-marks">
                {Array.from({ length: 11 }, (_, i) => (
                  <span key={i} className="cassette-deck__progress-mark" />
                ))}
              </div>
            </div>
          </div>

          {/* Right side: haunted toggle + eject */}
          <div className="cassette-deck__right-section">
            <button
              className={`cassette-deck__haunted-toggle ${isHaunted ? 'cassette-deck__haunted-toggle--on' : ''}`}
              onClick={onHauntedToggle}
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
              onClick={onEject}
              disabled={!tape}
              title="Eject tape"
            >
              ▲ EJECT
            </button>
          </div>
        </div>

        {/* Controls row */}
        <DeckControls
          isPlaying={isPlaying}
          hasTape={!!tape}
          isHaunted={isHaunted}
          onPlay={onPlay}
          onPause={onPause}
          onStop={onStop}
          onRewind={onRewind}
          onFastForward={onFastForward}
          onFlipSide={onFlipSide}
        />

      </div>{/* end body */}

      {/* ── DECK FEET ── */}
      <div className="cassette-deck__feet">
        <div className="cassette-deck__foot" />
        <div className="cassette-deck__foot" />
        <div className="cassette-deck__foot" />
        <div className="cassette-deck__foot" />
      </div>

    </div>
  );
}

// ── VU METER ──
// 8-bar animated level meter, random heights while playing
function VUMeter({ isPlaying, isHaunted }) {
  const [bars, setBars] = useState(Array(8).fill(0.1));

  useEffect(() => {
    if (!isPlaying) {
      setBars(Array(8).fill(0.1));
      return;
    }
    const interval = setInterval(() => {
      setBars(Array(8).fill(0).map(() =>
        isHaunted
          ? Math.random()                      // wild swings in haunted mode
          : 0.2 + Math.random() * 0.7
      ));
    }, isHaunted ? 80 : 120);
    return () => clearInterval(interval);
  }, [isPlaying, isHaunted]);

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
