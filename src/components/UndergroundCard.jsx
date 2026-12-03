import CassetteTape from './CassetteTape';
import { formatDubDate, trackCount } from '../utils/undergroundFormat';

// One mixtape in the crate: cassette cover on top, J-card paper below.
export default function UndergroundCard({ listing, isMine, index = 0, onOpen, onPlay, onCreator }) {
  const { tape } = listing;

  return (
    <article className="ug-card" style={{ '--i': index }}>
      {/* The cover is decoration: the title button is the keyboard route in */}
      <div className="ug-card__cover" onClick={() => onOpen(listing)}>
        <div className="ug-card__art" inert aria-hidden="true">
          <CassetteTape tape={tape} side="A" />
        </div>
        {isMine && <span className="ug-stamp ug-stamp--mine">YOURS</span>}
        {listing.isSeed && <span className="ug-stamp ug-stamp--house">HOUSE TAPE</span>}
      </div>

      <div className="ug-card__body">
        <button type="button" className="ug-card__title" onClick={() => onOpen(listing)}>
          {listing.title}
        </button>
        <div className="ug-card__by">
          by{' '}
          <button type="button" className="ug-link" onClick={() => onCreator(listing.creatorId)}>
            @{listing.creatorName}
          </button>
        </div>
        <div className="ug-card__foot">
          <span className="ug-card__meta">
            {trackCount(tape)} TRACKS · {formatDubDate(listing.publishedAt)}
          </span>
          <button
            type="button"
            className="ug-key"
            onClick={() => onPlay(listing)}
            aria-label={`Play ${listing.title} on the deck`}
          >
            ▶ PLAY
          </button>
        </div>
      </div>
    </article>
  );
}
