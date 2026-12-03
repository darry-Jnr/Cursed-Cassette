import { useState } from 'react';
import CassetteTape from './CassetteTape';
import { formatDubDate, formatDuration } from '../utils/undergroundFormat';

function TrackList({ label, tracks }) {
  return (
    <div className="ug-tracks__side">
      <div className="ug-tracks__label">{label}</div>
      <ol className="ug-tracks__list">
        {tracks.map((t, i) => (
          <li key={`${label}-${i}`} className="ug-tracks__row">
            <span className="ug-tracks__n">{String(i + 1).padStart(2, '0')}</span>
            <span className="ug-tracks__name">{t.title}</span>
            <span className="ug-tracks__time">{formatDuration(t.duration)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// A single mixtape opened up: cover, label note, tracks, and what you can do with it.
export default function UndergroundTapeView({ listing, isMine, onPlay, onCreator, onUnpublish }) {
  const [confirming, setConfirming] = useState(false);
  const { tape } = listing;

  return (
    <section className="ug-view ug-tape" aria-label={listing.title}>
      <div className="ug-tape__cover">
        <div className="ug-tape__art" inert aria-hidden="true">
          <CassetteTape tape={tape} side="A" />
        </div>
        {listing.isSeed && <span className="ug-stamp ug-stamp--house">HOUSE TAPE</span>}
        {isMine && <span className="ug-stamp ug-stamp--mine">YOURS</span>}
      </div>

      <div className="ug-tape__info">
        <div className="ug-tape__kicker">MIXTAPE · DUBBED {formatDubDate(listing.publishedAt)}</div>
        <h2 className="ug-tape__title">{listing.title}</h2>
        <div className="ug-tape__by">
          by{' '}
          <button type="button" className="ug-link" onClick={() => onCreator(listing.creatorId)}>
            @{listing.creatorName}
          </button>
        </div>

        <div className="ug-jcard">
          <div className="ug-jcard__label">LABEL NOTE</div>
          <p className="ug-jcard__text">{listing.note || 'No note. Just the tape.'}</p>
        </div>

        <div className="ug-tracks">
          <TrackList label="SIDE A" tracks={tape.sideA} />
          <TrackList label="SIDE B" tracks={tape.sideB} />
        </div>

        <div className="ug-actions">
          <button type="button" className="ug-key ug-key--big" onClick={() => onPlay(listing)}>
            ▶ LOAD ON DECK
          </button>

          {isMine && !confirming && (
            <button type="button" className="ug-key ug-key--quiet" onClick={() => setConfirming(true)}>
              UNPUBLISH
            </button>
          )}
          {isMine && confirming && (
            <span className="ug-confirm" role="group" aria-label="Confirm unpublish">
              <span className="ug-confirm__q">TAKE IT DOWN?</span>
              <button type="button" className="ug-key ug-key--danger" onClick={() => onUnpublish(listing)}>
                YES, UNPUBLISH
              </button>
              <button type="button" className="ug-key ug-key--quiet" onClick={() => setConfirming(false)}>
                KEEP IT UP
              </button>
            </span>
          )}
        </div>
        {isMine && (
          <p className="ug-fineprint">
            Unpublishing only removes the listing. Your tape and its sound stay in Tape Press.
          </p>
        )}
      </div>
    </section>
  );
}
