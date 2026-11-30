import { useState } from 'react';
import CassetteTape from './CassetteTape';
import './TapeShelf.css';

// TapeShelf — a pseudo-3D wooden shelf holding all cassette tapes upright.
// Tapes stand on their spine (rotated 90deg in 3D space).
// Clicking a tape triggers a pick-up animation before calling onTapeSelect.

export default function TapeShelf({ tapes, loadedTapeId, onTapeSelect }) {
  const [pickingUp, setPickingUp] = useState(null); // id of tape being picked up

  function handleTapeClick(tape) {
    if (tape.id === loadedTapeId) return; // already in deck
    if (pickingUp) return;                // animation in progress

    setPickingUp(tape.id);
    // Let the pick-up animation play (500ms) then hand off to parent
    setTimeout(() => {
      setPickingUp(null);
      onTapeSelect(tape);
    }, 500);
  }

  return (
    <div className="tape-shelf" aria-label="Cassette tape shelf">

      {/* Shelf back wall */}
      <div className="tape-shelf__backwall" />

      {/* Shelf surface with 3D top-face illusion */}
      <div className="tape-shelf__unit">

        {/* Top face of the shelf (lighter wood — catches light) */}
        <div className="tape-shelf__top-face" />

        {/* Front face of the shelf */}
        <div className="tape-shelf__front-face">
          <span className="tape-shelf__label">▶ SELECT A TAPE</span>
        </div>

        {/* The shelf surface where tapes stand */}
        <div className="tape-shelf__surface">
          {tapes.map((tape, index) => {
            const isLoaded = tape.id === loadedTapeId;
            const isPickingUp = tape.id === pickingUp;

            return (
              <div
                key={tape.id}
                className={[
                  'tape-slot',
                  isLoaded    ? 'tape-slot--loaded'    : '',
                  isPickingUp ? 'tape-slot--picking-up' : '',
                ].join(' ')}
                style={{ '--slot-index': index }}
                onClick={() => handleTapeClick(tape)}
                role="button"
                tabIndex={isLoaded ? -1 : 0}
                aria-label={`Select ${tape.title}`}
                aria-disabled={isLoaded}
                onKeyDown={(e) => e.key === 'Enter' && handleTapeClick(tape)}
              >
                {/* Tape standing upright — spine visible */}
                <div className="tape-slot__spine">
                  <div
                    className="tape-slot__spine-label"
                    style={{ background: tape.colors.labelAccent, color: tape.colors.label }}
                  >
                    {tape.title}
                  </div>
                  <div
                    className="tape-slot__spine-body"
                    style={{ background: tape.colors.body }}
                  />
                </div>

                {/* Full cassette face — hidden until hover, revealed on lift */}
                <div className="tape-slot__face">
                  <CassetteTape
                    tape={tape}
                    isLoaded={false}
                    isPlaying={false}
                    progress={0}
                    side="A"
                    onClick={() => handleTapeClick(tape)}
                  />
                </div>

                {/* Loaded indicator */}
                {isLoaded && (
                  <div className="tape-slot__loaded-badge">IN DECK</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Shelf shadow on the floor */}
      <div className="tape-shelf__shadow" />
    </div>
  );
}
