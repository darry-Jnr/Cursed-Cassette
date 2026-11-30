import './DeckControls.css';

// DeckControls — chunky mechanical transport buttons for the deck.
// Each button has a 3D pressed effect via CSS active state.

const BUTTONS = [
  { id: 'rewind',      label: '⏮',  text: 'REW',   action: 'onRewind',      requiresTape: true  },
  { id: 'play',        label: '▶',  text: 'PLAY',  action: 'onPlay',        requiresTape: true  },
  { id: 'pause',       label: '⏸',  text: 'PAUSE', action: 'onPause',       requiresTape: true  },
  { id: 'stop',        label: '⏹',  text: 'STOP',  action: 'onStop',        requiresTape: true  },
  { id: 'fastforward', label: '⏭',  text: 'FF',    action: 'onFastForward', requiresTape: true  },
  { id: 'flip',        label: '⟳',  text: 'FLIP',  action: 'onFlipSide',    requiresTape: true  },
];

export default function DeckControls({
  isPlaying,
  hasTape,
  isHaunted,
  isPowered,
  onPlay,
  onPause,
  onStop,
  onRewind,
  onFastForward,
  onFlipSide,
}) {
  const handlers = { onPlay, onPause, onStop, onRewind, onFastForward, onFlipSide };

  return (
    <div className={`deck-controls ${isHaunted ? 'deck-controls--haunted' : ''} ${!isPowered ? 'deck-controls--off' : ''}`}>
      <div className="deck-controls__row">
        {BUTTONS.map((btn) => {
          const disabled = btn.requiresTape && !hasTape;
          const isActive =
            (btn.id === 'play'  &&  isPlaying) ||
            (btn.id === 'pause' && !isPlaying && hasTape);

          return (
            <button
              key={btn.id}
              className={[
                'deck-btn',
                `deck-btn--${btn.id}`,
                isActive  ? 'deck-btn--active'   : '',
                disabled  ? 'deck-btn--disabled'  : '',
              ].join(' ')}
              onClick={disabled ? undefined : handlers[btn.action]}
              disabled={disabled || !isPowered}
              aria-label={btn.text}
              title={btn.text}
            >
              <span className="deck-btn__icon">{btn.label}</span>
              <span className="deck-btn__label">{btn.text}</span>
            </button>
          );
        })}
      </div>

      {/* Rubber strip below buttons — decorative detail */}
      <div className="deck-controls__rubber-strip" />
    </div>
  );
}
