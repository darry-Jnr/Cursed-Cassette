import UndergroundCard from './UndergroundCard';

// One creator's public collection.
export default function UndergroundCreator({ creator, listings, isMe, profile, onOpen, onPlay, onCreator }) {
  return (
    <section className="ug-view" aria-label={`Collection by ${creator.name}`}>
      <div className="ug-view__head">
        <h2 className="ug-view__title">@{creator.name}</h2>
        <span className="ug-view__count">
          {listings.length} {listings.length === 1 ? 'MIXTAPE' : 'MIXTAPES'}
        </span>
        {isMe && <span className="ug-stamp ug-stamp--mine ug-stamp--inline">THIS IS YOU</span>}
        {creator.isSeed && <span className="ug-stamp ug-stamp--house ug-stamp--inline">HOUSE CREATOR</span>}
      </div>

      {listings.length === 0 ? (
        <p className="ug-empty">
          {isMe
            ? 'NOTHING PUBLISHED YET. MAKE A TAPE IN TAPE PRESS, THEN HIT PUBLISH ON THE SHARE TAB.'
            : 'THE CRATE IS EMPTY.'}
        </p>
      ) : (
        <div className="ug-grid">
          {listings.map((l, i) => (
            <UndergroundCard
              key={l.id}
              listing={l}
              index={i}
              isMine={l.creatorId === profile.id}
              onOpen={onOpen}
              onPlay={onPlay}
              onCreator={onCreator}
            />
          ))}
        </div>
      )}
    </section>
  );
}
