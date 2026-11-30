import { useState } from 'react';
import CassetteTape from './CassetteTape';
import './TapeShelf.css';

// TapeShelf — left panel, tapes laid flat horizontal, 2 per row.
// Click a tape to load it into the deck on the right.

export default function TapeShelf({ tapes, loadedTapeId, onTapeSelect }) {
  const [pickingUp, setPickingUp] = useState(null);

  function handleTapeClick(tape) {
    if (tape.id === loadedTapeId || pickingUp) return;
    setPickingUp(tape.id);
    setTimeout(() => {
      setPickingUp(null);
      onTapeSelect(tape);
    }, 500);
  }

  // Split into rows of 2
  const rows = [];
  for (let i = 0; i < tapes.length; i += 2) {
    rows.push(tapes.slice(i, i + 2));
  }

  return (
    <div className="tape-shelf" aria-label="Cassette tape shelf">

      <div className="tape-shelf__header">
        <span>▼ SELECT A TAPE</span>
      </div>

      <div className="tape-shelf__cabinet">
        {rows.map((row, rowIdx) => (
          <div key={rowIdx} className="tape-shelf__row">

            {/* Shelf plank above each row */}
            <div className="tape-shelf__plank">
              <div className="tape-shelf__plank-top" />
              <div className="tape-shelf__plank-face" />
            </div>

            {/* Two tapes side by side */}
            <div className="tape-shelf__row-tapes">
              {row.map((tape, colIdx) => {
                const isLoaded    = tape.id === loadedTapeId;
                const isPickingUp = tape.id === pickingUp;

                return (
                  <div
                    key={tape.id}
                    className={[
                      'tape-slot',
                      isLoaded    ? 'tape-slot--loaded'     : '',
                      isPickingUp ? 'tape-slot--picking-up' : '',
                    ].join(' ')}
                    style={{ '--slot-index': rowIdx * 2 + colIdx }}
                    onClick={() => handleTapeClick(tape)}
                    role="button"
                    tabIndex={isLoaded ? -1 : 0}
                    aria-label={`Select ${tape.title}`}
                    aria-disabled={isLoaded}
                    onKeyDown={(e) => e.key === 'Enter' && handleTapeClick(tape)}
                  >
                    <CassetteTape
                      tape={tape}
                      isLoaded={false}
                      isPlaying={false}
                      progress={0}
                      side="A"
                    />

                    {isLoaded && (
                      <div className="tape-slot__loaded-badge">▶ IN DECK</div>
                    )}
                  </div>
                );
              })}

              {/* Pad last row if odd number of tapes */}
              {row.length === 1 && (
                <div className="tape-slot tape-slot--empty" aria-hidden="true" />
              )}
            </div>
          </div>
        ))}

        {/* Bottom closing plank */}
        <div className="tape-shelf__plank">
          <div className="tape-shelf__plank-top" />
          <div className="tape-shelf__plank-face" />
        </div>

        {/* Empty bottom row — decorative realism */}
        <div className="tape-shelf__row">
          <div className="tape-shelf__row-tapes tape-shelf__row-tapes--empty">
            <div className="tape-shelf__empty-slot-decoration" />
            <div className="tape-shelf__empty-slot-decoration" />
          </div>
        </div>

        {/* Final closing plank */}
        <div className="tape-shelf__plank">
          <div className="tape-shelf__plank-top" />
          <div className="tape-shelf__plank-face" />
        </div>
      </div>

    </div>
  );
}
