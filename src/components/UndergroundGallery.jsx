import UndergroundCard from './UndergroundCard';

// The whole crate, newest dubs first, with a strip of creators to browse.
export default function UndergroundGallery({ listings, creators, profile, onOpen, onPlay, onCreator }) {
  const people = creators.filter((c) => c.count > 0);

  return (
    <section className="ug-view" aria-label="Gallery">
      <div className="ug-view__head">
        <h2 className="ug-view__title">FRESH DUBS</h2>
        <span className="ug-view__count">{listings.length} MIXTAPES IN THE CRATE</span>
      </div>

      <div className="ug-creators" aria-label="Creators">
        <span className="ug-creators__label">CREATORS</span>
        {people.map((c) => (
          <button key={c.id} type="button" className="ug-chip" onClick={() => onCreator(c.id)}>
            @{c.name}
            <span className="ug-chip__n">{c.count}</span>
            {c.id === profile.id && <span className="ug-chip__you">YOU</span>}
          </button>
        ))}
      </div>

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
    </section>
  );
}
