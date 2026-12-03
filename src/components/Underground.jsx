import { useCallback, useEffect, useRef, useState } from 'react';
import UndergroundGallery from './UndergroundGallery';
import UndergroundCreator from './UndergroundCreator';
import UndergroundTapeView from './UndergroundTapeView';
import './Underground.css';

// THE UNDERGROUND: a mixtape exchange. Full-screen overlay with three screens
// (gallery, creator collection, single tape). Mounted only while open.

export default function Underground({ listings, creators, profile, onClose, onLoadTape, onUnpublish, onAddMusic }) {
  const [view, setView] = useState({ name: 'gallery' });
  const [notice, setNotice] = useState('');
  const closeRef = useRef(null);
  const mainRef = useRef(null);
  const noticeTimerRef = useRef(null);

  // Focus the dialog on open, hand focus back to whatever opened it on close
  useEffect(() => {
    const opener = document.activeElement;
    closeRef.current?.focus();
    return () => {
      if (opener && typeof opener.focus === 'function') opener.focus();
    };
  }, []);

  // Esc closes
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => () => clearTimeout(noticeTimerRef.current), []);

  // Every screen change starts at the top
  const viewKey = `${view.name}:${view.id ?? ''}`;
  useEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [viewKey]);

  const flash = useCallback((text) => {
    setNotice(text);
    clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(''), 3200);
  }, []);

  const goGallery = () => setView({ name: 'gallery' });
  const goCreator = (id) => setView({ name: 'creator', id });
  const goTape = (listing) => setView({ name: 'tape', id: listing.id });
  const play = (listing) => onLoadTape(listing.tape);

  const handleUnpublish = (listing) => {
    const res = onUnpublish(listing.id);
    if (res.ok) {
      flash(`"${listing.title}" is off the shelf. Your tape is still in Tape Press.`);
      setView({ name: 'creator', id: profile.id });
    } else {
      flash('Could not unpublish that tape.');
    }
  };

  // Resolve what the current view points at
  const tapeListing = view.name === 'tape' ? listings.find((l) => l.id === view.id) : null;
  const creatorId = view.name === 'creator' ? view.id : tapeListing?.creatorId;
  const creator = creatorId
    ? creators.find((c) => c.id === creatorId)
      ?? (creatorId === profile.id ? { id: profile.id, name: profile.name, isSeed: false, count: 0 } : null)
    : null;

  let screen;
  if (view.name === 'tape' && tapeListing) {
    screen = (
      <UndergroundTapeView
        listing={tapeListing}
        isMine={tapeListing.creatorId === profile.id}
        onPlay={play}
        onCreator={goCreator}
        onUnpublish={handleUnpublish}
      />
    );
  } else if (view.name === 'creator' && creator) {
    screen = (
      <UndergroundCreator
        creator={creator}
        listings={listings.filter((l) => l.creatorId === creator.id)}
        isMe={creator.id === profile.id}
        profile={profile}
        onOpen={goTape}
        onPlay={play}
        onCreator={goCreator}
      />
    );
  } else {
    screen = (
      <UndergroundGallery
        listings={listings}
        creators={creators}
        profile={profile}
        onOpen={goTape}
        onPlay={play}
        onCreator={goCreator}
        onAddMusic={onAddMusic}
      />
    );
  }

  const showCreatorCrumb = creator && (view.name === 'creator' || (view.name === 'tape' && tapeListing));

  return (
    <div className="ug" role="dialog" aria-modal="true" aria-label="The Underground">
      <header className="ug__bar">
        <div className="ug__brand">
          <span className="ug__title">THE UNDERGROUND</span>
          <span className="ug__sub">MIXTAPE EXCHANGE · NO ACCOUNTS · NO RULES</span>
        </div>

        <nav className="ug__crumbs" aria-label="Breadcrumb">
          <button type="button" className="ug__crumb" onClick={goGallery}>GALLERY</button>
          {showCreatorCrumb && (
            <>
              <span className="ug__sep" aria-hidden="true">›</span>
              <button type="button" className="ug__crumb" onClick={() => goCreator(creator.id)}>
                @{creator.name}
              </button>
            </>
          )}
          {view.name === 'tape' && tapeListing && (
            <>
              <span className="ug__sep" aria-hidden="true">›</span>
              <span className="ug__crumb ug__crumb--here">{tapeListing.title}</span>
            </>
          )}
        </nav>

        <div className="ug__me">
          YOU ARE{' '}
          <button type="button" className="ug-link" onClick={() => goCreator(profile.id)}>
            @{profile.name}
          </button>
        </div>

        <button type="button" className="ug-key ug-key--close" ref={closeRef} onClick={onClose}>
          ✕ BACK TO DECK
        </button>
      </header>

      <main className="ug__main" ref={mainRef}>
        {screen}
      </main>

      {notice && <div className="ug__notice" role="status">{notice}</div>}

      <footer className="ug__foot">
        Tapes are shared from this machine. Sample HOUSE TAPES keep the crate full.
      </footer>
    </div>
  );
}
